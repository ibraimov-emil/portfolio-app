"""Configure the Telegram bot so it opens the site as a Mini App.

A Mini App launched from a plain URL button receives an empty
``Telegram.WebApp.initData`` string, which makes automatic Telegram sign-in
impossible. The bot menu button must therefore use ``type: "web_app"`` with an
HTTPS URL that Telegram opens inside its WebView.

Usage:

    python manage.py set_telegram_menu_button
    python manage.py set_telegram_menu_button --text "Открыть сайт"
    python manage.py set_telegram_menu_button --url https://example.com/

The command needs ``TELEGRAM_BOT_TOKEN`` and a public HTTPS URL. Bot API
requests are made with the standard library so no extra dependency is needed.
"""

from __future__ import annotations

import json
import urllib.error
import urllib.request

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

API_ROOT = "https://api.telegram.org/bot{token}/{method}"


def _call(token: str, method: str, payload: dict | None = None) -> dict:
    url = API_ROOT.format(token=token, method=method)
    data = None
    headers = {"Content-Type": "application/json"}
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")

    request = urllib.request.Request(url, data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            body = json.load(response)
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", "replace")
        raise CommandError(f"Telegram API error for {method}: {detail}") from error
    except urllib.error.URLError as error:
        raise CommandError(f"Could not reach api.telegram.org: {error.reason}") from error

    if not body.get("ok"):
        raise CommandError(f"Telegram API rejected {method}: {body.get('description')}")
    return body


class Command(BaseCommand):
    help = "Point the Telegram bot menu button at the deployed site as a Mini App."

    def add_arguments(self, parser):
        parser.add_argument(
            "--url",
            default="",
            help="Public HTTPS URL of the site (default: TELEGRAM_WEBAPP_URL).",
        )
        parser.add_argument(
            "--text",
            default="Открыть сайт",
            help="Menu button label shown in Telegram.",
        )

    def handle(self, *args, **options):
        token = (settings.TELEGRAM_BOT_TOKEN or "").strip()
        if not token:
            raise CommandError("TELEGRAM_BOT_TOKEN is not configured.")

        url = (options["url"] or settings.TELEGRAM_WEBAPP_URL or "").rstrip("/")
        if not url.startswith("https://"):
            raise CommandError(
                "A public HTTPS URL is required. Set TELEGRAM_WEBAPP_URL or pass --url."
            )

        me = _call(token, "getMe")["result"]
        self.stdout.write(f"Bot: @{me.get('username', 'unknown')} (id {me.get('id')})")

        _call(
            token,
            "setChatMenuButton",
            {
                "menu_button": {
                    "type": "web_app",
                    "text": options["text"],
                    "web_app": {"url": url},
                }
            },
        )
        self.stdout.write(
            self.style.SUCCESS(f"Menu button now opens {url} as a Mini App.")
        )

        # Remind about the Login Widget domain, which BotFather requires for
        # the regular website flow. There is no Bot API method for it.
        username = me.get("username")
        if username:
            self.stdout.write(
                "For website login, also run /setdomain in BotFather for this bot "
                f"(@{username}) and enter the site host without a scheme, e.g. "
                f"{url.split('://', 1)[-1].split('/', 1)[0]}."
            )
