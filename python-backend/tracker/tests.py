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
