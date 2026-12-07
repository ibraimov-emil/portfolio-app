from django.conf import settings
from django.contrib.auth import login, logout
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .services import (
    TelegramAuthError,
    find_or_create_user,
    validate_init_data,
    validate_login_widget,
)


def _user_payload(user) -> dict:
    account = getattr(user, "telegram_account", None)
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "first_name": user.first_name,
        "last_name": user.last_name,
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
