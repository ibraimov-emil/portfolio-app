import http from "node:http";
import { config } from "./config.js";
import { handleUpdate, sendPreview } from "./bot.js";
import { getPost } from "./strapi.js";

const MAX_BODY_BYTES = 1024 * 1024;

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json" });
  response.end(JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Request body is too large"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });

    request.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });

    request.on("error", reject);
  });
}

function secretMatches(provided, expected) {
  return Boolean(expected) && String(provided || "") === expected;
}

export function startServer() {
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url || "/", `http://${request.headers.host}`);

      if (request.method === "GET" && url.pathname === "/health") {
        sendJson(response, 200, { ok: true });
        return;
      }

      if (request.method === "POST" && url.pathname === "/webhooks/draft") {
        if (
          config.botWebhookSecret &&
          !secretMatches(request.headers["x-bot-secret"], config.botWebhookSecret)
        ) {
          sendJson(response, 401, { error: "Unauthorized" });
          return;
        }

        const body = await readJson(request);
        const rawPost = body.post?.data ?? body.post ?? body;
        const documentId = rawPost?.documentId;

        if (!documentId) {
          sendJson(response, 400, { error: "post.documentId is required" });
          return;
        }

        const chatId = body.chatId ?? config.defaultChatId;

        if (!chatId) {
          sendJson(response, 400, {
            error: "chatId is required (or set TELEGRAM_CHAT_ID)",
          });
          return;
        }

        const post =
          rawPost.title && rawPost.body
            ? rawPost
            : await getPost(documentId);

        const message = await sendPreview(chatId, post);

        sendJson(response, 200, {
          ok: true,
          documentId,
          messageId: message.message_id,
        });
        return;
      }

      if (request.method === "POST" && url.pathname === "/telegram/webhook") {
        if (
          config.telegramWebhookSecret &&
          !secretMatches(
            request.headers["x-telegram-bot-api-secret-token"],
            config.telegramWebhookSecret
          )
        ) {
          sendJson(response, 401, { error: "Unauthorized" });
          return;
        }

        const update = await readJson(request);
        await handleUpdate(update);
        sendJson(response, 200, { ok: true });
        return;
      }

      sendJson(response, 404, { error: "Not found" });
    } catch (error) {
      console.error("HTTP request failed:", error);
      sendJson(response, 500, { error: error.message });
    }
  });

  server.listen(config.port, () => {
    console.log(`Bot HTTP server listening on http://0.0.0.0:${config.port}`);
  });

  return server;
}
