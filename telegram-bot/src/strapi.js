import { config } from "./config.js";
import { slugify } from "./format.js";

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${config.strapiUrl}/api${path}`, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.strapiToken}`,
        ...(options.headers || {}),
      },
      body: options.body,
      signal: AbortSignal.timeout(25_000),
    });
  } catch (error) {
    throw new Error(`Strapi network error: ${error.message}`);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data?.error?.message ||
      data?.error?.details ||
      data?.error ||
      response.statusText;
    const error = new Error(`Strapi ${response.status}: ${JSON.stringify(message)}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

function postPath(documentId, suffix = "") {
  return `/posts/${encodeURIComponent(documentId)}${suffix}`;
}

export async function createDraft({
  title,
  slug,
  excerpt,
  body,
  source = "manual",
}) {
  const baseSlug =
    slugify(slug) || slugify(title) || `post-${Date.now().toString(36)}`;
  let lastError;

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const candidateSlug = attempt === 1 ? baseSlug : `${baseSlug}-${attempt}`;

    try {
      // Strapi 5 creates a published entry by default; force a draft version.
      return await request("/posts?status=draft", {
        method: "POST",
        body: JSON.stringify({
          data: {
            title,
            slug: candidateSlug,
            excerpt,
            body,
            status: "pending_review",
            source,
          },
        }),
      });
    } catch (error) {
      // Strapi rejects duplicate uid values with a 400. Retry with a suffix.
      if (error.status === 400 && /slug|uid|unique/i.test(error.message)) {
        lastError = error;
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}

export async function getPost(documentId) {
  const data = await request(
    postPath(documentId, "?status=draft&populate=cover")
  );
  return data.data;
}

export async function getPendingPosts() {
  const query =
    "status=draft" +
    "&filters[status][$eq]=pending_review" +
    "&populate=cover" +
    "&sort=updatedAt:desc" +
    "&pagination[pageSize]=10";
  const data = await request(`/posts?${query}`);
  return data.data ?? [];
}

async function updatePost(documentId, fields, status) {
  const suffix = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await request(postPath(documentId, suffix), {
    method: "PUT",
    body: JSON.stringify({ data: fields }),
  });
  return data.data;
}

export function publishPost(documentId) {
  // Top-level status=published makes Strapi publish the draft and set publishedAt.
  return updatePost(documentId, { status: "published" }, "published");
}

export function rejectPost(documentId) {
  // Keep it unpublished and mark the workflow state as rejected.
  return updatePost(documentId, { status: "rejected" }, "draft");
}

export function updateBody(documentId, body) {
  return updatePost(documentId, { body }, "draft");
}
