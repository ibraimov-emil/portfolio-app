"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import {
    CalendarDays,
    Check,
    CheckCircle2,
    Circle,
    Clock3,
    FolderKanban,
    Loader2,
    Pencil,
    Play,
    Plus,
    Square,
    Timer,
    Trash2,
    X,
} from "lucide-react";

import { Container } from "@/components/shared/container";
import { Title } from "@/components/shared/title";
import { getPythonApiBase } from "@/lib/python-api";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";
import { trackerService } from "@/services/tracker";
import type { TrackerProject, TrackerTask, TrackerTimeEntry } from "@/types/tracker";

const PROJECT_COLORS = ["#10b981", "#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444", "#ec4899"];

function formatDuration(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const rest = total % 60;

    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    }
    if (minutes > 0) {
        return `${minutes}m ${rest}s`;
    }
    return `${rest}s`;
}

function formatClock(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const rest = total % 60;
    return [hours, minutes, rest].map((part) => String(part).padStart(2, "0")).join(":");
}

function formatTime(value: string): string {
    return new Date(value).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatDay(value: string): string {
    return new Date(value).toLocaleDateString([], {
        day: "2-digit",
        month: "short",
    });
}

function formatWeekday(value: string): string {
    return new Date(`${value}T00:00:00`).toLocaleDateString([], {
        weekday: "short",
    });
}

function getErrorMessage(error: unknown, fallback: string): string {
    if (isAxiosError(error)) {
        const data = error.response?.data as any;
        if (typeof data?.detail === "string") {
            return data.detail;
        }
        if (data && typeof data === "object") {
            const first = Object.values(data)[0];
            if (Array.isArray(first) && first.length > 0) {
                return String(first[0]);
            }
            if (typeof first === "string") {
                return first;
            }
        }
    }
    return fallback;
}

function StatCard({
    label,
    value,
    icon,
    accent,
}: {
    label: string;
    value: string;
    icon: React.ReactNode;
    accent?: string;
}) {
    return (
        <Card>
            <CardContent className="flex items-center gap-4 p-5">
                <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground"
                    style={accent ? { backgroundColor: `${accent}1a`, color: accent } : undefined}
                >
                    {icon}
                </div>
                <div className="min-w-0">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
                    <p className="truncate text-xl font-semibold tabular-nums">{value}</p>
                </div>
            </CardContent>
        </Card>
    );
}

function RunningCard({
    entry,
    seconds,
    onStop,
    isStopping,
}: {
    entry: TrackerTimeEntry;
    seconds: number;
    onStop: () => void;
    isStopping: boolean;
}) {
    return (
        <Card className="border-primary/40 bg-primary/5">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                    <span className="relative flex h-3 w-3 shrink-0">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
                        <span className="relative inline-flex h-3 w-3 rounded-full bg-primary" />
                    </span>
                    <div className="min-w-0">
                        <p className="text-xs uppercase tracking-wider text-muted-foreground">
                            Timer running
                        </p>
                        <p className="truncate font-medium">
                            {entry.project_name}
                            {entry.task_name ? ` / ${entry.task_name}` : ""}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <span className="font-mono text-2xl font-semibold tabular-nums">
                        {formatClock(seconds)}
                    </span>
                    <Button onClick={onStop} disabled={isStopping} variant="destructive">
                        {isStopping ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Square className="h-4 w-4 fill-current" />
                        )}
                        Stop
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

export default function TrackerPage() {
    const { isAuthenticated, setLoginOpen } = useAuth();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
    const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
    const [showProjectForm, setShowProjectForm] = useState(false);
    const [newProjectName, setNewProjectName] = useState("");
    const [newProjectColor, setNewProjectColor] = useState(PROJECT_COLORS[0]);
    const [newTaskName, setNewTaskName] = useState("");
    const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
    const [editProjectName, setEditProjectName] = useState("");
    const [editProjectColor, setEditProjectColor] = useState(PROJECT_COLORS[0]);
    const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
    const [editTaskName, setEditTaskName] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<{
        type: "project" | "task";
        id: number;
        name: string;
    } | null>(null);
    const [now, setNow] = useState(() => Date.now());
    const previousActiveId = useRef<number | null>(null);
    const activeInitialized = useRef(false);

    const meQuery = useQuery({
        queryKey: ["tracker", "me"],
        queryFn: trackerService.getMe,
        retry: false,
    });
    const trackerReady = meQuery.isSuccess;

    const projectsQuery = useQuery({
        queryKey: ["tracker", "projects"],
        queryFn: trackerService.listProjects,
        enabled: trackerReady,
    });

    const activeQuery = useQuery({
        queryKey: ["tracker", "active"],
        queryFn: trackerService.getActiveEntry,
        enabled: trackerReady,
        // The timer can be started/stopped from @cv_emil_bot while the page
        // stays open in a Mini App, so poll instead of relying on focus events.
        refetchInterval: 15000,
        refetchIntervalInBackground: true,
    });

    const summaryQuery = useQuery({
        queryKey: ["tracker", "summary"],
        queryFn: trackerService.getSummary,
        enabled: trackerReady,
    });

    const entriesQuery = useQuery({
        queryKey: ["tracker", "entries"],
        queryFn: () => trackerService.listEntries(),
        enabled: trackerReady,
    });

    const tasksQuery = useQuery({
        queryKey: ["tracker", "tasks", selectedProjectId],
        queryFn: () => trackerService.listTasks(selectedProjectId as number),
        enabled:
            trackerReady &&
            selectedProjectId !== null &&
            (projectsQuery.data ?? []).some(
                (project) => project.id === selectedProjectId,
            ),
    });

    const projects = useMemo(() => projectsQuery.data ?? [], [projectsQuery.data]);
    const tasks = useMemo(() => tasksQuery.data ?? [], [tasksQuery.data]);
    const entries = useMemo(() => entriesQuery.data ?? [], [entriesQuery.data]);
    const activeEntry = activeQuery.data ?? null;

    const selectedProject = useMemo(
        () => projects.find((project) => project.id === selectedProjectId) ?? null,
        [projects, selectedProjectId],
    );

    useEffect(() => {
        if (!projects.length) {
            if (selectedProjectId !== null) {
                setSelectedProjectId(null);
            }
            return;
        }
        if (!selectedProjectId || !projects.some((project) => project.id === selectedProjectId)) {
            setSelectedProjectId(projects[0].id);
        }
    }, [projects, selectedProjectId]);

    useEffect(() => {
        setSelectedTaskId(null);
    }, [selectedProjectId]);

    useEffect(() => {
        if (!tasks.length) {
            if (selectedTaskId !== null) {
                setSelectedTaskId(null);
            }
            return;
        }
        if (!selectedTaskId || !tasks.some((task) => task.id === selectedTaskId)) {
            setSelectedTaskId((tasks.find((task) => !task.is_done) ?? tasks[0]).id);
        }
    }, [tasks, selectedTaskId]);

    useEffect(() => {
        if (!activeEntry?.is_running) {
            return;
        }
        setNow(Date.now());
        const interval = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(interval);
    }, [activeEntry?.id, activeEntry?.is_running]);

    useEffect(() => {
        if (isAuthenticated) {
            queryClient.invalidateQueries({ queryKey: ["tracker"] });
        }
    }, [isAuthenticated, queryClient]);

    // When the bot starts/stops the timer, refresh totals and the entry list.
    useEffect(() => {
        const currentId = activeEntry?.id ?? null;
        if (!activeInitialized.current) {
            activeInitialized.current = true;
            previousActiveId.current = currentId;
            return;
        }
        if (currentId === previousActiveId.current) {
            return;
        }
        previousActiveId.current = currentId;
        queryClient.invalidateQueries({ queryKey: ["tracker", "summary"] });
        queryClient.invalidateQueries({ queryKey: ["tracker", "entries"] });
    }, [activeEntry?.id, queryClient]);

    // Coming back from Telegram/browser background should show fresh state.
    useEffect(() => {
        const refresh = () => {
            if (document.visibilityState === "visible") {
                queryClient.invalidateQueries({ queryKey: ["tracker", "active"] });
            }
        };
        document.addEventListener("visibilitychange", refresh);
        return () => document.removeEventListener("visibilitychange", refresh);
    }, [queryClient]);

    const activeSeconds = activeEntry
        ? Math.max(0, Math.floor((now - new Date(activeEntry.started_at).getTime()) / 1000))
        : 0;

    const summary = summaryQuery.data;
    const summaryToday = summary?.today_seconds ?? 0;
    const liveExtra = activeEntry
        ? Math.max(0, activeSeconds - activeEntry.duration_seconds)
        : 0;
    const todaySeconds = summaryToday + liveExtra;
    const totalSeconds = (summary?.total_seconds ?? 0) + liveExtra;

    const daily = useMemo(() => {
        const days = summary?.daily ?? [];
        if (!days.length) {
            return [];
        }
        return days.map((day, index) => ({
            ...day,
            seconds: index === days.length - 1 ? day.seconds + liveExtra : day.seconds,
        }));
    }, [summary?.daily, liveExtra]);
    const maxDaily = Math.max(1, ...daily.map((day) => day.seconds));

    const invalidateTracker = () => {
        queryClient.invalidateQueries({ queryKey: ["tracker"] });
    };

    const showError = (title: string, error: unknown, fallback: string) => {
        toast({
            title,
            description: getErrorMessage(error, fallback),
            variant: "destructive",
        });
    };

    const createProjectMutation = useMutation({
        mutationFn: trackerService.createProject,
        onSuccess: (project) => {
            setNewProjectName("");
            setNewProjectColor(PROJECT_COLORS[0]);
            setShowProjectForm(false);
            setSelectedProjectId(project.id);
            queryClient.setQueryData<TrackerProject[]>(
                ["tracker", "projects"],
                (old) => (old ?? []).some((item) => item.id === project.id) ? old : [project, ...(old ?? [])],
            );
            invalidateTracker();
        },
        onError: (error) => showError("Could not create project", error, "Try a different name."),
    });

    const createTaskMutation = useMutation({
        mutationFn: trackerService.createTask,
        onSuccess: (task) => {
            setNewTaskName("");
            setSelectedTaskId(task.id);
            queryClient.setQueryData<TrackerTask[]>(
                ["tracker", "tasks", task.project],
                (old) => (old ?? []).some((item) => item.id === task.id) ? old : [...(old ?? []), task],
            );
            invalidateTracker();
        },
        onError: (error) => showError("Could not add task", error, "Try a different name."),
    });

    const toggleTaskMutation = useMutation({
        mutationFn: (task: TrackerTask) =>
            trackerService.updateTask(task.id, { is_done: !task.is_done }),
        onSuccess: invalidateTracker,
        onError: (error) => showError("Could not update task", error, "Please try again."),
    });

    const updateProjectMutation = useMutation({
        mutationFn: ({
            projectId,
            name,
            color,
        }: {
            projectId: number;
            name: string;
            color: string;
        }) => trackerService.updateProject(projectId, { name, color }),
        onSuccess: (project) => {
            setEditingProjectId(null);
            queryClient.setQueryData<TrackerProject[]>(
                ["tracker", "projects"],
                (old) => (old ?? []).map((item) => (item.id === project.id ? project : item)),
            );
            invalidateTracker();
        },
        onError: (error) =>
            showError("Could not update project", error, "Try a different name."),
    });

    const deleteProjectMutation = useMutation({
        mutationFn: trackerService.deleteProject,
        onSuccess: (_data, projectId) => {
            setEditingProjectId(null);
            queryClient.setQueryData<TrackerProject[]>(
                ["tracker", "projects"],
                (old) => (old ?? []).filter((item) => item.id !== projectId),
            );
            queryClient.removeQueries({ queryKey: ["tracker", "tasks", projectId] });
            if (selectedProjectId === projectId) {
                setSelectedProjectId(null);
                setSelectedTaskId(null);
            }
            queryClient.invalidateQueries({ queryKey: ["tracker", "projects"] });
            queryClient.invalidateQueries({ queryKey: ["tracker", "active"] });
            queryClient.invalidateQueries({ queryKey: ["tracker", "summary"] });
            queryClient.invalidateQueries({ queryKey: ["tracker", "entries"] });
            toast({ title: "Project deleted" });
        },
        onError: (error) => showError("Could not delete project", error, "Please try again."),
    });

    const renameTaskMutation = useMutation({
        mutationFn: ({ taskId, name }: { taskId: number; name: string }) =>
            trackerService.updateTask(taskId, { name }),
        onSuccess: (task) => {
            setEditingTaskId(null);
            queryClient.setQueryData<TrackerTask[]>(
                ["tracker", "tasks", task.project],
                (old) => (old ?? []).map((item) => (item.id === task.id ? task : item)),
            );
            invalidateTracker();
        },
        onError: (error) =>
            showError("Could not update task", error, "Try a different name."),
    });

    const deleteTaskMutation = useMutation({
        mutationFn: trackerService.deleteTask,
        onSuccess: (_data, taskId) => {
            setEditingTaskId(null);
            if (selectedTaskId === taskId) {
                setSelectedTaskId(null);
            }
            if (selectedProjectId !== null) {
                queryClient.setQueryData<TrackerTask[]>(
                    ["tracker", "tasks", selectedProjectId],
                    (old) => (old ?? []).filter((item) => item.id !== taskId),
                );
            }
            invalidateTracker();
            toast({ title: "Task deleted" });
        },
        onError: (error) => showError("Could not delete task", error, "Please try again."),
    });

    const startTimerMutation = useMutation({
        mutationFn: () =>
            trackerService.startTimer(selectedProjectId as number, selectedTaskId),
        onSuccess: invalidateTracker,
        onError: (error) =>
            showError("Could not start timer", error, "Stop the running timer first."),
    });

    const stopTimerMutation = useMutation({
        mutationFn: trackerService.stopTimer,
        onSuccess: (entry) => {
            setNow(Date.now());
            invalidateTracker();
            toast({
                title: "Timer stopped",
                description: `${entry.project_name}${entry.task_name ? ` / ${entry.task_name}` : ""} · ${formatDuration(entry.duration_seconds)}`,
            });
        },
        onError: (error) => showError("Could not stop timer", error, "Please try again."),
    });

    const handleCreateProject = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const name = newProjectName.trim();
        if (!name) {
            return;
        }
        createProjectMutation.mutate({ name, color: newProjectColor });
    };

    const handleCreateTask = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const name = newTaskName.trim();
        if (!name || !selectedProjectId) {
            return;
        }
        createTaskMutation.mutate({ project: selectedProjectId, name });
    };

    const startEditingProject = (project: TrackerProject) => {
        setEditingProjectId(project.id);
        setEditProjectName(project.name);
        setEditProjectColor(project.color);
        setEditingTaskId(null);
    };

    const handleUpdateProject = (event: FormEvent<HTMLFormElement>, projectId: number) => {
        event.preventDefault();
        const name = editProjectName.trim();
        if (!name) {
            return;
        }
        updateProjectMutation.mutate({ projectId, name, color: editProjectColor });
    };

    const startEditingTask = (task: TrackerTask) => {
        setEditingProjectId(null);
        setEditingTaskId(task.id);
        setEditTaskName(task.name);
    };

    const handleUpdateTask = (event: FormEvent<HTMLFormElement>, taskId: number) => {
        event.preventDefault();
        const name = editTaskName.trim();
        if (!name) {
            return;
        }
        renameTaskMutation.mutate({ taskId, name });
    };

    const handleConfirmDelete = () => {
        if (!deleteTarget) {
            return;
        }
        if (deleteTarget.type === "project") {
            deleteProjectMutation.mutate(deleteTarget.id);
        } else {
            deleteTaskMutation.mutate(deleteTarget.id);
        }
        setDeleteTarget(null);
    };

    if (meQuery.isLoading) {
        return (
            <div className="pb-28 pt-10">
                <Container className="max-w-6xl space-y-6">
                    <Skeleton className="h-10 w-56" />
                    <div className="grid gap-4 sm:grid-cols-3">
                        <Skeleton className="h-24" />
                        <Skeleton className="h-24" />
                        <Skeleton className="h-24" />
                    </div>
                    <Skeleton className="h-96" />
                </Container>
            </div>
        );
    }

    if (!trackerReady) {
        return (
            <div className="flex min-h-[70vh] items-center pb-28">
                <Container className="max-w-xl">
                    <Card>
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <Timer className="h-6 w-6" />
                            </div>
                            <CardTitle>Sign in to use the tracker</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-5 text-center">
                            <p className="text-muted-foreground">
                                The time tracker is private. Log in to create projects, add tasks,
                                and keep a single running timer.
                            </p>
                            <Button onClick={() => setLoginOpen(true)} size="lg">
                                Sign in
                            </Button>
                        </CardContent>
                    </Card>
                </Container>
            </div>
        );
    }

    return (
        <div className="pb-28 pt-10">
            <Container className="max-w-6xl space-y-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-2">
                        <p className="text-xs uppercase tracking-widest text-muted-foreground">
                            Tools
                        </p>
                        <Title text="Time tracker" size="2xl" className="font-bold" />
                        <p className="text-muted-foreground">
                            Projects and tasks with one running timer at a time.
                        </p>
                    </div>
                    <Button onClick={() => setShowProjectForm((value) => !value)}>
                        <Plus className="h-4 w-4" />
                        New project
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard
                        label="Today"
                        value={formatDuration(todaySeconds)}
                        icon={<Clock3 className="h-5 w-5" />}
                        accent="#10b981"
                    />
                    <StatCard
                        label="All time"
                        value={formatDuration(totalSeconds)}
                        icon={<Timer className="h-5 w-5" />}
                    />
                    <StatCard
                        label="Status"
                        value={activeEntry ? "Running" : "Idle"}
                        icon={
                            activeEntry ? (
                                <Play className="h-5 w-5 fill-current" />
                            ) : (
                                <Square className="h-5 w-5" />
                            )
                        }
                        accent={activeEntry ? "#10b981" : undefined}
                    />
                </div>

                {daily.length > 0 && (
                    <Card>
                        <CardHeader className="pb-4">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <CalendarDays className="h-4 w-4" />
                                Last 7 days
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex h-32 items-end gap-2">
                                {daily.map((day) => {
                                    const height = day.seconds
                                        ? Math.max(4, Math.round((day.seconds / maxDaily) * 100))
                                        : 0;
                                    return (
                                        <div
                                            key={day.date}
                                            className="flex min-w-0 flex-1 flex-col items-center gap-2"
                                            title={`${day.date}: ${formatDuration(day.seconds)}`}
                                        >
                                            <div className="flex h-24 w-full items-end overflow-hidden rounded-md bg-muted/60">
                                                <div
                                                    className="w-full rounded-md bg-primary/80"
                                                    style={{ height: `${height}%` }}
                                                />
                                            </div>
                                            <span className="text-[11px] text-muted-foreground">
                                                {formatWeekday(day.date)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {showProjectForm && (
                    <Card>
                        <CardContent className="pt-6">
                            <form onSubmit={handleCreateProject} className="space-y-4">
                                <div className="space-y-2">
                                    <label htmlFor="project-name" className="text-sm font-medium">
                                        Project name
                                    </label>
                                    <Input
                                        id="project-name"
                                        value={newProjectName}
                                        onChange={(event) => setNewProjectName(event.target.value)}
                                        placeholder="e.g. Personal site"
                                        autoFocus
                                        maxLength={200}
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm text-muted-foreground">Color</span>
                                    {PROJECT_COLORS.map((color) => (
                                        <button
                                            key={color}
                                            type="button"
                                            aria-label={`Use color ${color}`}
                                            aria-pressed={newProjectColor === color}
                                            onClick={() => setNewProjectColor(color)}
                                            className={cn(
                                                "h-7 w-7 rounded-full border-2 transition",
                                                newProjectColor === color
                                                    ? "border-foreground scale-110"
                                                    : "border-transparent",
                                            )}
                                            style={{ backgroundColor: color }}
                                        />
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <Button
                                        type="submit"
                                        disabled={!newProjectName.trim() || createProjectMutation.isPending}
                                    >
                                        {createProjectMutation.isPending && (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        )}
                                        Create project
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => setShowProjectForm(false)}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {activeEntry && (
                    <RunningCard
                        entry={activeEntry}
                        seconds={activeSeconds}
                        onStop={() => stopTimerMutation.mutate()}
                        isStopping={stopTimerMutation.isPending}
                    />
                )}

                {projectsQuery.isError ? (
                    <Card>
                        <CardContent className="space-y-3 p-6 text-center">
                            <p className="font-medium">Could not load the tracker</p>
                            <p className="text-sm text-muted-foreground">
                                Check that the Django API is running on{" "}
                                <code className="rounded bg-muted px-1">
                                    {getPythonApiBase()}
                                </code>
                                .
                            </p>
                            <Button variant="outline" onClick={() => projectsQuery.refetch()}>
                                Retry
                            </Button>
                        </CardContent>
                    </Card>
                ) : projects.length === 0 && !projectsQuery.isLoading ? (
                    <Card>
                        <CardContent className="space-y-4 p-8 text-center">
                            <FolderKanban className="mx-auto h-10 w-10 text-muted-foreground" />
                            <div>
                                <p className="font-medium">No projects yet</p>
                                <p className="text-sm text-muted-foreground">
                                    Create your first project, add a task, and start the timer.
                                </p>
                            </div>
                            <Button onClick={() => setShowProjectForm(true)}>
                                <Plus className="h-4 w-4" />
                                New project
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <FolderKanban className="h-4 w-4" />
                                    Projects
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {projectsQuery.isLoading ? (
                                    <div className="space-y-2">
                                        <Skeleton className="h-14" />
                                        <Skeleton className="h-14" />
                                    </div>
                                ) : (
                                    projects.map((project) =>
                                        editingProjectId === project.id ? (
                                            <form
                                                key={project.id}
                                                onSubmit={(event) =>
                                                    handleUpdateProject(event, project.id)
                                                }
                                                className="space-y-3 rounded-xl border border-primary bg-primary/5 p-3"
                                            >
                                                <Input
                                                    value={editProjectName}
                                                    onChange={(event) =>
                                                        setEditProjectName(event.target.value)
                                                    }
                                                    aria-label={`Project name for ${project.name}`}
                                                    autoFocus
                                                    maxLength={200}
                                                />
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {PROJECT_COLORS.map((color) => (
                                                        <button
                                                            key={color}
                                                            type="button"
                                                            aria-label={`Use color ${color}`}
                                                            aria-pressed={
                                                                editProjectColor === color
                                                            }
                                                            onClick={() =>
                                                                setEditProjectColor(color)
                                                            }
                                                            className={cn(
                                                                "h-6 w-6 rounded-full border-2 transition",
                                                                editProjectColor === color
                                                                    ? "border-foreground scale-110"
                                                                    : "border-transparent",
                                                            )}
                                                            style={{ backgroundColor: color }}
                                                        />
                                                    ))}
                                                </div>
                                                <div className="flex gap-2">
                                                    <Button
                                                        type="submit"
                                                        size="sm"
                                                        disabled={
                                                            !editProjectName.trim() ||
                                                            updateProjectMutation.isPending
                                                        }
                                                    >
                                                        {updateProjectMutation.isPending && (
                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                        )}
                                                        Save
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() =>
                                                            setEditingProjectId(null)
                                                        }
                                                    >
                                                        Cancel
                                                    </Button>
                                                </div>
                                            </form>
                                        ) : (
                                            <div
                                                key={project.id}
                                                className={cn(
                                                    "flex items-center gap-2 rounded-xl border p-3 transition",
                                                    selectedProjectId === project.id
                                                        ? "border-primary bg-primary/5"
                                                        : "border-border",
                                                )}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedProjectId(project.id);
                                                        setEditingTaskId(null);
                                                    }}
                                                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                                >
                                                    <span
                                                        className="h-8 w-1.5 shrink-0 rounded-full"
                                                        style={{ backgroundColor: project.color }}
                                                    />
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate font-medium">
                                                            {project.name}
                                                        </span>
                                                        <span className="block text-xs text-muted-foreground">
                                                            {project.tasks_count} task
                                                            {project.tasks_count === 1
                                                                ? ""
                                                                : "s"}{" "}
                                                            ·{" "}
                                                            {formatDuration(
                                                                project.total_seconds,
                                                            )}
                                                        </span>
                                                    </span>
                                                </button>
                                                <div className="flex shrink-0 items-center">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        aria-label={`Edit project ${project.name}`}
                                                        onClick={() =>
                                                            startEditingProject(project)
                                                        }
                                                    >
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                                        aria-label={`Delete project ${project.name}`}
                                                        onClick={() =>
                                                            setDeleteTarget({
                                                                type: "project",
                                                                id: project.id,
                                                                name: project.name,
                                                            })
                                                        }
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ),
                                    )
                                )}
                            </CardContent>
                        </Card>

                        <div className="space-y-6">
                            <Card>
                                <CardHeader className="pb-4">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Play className="h-4 w-4" />
                                        {selectedProject ? selectedProject.name : "Select a project"}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {!selectedProject ? (
                                        <p className="text-sm text-muted-foreground">
                                            Choose a project on the left.
                                        </p>
                                    ) : (
                                        <>
                                            <div className="space-y-2">
                                                <p className="text-sm font-medium">Tasks</p>
                                                {tasksQuery.isLoading ? (
                                                    <Skeleton className="h-12" />
                                                ) : tasks.length === 0 ? (
                                                    <p className="text-sm text-muted-foreground">
                                                        No tasks yet. Add one below.
                                                    </p>
                                                ) : (
                                                    <div className="space-y-2">
                                                        {tasks.map((task) =>
                                                            editingTaskId === task.id ? (
                                                                <form
                                                                    key={task.id}
                                                                    onSubmit={(event) =>
                                                                        handleUpdateTask(
                                                                            event,
                                                                            task.id,
                                                                        )
                                                                    }
                                                                    className="flex items-center gap-2 rounded-xl border border-primary bg-primary/5 p-3"
                                                                >
                                                                    <Input
                                                                        value={editTaskName}
                                                                        onChange={(event) =>
                                                                            setEditTaskName(
                                                                                event.target.value,
                                                                            )
                                                                        }
                                                                        aria-label={`Task name for ${task.name}`}
                                                                        autoFocus
                                                                        maxLength={200}
                                                                        className="h-9"
                                                                    />
                                                                    <Button
                                                                        type="submit"
                                                                        size="icon"
                                                                        className="h-9 w-9 shrink-0"
                                                                        aria-label="Save task name"
                                                                        disabled={
                                                                            !editTaskName.trim() ||
                                                                            renameTaskMutation.isPending
                                                                        }
                                                                    >
                                                                        {renameTaskMutation.isPending ? (
                                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                                        ) : (
                                                                            <Check className="h-4 w-4" />
                                                                        )}
                                                                    </Button>
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="h-9 w-9 shrink-0"
                                                                        aria-label="Cancel editing task"
                                                                        onClick={() =>
                                                                            setEditingTaskId(null)
                                                                        }
                                                                    >
                                                                        <X className="h-4 w-4" />
                                                                    </Button>
                                                                </form>
                                                            ) : (
                                                                <div
                                                                    key={task.id}
                                                                    className={cn(
                                                                        "flex items-center gap-3 rounded-xl border p-3 transition",
                                                                        selectedTaskId === task.id
                                                                            ? "border-primary bg-primary/5"
                                                                            : "border-border",
                                                                        task.is_done && "opacity-60",
                                                                    )}
                                                                >
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            setSelectedTaskId(task.id)
                                                                        }
                                                                        className="min-w-0 flex-1 text-left"
                                                                    >
                                                                        <span
                                                                            className={cn(
                                                                                "block truncate font-medium",
                                                                                task.is_done &&
                                                                                    "line-through",
                                                                            )}
                                                                        >
                                                                            {task.name}
                                                                        </span>
                                                                        <span className="block text-xs text-muted-foreground">
                                                                            {formatDuration(
                                                                                task.total_seconds,
                                                                            )}
                                                                        </span>
                                                                    </button>
                                                                    <div className="flex shrink-0 items-center">
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="h-9 w-9"
                                                                            aria-label={
                                                                                task.is_done
                                                                                    ? "Mark task as active"
                                                                                    : "Mark task as done"
                                                                            }
                                                                            onClick={() =>
                                                                                toggleTaskMutation.mutate(
                                                                                    task,
                                                                                )
                                                                            }
                                                                        >
                                                                            {task.is_done ? (
                                                                                <CheckCircle2 className="h-5 w-5 text-primary" />
                                                                            ) : (
                                                                                <Circle className="h-5 w-5 text-muted-foreground" />
                                                                            )}
                                                                        </Button>
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="h-9 w-9"
                                                                            aria-label={`Edit task ${task.name}`}
                                                                            onClick={() =>
                                                                                startEditingTask(task)
                                                                            }
                                                                        >
                                                                            <Pencil className="h-4 w-4" />
                                                                        </Button>
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="h-9 w-9 text-muted-foreground hover:text-destructive"
                                                                            aria-label={`Delete task ${task.name}`}
                                                                            onClick={() =>
                                                                                setDeleteTarget(
                                                                                    {
                                                                                        type: "task",
                                                                                        id: task.id,
                                                                                        name: task.name,
                                                                                    },
                                                                                )
                                                                            }
                                                                        >
                                                                            <Trash2 className="h-4 w-4" />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            ),
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <form onSubmit={handleCreateTask} className="flex gap-2">
                                                <Input
                                                    value={newTaskName}
                                                    onChange={(event) =>
                                                        setNewTaskName(event.target.value)
                                                    }
                                                    placeholder="Add a task..."
                                                    maxLength={200}
                                                />
                                                <Button
                                                    type="submit"
                                                    variant="outline"
                                                    disabled={
                                                        !newTaskName.trim() ||
                                                        createTaskMutation.isPending
                                                    }
                                                >
                                                    {createTaskMutation.isPending ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Plus className="h-4 w-4" />
                                                    )}
                                                    Add
                                                </Button>
                                            </form>

                                            <Separator />

                                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                                <p className="text-sm text-muted-foreground">
                                                    {activeEntry
                                                        ? "Stop the running timer to start another."
                                                        : selectedTaskId
                                                          ? "Ready to track time for the selected task."
                                                          : "Select a task to start."}
                                                </p>
                                                <Button
                                                    size="lg"
                                                    disabled={
                                                        !selectedTaskId ||
                                                        !!activeEntry ||
                                                        startTimerMutation.isPending
                                                    }
                                                    onClick={() => startTimerMutation.mutate()}
                                                >
                                                    {startTimerMutation.isPending ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Play className="h-4 w-4 fill-current" />
                                                    )}
                                                    Start timer
                                                </Button>
                                            </div>
                                        </>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="pb-3">
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <Clock3 className="h-4 w-4" />
                                        Recent entries
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {entriesQuery.isLoading ? (
                                        <div className="space-y-2">
                                            <Skeleton className="h-12" />
                                            <Skeleton className="h-12" />
                                        </div>
                                    ) : entries.length === 0 ? (
                                        <p className="text-sm text-muted-foreground">
                                            No time tracked yet.
                                        </p>
                                    ) : (
                                        <div className="divide-y">
                                            {entries.slice(0, 8).map((entry) => (
                                                <div
                                                    key={entry.id}
                                                    className="flex items-center justify-between gap-4 py-3"
                                                >
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium">
                                                            {entry.project_name}
                                                            {entry.task_name
                                                                ? ` / ${entry.task_name}`
                                                                : ""}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {formatDay(entry.started_at)} ·{" "}
                                                            {formatTime(entry.started_at)}
                                                            {entry.ended_at
                                                                ? ` – ${formatTime(entry.ended_at)}`
                                                                : ""}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {entry.is_running && (
                                                            <Badge variant="secondary">
                                                                Running
                                                            </Badge>
                                                        )}
                                                        <span className="whitespace-nowrap font-mono text-sm tabular-nums">
                                                            {formatDuration(
                                                                entry.is_running
                                                                    ? activeSeconds
                                                                    : entry.duration_seconds,
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}
            </Container>

            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDeleteTarget(null);
                    }
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete {deleteTarget?.type === "project" ? "project" : "task"}?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {deleteTarget?.type === "project"
                                ? `“${deleteTarget.name}” and all its tasks and tracked time will be permanently deleted.`
                                : `“${deleteTarget?.name}” will be deleted. Its tracked time stays in the history.`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className={buttonVariants({ variant: "destructive" })}
                            onClick={handleConfirmDelete}
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
