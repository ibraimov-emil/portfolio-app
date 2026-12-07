const FALLBACK_BASE = "http://localhost:8000";

const configuredBase = (
    process.env.NEXT_PUBLIC_PYTHON_API_URL ?? FALLBACK_BASE
).replace(/\/$/, "");

function isLocalHost(hostname: string): boolean {
    return (
        hostname === "localhost" ||
        hostname === "127.0.0.1" ||
        hostname === "::1" ||
        hostname.endsWith(".local")
    );
}

/**
 * Base URL for the Django API.
 *
 * In production the browser talks to a same-origin Next.js rewrite
 * (`/python-api/...`) instead of the Django host directly. Session cookies
 * created by Telegram auth are therefore first-party and survive the
 * cross-site cookie restrictions of Telegram webviews, Safari and Chrome.
 */
export function getPythonApiBase(): string {
    if (typeof window !== "undefined" && !isLocalHost(window.location.hostname)) {
        return "/python-api";
    }
    return configuredBase;
}
