import hashlib
import hmac
import json
import logging
import time
import urllib.request
from urllib.parse import parse_qsl

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import IntegrityError, transaction

from .models import TelegramAccount

logger = logging.getLogger(__name__)


class TelegramAuthError(Exception):
    """Raised when Telegram authentication data is missing or invalid."""


def _bot_token() -> str:
    token = getattr(settings, "TELEGRAM_BOT_TOKEN", "") or ""
    if not token:
        raise TelegramAuthError("Telegram bot token is not configured")
    return token


def _max_age() -> int:
    return int(getattr(settings, "TELEGRAM_AUTH_MAX_AGE", 600))


def _webapp_max_age() -> int:
    """Mini App initData is not regenerated while the webview stays open.

    Telegram only injects it on launch, so a short window (the Login Widget
    default) makes long-lived Mini App sessions fail with 400. Telegram
    recommends treating initData as valid for up to a day.
    """
    return int(getattr(settings, "TELEGRAM_WEBAPP_AUTH_MAX_AGE", 86400))


def webhook_secret() -> str:
    """Secret Telegram must send with every webhook request.

    A dedicated env var is used when present. Otherwise the value is derived
    from the bot token, so no extra production setting is required.
    """
    configured = getattr(settings, "TELEGRAM_WEBHOOK_SECRET", "") or ""
    if configured:
        return configured
    return hashlib.sha256(_bot_token().encode("utf-8")).hexdigest()


def _telegram_api(method: str, payload: dict) -> dict:
    token = getattr(settings, "TELEGRAM_BOT_TOKEN", "") or ""
    if not token:
        return {"ok": False, "description": "Telegram bot token is not configured"}

    request = urllib.request.Request(
        f"https://api.telegram.org/bot{token}/{method}",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            return json.loads(response.read().decode("utf-8"))
    except Exception as error:  # Network errors must not fail the webhook.
        return {"ok": False, "description": str(error)}


def _message_payload(
    text: str,
    reply_markup: dict | None,
    parse_mode: str | None,
) -> dict:
    payload = {"text": text}
    if reply_markup:
        payload["reply_markup"] = reply_markup
    if parse_mode:
        payload["parse_mode"] = parse_mode
    return payload


def send_telegram_message(
    chat_id,
    text: str,
    reply_markup: dict | None = None,
    parse_mode: str | None = None,
) -> dict:
    payload = {
        "chat_id": chat_id,
        **_message_payload(text, reply_markup, parse_mode),
    }
    return _telegram_api("sendMessage", payload)


def edit_telegram_message(
    chat_id,
    message_id,
    text: str,
    reply_markup: dict | None = None,
    parse_mode: str | None = None,
) -> dict:
    payload = {
        "chat_id": chat_id,
        "message_id": message_id,
        **_message_payload(text, reply_markup, parse_mode),
    }
    return _telegram_api("editMessageText", payload)


def answer_callback_query(
    callback_query_id,
    text: str = "",
    show_alert: bool = False,
) -> dict:
    payload = {"callback_query_id": callback_query_id}
    if text:
        payload["text"] = text
    if show_alert:
        payload["show_alert"] = True
    return _telegram_api("answerCallbackQuery", payload)


def _check_auth_date(value, max_age: int | None = None) -> int:
    try:
        auth_date = int(value)
    except (TypeError, ValueError):
        raise TelegramAuthError("Invalid auth_date")

    now = int(time.time())
    if auth_date <= 0:
        raise TelegramAuthError("Invalid auth_date")

    limit = _max_age() if max_age is None else max_age
    age = now - auth_date
    if age > limit:
        raise TelegramAuthError("Telegram login has expired")
    if age < -60:
        raise TelegramAuthError("Invalid auth_date")

    return auth_date


def _mark_used(key: str, ttl: int) -> None:
    if not cache.add(key, "1", ttl):
        raise TelegramAuthError("Telegram login data was already used")


def _data_check_string(fields: dict, *, include_signature: bool = True) -> str:
    keys = [
        key
        for key in fields
        if key != "hash" and (include_signature or key != "signature")
    ]
    return "\n".join(f"{key}={fields[key]}" for key in sorted(keys))


def _init_data_hash(fields: dict, *, include_signature: bool = True) -> str:
    # Telegram: secret_key = HMAC_SHA256(key="WebAppData", msg=bot_token).
    # The key/message order matters: swapping them still produces stable
    # hashes, so self-generated test data passes while real initData from
    # Telegram always fails. Do not "simplify" this.
    secret = hmac.new(
        b"WebAppData",
        _bot_token().encode("utf-8"),
        hashlib.sha256,
    ).digest()
    check_string = _data_check_string(
        fields, include_signature=include_signature
    )
    return hmac.new(
        secret, check_string.encode("utf-8"), hashlib.sha256
    ).hexdigest()


def validate_init_data(init_data: str) -> dict:
    if not init_data:
        raise TelegramAuthError("Missing Telegram init data")

    pairs = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = pairs.pop("hash", "")
    if not received_hash:
        raise TelegramAuthError("Missing Telegram init data hash")

    # Verified against a real Telegram-signed sample: `hash` covers every
    # field except `hash`, including `signature`. Some client builds are
    # reported to omit `signature` from the signed string, so accept that
    # variant too. Either way the HMAC must be produced with the bot token,
    # so this does not weaken the check.
    if hmac.compare_digest(
        _init_data_hash(pairs), received_hash
    ) or hmac.compare_digest(
        _init_data_hash(pairs, include_signature=False), received_hash
    ):
        pairs.pop("signature", None)
    else:
        logger.warning(
            "Rejected Telegram init data: signature mismatch (fields=%s, "
            "auth_date=%s)",
            sorted(pairs),
            pairs.get("auth_date"),
        )
        raise TelegramAuthError("Invalid Telegram init data signature")

    _check_auth_date(pairs.get("auth_date"), _webapp_max_age())

    raw_user = pairs.get("user")
    if not raw_user:
        raise TelegramAuthError("Telegram init data has no user")

    try:
        user = json.loads(raw_user)
    except json.JSONDecodeError:
        raise TelegramAuthError("Invalid Telegram user payload")

    if not user.get("id"):
        raise TelegramAuthError("Telegram user has no id")

    return {
        "user": user,
        "query_id": pairs.get("query_id", ""),
        "auth_date": int(pairs["auth_date"]),
    }


def validate_login_widget(data: dict) -> dict:
    if not data:
        raise TelegramAuthError("Missing Telegram login data")

    fields = {
        key: str(value)
        for key, value in data.items()
        if key != "hash" and value is not None
    }
    received_hash = str(data.get("hash") or "")
    if not received_hash:
        raise TelegramAuthError("Missing Telegram login hash")

    secret = hashlib.sha256(_bot_token().encode("utf-8")).digest()
    expected_hash = hmac.new(
        secret,
        _data_check_string(fields).encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_hash, received_hash):
        raise TelegramAuthError("Invalid Telegram login signature")

    _check_auth_date(fields.get("auth_date"))
    _mark_used(f"telegram:login:{received_hash}", _max_age())

    try:
        telegram_id = int(fields["id"])
    except (KeyError, TypeError, ValueError):
        raise TelegramAuthError("Telegram login has no user id")

    fields["id"] = telegram_id
    return fields


def _account_fields(payload: dict) -> dict:
    return {
        "username": str(payload.get("username") or "")[:64],
        "first_name": str(payload.get("first_name") or "")[:255],
        "last_name": str(payload.get("last_name") or "")[:255],
        "language_code": str(payload.get("language_code") or "")[:16],
        "photo_url": str(payload.get("photo_url") or "")[:500],
    }


def _update_user_names(user, payload: dict) -> None:
    first_name = str(payload.get("first_name") or "")[:150]
    last_name = str(payload.get("last_name") or "")[:150]
    changed = []
    if first_name and user.first_name != first_name:
        user.first_name = first_name
        changed.append("first_name")
    if last_name and user.last_name != last_name:
        user.last_name = last_name
        changed.append("last_name")
    if changed:
        user.save(update_fields=changed)


def find_or_create_user(payload: dict):
    telegram_id = int(payload["id"])
    fields = _account_fields(payload)
    User = get_user_model()

    account = (
        TelegramAccount.objects.select_related("user")
        .filter(telegram_id=telegram_id)
        .first()
    )
    if account:
        previous_username = account.username
        for key, value in fields.items():
            setattr(account, key, value)
        # Keep a manually chosen nickname. Otherwise shadow the Telegram
        # username so the profile shows something readable, including for
        # accounts created before nicknames existed.
        if not account.nickname or (
            previous_username and account.nickname == previous_username
        ):
            account.nickname = fields["username"] or account.nickname
        account.save(
            update_fields=[*fields.keys(), "nickname", "updated_at"]
        )
        _update_user_names(account.user, payload)
        return account.user, False

    username = f"tg_{telegram_id}"
    try:
        with transaction.atomic():
            user = User.objects.filter(username=username).first()
            if user is None:
                user = User(username=username, first_name=fields["first_name"], last_name=fields["last_name"])
                user.set_unusable_password()
                user.save()
            else:
                _update_user_names(user, payload)
            TelegramAccount.objects.create(
                user=user,
                telegram_id=telegram_id,
                nickname=fields["username"],
                **fields,
            )
        return user, True
    except IntegrityError:
        account = (
            TelegramAccount.objects.select_related("user")
            .filter(telegram_id=telegram_id)
            .first()
        )
        if account is None:
            raise
        return account.user, False
