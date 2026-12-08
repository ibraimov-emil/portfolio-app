import base64
import binascii
import hmac
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import login, logout
from django.db import transaction
from django.middleware.csrf import get_token
from django.utils import timezone
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import TelegramLoginRequest
from .services import (
    TelegramAuthError,
    find_or_create_user,
    send_telegram_message,
    validate_init_data,
    validate_login_widget,
    webhook_secret,
)


AVATAR_MAX_BYTES = 300 * 1024
AVATAR_TYPES = {
    "image/jpeg": "jpeg",
    "image/jpg": "jpeg",
    "image/png": "png",
    "image/webp": "webp",
}


def _clean_avatar(value):
    """Validate and normalise an image data URL produced by the client."""
    if value in (None, ""):
        return ""
    if not isinstance(value, str):
        raise ValueError("Avatar must be an image data URL.")

    header, separator, payload = value.partition(",")
    if (
        not separator
        or not header.startswith("data:image/")
        or not header.endswith(";base64")
    ):
        raise ValueError("Avatar must be an image data URL.")

    mime = header[len("data:") : -len(";base64")].lower()
    if mime not in AVATAR_TYPES:
        raise ValueError("Avatar must be a JPEG, PNG, or WebP image.")

    try:
        raw = base64.b64decode(payload, validate=True)
    except (binascii.Error, ValueError):
        raise ValueError("Avatar image is not valid base64.")
    if not raw:
        raise ValueError("Avatar image is empty.")
    if len(raw) > AVATAR_MAX_BYTES:
        raise ValueError("Avatar image is too large (300 KB max).")

    kind = AVATAR_TYPES[mime]
    if kind == "jpeg" and not raw.startswith(b"\xff\xd8\xff"):
        raise ValueError("Avatar image is not a valid JPEG.")
    if kind == "png" and not raw.startswith(b"\x89PNG\r\n\x1a\n"):
        raise ValueError("Avatar image is not a valid PNG.")
    if kind == "webp" and not (
        raw[:4] == b"RIFF" and raw[8:12] == b"WEBP"
    ):
        raise ValueError("Avatar image is not a valid WebP.")

    return f"data:image/{kind};base64,{payload}"


def _user_payload(user) -> dict:
    account = getattr(user, "telegram_account", None)
    if account:
        nickname = account.nickname or account.username
        avatar_url = account.avatar or account.photo_url
    else:
        nickname = user.username
        avatar_url = ""

    name = f"{user.first_name} {user.last_name}".strip()
    if not name:
        name = nickname or user.username

    return {
        "id": user.id,
        "username": user.username,
        "nickname": nickname,
        "name": name,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "bio": account.bio if account else "",
        "telegram_username": account.username if account else "",
        "avatar_url": avatar_url,
        "has_custom_avatar": bool(account and account.avatar),
        "provider": "telegram" if account else "django",
        "telegram_id": account.telegram_id if account else None,
        "photo_url": account.photo_url if account else "",
    }


def _authenticate(request, payload: dict) -> Response:
    user, created = find_or_create_user(payload)
    if not user.is_active:
        return Response(
            {"detail": "This account is disabled."},
            status=status.HTTP_403_FORBIDDEN,
        )

    login(request, user, backend="django.contrib.auth.backends.ModelBackend")
    return Response(
        {"user": _user_payload(user), "created": created},
        status=status.HTTP_200_OK,
    )


@method_decorator(ensure_csrf_cookie, name="dispatch")
class WebAppAuthView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        init_data = (
            request.headers.get("X-Telegram-Init-Data")
            or request.data.get("initData")
            or ""
        )
        try:
            validated = validate_init_data(init_data)
        except TelegramAuthError as error:
            return Response(
                {"detail": str(error)}, status=status.HTTP_400_BAD_REQUEST
            )

        return _authenticate(request, validated["user"])


@method_decorator(ensure_csrf_cookie, name="dispatch")
class LoginWidgetView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        try:
            payload = validate_login_widget(request.data)
        except TelegramAuthError as error:
            return Response(
                {"detail": str(error)}, status=status.HTTP_400_BAD_REQUEST
            )

        return _authenticate(request, payload)


@method_decorator(ensure_csrf_cookie, name="dispatch")
class CsrfView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class SessionView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({"user": _user_payload(request.user)})


class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        logout(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class TelegramConfigView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response(
            {
                "bot_username": getattr(
                    settings, "TELEGRAM_LOGIN_BOT_USERNAME", ""
                ),
                "webapp_url": getattr(settings, "TELEGRAM_WEBAPP_URL", ""),
            }
        )


@method_decorator(ensure_csrf_cookie, name="dispatch")
class StartLinkLoginView(APIView):
    """Create a one-time deep link the user opens in Telegram."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        bot_username = (
            getattr(settings, "TELEGRAM_LOGIN_BOT_USERNAME", "") or ""
        ).strip().lstrip("@")
        if not bot_username:
            return Response(
                {"detail": "Telegram login is not configured."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        TelegramLoginRequest.objects.filter(
            created_at__lt=timezone.now() - timedelta(days=1)
        ).delete()

        login_request = TelegramLoginRequest.objects.create(
            token=secrets.token_hex(16)
        )
        start_payload = f"login_{login_request.token}"
        max_age = int(getattr(settings, "TELEGRAM_LOGIN_LINK_MAX_AGE", 600))

        return Response(
            {
                "token": login_request.token,
                "deep_link": (
                    f"tg://resolve?domain={bot_username}&start={start_payload}"
                ),
                "web_link": (
                    f"https://t.me/{bot_username}?start={start_payload}"
                ),
                "expires_in": max_age,
            }
        )


@method_decorator(ensure_csrf_cookie, name="dispatch")
class PollLinkLoginView(APIView):
    """Turn a Telegram-confirmed request into a Django session."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def get(self, request, token):
        with transaction.atomic():
            try:
                login_request = (
                    TelegramLoginRequest.objects.select_for_update().get(
                        token=token
                    )
                )
            except TelegramLoginRequest.DoesNotExist:
                return Response(
                    {"status": "unknown"}, status=status.HTTP_404_NOT_FOUND
                )

            if login_request.consumed_at:
                return Response(
                    {"status": "used"}, status=status.HTTP_409_CONFLICT
                )

            if login_request.is_expired:
                return Response(
                    {"status": "expired"},
                    status=status.HTTP_410_GONE,
                )

            if not login_request.confirmed_at:
                return Response({"status": "pending"})

            user, created = find_or_create_user(login_request.payload or {})
            if not user.is_active:
                return Response(
                    {"status": "disabled"},
                    status=status.HTTP_403_FORBIDDEN,
                )

            login(
                request,
                user,
                backend="django.contrib.auth.backends.ModelBackend",
            )
            login_request.consumed_at = timezone.now()
            login_request.save(update_fields=["consumed_at"])

            return Response(
                {
                    "status": "ok",
                    "user": _user_payload(user),
                    "created": created,
                }
            )


@method_decorator(ensure_csrf_cookie, name="dispatch")
class ProfileView(APIView):
    """Read/update the public profile fields of a Telegram account."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({"user": _user_payload(request.user)})

    def patch(self, request):
        account = getattr(request.user, "telegram_account", None)
        if account is None:
            return Response(
                {
                    "detail": (
                        "Profile editing is only available for Telegram "
                        "accounts."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        changed = []

        if "nickname" in request.data:
            nickname = " ".join(
                str(request.data.get("nickname") or "").split()
            )
            if not nickname:
                return Response(
                    {"nickname": ["Nickname cannot be empty."]},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if len(nickname) > 64:
                return Response(
                    {"nickname": ["Nickname must be 64 characters or fewer."]},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            account.nickname = nickname
            changed.append("nickname")

        if "bio" in request.data:
            bio = str(request.data.get("bio") or "").strip()
            if len(bio) > 500:
                return Response(
                    {"bio": ["Bio must be 500 characters or fewer."]},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            account.bio = bio
            changed.append("bio")

        if "avatar" in request.data:
            try:
                account.avatar = _clean_avatar(request.data.get("avatar"))
            except ValueError as error:
                return Response(
                    {"avatar": [str(error)]},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            changed.append("avatar")

        if changed:
            account.save(update_fields=[*changed, "updated_at"])
        return Response({"user": _user_payload(request.user)})


class TelegramWebhookView(APIView):
    """Receive bot updates: website login links and tracker controls."""

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        received_secret = request.headers.get(
            "X-Telegram-Bot-Api-Secret-Token", ""
        )
        try:
            expected_secret = webhook_secret()
        except TelegramAuthError:
            return Response(
                {"ok": False}, status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        if not hmac.compare_digest(received_secret, expected_secret):
            return Response(
                {"ok": False}, status=status.HTTP_403_FORBIDDEN
            )

        update = request.data if isinstance(request.data, dict) else {}

        callback_query = update.get("callback_query")
        if callback_query:
            from tracker.telegram import handle_tracker_callback

            handle_tracker_callback(callback_query)
            return Response({"ok": True})

        message = update.get("message") or update.get("edited_message") or {}
        chat = message.get("chat") or {}
        from_user = message.get("from") or {}
        text = (message.get("text") or "").strip()
        chat_id = chat.get("id")

        if chat.get("type") != "private":
            return Response({"ok": True})

        parts = text.split(maxsplit=1)
        payload = parts[1].strip() if len(parts) > 1 else ""
        token = (
            payload[len("login_") :]
            if text.startswith("/start") and payload.startswith("login_")
            else ""
        )

        if not token:
            from tracker.telegram import handle_tracker_message

            handle_tracker_message(message)
            return Response({"ok": True})

        login_request = TelegramLoginRequest.objects.filter(token=token).first()
        if login_request is None or login_request.is_expired:
            if chat_id:
                send_telegram_message(
                    chat_id,
                    "Ссылка для входа устарела. Вернитесь на сайт и попробуйте снова.",
                )
            return Response({"ok": True})

        if login_request.confirmed_at:
            if chat_id:
                send_telegram_message(
                    chat_id,
                    "Вход уже подтверждён. Вернитесь на сайт.",
                )
            return Response({"ok": True})

        if from_user.get("is_bot") or not from_user.get("id"):
            return Response({"ok": True})

        login_request.telegram_id = int(from_user["id"])
        login_request.payload = from_user
        login_request.confirmed_at = timezone.now()
        login_request.save(
            update_fields=["telegram_id", "payload", "confirmed_at"]
        )

        if chat_id:
            webapp_url = (
                getattr(settings, "TELEGRAM_WEBAPP_URL", "")
                or getattr(settings, "SITE_ORIGIN", "")
            )
            login_url = ""
            if webapp_url:
                separator = "&" if "?" in webapp_url else "?"
                login_url = (
                    f"{webapp_url}{separator}"
                    f"telegram_login={login_request.token}"
                )
            reply_markup = (
                {
                    "inline_keyboard": [
                        [{"text": "Открыть сайт", "url": login_url}]
                    ]
                }
                if login_url
                else None
            )
            send_telegram_message(
                chat_id,
                "✅ Вход подтверждён. Вернитесь на сайт — страница обновится автоматически.",
                reply_markup,
            )

        return Response({"ok": True})
