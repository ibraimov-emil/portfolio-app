import hashlib
import hmac
import json
import time
import urllib.request
from urllib.parse import parse_qsl

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import IntegrityError, transaction

from .models import TelegramAccount


class TelegramAuthError(Exception):
    """Raised when Telegram authentication data is missing or invalid."""


def _bot_token() -> str:
    token = getattr(settings, "TELEGRAM_BOT_TOKEN", "") or ""
    if not token:
        raise TelegramAuthError("Telegram bot token is not configured")
    return token


def _max_age() -> int:
    return int(getattr(settings, "TELEGRAM_AUTH_MAX_AGE", 600))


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


def send_telegram_message(chat_id, text: str, reply_markup: dict | None = None) -> None:
    payload = {"chat_id": chat_id, "text": text}
    if reply_markup:
        payload["reply_markup"] = reply_markup
    _telegram_api("sendMessage", payload)


def _check_auth_date(value) -> int:
    try:
        auth_date = int(value)
    except (TypeError, ValueError):
        raise TelegramAuthError("Invalid auth_date")

    now = int(time.time())
    if auth_date <= 0:
        raise TelegramAuthError("Invalid auth_date")

    age = now - auth_date
    if age > _max_age():
        raise TelegramAuthError("Telegram login has expired")
    if age < -60:
        raise TelegramAuthError("Invalid auth_date")

    return auth_date


def _data_check_string(fields: dict) -> str:
    return "\n".join(f"{key}={fields[key]}" for key in sorted(fields))


def _mark_used(key: str, ttl: int) -> None:
    if not cache.add(key, "1", ttl):
        raise TelegramAuthError("Telegram login data was already used")


def validate_init_data(init_data: str) -> dict:
    if not init_data:
        raise TelegramAuthError("Missing Telegram init data")

    pairs = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = pairs.pop("hash", "")
    if not received_hash:
        raise TelegramAuthError("Missing Telegram init data hash")

    secret = hmac.new(
        _bot_token().encode("utf-8"),
        b"WebAppData",
        hashlib.sha256,
    ).digest()
    expected_hash = hmac.new(
        secret,
        _data_check_string(pairs).encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected_hash, received_hash):
        raise TelegramAuthError("Invalid Telegram init data signature")

    _check_auth_date(pairs.get("auth_date"))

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
        for key, value in fields.items():
            setattr(account, key, value)
        account.save(update_fields=[*fields.keys(), "updated_at"])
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
                user=user, telegram_id=telegram_id, **fields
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
