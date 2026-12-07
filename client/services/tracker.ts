import axios from "axios";
import { COOKIE_NAMES, getCookie } from "@/lib/cookies";
import { ensureCsrfToken } from "@/services/csrf";
import type {
    CreateProjectPayload,
    CreateTaskPayload,
    TrackerMe,
    TrackerProject,
    TrackerSummary,
    TrackerTask,
    TrackerTimeEntry,
    UpdateProjectPayload,
} from "@/types/tracker";

const baseURL = `${(process.env.NEXT_PUBLIC_PYTHON_API_URL ?? "http://localhost:8000").replace(/\/$/, "")}/api/tracker/`;

export const trackerApi = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
    },
});

trackerApi.interceptors.request.use(async (config) => {
    const token = getCookie(COOKIE_NAMES.AUTH_TOKEN);
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    const method = (config.method ?? "get").toLowerCase();
    if (!token && ["post", "put", "patch", "delete"].includes(method)) {
        const csrfToken = await ensureCsrfToken();
        if (csrfToken) {
            config.headers["X-CSRFToken"] = csrfToken;
        }
    }

    return config;
});

trackerApi.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401 && typeof window !== "undefined") {
            const url = error.config?.url ?? "";
            if (!url.startsWith("me/")) {
                window.dispatchEvent(new CustomEvent("auth:unauthorized"));
            }
        }
        return Promise.reject(error);
    },
);

export const trackerService = {
    getMe: async (): Promise<TrackerMe> => {
        const { data } = await trackerApi.get<TrackerMe>("me/");
        return data;
    },

    listProjects: async (): Promise<TrackerProject[]> => {
        const { data } = await trackerApi.get<TrackerProject[]>("projects/");
        return data;
    },

    createProject: async (payload: CreateProjectPayload): Promise<TrackerProject> => {
        const { data } = await trackerApi.post<TrackerProject>("projects/", payload);
        return data;
    },

    updateProject: async (
        projectId: number,
        payload: UpdateProjectPayload,
    ): Promise<TrackerProject> => {
        const { data } = await trackerApi.patch<TrackerProject>(
            `projects/${projectId}/`,
            payload,
        );
        return data;
    },

    deleteProject: async (projectId: number): Promise<void> => {
        await trackerApi.delete(`projects/${projectId}/`);
    },

    listTasks: async (projectId: number): Promise<TrackerTask[]> => {
        const { data } = await trackerApi.get<TrackerTask[]>("tasks/", {
            params: { project: projectId },
        });
        return data;
    },

    createTask: async (payload: CreateTaskPayload): Promise<TrackerTask> => {
        const { data } = await trackerApi.post<TrackerTask>("tasks/", payload);
        return data;
    },

    updateTask: async (taskId: number, payload: Partial<TrackerTask>): Promise<TrackerTask> => {
        const { data } = await trackerApi.patch<TrackerTask>(`tasks/${taskId}/`, payload);
        return data;
    },

    deleteTask: async (taskId: number): Promise<void> => {
        await trackerApi.delete(`tasks/${taskId}/`);
    },

    getActiveEntry: async (): Promise<TrackerTimeEntry | null> => {
        const { data } = await trackerApi.get<TrackerTimeEntry | null>("time-entries/active/");
        return data;
    },

    listEntries: async (projectId?: number): Promise<TrackerTimeEntry[]> => {
        const { data } = await trackerApi.get<TrackerTimeEntry[]>("time-entries/", {
            params: projectId ? { project: projectId } : undefined,
        });
        return data;
    },

    startTimer: async (projectId: number, taskId?: number | null): Promise<TrackerTimeEntry> => {
        const { data } = await trackerApi.post<TrackerTimeEntry>("time-entries/start/", {
            project: projectId,
            task: taskId ?? null,
        });
        return data;
    },

    stopTimer: async (): Promise<TrackerTimeEntry> => {
        const { data } = await trackerApi.post<TrackerTimeEntry>("time-entries/stop/");
        return data;
    },

    getSummary: async (): Promise<TrackerSummary> => {
        const { data } = await trackerApi.get<TrackerSummary>("time-entries/summary/");
        return data;
    },
};
