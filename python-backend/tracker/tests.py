from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Project, Task, TimeEntry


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
            ended_at=self.task.created_at,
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
            ended_at=self.task.created_at,
        )
        response = self.client.delete(f"/api/tracker/tasks/{self.task.id}/")
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        entry.refresh_from_db()
        self.assertIsNone(entry.task)
        self.assertEqual(entry.project_id, self.project.id)
