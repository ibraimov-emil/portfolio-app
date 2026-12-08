from django.urls import path

from .views import (
    CsrfView,
    LoginWidgetView,
    LogoutView,
    PollLinkLoginView,
    ProfileView,
    SessionView,
    StartLinkLoginView,
    TelegramConfigView,
    TelegramWebhookView,
    WebAppAuthView,
)

urlpatterns = [
    path("telegram/config/", TelegramConfigView.as_view(), name="telegram-config"),
    path("telegram/webapp/", WebAppAuthView.as_view(), name="telegram-webapp"),
    path("telegram/login/", LoginWidgetView.as_view(), name="telegram-login"),
    path("telegram/link/", StartLinkLoginView.as_view(), name="telegram-link-start"),
    path(
        "telegram/link/<str:token>/",
        PollLinkLoginView.as_view(),
        name="telegram-link-poll",
    ),
    path("telegram/webhook/", TelegramWebhookView.as_view(), name="telegram-webhook"),
    path("csrf/", CsrfView.as_view(), name="auth-csrf"),
    path("me/", SessionView.as_view(), name="auth-me"),
    path("profile/", ProfileView.as_view(), name="auth-profile"),
    path("logout/", LogoutView.as_view(), name="auth-logout"),
]
