# Telegram blog approval bot

Бот для фазы 3: черновик в Strapi → превью в Telegram → **Publish / Edit / Reject**.

Работает на чистом Node.js 20+ без npm-зависимостей. По умолчанию использует
long polling, поэтому для запуска локально не нужен публичный URL.

## Что умеет

- **✍️ Написать пост** — кнопка внизу: бот спрашивает заголовок, затем текст,
  создаёт черновик `pending_review` и присылает превью.
- **🤖 Сгенерировать** — кнопка внизу: запускает AI-генерацию в n8n по запросу,
  не дожидаясь понедельника. Превью приходит отдельным сообщением.
- **❌ Отменить** — кнопка внизу: выйти из редактирования или визарда.
- `/draft Заголовок` + текст поста — то же самое одной командой.
- `/generate` — сгенерировать пост через AI.
- `/pending` — показать последние посты на проверке.
- `/cancel` — отменить ввод.
- При редактировании подсказка содержит кнопку **❌ Отменить редактирование**.
- Кнопки под превью:
  - ✅ **Опубликовать** — `status=published`, Strapi сам ставит `publishedAt`;
    после успеха кнопка меняется на **✅ Опубликовано**;
  - ✏️ **Редактировать** — бот ждёт новый текст и обновляет `body`;
  - 🗑 **Отклонить** — снимает публикацию и ставит `status=rejected`.
- `POST /webhooks/draft` — приём готового черновика от n8n.
- `GET /health` — health check.

Доступ только для `TELEGRAM_ADMIN_IDS` (whitelist). Пустой список = бот никого
не пускает; `*` разрешает всех и годится только для локальных экспериментов.

## 1. Подготовка Telegram

1. Создайте бота у [@BotFather](https://t.me/BotFather) и получите token.
2. Узнайте свой user ID у [@userinfobot](https://t.me/userinfobot).
3. Скопируйте `.env.example` в `.env`:

```bash
cd telegram-bot
cp .env.example .env
```

Заполните:

```env
TELEGRAM_BOT_TOKEN=...
TELEGRAM_ADMIN_IDS=ваш_user_id
TELEGRAM_CHAT_ID=ваш_user_id
STRAPI_URL=http://localhost:1337
STRAPI_API_TOKEN=...
CLIENT_URL=http://localhost:3000
PORT=8080

# n8n -> bot: защита POST /webhooks/draft
TELEGRAM_BOT_WEBHOOK_SECRET=...

# bot -> n8n: кнопка «Сгенерировать»
N8N_GENERATE_WEBHOOK_URL=http://localhost:5678/webhook/blog-generate
N8N_GENERATE_WEBHOOK_SECRET=...
```

`TELEGRAM_BOT_WEBHOOK_SECRET` — это не токен от Telegram и не что-то, что нужно
где-то получать. Это произвольная случайная строка, которую вы придумываете
сами. Она защищает HTTP-эндпоинт бота `POST /webhooks/draft`: n8n присылает её
в заголовке `x-bot-secret`, бот отклоняет запросы без неё. Одно и то же
значение должно быть в `telegram-bot/.env` и `automation/n8n/.env`.

Сгенерировать:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`N8N_GENERATE_WEBHOOK_SECRET` — такая же случайная строка для обратного
направления (бот → n8n). Она должна совпадать с `BLOG_GENERATE_SECRET`
в `automation/n8n/.env`.

`CLIENT_URL` должен быть публичным (`https://ваш-сайт`), иначе Telegram не
сможет открыть кнопку «Открыть на сайте», и бот её просто не добавит.
Для локальной разработки `http://localhost:3000` допустим: публикация будет
работать, но кнопки-ссылки на сайт не будет.

## 2. API-токен Strapi

Strapi Admin → **Settings → API Tokens → Create new API token**.

Для MVP достаточно **Full access** либо custom-токена с правами `find`,
`findOne`, `create`, `update` для `Post`.

В Strapi 5 `POST /api/posts` по умолчанию создаёт **опубликованную** запись,
поэтому черновик создаётся через `POST /api/posts?status=draft`. Для публикации
бот использует `PUT /api/posts/:documentId?status=published`.

Поле `status` в схеме `Post` конфликтует по имени с системным query-параметром
Strapi (отсюда предупреждение при `draftAndPublish`). Фильтрация через
`filters[status]` работает. Если позже понадобится убрать предупреждение,
поле можно переименовать в `workflowStatus`.

## 3. Запуск

```bash
cd telegram-bot
npm start
```

или с автоперезагрузкой:

```bash
npm run dev
```

Проверка синтаксиса:

```bash
npm run check
```

В Telegram:

```text
/start
/draft Мой первый пост
Это **Markdown**-текст поста.

Вторая строка.
```

## 4. Интеграция с n8n

Импортируйте workflow из `automation/n8n/`:

- `blog-autopost.workflow.json` — AI сам пишет пост по расписанию;
- `blog-draft.workflow.json` — создаёт черновик по внешнему webhook.

Настройте env n8n:

```env
STRAPI_URL=http://backend:1337
STRAPI_API_TOKEN=...
TELEGRAM_BOT_WEBHOOK_URL=http://telegram-bot:8080
TELEGRAM_BOT_WEBHOOK_SECRET=...
TELEGRAM_CHAT_ID=123456789
BLOG_WEBHOOK_SECRET=...

# Для кнопки «Сгенерировать» (совпадает с N8N_GENERATE_WEBHOOK_SECRET в боте)
BLOG_GENERATE_SECRET=...

# Для AI-автопостинга (OpenRouter)
AI_CHAT_URL=https://openrouter.ai/api/v1/chat/completions
AI_API_KEY=...
AI_MODEL=openai/gpt-4.1-mini
BLOG_TOPICS=frontend development, AI tools, Next.js, Strapi
BLOG_LANGUAGE=ru
```

Подробнее — в `automation/n8n/README.md`.

Если n8n в облаке, ему нужен публичный URL бота для `POST /webhooks/draft`
(reverse proxy или tunnel). Это не зависит от способа получения updates от
Telegram.

По умолчанию бот использует long polling и не требует публичного URL для
Telegram. Опционально можно переключиться на Telegram webhook:

```env
TELEGRAM_WEBHOOK_URL=https://bot.example.com/telegram/webhook
TELEGRAM_WEBHOOK_SECRET=...
```

В webhook-режиме бот не делает long polling, а Telegram присылает updates на
`POST /telegram/webhook`. Публичный URL всё равно нужен.

## 5. Docker

```bash
docker build -t emil-telegram-bot ./telegram-bot
docker run --env-file ./telegram-bot/.env -p 8080:8080 emil-telegram-bot
```

Для n8n удобно добавить сервис в общий compose:

```yaml
telegram-bot:
  build: ./telegram-bot
  env_file: ./telegram-bot/.env
  ports:
    - "8080:8080"
  restart: unless-stopped
```

## 6. Ручная проверка webhook n8n → бот

```bash
curl -X POST http://localhost:8080/webhooks/draft \
  -H "Content-Type: application/json" \
  -H "x-bot-secret: $TELEGRAM_BOT_WEBHOOK_SECRET" \
  -d '{
    "chatId": "123456789",
    "post": {
      "documentId": "abc123",
      "title": "Тестовый пост",
      "slug": "testovyy-post",
      "excerpt": "Короткое описание",
      "body": "## Заголовок\n\nТекст поста."
    }
  }'
```

## Troubleshooting

- **`Bad Request: inline keyboard button URL ... is invalid: Wrong HTTP URL`** —
  в `CLIENT_URL` указан `localhost` или приватный адрес. Telegram принимает
  только публичные HTTP(S)-URL. Задайте публичный домен; локально бот просто
  не покажет кнопку «Открыть на сайте».
- **Бот молчит** — проверьте `TELEGRAM_ADMIN_IDS` (пустой список блокирует всех)
  и что процесс видит интернет.
- **Strapi 401/403** — проверьте `STRAPI_API_TOKEN` и права `find`, `findOne`,
  `create`, `update` для `Post`.
- **Strapi 400 при создании** — скорее всего, занят `slug`; бот сам пробует
  `-2`, `-3`, но лучше дать уникальный заголовок.

## Безопасность

- Не коммитьте `.env`.
- Обязательно задайте `TELEGRAM_ADMIN_IDS` (пустой список блокирует всех).
- Задайте `TELEGRAM_BOT_WEBHOOK_SECRET`, иначе `/webhooks/draft` открыт.
- Токен Strapi и токен бота живут только в env бэкенда/бота/n8n, не в клиенте.
- Бот имеет права менять посты в Strapi — не публикуйте его токен.
