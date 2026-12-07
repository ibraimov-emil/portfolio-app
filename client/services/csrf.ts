import axios from "axios";

import { getPythonApiBase } from "@/lib/python-api";

let csrfToken: string | null = null;

const baseURL = `${getPythonApiBase()}/api/auth/`;

export async function ensureCsrfToken(): Promise<string | null> {
    if (csrfToken) return csrfToken;

    try {
        const { data } = await axios.get<{ csrfToken: string }>(`${baseURL}csrf/`, {
            withCredentials: true,
        });
        csrfToken = data.csrfToken;
        return csrfToken;
    } catch {
        return null;
    }
}

export function clearCsrfToken(): void {
    csrfToken = null;
}
