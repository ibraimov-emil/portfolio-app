from django.urls import path

from .views import (
    CsrfView,
    LoginWidgetView,
    LogoutView,
    SessionView,
    TelegramConfigView,
    WebAppAuthView,
)

urlpatterns = [
    path("telegram/config/", TelegramConfigView.as_view(), name="telegram-config"),
    path("telegram/webapp/", WebAppAuthView.as_view(), name="telegram-webapp"),
    path("telegram/login/", LoginWidgetView.as_view(), name="telegram-login"),
    path("csrf/", CsrfView.as_view(), name="auth-csrf"),
    path("me/", SessionView.as_view(), name="auth-me"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
]
