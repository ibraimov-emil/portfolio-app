from rest_framework import serializers

from .models import Project, Task, TimeEntry


class ProjectSerializer(serializers.ModelSerializer):
    tasks_count = serializers.SerializerMethodField()
    total_seconds = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id",
            "name",
            "description",
            "color",
            "is_archived",
            "tasks_count",
            "total_seconds",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_tasks_count(self, obj):
        return obj.tasks.count()

    def get_total_seconds(self, obj):
        return sum(entry.duration_seconds for entry in obj.time_entries.all())

    def validate_name(self, value):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return value
        queryset = Project.objects.filter(owner=request.user, name__iexact=value)
        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)
        if queryset.exists():
            raise serializers.ValidationError("A project with this name already exists.")
        return value


class TaskSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    total_seconds = serializers.SerializerMethodField()

    class Meta:
        model = Task
        fields = [
            "id",
            "project",
            "project_name",
            "name",
            "description",
            "is_done",
            "total_seconds",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_total_seconds(self, obj):
        return sum(entry.duration_seconds for entry in obj.time_entries.all())

    def validate_project(self, project):
        request = self.context.get("request")
        if request and project.owner_id != request.user.id:
            raise serializers.ValidationError("Project not found.")
        return project

    def validate(self, attrs):
        project = attrs.get("project") or getattr(self.instance, "project", None)
        name = attrs.get("name") or getattr(self.instance, "name", None)
        if project and name:
            queryset = Task.objects.filter(project=project, name__iexact=name)
            if self.instance:
                queryset = queryset.exclude(pk=self.instance.pk)
            if queryset.exists():
                raise serializers.ValidationError(
                    {"name": "A task with this name already exists in this project."}
                )
        return attrs


class TimeEntrySerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    task_name = serializers.CharField(source="task.name", read_only=True, default=None)
    duration_seconds = serializers.IntegerField(read_only=True)
    is_running = serializers.BooleanField(read_only=True)

    class Meta:
        model = TimeEntry
        fields = [
            "id",
            "project",
            "project_name",
            "task",
            "task_name",
            "started_at",
            "ended_at",
            "duration_seconds",
            "is_running",
            "note",
            "created_at",
        ]
        read_only_fields = fields


class TimeEntryStartSerializer(serializers.Serializer):
    project = serializers.PrimaryKeyRelatedField(queryset=Project.objects.all())
    task = serializers.PrimaryKeyRelatedField(
        queryset=Task.objects.all(),
        required=False,
        allow_null=True,
    )
    note = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_project(self, project):
        request = self.context.get("request")
        if request and project.owner_id != request.user.id:
            raise serializers.ValidationError("Project not found.")
        return project

    def validate(self, attrs):
        request = self.context.get("request")
        task = attrs.get("task")
        project = attrs["project"]
        if task is not None:
            if request and task.owner_id != request.user.id:
                raise serializers.ValidationError({"task": "Task not found."})
            if task.project_id != project.id:
                raise serializers.ValidationError(
                    {"task": "Task does not belong to the selected project."}
                )
        return attrs
