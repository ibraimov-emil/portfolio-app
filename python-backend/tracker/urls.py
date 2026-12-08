from rest_framework.routers import DefaultRouter
from django.urls import path

from .views import (
    MeView,
    ProjectViewSet,
    TaskViewSet,
    TimeEntryViewSet,
    TrackerRemindersView,
)

router = DefaultRouter()
router.register(r"projects", ProjectViewSet, basename="tracker-project")
router.register(r"tasks", TaskViewSet, basename="tracker-task")
router.register(r"time-entries", TimeEntryViewSet, basename="tracker-time-entry")

urlpatterns = [
    path("me/", MeView.as_view(), name="tracker-me"),
    path(
        "reminders/",
        TrackerRemindersView.as_view(),
        name="tracker-reminders",
    ),
    *router.urls,
]
