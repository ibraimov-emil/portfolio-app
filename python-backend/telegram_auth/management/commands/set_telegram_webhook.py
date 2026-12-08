import json
import urllib.request

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from telegram_auth.services import TelegramAuthError, webhook_secret


class Command(BaseCommand):
    help = (
        "Register the Telegram webhook that confirms website login links. "
        "Use --delete to remove it."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--url",
            default="",
            help=(
                "Public URL of the webhook endpoint. Defaults to "
                "TELEGRAM_WEBHOOK_URL from the environment."
            ),
        )
        parser.add_argument(
            "--delete",
            action="store_true",
            help="Delete the current webhook instead of setting one.",
        )
        parser.add_argument(
            "--api-base",
            default="",
            help="Override the Telegram Bot API base URL.",
        )

    def handle(self, *args, **options):
        token = getattr(settings, "TELEGRAM_BOT_TOKEN", "") or ""
        if not token:
            raise CommandError("TELEGRAM_BOT_TOKEN is not configured")

        api_base = (
            options["api_base"] or settings.TELEGRAM_API_BASE
        ).rstrip("/")

        if options["delete"]:
            method = "deleteWebhook"
            payload = {"drop_pending_updates": False}
        else:
            url = options["url"] or settings.TELEGRAM_WEBHOOK_URL
            if not url:
                raise CommandError(
                    "Pass --url or configure TELEGRAM_WEBHOOK_URL, for example "
                    "https://portfolio-app-one-rouge.vercel.app/api/auth/telegram/webhook/"
                )
            try:
                secret = webhook_secret()
            except TelegramAuthError as error:
                raise CommandError(str(error)) from error
            method = "setWebhook"
            payload = {
                "url": url,
                "secret_token": secret,
                "allowed_updates": [
                    "message",
                    "edited_message",
                    "callback_query",
                ],
            }

        request = urllib.request.Request(
            f"{api_base}/bot{token}/{method}",
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                result = json.loads(response.read().decode("utf-8"))
        except Exception as error:
            raise CommandError(f"Telegram API request failed: {error}") from error

        if not result.get("ok"):
            raise CommandError(
                f"Telegram API rejected the request: {result.get('description')}"
            )

        if options["delete"]:
            self.stdout.write(self.style.SUCCESS("Telegram webhook deleted."))
        else:
            self.stdout.write(self.style.SUCCESS(f"Telegram webhook set to {url}"))
