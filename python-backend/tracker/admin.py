from django.contrib import admin

from .models import Project, Task, TimeEntry


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("name", "owner", "is_archived", "created_at")
    list_filter = ("is_archived",)
    search_fields = ("name", "description", "owner__username")


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ("name", "project", "owner", "is_done", "created_at")
    list_filter = ("is_done", "project")
    search_fields = ("name", "description", "project__name")


@admin.register(TimeEntry)
class TimeEntryAdmin(admin.ModelAdmin):
    list_display = ("project", "task", "owner", "started_at", "ended_at")
    list_filter = ("project",)
    search_fields = ("project__name", "task__name", "note")
    date_hierarchy = "started_at"
