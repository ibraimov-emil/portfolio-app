import axios from "axios";

let csrfToken: string | null = null;

const baseURL = `${(process.env.NEXT_PUBLIC_PYTHON_API_URL ?? "http://localhost:8000").replace(/\/$/, "")}/api/auth/`;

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
