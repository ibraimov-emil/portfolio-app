import { config } from "./config.js";

const API = `https://api.telegram.org/bot${config.telegramToken}`;

async function call(method, payload = {}, timeoutMs = 35_000) {
  let response;

  try {
    response = await fetch(`${API}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    const cause = error.cause;
    const detail = cause
      ? ` (${cause.code || cause.name || "cause"}${cause.message ? `: ${cause.message}` : ""})`
      : "";
    throw new Error(`Telegram ${method} network error: ${error.message}${detail}`);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.ok === false) {
    throw new Error(
      `Telegram ${method} failed: ${data.description || response.statusText}`
    );
  }

  return data.result;
}

export const telegram = {
  call,

  sendMessage(chatId, text, options = {}) {
    return call("sendMessage", {
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
      ...options,
    });
  },

  editMessageText(chatId, messageId, text, options = {}) {
    return call("editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text,
      disable_web_page_preview: true,
      ...options,
    });
  },

  answerCallbackQuery(callbackQueryId, options = {}) {
    return call("answerCallbackQuery", {
      callback_query_id: callbackQueryId,
      ...options,
    });
  },

  getUpdates(payload) {
    return call("getUpdates", payload, 45_000);
  },

  setWebhook(url, secretToken) {
    return call("setWebhook", {
      url,
      allowed_updates: ["message", "callback_query"],
      ...(secretToken ? { secret_token: secretToken } : {}),
    });
  },

  setChatMenuButton(menuButton) {
    return call("setChatMenuButton", { menu_button: menuButton });
  },

  deleteWebhook(dropPendingUpdates = false) {
    return call("deleteWebhook", {
      drop_pending_updates: dropPendingUpdates,
    });
  },
};
