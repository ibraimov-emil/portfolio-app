import { config } from "./config.js";
import {
  buildFinishedMessage,
  buildPreview,
  escapeHtml,
  MAIN_REPLY_KEYBOARD,
  truncate,
} from "./format.js";
import {
  createDraft,
  getPendingPosts,
  publishPost,
  rejectPost,
  updateBody,
} from "./strapi.js";
import { telegram } from "./telegram.js";

const editStates = new Map();
const draftStates = new Map();

function isAdmin(userId) {
  // Fail closed: an empty allowlist means nobody can use the bot.
  // Use TELEGRAM_ADMIN_IDS=* only for local experiments.
  if (config.allowAllAdmins) return true;
  return config.adminIds.has(String(userId));
}

function commandOf(text) {
  const match = String(text || "").match(/^\/([a-zA-Z0-9_]+)(?:@\w+)?(?:\s|$)/);
  return match ? match[1].toLowerCase() : null;
}

async function safeSend(chatId, text, options = {}) {
  try {
    await telegram.sendMessage(chatId, text, {
      parse_mode: "HTML",
      ...options,
    });
  } catch (error) {
    console.error("Could not send Telegram message:", error.message);
  }
}

async function sendMainKeyboard(chatId, text) {
  await safeSend(chatId, text, { reply_markup: MAIN_REPLY_KEYBOARD });
}

export async function sendPreview(chatId, post) {
  if (!post?.documentId) {
    throw new Error("Post has no documentId; cannot build a preview.");
  }

  const { text, replyMarkup } = buildPreview(post);
  return telegram.sendMessage(chatId, text, {
    parse_mode: "HTML",
    reply_markup: replyMarkup,
  });
}

export async function handleUpdate(update) {
  if (update.callback_query) {
    await handleCallback(update.callback_query);
    return;
  }

  if (update.message) {
    await handleMessage(update.message);
  }
}

async function handleMessage(message) {
  const chatId = message.chat?.id;
  const userId = message.from?.id;
  const text = (message.text || "").trim();

  if (!chatId) return;

  if (!isAdmin(userId)) {
    await safeSend(chatId, "⛔ Этот бот доступен только администратору.");
    return;
  }

  const command = commandOf(text);

  // Any explicit command takes precedence over an unfinished "write post" wizard.
  if (["start", "help", "pending", "draft", "generate"].includes(command)) {
    draftStates.delete(String(userId));
  }

  if (command === "start" || command === "help") {
    await sendMainKeyboard(
      chatId,
      [
        "<b>Blog approval bot</b>",
        "",
        "Кнопки внизу: <b>✍️ Написать пост</b>, <b>🤖 Сгенерировать</b>, <b>❌ Отменить</b>.",
        "",
        "<b>/draft Заголовок</b>",
        "Текст поста в Markdown — создать черновик и отправить на проверку.",
        "",
        "<b>/generate</b> — сгенерировать пост через AI",
        "<b>/pending</b> — показать посты на проверке",
        "<b>/cancel</b> — отменить ввод",
        "",
        "Под превью: ✅ опубликовать, ✏️ редактировать, 🗑 отклонить.",
        "При редактировании можно нажать «❌ Отменить редактирование».",
      ].join("\n")
    );
    return;
  }

  if (command === "cancel" || text === "❌ Отменить") {
    editStates.delete(String(userId));
    draftStates.delete(String(userId));
    await sendMainKeyboard(chatId, "Ввод отменён.");
    return;
  }

  if (command === "pending") {
    try {
      const posts = await getPendingPosts();

      if (posts.length === 0) {
        await safeSend(chatId, "Постов на проверке нет.");
        return;
      }

      await safeSend(chatId, `На проверке: <b>${posts.length}</b>`);
      for (const post of posts.slice(0, 5)) {
        await sendPreview(chatId, post);
      }
    } catch (error) {
      await safeSend(chatId, `❌ Не удалось загрузить посты: ${escapeHtml(error.message)}`);
    }
    return;
  }

  if (command === "draft") {
    await createDraftFromCommand(chatId, text);
    return;
  }

  if (command === "generate") {
    editStates.delete(String(userId));
    draftStates.delete(String(userId));
    await triggerGeneration(chatId);
    return;
  }

  if (text === "✍️ Написать пост") {
    editStates.delete(String(userId));
    draftStates.set(String(userId), { step: "title" });
    await safeSend(
      chatId,
      "✍️ <b>Новый пост</b>\n\nПришлите заголовок одним сообщением.\n/cancel — отменить."
    );
    return;
  }

  if (text === "🤖 Сгенерировать") {
    editStates.delete(String(userId));
    draftStates.delete(String(userId));
    await triggerGeneration(chatId);
    return;
  }

  const draftState = draftStates.get(String(userId));
  if (draftState) {
    await handleDraftWizard(chatId, userId, draftState, text);
    return;
  }

  // Reply to the "send new text" prompt works even after a bot restart.
  const replyMarker = message.reply_to_message?.text?.match(/Post ID:\s*([A-Za-z0-9_-]+)/);
  if (replyMarker) {
    await handleEditBody(chatId, replyMarker[1], text);
    return;
  }

  const editState = editStates.get(String(userId));
  if (editState) {
    editStates.delete(String(userId));
    await handleEditBody(chatId, editState.documentId, text);
    return;
  }

  await safeSend(chatId, "Не понял команду. /help — список команд.");
}

async function createDraftFromCommand(chatId, text) {
  const payload = text.replace(/^\/draft(?:@\w+)?\s*/i, "");
  const newline = payload.indexOf("\n");

  if (newline === -1) {
    await safeSend(
      chatId,
      "Формат:\n<pre>/draft Заголовок поста\nТекст поста в Markdown…</pre>"
    );
    return;
  }

  const title = payload.slice(0, newline).trim();
  const body = payload.slice(newline + 1).trim();

  if (!title || !body) {
    await safeSend(chatId, "Нужны и заголовок, и текст поста.");
    return;
  }

  try {
    const response = await createDraft({
      title,
      body,
      excerpt: body.replace(/\s+/g, " ").slice(0, 180),
      source: "manual",
    });

    await sendPreview(chatId, response.data);
  } catch (error) {
    await safeSend(chatId, `❌ Не удалось создать пост: ${escapeHtml(error.message)}`);
  }
}

async function handleDraftWizard(chatId, userId, state, text) {
  const key = String(userId);

  if (state.step === "title") {
    const title = text.trim();
    if (!title) {
      await safeSend(chatId, "Заголовок пустой. Пришлите заголовок одним сообщением.");
      return;
    }

    draftStates.set(key, { step: "body", title });
    await safeSend(
      chatId,
      [
        `Заголовок: <b>${escapeHtml(title)}</b>`,
        "",
        "Теперь пришлите текст поста в Markdown.",
        "/cancel — отменить.",
      ].join("\n")
    );
    return;
  }

  if (state.step === "body") {
    const body = text.trim();
    if (!body) {
      await safeSend(chatId, "Текст пустой. Пришлите текст поста.");
      return;
    }

    draftStates.delete(key);

    try {
      const response = await createDraft({
        title: state.title,
        body,
        excerpt: body.replace(/\s+/g, " ").slice(0, 180),
        source: "manual",
      });

      await safeSend(chatId, "✅ Черновик создан. Отправляю превью…", {
        reply_markup: MAIN_REPLY_KEYBOARD,
      });
      await sendPreview(chatId, response.data);
    } catch (error) {
      await safeSend(chatId, `❌ Не удалось создать пост: ${escapeHtml(error.message)}`);
    }
  }
}

async function triggerGeneration(chatId) {
  if (!config.generateWebhookUrl) {
    await safeSend(
      chatId,
      [
        "⚙️ Генерация не настроена.",
        "",
        "Добавьте в <code>telegram-bot/.env</code>:",
        "<pre>N8N_GENERATE_WEBHOOK_URL=http://localhost:5678/webhook/blog-generate\nN8N_GENERATE_WEBHOOK_SECRET=...</pre>",
      ].join("\n")
    );
    return;
  }

  await safeSend(chatId, "🤖 Генерирую пост… Это может занять до минуты.");

  let response;
  try {
    response = await fetch(config.generateWebhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.generateWebhookSecret
          ? { "x-generate-secret": config.generateWebhookSecret }
          : {}),
      },
      body: JSON.stringify({ chatId: String(chatId), source: "telegram" }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    await safeSend(chatId, `❌ Не удалось связаться с n8n: ${escapeHtml(error.message)}`);
    return;
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    await safeSend(
      chatId,
      `❌ n8n вернул ${response.status}${detail ? `: ${escapeHtml(truncate(detail, 300))}` : ""}`
    );
    return;
  }

  await safeSend(chatId, "✅ Запущено. Превью придёт отдельным сообщением.");
}

async function handleCallback(callbackQuery) {
  const userId = String(callbackQuery.from?.id || "");
  const chatId = callbackQuery.message?.chat?.id;
  const messageId = callbackQuery.message?.message_id;

  if (!isAdmin(userId)) {
    await telegram
      .answerCallbackQuery(callbackQuery.id, {
        text: "⛔ Нет доступа",
        show_alert: true,
      })
      .catch(() => {});
    return;
  }

  const [action, documentId] = String(callbackQuery.data || "").split(":");

  if (!action || !documentId) {
    await telegram
      .answerCallbackQuery(callbackQuery.id, {
        text: "Некорректная кнопка",
        show_alert: true,
      })
      .catch(() => {});
    return;
  }

  try {
    if (action === "publish") {
      await telegram.answerCallbackQuery(callbackQuery.id, { text: "Публикую…" });
      const post = await publishPost(documentId);
      await finishMessage(chatId, messageId, post, "✅ Опубликовано", "published");
      return;
    }

    if (action === "reject") {
      await telegram.answerCallbackQuery(callbackQuery.id, { text: "Отклоняю…" });
      const post = await rejectPost(documentId);
      await finishMessage(chatId, messageId, post, "🗑 Отклонено", "rejected");
      return;
    }

    if (action === "published") {
      await telegram.answerCallbackQuery(callbackQuery.id, {
        text: "Пост уже опубликован",
      });
      return;
    }

    if (action === "rejected") {
      await telegram.answerCallbackQuery(callbackQuery.id, {
        text: "Пост уже отклонён",
      });
      return;
    }

    if (action === "edit") {
      await telegram.answerCallbackQuery(callbackQuery.id, {
        text: "Пришлите новый текст",
      });
      editStates.set(userId, { documentId });

      await telegram.sendMessage(
        chatId,
        [
          "✏️ <b>Редактирование</b>",
          "",
          "Пришлите новый текст поста одним сообщением.",
          "Или нажмите «Отменить редактирование» / отправьте /cancel.",
          `Post ID: <code>${escapeHtml(documentId)}</code>`,
        ].join("\n"),
        {
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "❌ Отменить редактирование",
                  callback_data: `cancel_edit:${documentId}`,
                },
              ],
            ],
          },
          reply_to_message_id: messageId,
        }
      );
      return;
    }

    if (action === "cancel_edit") {
      const currentEdit = editStates.get(userId);
      if (!currentEdit || currentEdit.documentId === documentId) {
        editStates.delete(userId);
      }
      await telegram.answerCallbackQuery(callbackQuery.id, {
        text: "Редактирование отменено",
      });
      if (chatId && messageId) {
        await telegram
          .editMessageText(chatId, messageId, "❌ Редактирование отменено.", {
            parse_mode: "HTML",
            reply_markup: { inline_keyboard: [] },
          })
          .catch((error) => {
            console.error("Could not edit cancel message:", error.message);
          });
      }
      return;
    }

    await telegram
      .answerCallbackQuery(callbackQuery.id, {
        text: "Неизвестное действие",
        show_alert: true,
      })
      .catch(() => {});
  } catch (error) {
    console.error("Callback handling failed:", error);
    await telegram
      .answerCallbackQuery(callbackQuery.id, {
        text: `Ошибка: ${error.message}`,
        show_alert: true,
      })
      .catch(() => {});
    if (chatId) {
      await safeSend(chatId, `❌ ${escapeHtml(error.message)}`);
    }
  }
}

async function handleEditBody(chatId, documentId, text) {
  if (!text) {
    await safeSend(chatId, "Текст пустой. Пришлите новый текст поста.");
    return;
  }

  try {
    const post = await updateBody(documentId, text);
    await safeSend(chatId, "✅ Текст обновлён. Новое превью:");
    await sendPreview(chatId, post);
  } catch (error) {
    await safeSend(chatId, `❌ Не удалось обновить пост: ${escapeHtml(error.message)}`);
  }
}

async function finishMessage(chatId, messageId, post, label, status) {
  const { text, replyMarkup } = buildFinishedMessage(
    post,
    label,
    status,
    config.clientUrl
  );

  await telegram
    .editMessageText(chatId, messageId, text, {
      parse_mode: "HTML",
      reply_markup: replyMarkup,
    })
    .catch((error) => {
      console.error("Could not edit Telegram message:", error.message);
    });
}
