from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone


class TelegramAccount(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="telegram_account",
    )
    telegram_id = models.BigIntegerField(unique=True)
    username = models.CharField(max_length=64, blank=True)
    nickname = models.CharField(max_length=64, blank=True)
    bio = models.CharField(max_length=500, blank=True)
    # A downscaled image as a data URL (Vercel's filesystem is ephemeral).
    avatar = models.TextField(blank=True)
    first_name = models.CharField(max_length=255, blank=True)
    last_name = models.CharField(max_length=255, blank=True)
    language_code = models.CharField(max_length=16, blank=True)
    photo_url = models.URLField(max_length=500, blank=True)
    tracker_reminders = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["telegram_id"]

    def __str__(self):
        return f"@{self.username}" if self.username else str(self.telegram_id)


class TelegramLoginRequest(models.Model):
    """One-time hand-off between the website and the Telegram bot.

    The website creates a request, the user confirms it inside Telegram, and
    the website polls this record to receive a Django session. No bot token or
    Telegram API call is ever exposed to the browser.
    """

    token = models.CharField(max_length=64, unique=True)
    telegram_id = models.BigIntegerField(null=True, blank=True)
    payload = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)
    consumed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["created_at"])]

    def __str__(self):
        return self.token

    @property
    def expires_at(self):
        max_age = getattr(settings, "TELEGRAM_LOGIN_LINK_MAX_AGE", 600)
        return self.created_at + timedelta(seconds=int(max_age))

    @property
    def is_expired(self) -> bool:
        return timezone.now() >= self.expires_at
