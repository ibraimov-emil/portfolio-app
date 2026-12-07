import process from "node:process";
import { config } from "./config.js";
import { handleUpdate } from "./bot.js";
import { isPublicHttpUrl } from "./format.js";
import { startServer } from "./server.js";
import { telegram } from "./telegram.js";

let polling = true;
let offset = 0;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function startPolling() {
  console.log("Telegram long polling started");

  while (polling) {
    try {
      const updates = await telegram.getUpdates({
        offset,
        timeout: 30,
        allowed_updates: ["message", "callback_query"],
      });

      for (const update of updates) {
        offset = Math.max(offset, update.update_id + 1);
        handleUpdate(update).catch((error) => {
          console.error(`Update ${update.update_id} failed:`, error);
        });
      }
    } catch (error) {
      if (!polling) break;
      console.error("Telegram polling error:", error.message);
      await sleep(3000);
    }
  }
}

async function main() {
  if (config.allowAllAdmins) {
    console.warn(
      "TELEGRAM_ADMIN_IDS=* — ANY Telegram user can publish posts. Do not use this in production."
    );
  } else if (config.adminIds.size === 0) {
    console.warn(
      "TELEGRAM_ADMIN_IDS is empty — the bot will reject every user. Set your Telegram user ID."
    );
  }

  if (!config.botWebhookSecret) {
    console.warn(
      "TELEGRAM_BOT_WEBHOOK_SECRET is empty — /webhooks/draft is unprotected."
    );
  }

  if (config.telegramWebhookUrl && !config.telegramWebhookSecret) {
    console.warn(
      "TELEGRAM_WEBHOOK_SECRET is empty — spoofed Telegram updates are possible."
    );
  }

  if (config.clientUrl && !isPublicHttpUrl(config.clientUrl)) {
    console.warn(
      "CLIENT_URL is not a public HTTP(S) URL — 'Open on site' buttons are disabled."
    );
  }

  const server = startServer();

  if (config.webAppUrl && isPublicHttpUrl(config.webAppUrl)) {
    try {
      await telegram.setChatMenuButton({
        type: "web_app",
        text: "Открыть приложение",
        web_app: { url: config.webAppUrl },
      });
      console.log(`Telegram menu button configured: ${config.webAppUrl}`);
    } catch (error) {
      console.warn("Could not configure Telegram menu button:", error.message);
    }
  } else if (config.webAppUrl) {
    console.warn(
      "TELEGRAM_WEBAPP_URL is not a public HTTPS URL — Mini App buttons are disabled."
    );
  }

  const shutdown = (signal) => {
    console.log(`Received ${signal}, shutting down...`);
    polling = false;
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  if (config.telegramWebhookUrl) {
    await telegram.setWebhook(
      config.telegramWebhookUrl,
      config.telegramWebhookSecret
    );
    console.log(`Telegram webhook configured: ${config.telegramWebhookUrl}`);
  } else {
    await telegram.deleteWebhook(false).catch((error) => {
      console.warn("Could not delete Telegram webhook:", error.message);
    });
    void startPolling();
  }
}

main().catch((error) => {
  console.error("Bot failed to start:", error);
  process.exit(1);
});
