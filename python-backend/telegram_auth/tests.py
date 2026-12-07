import hashlib
import hmac
import json
import time
from datetime import timedelta
from unittest.mock import patch
from urllib.parse import urlencode

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import TelegramAccount, TelegramLoginRequest

BOT_TOKEN = "123456:test-token"
BOT_USERNAME = "test_blog_bot"


def sign_init_data(
    user: dict,
    auth_date: int | None = None,
    query_id: str = "query-1",
    extra: dict | None = None,
    hash_includes_signature: bool = True,
) -> str:
    fields = {
        "auth_date": str(auth_date or int(time.time())),
        "query_id": query_id,
        "user": json.dumps(user, separators=(",", ":")),
    }
    if extra:
        fields.update(extra)
    signed = {
        key: value
        for key, value in fields.items()
        if hash_includes_signature or key != "signature"
    }
    check_string = "\n".join(f"{key}={signed[key]}" for key in sorted(signed))
    secret = hmac.new(BOT_TOKEN.encode(), b"WebAppData", hashlib.sha256).digest()
    fields["hash"] = hmac.new(
        secret, check_string.encode(), hashlib.sha256
    ).hexdigest()
    return urlencode(fields)


def sign_login_widget(payload: dict) -> dict:
    fields = {key: str(value) for key, value in payload.items()}
    check_string = "\n".join(f"{key}={fields[key]}" for key in sorted(fields))
    secret = hashlib.sha256(BOT_TOKEN.encode()).digest()
    return {
        **fields,
        "hash": hmac.new(secret, check_string.encode(), hashlib.sha256).hexdigest(),
    }


@override_settings(
    TELEGRAM_BOT_TOKEN=BOT_TOKEN,
    TELEGRAM_LOGIN_BOT_USERNAME=BOT_USERNAME,
    TELEGRAM_AUTH_MAX_AGE=600,
)
class TelegramAuthTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = {
            "id": 555000111,
            "first_name": "Emil",
            "last_name": "Test",
            "username": "emil_test",
            "language_code": "en",
            "photo_url": "https://t.me/i/userpic/320/photo.jpg",
        }

    def test_webapp_auth_creates_user_and_session(self):
        init_data = sign_init_data(self.user)

        response = self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=init_data,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["created"])
        self.assertEqual(response.data["user"]["telegram_id"], self.user["id"])
        self.assertEqual(response.data["user"]["provider"], "telegram")

        account = TelegramAccount.objects.get(telegram_id=self.user["id"])
        self.assertEqual(account.user.username, f"tg_{self.user['id']}")
        self.assertEqual(account.username, "emil_test")
        self.assertFalse(account.user.has_usable_password())

        me = self.client.get("/api/auth/me/")
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["user"]["telegram_id"], self.user["id"])

    def test_webapp_auth_reuses_existing_account(self):
        init_data = sign_init_data(self.user)
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=init_data,
        )
        updated = {**self.user, "first_name": "Emil Updated"}
        second = self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(updated, query_id="query-2"),
        )

        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertFalse(second.data["created"])
        self.assertEqual(TelegramAccount.objects.count(), 1)
        self.assertEqual(second.data["user"]["first_name"], "Emil Updated")

    def test_webapp_rejects_invalid_signature(self):
        init_data = sign_init_data(self.user).replace("hash=", "hash=00")

        response = self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=init_data,
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(TelegramAccount.objects.count(), 0)

    def test_webapp_rejects_expired_auth_date(self):
        init_data = sign_init_data(self.user, auth_date=int(time.time()) - 90000)

        response = self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=init_data,
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("expired", response.data["detail"].lower())

    def test_webapp_accepts_long_lived_init_data(self):
        init_data = sign_init_data(self.user, auth_date=int(time.time()) - 3600)

        response = self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=init_data,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["telegram_id"], self.user["id"])

    def test_webapp_accepts_signature_field_in_hash(self):
        init_data = sign_init_data(
            self.user,
            extra={
                "signature": "c2lnbmF0dXJl",
                "chat_type": "private",
                "chat_instance": "123456789",
            },
        )

        response = self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=init_data,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["telegram_id"], self.user["id"])

    def test_webapp_accepts_signature_field_outside_hash(self):
        init_data = sign_init_data(
            self.user,
            extra={
                "signature": "c2lnbmF0dXJl",
                "chat_type": "private",
                "chat_instance": "123456789",
            },
            hash_includes_signature=False,
        )

        response = self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=init_data,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["telegram_id"], self.user["id"])

    def test_login_widget_auth_and_replay_protection(self):
        payload = sign_login_widget(
            {
                "id": self.user["id"],
                "first_name": "Emil",
                "last_name": "Test",
                "username": "emil_test",
                "auth_date": int(time.time()),
            }
        )

        first = self.client.post("/api/auth/telegram/login/", payload, format="json")
        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertTrue(first.data["created"])

        second = self.client.post("/api/auth/telegram/login/", payload, format="json")
        self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("already used", second.data["detail"].lower())

    def test_login_widget_rejects_invalid_hash(self):
        payload = sign_login_widget(
            {
                "id": self.user["id"],
                "first_name": "Emil",
                "auth_date": int(time.time()),
            }
        )
        payload["hash"] = "0" * 64

        response = self.client.post("/api/auth/telegram/login/", payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(TelegramAccount.objects.count(), 0)

    def test_logout_clears_session(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )
        self.assertEqual(self.client.get("/api/auth/me/").status_code, status.HTTP_200_OK)

        response = self.client.post("/api/auth/logout/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(
            self.client.get("/api/auth/me/").status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_config_exposes_bot_username(self):
        response = self.client.get("/api/auth/telegram/config/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["bot_username"], BOT_USERNAME)

    def test_user_is_not_created_without_bot_token(self):
        with override_settings(TELEGRAM_BOT_TOKEN=""):
            response = self.client.post(
                "/api/auth/telegram/webapp/",
                HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
            )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(get_user_model().objects.count(), 0)


@override_settings(
    TELEGRAM_BOT_TOKEN=BOT_TOKEN,
    TELEGRAM_LOGIN_BOT_USERNAME=BOT_USERNAME,
    TELEGRAM_WEBHOOK_SECRET="test-webhook-secret",
    TELEGRAM_LOGIN_LINK_MAX_AGE=600,
    TELEGRAM_WEBAPP_URL="https://example.com",
)
class TelegramLinkLoginTests(APITestCase):
    def setUp(self):
        self.user = {
            "id": 555000222,
            "first_name": "Link",
            "last_name": "Login",
            "username": "link_login",
            "language_code": "ru",
        }

    def _start(self):
        response = self.client.post("/api/auth/telegram/link/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data

    def _confirm(self, token, secret="test-webhook-secret"):
        update = {
            "message": {
                "chat": {"id": 777000222, "type": "private"},
                "from": self.user,
                "text": f"/start login_{token}",
            }
        }
        with patch("telegram_auth.views.send_telegram_message") as send:
            response = self.client.post(
                "/api/auth/telegram/webhook/",
                update,
                format="json",
                HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN=secret,
            )
        return response, send

    def test_start_returns_deep_link(self):
        data = self._start()

        self.assertTrue(data["token"])
        self.assertIn(f"domain={BOT_USERNAME}", data["deep_link"])
        self.assertIn(f"start=login_{data['token']}", data["deep_link"])
        self.assertIn(f"https://t.me/{BOT_USERNAME}", data["web_link"])

    def test_poll_stays_pending_until_confirmation(self):
        data = self._start()

        response = self.client.get(
            f"/api/auth/telegram/link/{data['token']}/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "pending")
        self.assertEqual(get_user_model().objects.count(), 0)

    def test_webhook_confirms_and_poll_creates_session(self):
        data = self._start()
        webhook, send = self._confirm(data["token"])

        self.assertEqual(webhook.status_code, status.HTTP_200_OK)
        self.assertTrue(webhook.data["ok"])
        send.assert_called_once()

        poll = self.client.get(
            f"/api/auth/telegram/link/{data['token']}/"
        )
        self.assertEqual(poll.status_code, status.HTTP_200_OK)
        self.assertEqual(poll.data["status"], "ok")
        self.assertEqual(poll.data["user"]["telegram_id"], self.user["id"])

        me = self.client.get("/api/auth/me/")
        self.assertEqual(me.status_code, status.HTTP_200_OK)
        self.assertEqual(me.data["user"]["telegram_id"], self.user["id"])

        replay = self.client.get(
            f"/api/auth/telegram/link/{data['token']}/"
        )
        self.assertEqual(replay.status_code, status.HTTP_409_CONFLICT)

    def test_webhook_rejects_bad_secret(self):
        data = self._start()
        webhook, send = self._confirm(data["token"], secret="wrong-secret")

        self.assertEqual(webhook.status_code, status.HTTP_403_FORBIDDEN)
        send.assert_not_called()
        self.assertFalse(
            TelegramLoginRequest.objects.filter(
                token=data["token"], confirmed_at__isnull=False
            ).exists()
        )

    def test_expired_link_is_rejected(self):
        data = self._start()
        TelegramLoginRequest.objects.filter(token=data["token"]).update(
            created_at=timezone.now() - timedelta(seconds=601)
        )

        poll = self.client.get(
            f"/api/auth/telegram/link/{data['token']}/"
        )
        webhook, send = self._confirm(data["token"])

        self.assertEqual(poll.status_code, status.HTTP_410_GONE)
        self.assertEqual(poll.data["status"], "expired")
        self.assertEqual(webhook.status_code, status.HTTP_200_OK)
        send.assert_called_once()

    def test_unknown_link_returns_not_found(self):
        poll = self.client.get("/api/auth/telegram/link/does-not-exist/")

        self.assertEqual(poll.status_code, status.HTTP_404_NOT_FOUND)
