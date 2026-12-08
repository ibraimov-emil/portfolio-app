import hmac
from datetime import timedelta

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.dateparse import parse_date
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Project, Task, TimeEntry
from .serializers import (
    ProjectSerializer,
    TaskSerializer,
    TimeEntrySerializer,
    TimeEntryStartSerializer,
)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(
            {
                "id": request.user.id,
                "username": request.user.username,
            }
        )


class OwnedQuerysetMixin:
    """Limit every queryset and new object to the authenticated user."""

    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return super().get_queryset().filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class ProjectViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = ProjectSerializer
    queryset = Project.objects.prefetch_related("tasks", "time_entries")
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["is_archived"]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at"]
    ordering = ["-created_at"]


class TaskViewSet(OwnedQuerysetMixin, viewsets.ModelViewSet):
    serializer_class = TaskSerializer
    queryset = Task.objects.select_related("project").prefetch_related("time_entries")
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["project", "is_done"]
    search_fields = ["name", "description"]
    ordering_fields = ["name", "created_at"]
    ordering = ["-created_at"]


class TimeEntryViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = TimeEntrySerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["project", "task"]
    ordering = ["-started_at"]

    def get_queryset(self):
        queryset = TimeEntry.objects.filter(owner=self.request.user).select_related(
            "project", "task"
        )
        date_from = parse_date(self.request.query_params.get("from", ""))
        date_to = parse_date(self.request.query_params.get("to", ""))
        if date_from:
            queryset = queryset.filter(started_at__date__gte=date_from)
        if date_to:
            queryset = queryset.filter(started_at__date__lte=date_to)
        return queryset

    @action(detail=False, methods=["get"])
    def active(self, request):
        entry = self.get_queryset().filter(ended_at__isnull=True).first()
        return Response(self.get_serializer(entry).data if entry else None)

    @action(detail=False, methods=["post"])
    def start(self, request):
        active_entry = self.get_queryset().filter(ended_at__isnull=True).first()
        if active_entry:
            return Response(
                {
                    "detail": "A timer is already running. Stop it before starting another.",
                    "active_entry": self.get_serializer(active_entry).data,
                },
                status=status.HTTP_409_CONFLICT,
            )

        serializer = TimeEntryStartSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            with transaction.atomic():
                entry = TimeEntry.objects.create(
                    owner=request.user,
                    project=data["project"],
                    task=data.get("task"),
                    note=data.get("note", ""),
                )
        except IntegrityError:
            active_entry = self.get_queryset().filter(ended_at__isnull=True).first()
            return Response(
                {
                    "detail": "A timer is already running. Stop it before starting another.",
                    "active_entry": (
                        self.get_serializer(active_entry).data if active_entry else None
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        from .telegram import notify_timer_started

        notify_timer_started(entry)

        return Response(
            self.get_serializer(entry).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["post"])
    def stop(self, request):
        entry = self.get_queryset().filter(ended_at__isnull=True).first()
        if not entry:
            return Response(
                {"detail": "There is no running timer."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        entry.ended_at = timezone.now()
        entry.save(update_fields=["ended_at"])

        from .telegram import notify_timer_stopped

        notify_timer_stopped(entry)

        return Response(self.get_serializer(entry).data)

    @action(detail=False, methods=["get"])
    def summary(self, request):
        entries = list(self.get_queryset())
        today = timezone.localdate()
        total_seconds = 0
        today_seconds = 0
        by_project = {}
        by_day = {}
        active_entry = None

        for entry in entries:
            seconds = entry.duration_seconds
            entry_date = timezone.localtime(entry.started_at).date()
            total_seconds += seconds
            if entry_date == today:
                today_seconds += seconds
            by_day[entry_date] = by_day.get(entry_date, 0) + seconds
            if entry.is_running and active_entry is None:
                active_entry = entry
            bucket = by_project.setdefault(
                entry.project_id,
                {
                    "id": entry.project_id,
                    "name": entry.project.name,
                    "color": entry.project.color,
                    "total_seconds": 0,
                },
            )
            bucket["total_seconds"] += seconds

        daily = [
            {
                "date": (today - timedelta(days=offset)).isoformat(),
                "seconds": by_day.get(today - timedelta(days=offset), 0),
            }
            for offset in range(6, -1, -1)
        ]

        return Response(
            {
                "total_seconds": total_seconds,
                "today_seconds": today_seconds,
                "by_project": sorted(
                    by_project.values(),
                    key=lambda item: item["total_seconds"],
                    reverse=True,
                ),
                "daily": daily,
                "active_entry": (
                    self.get_serializer(active_entry).data if active_entry else None
                ),
            }
        )


class TrackerRemindersView(APIView):
    """Hourly bot reminders for running timers.

    Protected with a shared secret so it can be called by Vercel Cron or any
    external scheduler. Set ``TRACKER_REMINDER_SECRET`` (or ``CRON_SECRET``).
    """

    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def _allowed(self, request) -> bool:
        expected = (
            getattr(settings, "TRACKER_REMINDER_SECRET", "")
            or getattr(settings, "CRON_SECRET", "")
        )
        if not expected:
            return bool(settings.DEBUG)

        provided = (
            request.headers.get("X-Tracker-Reminder-Secret")
            or request.query_params.get("secret")
            or ""
        )
        authorization = request.headers.get("Authorization", "")
        if not provided and authorization.startswith("Bearer "):
            provided = authorization[len("Bearer ") :]
        return hmac.compare_digest(provided, expected)

    def _run(self, request):
        if not self._allowed(request):
            return Response(
                {"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN
            )
        from .telegram import send_running_reminders

        sent = send_running_reminders()
        return Response({"ok": True, "sent": sent})

    def get(self, request):
        return self._run(request)

    def post(self, request):
        return self._run(request)
