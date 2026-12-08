from datetime import timedelta
from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from telegram_auth.models import TelegramAccount

from .models import Project, Task, TimeEntry
from .telegram import send_running_reminders


class TrackerApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="alice", password="secret")
        self.other_user = User.objects.create_user(username="bob", password="secret")
        self.client.force_authenticate(self.user)
        self.project = Project.objects.create(owner=self.user, name="Website")
        self.task = Task.objects.create(
            owner=self.user,
            project=self.project,
            name="Landing page",
        )

    def test_tracker_requires_authentication(self):
        self.client.force_authenticate(None)
        response = self.client.get("/api/tracker/projects/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_returns_current_user(self):
        response = self.client.get("/api/tracker/me/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["id"], self.user.id)
        self.assertEqual(response.data["username"], "alice")

    def test_projects_are_scoped_to_the_owner(self):
        Project.objects.create(owner=self.other_user, name="Private")
        response = self.client.get("/api/tracker/projects/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["name"] for item in response.data], ["Website"])

    def test_cannot_create_task_in_another_users_project(self):
        foreign_project = Project.objects.create(owner=self.other_user, name="Foreign")
        response = self.client.post(
            "/api/tracker/tasks/",
            {"project": foreign_project.id, "name": "Nope"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("project", response.data)

    def test_start_and_stop_timer(self):
        response = self.client.post(
            "/api/tracker/time-entries/start/",
            {"project": self.project.id, "task": self.task.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["is_running"])
        self.assertEqual(response.data["project_name"], "Website")
        self.assertEqual(response.data["task_name"], "Landing page")

        duplicate = self.client.post(
            "/api/tracker/time-entries/start/",
            {"project": self.project.id, "task": self.task.id},
            format="json",
        )
        self.assertEqual(duplicate.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(duplicate.data["active_entry"]["id"], response.data["id"])

        stopped = self.client.post("/api/tracker/time-entries/stop/")
        self.assertEqual(stopped.status_code, status.HTTP_200_OK)
        self.assertFalse(stopped.data["is_running"])
        self.assertIsNotNone(stopped.data["ended_at"])

    def test_active_timer_round_trip(self):
        active = self.client.get("/api/tracker/time-entries/active/")
        self.assertIsNone(active.data)

        self.client.post(
            "/api/tracker/time-entries/start/",
            {"project": self.project.id},
            format="json",
        )
        active = self.client.get("/api/tracker/time-entries/active/")
        self.assertEqual(active.status_code, status.HTTP_200_OK)
        self.assertTrue(active.data["is_running"])

    def test_task_must_belong_to_selected_project(self):
        other_project = Project.objects.create(owner=self.user, name="Other")
        response = self.client.post(
            "/api/tracker/time-entries/start/",
            {"project": other_project.id, "task": self.task.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(TimeEntry.objects.exists())

    def test_cannot_start_timer_for_another_users_project(self):
        foreign_project = Project.objects.create(owner=self.other_user, name="Foreign")
        response = self.client.post(
            "/api/tracker/time-entries/start/",
            {"project": foreign_project.id},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(TimeEntry.objects.exists())

    def test_summary_counts_completed_and_running_entries(self):
        self.client.post(
            "/api/tracker/time-entries/start/",
            {"project": self.project.id, "task": self.task.id},
            format="json",
        )
        response = self.client.get("/api/tracker/time-entries/summary/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["by_project"]), 1)
        self.assertEqual(response.data["by_project"][0]["name"], "Website")
        self.assertIsNotNone(response.data["active_entry"])

    def test_owner_can_update_project_and_task(self):
        project_response = self.client.patch(
            f"/api/tracker/projects/{self.project.id}/",
            {"name": "Website v2", "color": "#3b82f6"},
            format="json",
        )
        self.assertEqual(project_response.status_code, status.HTTP_200_OK)
        self.assertEqual(project_response.data["name"], "Website v2")
        self.assertEqual(project_response.data["color"], "#3b82f6")

        task_response = self.client.patch(
            f"/api/tracker/tasks/{self.task.id}/",
            {"name": "Landing page v2"},
            format="json",
        )
        self.assertEqual(task_response.status_code, status.HTTP_200_OK)
        self.assertEqual(task_response.data["name"], "Landing page v2")

    def test_cannot_update_or_delete_another_users_project(self):
        foreign_project = Project.objects.create(owner=self.other_user, name="Foreign")

        patch_response = self.client.patch(
            f"/api/tracker/projects/{foreign_project.id}/",
            {"name": "Hacked"},
            format="json",
        )
        self.assertEqual(patch_response.status_code, status.HTTP_404_NOT_FOUND)

        delete_response = self.client.delete(
            f"/api/tracker/projects/{foreign_project.id}/"
        )
        self.assertEqual(delete_response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Project.objects.filter(pk=foreign_project.id).exists())

    def test_cannot_update_or_delete_another_users_task(self):
        foreign_project = Project.objects.create(owner=self.other_user, name="Foreign")
        foreign_task = Task.objects.create(
            owner=self.other_user,
            project=foreign_project,
            name="Foreign task",
        )

        patch_response = self.client.patch(
            f"/api/tracker/tasks/{foreign_task.id}/",
            {"name": "Hacked"},
            format="json",
        )
        self.assertEqual(patch_response.status_code, status.HTTP_404_NOT_FOUND)

        delete_response = self.client.delete(f"/api/tracker/tasks/{foreign_task.id}/")
        self.assertEqual(delete_response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertTrue(Task.objects.filter(pk=foreign_task.id).exists())

    def test_delete_project_cascades_tasks_and_entries(self):
        TimeEntry.objects.create(
            owner=self.user,
            project=self.project,
            task=self.task,
            started_at=timezone.now() - timedelta(hours=1),
            ended_at=timezone.now(),
        )
        response = self.client.delete(f"/api/tracker/projects/{self.project.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Project.objects.filter(pk=self.project.id).exists())
        self.assertFalse(Task.objects.filter(pk=self.task.id).exists())
        self.assertFalse(TimeEntry.objects.filter(project_id=self.project.id).exists())

    def test_delete_task_keeps_time_entries(self):
        entry = TimeEntry.objects.create(
            owner=self.user,
            project=self.project,
            task=self.task,
            started_at=timezone.now() - timedelta(hours=1),
            ended_at=timezone.now(),
        )
        response = self.client.delete(f"/api/tracker/tasks/{self.task.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        entry.refresh_from_db()
        self.assertIsNone(entry.task)
        self.assertEqual(entry.project_id, self.project.id)

BOT_TOKEN = "123456:tracker-test"
WEBHOOK_SECRET = "tracker-webhook-secret"
REMINDER_SECRET = "tracker-reminder-secret"


@override_settings(
    TELEGRAM_BOT_TOKEN=BOT_TOKEN,
    TELEGRAM_WEBHOOK_SECRET=WEBHOOK_SECRET,
    TELEGRAM_WEBAPP_URL="https://example.com",
    TRACKER_REMINDER_SECRET=REMINDER_SECRET,
)
class TrackerTelegramTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="tg_user", password="secret")
        self.account = TelegramAccount.objects.create(
            user=self.user,
            telegram_id=424242,
        )
        self.project = Project.objects.create(owner=self.user, name="Website")
        self.task = Task.objects.create(
            owner=self.user,
            project=self.project,
            name="Landing page",
        )
        self.chat_id = 424242

    def _webhook(self, update, secret=WEBHOOK_SECRET):
        return self.client.post(
            "/api/auth/telegram/webhook/",
            update,
            format="json",
            HTTP_X_TELEGRAM_BOT_API_SECRET_TOKEN=secret,
        )

    def _message_update(self, text, telegram_id=None):
        telegram_id = telegram_id or self.chat_id
        return {
            "message": {
                "chat": {"id": telegram_id, "type": "private"},
                "from": {"id": telegram_id, "is_bot": False},
                "text": text,
            }
        }

    def _callback_update(self, data, telegram_id=None):
        telegram_id = telegram_id or self.chat_id
        return {
            "callback_query": {
                "id": "callback-1",
                "from": {"id": telegram_id, "is_bot": False},
                "data": data,
                "message": {
                    "message_id": 10,
                    "chat": {"id": telegram_id, "type": "private"},
                },
            }
        }

    def test_webhook_rejects_bad_secret(self):
        response = self._webhook(self._message_update("/tracker"), secret="nope")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_status_command_shows_running_timer(self):
        TimeEntry.objects.create(owner=self.user, project=self.project)

        with patch("tracker.telegram.send_telegram_message") as send:
            response = self._webhook(self._message_update("/tracker"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        send.assert_called_once()
        text = send.call_args.args[1]
        keyboard = send.call_args.args[2]
        self.assertIn("Трекер запущен", text)
        self.assertIn("Website", text)
        self.assertIn(
            {"text": "⏹ Остановить", "callback_data": "trk:stop"},
            keyboard["inline_keyboard"][0],
        )

    def test_status_command_lists_projects_when_idle(self):
        with patch("tracker.telegram.send_telegram_message") as send:
            self._webhook(self._message_update("/start"))

        keyboard = send.call_args.args[2]
        self.assertEqual(
            keyboard["inline_keyboard"][0][0]["callback_data"],
            f"trk:start:{self.project.id}",
        )

    def test_stop_command_stops_timer(self):
        entry = TimeEntry.objects.create(owner=self.user, project=self.project)

        with patch("tracker.telegram.send_telegram_message") as send:
            self._webhook(self._message_update("/stop"))

        entry.refresh_from_db()
        self.assertIsNotNone(entry.ended_at)
        self.assertIn("Трекер остановлен", send.call_args.args[1])

    def test_unlinked_user_is_told_to_log_in(self):
        with patch("tracker.telegram.send_telegram_message") as send:
            self._webhook(self._message_update("/tracker", telegram_id=555555))

        self.assertIn("войди на сайт", send.call_args.args[1])

    def test_callback_stop_stops_timer(self):
        entry = TimeEntry.objects.create(owner=self.user, project=self.project)

        with patch("tracker.telegram.answer_callback_query") as answer, patch(
            "tracker.telegram.edit_telegram_message"
        ) as edit, patch("tracker.telegram.send_telegram_message") as send:
            edit.return_value = {"ok": True}
            response = self._webhook(self._callback_update("trk:stop"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        entry.refresh_from_db()
        self.assertIsNotNone(entry.ended_at)
        self.assertEqual(entry.telegram_chat_id, self.chat_id)
        answer.assert_called_once()
        self.assertEqual(answer.call_args.args[1], "Остановлено")
        edit.assert_called_once()
        self.assertIn("Трекер остановлен", edit.call_args.args[2])
        send.assert_not_called()

    def test_callback_start_project_starts_timer(self):
        with patch("tracker.telegram.answer_callback_query") as answer, patch(
            "tracker.telegram.edit_telegram_message"
        ):
            self._webhook(
                self._callback_update(f"trk:start:{self.project.id}")
            )

        self.assertTrue(
            TimeEntry.objects.filter(
                owner=self.user, project=self.project, ended_at__isnull=True
            ).exists()
        )
        self.assertIn("Запущено", answer.call_args.args[1])

    def test_callback_for_unlinked_user_shows_alert(self):
        with patch("tracker.telegram.answer_callback_query") as answer:
            self._webhook(
                self._callback_update("trk:stop", telegram_id=555555)
            )

        self.assertTrue(answer.call_args.kwargs.get("show_alert"))

    def test_start_api_notifies_linked_user(self):
        self.client.force_authenticate(self.user)

        with patch("tracker.telegram.notify_timer_started") as notify:
            response = self.client.post(
                "/api/tracker/time-entries/start/",
                {"project": self.project.id},
                format="json",
            )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        notify.assert_called_once()

    def test_restart_callback_preserves_task(self):
        TimeEntry.objects.create(
            owner=self.user,
            project=self.project,
            task=self.task,
            started_at=timezone.now() - timedelta(hours=1),
            ended_at=timezone.now(),
        )

        with patch("tracker.telegram.answer_callback_query"), patch(
            "tracker.telegram.edit_telegram_message", return_value={"ok": True}
        ):
            self._webhook(
                self._callback_update(
                    f"trk:start:{self.project.id}:{self.task.id}"
                )
            )

        active = TimeEntry.objects.get(owner=self.user, ended_at__isnull=True)
        self.assertEqual(active.project_id, self.project.id)
        self.assertEqual(active.task_id, self.task.id)

    def test_start_api_stores_status_message_for_later_edit(self):
        self.client.force_authenticate(self.user)

        with patch(
            "tracker.telegram.send_telegram_message",
            return_value={
                "ok": True,
                "result": {"message_id": 321, "chat": {"id": self.chat_id}},
            },
        ):
            response = self.client.post(
                "/api/tracker/time-entries/start/",
                {"project": self.project.id, "task": self.task.id},
                format="json",
            )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        entry = TimeEntry.objects.get(owner=self.user, ended_at__isnull=True)
        self.assertEqual(entry.telegram_chat_id, self.chat_id)
        self.assertEqual(entry.telegram_message_id, 321)

    def test_stop_api_edits_running_message_instead_of_sending(self):
        entry = TimeEntry.objects.create(
            owner=self.user,
            project=self.project,
            telegram_chat_id=self.chat_id,
            telegram_message_id=321,
        )
        self.client.force_authenticate(self.user)

        with patch(
            "tracker.telegram.edit_telegram_message",
            return_value={"ok": True},
        ) as edit, patch("tracker.telegram.send_telegram_message") as send:
            response = self.client.post("/api/tracker/time-entries/stop/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        edit.assert_called_once()
        send.assert_not_called()
        self.assertEqual(edit.call_args.args[0], self.chat_id)
        self.assertEqual(edit.call_args.args[1], 321)
        self.assertIn("Трекер остановлен", edit.call_args.args[2])
        entry.refresh_from_db()
        self.assertIsNotNone(entry.ended_at)

    def test_stop_api_notifies_linked_user(self):
        entry = TimeEntry.objects.create(owner=self.user, project=self.project)
        self.client.force_authenticate(self.user)

        with patch("tracker.telegram.notify_timer_stopped") as notify:
            response = self.client.post("/api/tracker/time-entries/stop/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        entry.refresh_from_db()
        self.assertIsNotNone(entry.ended_at)
        notify.assert_called_once()

    def test_reminders_are_sent_once_per_interval(self):
        entry = TimeEntry.objects.create(
            owner=self.user,
            project=self.project,
            started_at=timezone.now() - timedelta(hours=2),
        )

        with patch("tracker.telegram.send_telegram_message") as send:
            self.assertEqual(send_running_reminders(), 1)
            self.assertEqual(send_running_reminders(), 0)

        entry.refresh_from_db()
        self.assertIsNotNone(entry.last_reminder_at)
        send.assert_called_once()

    def test_reminders_skip_fresh_timer(self):
        TimeEntry.objects.create(owner=self.user, project=self.project)

        with patch("tracker.telegram.send_telegram_message") as send:
            self.assertEqual(send_running_reminders(), 0)

        send.assert_not_called()

    def test_callback_mute_disables_reminders(self):
        with patch("tracker.telegram.answer_callback_query") as answer, patch(
            "tracker.telegram.edit_telegram_message"
        ):
            self._webhook(self._callback_update("trk:mute"))

        self.account.refresh_from_db()
        self.assertFalse(self.account.tracker_reminders)
        self.assertIn("выключены", answer.call_args.args[1])

    def test_reminders_command_toggles(self):
        with patch("tracker.telegram.send_telegram_message") as send:
            self._webhook(self._message_update("/reminders off"))

        self.account.refresh_from_db()
        self.assertFalse(self.account.tracker_reminders)
        self.assertIn("выключены", send.call_args.args[1])

        with patch("tracker.telegram.send_telegram_message") as send:
            self._webhook(self._message_update("/reminders on"))

        self.account.refresh_from_db()
        self.assertTrue(self.account.tracker_reminders)
        self.assertIn("включены", send.call_args.args[1])

    def test_reminders_skip_when_opted_out(self):
        self.account.tracker_reminders = False
        self.account.save(update_fields=["tracker_reminders"])
        TimeEntry.objects.create(
            owner=self.user,
            project=self.project,
            started_at=timezone.now() - timedelta(hours=2),
        )

        with patch("tracker.telegram.send_telegram_message") as send:
            self.assertEqual(send_running_reminders(), 0)

        send.assert_not_called()

    def test_reminder_endpoint_requires_secret(self):
        response = self.client.get("/api/tracker/reminders/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        with patch("tracker.telegram.send_running_reminders", return_value=0) as run:
            response = self.client.get(
                "/api/tracker/reminders/",
                HTTP_X_TRACKER_REMINDER_SECRET=REMINDER_SECRET,
            )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["sent"], 0)
        run.assert_called_once()
