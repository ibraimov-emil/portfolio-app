import { NextRequest } from "next/server";

/**
 * Server-side proxy to the Django API.
 *
 * Telegram auth relies on session cookies. Calling the Django host directly
 * from the browser makes those cookies third-party, so Safari, Chrome and the
 * Telegram WebView drop them. Proxying through a same-origin route keeps the
 * cookies first-party.
 *
 * Django URLs require a trailing slash; the Next.js router strips trailing
 * slashes before this handler runs, so the slash is added back here. That also
 * prevents Django from answering with a redirect to its own absolute host,
 * which would put the browser back on a cross-site request.
 */

const FALLBACK_PROD_BACKEND = "https://portfolio-app-one-rouge.vercel.app";

const backendUrl = (
    [
        process.env.NEXT_PUBLIC_PYTHON_API_URL,
        process.env.PYTHON_API_URL,
    ]
        .map((value) => value?.trim())
        .find((value) => value && /^https?:\/\//.test(value)) ??
    (process.env.VERCEL ? FALLBACK_PROD_BACKEND : "http://localhost:8000")
).replace(/\/$/, "");

const REQUEST_HEADERS_TO_STRIP = new Set([
    "host",
    "connection",
    "content-length",
    "accept-encoding",
]);

const RESPONSE_HEADERS_TO_STRIP = new Set([
    "connection",
    "content-encoding",
    "content-length",
    "keep-alive",
    "transfer-encoding",
]);

export const dynamic = "force-dynamic";

async function proxy(
    request: NextRequest,
    context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
    const { path } = await context.params;
    const suffix = path.filter(Boolean).join("/");
    const target = `${backendUrl}/${suffix}/`;

    const headers = new Headers();
    request.headers.forEach((value, key) => {
        if (!REQUEST_HEADERS_TO_STRIP.has(key.toLowerCase())) {
            headers.set(key, value);
        }
    });

    const method = request.method;
    const hasBody = method !== "GET" && method !== "HEAD";
    const body = hasBody ? await request.arrayBuffer() : undefined;

    let upstream: Response;
    try {
        upstream = await fetch(`${target}${request.nextUrl.search}`, {
            method,
            headers,
            body,
            redirect: "manual",
            cache: "no-store",
        });
    } catch {
        return Response.json(
            { detail: "The Django API is unreachable." },
            { status: 502 },
        );
    }

    const responseHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
        const lower = key.toLowerCase();
        if (!RESPONSE_HEADERS_TO_STRIP.has(lower) && lower !== "set-cookie") {
            responseHeaders.set(key, value);
        }
    });

    const cookieHeaders = upstream.headers as Headers & {
        getSetCookie?: () => string[];
    };
    const setCookies =
        cookieHeaders.getSetCookie?.() ??
        (() => {
            const single = upstream.headers.get("set-cookie");
            return single ? [single] : [];
        })();

    for (const cookie of setCookies) {
        responseHeaders.append("set-cookie", cookie);
    }

    return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers: responseHeaders,
    });
}

export {
    proxy as DELETE,
    proxy as GET,
    proxy as HEAD,
    proxy as OPTIONS,
    proxy as PATCH,
    proxy as POST,
    proxy as PUT,
};
