import { config } from "./config.js";

export const MAIN_REPLY_KEYBOARD = {
  keyboard: [
    [{ text: "✍️ Написать пост" }],
    [{ text: "🤖 Сгенерировать" }],
    ...(config.webAppUrl && isPublicHttpUrl(config.webAppUrl)
      ? [[{ text: "📱 Открыть приложение", web_app: { url: config.webAppUrl } }]]
      : []),
    [{ text: "❌ Отменить" }],
  ],
  resize_keyboard: true,
  is_persistent: true,
  input_field_placeholder: "Команда или текст поста…",
};

const PRIVATE_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "[::1]",
  "host.docker.internal",
]);

const PRIVATE_HOST_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".lan",
  ".home",
  ".test",
  ".invalid",
  ".example",
];

export function isPublicHttpUrl(value) {
  if (!value) return false;

  let url;
  try {
    url = new URL(String(value));
  } catch {
    return false;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return false;

  // Trailing dots are valid in DNS but bypass simple name checks.
  const host = url.hostname.toLowerCase().replace(/\.$/, "");

  if (PRIVATE_HOSTNAMES.has(host)) return false;
  if (PRIVATE_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) return false;

  // Single-label hosts (e.g. http://backend:8080) are not reachable by Telegram.
  if (!host.includes(".") && !host.includes(":")) return false;

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);

    if (a === 0 || a === 10 || a === 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 198 && (b === 18 || b === 19)) return false;
  }

  // IPv6 loopback, unspecified, mapped IPv4, link-local and unique local addresses.
  if (host.includes(":")) {
    if (host === "[::1]" || host === "::1") return false;
    if (host === "[::]" || host === "::") return false;
    if (host.startsWith("[::ffff:") || host.startsWith("::ffff:")) return false;
    if (host.startsWith("[fe80:") || host.startsWith("fe80:")) return false;
    if (host.startsWith("[fc") || host.startsWith("fd")) return false;
    if (host.startsWith("fc") || host.startsWith("fd")) return false;
  }

  return true;
}

const TRANSLITERATION = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
  і: "i",
  ї: "yi",
  є: "ye",
  ґ: "g",
};

export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .split("")
    .map((char) => TRANSLITERATION[char] ?? char)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function truncate(value, maxLength) {
  const text = String(value ?? "").trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

export function mediaUrl(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return isPublicHttpUrl(url) ? url : null;
  const absolute = `${config.strapiUrl}${url.startsWith("/") ? url : `/${url}`}`;
  return isPublicHttpUrl(absolute) ? absolute : null;
}

export function buildPreview(post) {
  const title = escapeHtml(truncate(post.title || "(без заголовка)", 220));
  const slug = escapeHtml(post.slug || "");
  const excerpt = escapeHtml(truncate(post.excerpt || "", 500));
  const body = escapeHtml(truncate(post.body || "", 2600));
  const cover = mediaUrl(post.cover?.url);

  const lines = [
    "📝 <b>Пост на проверке</b>",
    "",
    `<b>${title}</b>`,
  ];

  if (slug) lines.push(`Slug: <code>${slug}</code>`);
  if (excerpt) lines.push("", excerpt);
  if (cover) lines.push("", `🖼 <a href="${escapeHtml(cover)}">Обложка</a>`);
  lines.push("", "<b>Текст</b>", `<pre>${body || "(пусто)"}</pre>`);

  const keyboard = [
    [
      { text: "✅ Опубликовать", callback_data: `publish:${post.documentId}` },
      { text: "✏️ Редактировать", callback_data: `edit:${post.documentId}` },
    ],
    [{ text: "🗑 Отклонить", callback_data: `reject:${post.documentId}` }],
  ];

  return {
    text: lines.join("\n"),
    replyMarkup: { inline_keyboard: keyboard },
  };
}

export function buildFinishedMessage(post, label, status, clientUrl) {
  const title = escapeHtml(truncate(post?.title || "", 220));
  const slug = escapeHtml(post?.slug || "");
  const lines = [label];

  if (title) lines.push("", `<b>${title}</b>`);
  if (slug) lines.push(`Slug: <code>${slug}</code>`);

  const candidateUrl =
    status === "published" && clientUrl && post?.slug
      ? `${clientUrl}/blog/${post.slug}`
      : "";
  // Telegram rejects localhost/private URLs in inline keyboards.
  const url = isPublicHttpUrl(candidateUrl) ? candidateUrl : "";

  const keyboard = [];
  if (status === "published" && post?.documentId) {
    keyboard.push([
      {
        text: "✅ Опубликовано",
        callback_data: `published:${post.documentId}`,
      },
    ]);
  } else if (status === "rejected" && post?.documentId) {
    keyboard.push([
      {
        text: "🗑 Отклонено",
        callback_data: `rejected:${post.documentId}`,
      },
    ]);
  }
  if (url) keyboard.push([{ text: "Открыть на сайте", url }]);

  return {
    text: lines.join("\n"),
    replyMarkup: { inline_keyboard: keyboard },
  };
}
