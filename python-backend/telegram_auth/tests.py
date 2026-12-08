import base64
import hashlib
import hmac
import json
import time
from datetime import timedelta
from unittest.mock import patch
from urllib.parse import urlencode

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import SimpleTestCase, override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import TelegramAccount, TelegramLoginRequest
from .services import TelegramAuthError, validate_init_data

BOT_TOKEN = "123456:test-token"
BOT_USERNAME = "test_blog_bot"

PNG_1PX = (
    "data:image/png;base64,"
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGA"
    "hKmMIQAAAABJRU5ErkJggg=="
)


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
    # Telegram's formula: secret = HMAC_SHA256(key="WebAppData", msg=bot_token).
    secret = hmac.new(b"WebAppData", BOT_TOKEN.encode(), hashlib.sha256).digest()
    fields["hash"] = hmac.new(
        secret, check_string.encode(), hashlib.sha256
    ).hexdigest()
    return urlencode(fields)


# Real `initData` signed by Telegram for the bot below. Taken from the
# Telegram-Mini-Apps `init-data` test suite; it pins the exact HMAC formula
# and field order, so a regression like a swapped key/message order fails.
REAL_BOT_TOKEN = "7342037359:AAFZehRPBRs8Seg40oDjTMIW8uTGPuW1zfQ"
REAL_INIT_DATA = (
    "user=%7B%22id%22%3A279058397%2C%22first_name%22%3A%22Vladislav%20%2B%20-%20%3F%20%5C%2F%22%2C"
    "%22last_name%22%3A%22Kibenko%22%2C%22username%22%3A%22vdkfrost%22%2C%22language_code%22%3A%22ru%22%2C"
    "%22is_premium%22%3Atrue%2C%22allows_write_to_pm%22%3Atrue%2C%22photo_url%22%3A%22https%3A%5C%2F%5C%2F"
    "t.me%5C%2Fi%5C%2Fuserpic%5C%2F320%5C%2F4FPEE4tmP3ATHa57u6MqTDih13LTOiMoKoLDRG4PnSA.svg%22%7D"
    "&chat_instance=8134722200314281151&chat_type=private&auth_date=1733584787"
    "&signature=zL-ucjNyREiHDE8aihFwpfR9aggP2xiAo3NSpfe-p7IbCisNlDKlo7Kb6G4D0Ao2mBrSgEk4maLSdv6MLIlADQ"
    "&hash=2174df5b000556d044f3f020384e879c8efcab55ddea2ced4eb752e93e7080d6"
)


@override_settings(
    TELEGRAM_BOT_TOKEN=REAL_BOT_TOKEN,
    TELEGRAM_WEBAPP_AUTH_MAX_AGE=10**9,
)
class RealInitDataTests(SimpleTestCase):
    def test_accepts_real_telegram_init_data(self):
        validated = validate_init_data(REAL_INIT_DATA)

        self.assertEqual(validated["user"]["id"], 279058397)
        self.assertEqual(validated["user"]["first_name"], "Vladislav + - ? /")
        self.assertEqual(validated["query_id"], "")

    def test_rejects_tampered_real_telegram_init_data(self):
        tampered = REAL_INIT_DATA.replace("private", "group")

        with self.assertRaisesMessage(
            TelegramAuthError, "signature"
        ):
            validate_init_data(tampered)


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
        self.assertEqual(account.nickname, "emil_test")
        self.assertEqual(response.data["user"]["nickname"], "emil_test")
        self.assertEqual(response.data["user"]["name"], "Emil Test")
        self.assertEqual(
            response.data["user"]["telegram_username"], "emil_test"
        )
        self.assertEqual(response.data["user"]["bio"], "")
        self.assertFalse(response.data["user"]["has_custom_avatar"])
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

    def test_webapp_auth_without_username_leaves_nickname_empty(self):
        user = {key: value for key, value in self.user.items() if key != "username"}

        response = self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(user),
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        account = TelegramAccount.objects.get(telegram_id=self.user["id"])
        self.assertEqual(account.username, "")
        self.assertEqual(account.nickname, "")
        self.assertEqual(response.data["user"]["nickname"], "")

    def test_relogin_fills_missing_nickname_and_keeps_custom_one(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )
        account = TelegramAccount.objects.get(telegram_id=self.user["id"])
        account.nickname = ""
        account.save(update_fields=["nickname"])

        renamed = {**self.user, "username": "emil_renamed"}
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(renamed, query_id="query-2"),
        )
        account.refresh_from_db()
        self.assertEqual(account.nickname, "emil_renamed")

        account.nickname = "My Custom Nick"
        account.save(update_fields=["nickname"])
        renamed_again = {**self.user, "username": "emil_third"}
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(
                renamed_again, query_id="query-3"
            ),
        )
        account.refresh_from_db()
        self.assertEqual(account.nickname, "My Custom Nick")

    def test_profile_nickname_can_be_updated(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )

        response = self.client.patch(
            "/api/auth/profile/",
            {"nickname": "  New   Nick  "},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["nickname"], "New Nick")
        account = TelegramAccount.objects.get(telegram_id=self.user["id"])
        self.assertEqual(account.nickname, "New Nick")

        me = self.client.get("/api/auth/me/")
        self.assertEqual(me.data["user"]["nickname"], "New Nick")

    def test_profile_nickname_rejects_blank(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )

        response = self.client.patch(
            "/api/auth/profile/",
            {"nickname": "   "},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        account = TelegramAccount.objects.get(telegram_id=self.user["id"])
        self.assertEqual(account.nickname, "emil_test")

    def test_profile_nickname_requires_authentication(self):
        response = self.client.patch(
            "/api/auth/profile/",
            {"nickname": "Nobody"},
            format="json",
        )

        self.assertIn(
            response.status_code,
            (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN),
        )

    def test_profile_nickname_is_only_for_telegram_accounts(self):
        plain_user = get_user_model().objects.create_user(
            username="plain_user", password="secret"
        )
        self.client.force_authenticate(plain_user)

        response = self.client.patch(
            "/api/auth/profile/",
            {"nickname": "Plain"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_profile_returns_name_bio_and_avatar(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )
        account = TelegramAccount.objects.get(telegram_id=self.user["id"])
        account.bio = "Frontend developer"
        account.avatar = PNG_1PX
        account.save(update_fields=["bio", "avatar"])

        response = self.client.get("/api/auth/profile/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        user = response.data["user"]
        self.assertEqual(user["name"], "Emil Test")
        self.assertEqual(user["telegram_username"], "emil_test")
        self.assertEqual(user["bio"], "Frontend developer")
        self.assertEqual(user["avatar_url"], PNG_1PX)
        self.assertTrue(user["has_custom_avatar"])

    def test_profile_updates_bio_and_avatar(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )

        response = self.client.patch(
            "/api/auth/profile/",
            {
                "nickname": "Emil",
                "bio": "  Frontend   developer  ",
                "avatar": PNG_1PX,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        user = response.data["user"]
        self.assertEqual(user["nickname"], "Emil")
        self.assertEqual(user["bio"], "Frontend   developer")
        self.assertEqual(user["avatar_url"], PNG_1PX)
        self.assertTrue(user["has_custom_avatar"])

        account = TelegramAccount.objects.get(telegram_id=self.user["id"])
        self.assertEqual(account.bio, "Frontend   developer")
        self.assertEqual(account.avatar, PNG_1PX)

    def test_profile_can_remove_custom_avatar(self):
        account = TelegramAccount.objects.create(
            user=get_user_model().objects.create_user(
                username="tg_avatar", password="secret"
            ),
            telegram_id=777001,
            username="avatar_user",
            avatar=PNG_1PX,
            photo_url="https://example.com/telegram.jpg",
        )
        self.client.force_authenticate(account.user)

        response = self.client.patch(
            "/api/auth/profile/",
            {"avatar": ""},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(response.data["user"]["has_custom_avatar"])
        self.assertEqual(
            response.data["user"]["avatar_url"],
            "https://example.com/telegram.jpg",
        )
        account.refresh_from_db()
        self.assertEqual(account.avatar, "")

    def test_profile_rejects_non_image_avatar(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )

        response = self.client.patch(
            "/api/auth/profile/",
            {"avatar": "data:text/plain;base64,aGVsbG8="},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("avatar", response.data)

    def test_profile_rejects_fake_png_avatar(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )

        response = self.client.patch(
            "/api/auth/profile/",
            {"avatar": "data:image/png;base64,aGVsbG8="},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("avatar", response.data)

    def test_profile_rejects_oversized_avatar(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )
        raw = b"\x89PNG\r\n\x1a\n" + b"0" * (300 * 1024)
        oversized = "data:image/png;base64," + base64.b64encode(raw).decode()

        response = self.client.patch(
            "/api/auth/profile/",
            {"avatar": oversized},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("avatar", response.data)

    def test_profile_rejects_long_bio(self):
        self.client.post(
            "/api/auth/telegram/webapp/",
            HTTP_X_TELEGRAM_INIT_DATA=sign_init_data(self.user),
        )

        response = self.client.patch(
            "/api/auth/profile/",
            {"bio": "x" * 501},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("bio", response.data)
        account = TelegramAccount.objects.get(telegram_id=self.user["id"])
        self.assertEqual(account.bio, "")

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
