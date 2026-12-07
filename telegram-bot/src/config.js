import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const botRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(botRoot, ".env");

loadEnvFile(envPath);

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;

  for (const rawLine of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const separator = line.indexOf("=");
    if (separator === -1) continue;

    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    // Real environment variables win over .env values.
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing ${name}. Copy telegram-bot/.env.example to telegram-bot/.env and fill it in.`
    );
  }
  return value;
}

function withoutTrailingSlash(value) {
  return value ? value.replace(/\/+$/, "") : value;
}

function parseAdminIds(value) {
  const ids = (value || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

  return {
    ids: new Set(ids.filter((id) => id !== "*")),
    allowAll: ids.includes("*"),
  };
}

const admins = parseAdminIds(process.env.TELEGRAM_ADMIN_IDS);

export const config = {
  telegramToken: required("TELEGRAM_BOT_TOKEN"),
  adminIds: admins.ids,
  allowAllAdmins: admins.allowAll,
  defaultChatId: process.env.TELEGRAM_CHAT_ID?.trim() || "",
  strapiUrl: withoutTrailingSlash(process.env.STRAPI_URL || "http://localhost:1337"),
  strapiToken: required("STRAPI_API_TOKEN"),
  clientUrl: withoutTrailingSlash(process.env.CLIENT_URL || ""),
  webAppUrl: withoutTrailingSlash(process.env.TELEGRAM_WEBAPP_URL?.trim() || ""),
  port: Number(process.env.PORT || 8080),
  botWebhookSecret: process.env.TELEGRAM_BOT_WEBHOOK_SECRET?.trim() || "",
  generateWebhookUrl: withoutTrailingSlash(
    process.env.N8N_GENERATE_WEBHOOK_URL?.trim() || ""
  ),
  generateWebhookSecret:
    process.env.N8N_GENERATE_WEBHOOK_SECRET?.trim() || "",
  telegramWebhookUrl: process.env.TELEGRAM_WEBHOOK_URL?.trim() || "",
  telegramWebhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || "",
};
