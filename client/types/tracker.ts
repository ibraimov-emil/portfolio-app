export interface TrackerProject {
    id: number;
    name: string;
    description: string;
    color: string;
    is_archived: boolean;
    tasks_count: number;
    total_seconds: number;
    created_at: string;
    updated_at: string;
}

export interface TrackerTask {
    id: number;
    project: number;
    project_name: string;
    name: string;
    description: string;
    is_done: boolean;
    total_seconds: number;
    created_at: string;
    updated_at: string;
}

export interface TrackerTimeEntry {
    id: number;
    project: number;
    project_name: string;
    task: number | null;
    task_name: string | null;
    started_at: string;
    ended_at: string | null;
    duration_seconds: number;
    is_running: boolean;
    note: string;
    created_at: string;
}

export interface TrackerProjectTotal {
    id: number;
    name: string;
    color: string;
    total_seconds: number;
}

export interface TrackerDailyTotal {
    date: string;
    seconds: number;
}

export interface TrackerSummary {
    total_seconds: number;
    today_seconds: number;
    by_project: TrackerProjectTotal[];
    daily: TrackerDailyTotal[];
    active_entry: TrackerTimeEntry | null;
}

export interface TrackerMe {
    id: number;
    username: string;
}

export interface CreateProjectPayload {
    name: string;
    description?: string;
    color?: string;
}

export interface CreateTaskPayload {
    project: number;
    name: string;
    description?: string;
}

export interface UpdateProjectPayload {
    name?: string;
    description?: string;
    color?: string;
    is_archived?: boolean;
}
