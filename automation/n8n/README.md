# n8n: AI-автопостинг и черновики → Telegram approval

В папке два независимых workflow:

| Файл | Запуск | Что делает |
|---|---|---|
| `blog-autopost.workflow.json` | По расписанию и `POST /webhook/blog-generate` | AI сам выбирает тему, пишет пост, создаёт черновик `pending_review` и отправляет его в Telegram |
| `blog-draft.workflow.json` | Webhook `POST /webhook/blog-draft` | Создаёт/обновляет черновик из внешнего запроса и отправляет его в Telegram |

Оба заканчиваются одинаково: бот показывает превью с кнопками
**Опубликовать / Редактировать / Отклонить**. Нажатие **Опубликовать**
переводит пост в `published`, кнопка меняется на **Опубликовано**, и пост
появляется на `/blog`.

## Поток AI-автопостинга

```text
Schedule Trigger (по умолчанию: каждый понедельник, 10:00)
  или Generate Webhook (POST /webhook/blog-generate, кнопка «Сгенерировать»)
  → Check generate secret (для webhook; header x-generate-secret)
  → Strapi: последние 10 published-постов (title + slug)
  → Build AI prompt (темы, язык, тон, длина, запрет повторов)
  → AI: POST {AI_CHAT_URL} (OpenAI-compatible chat completions)
  → Parse AI post (JSON → title/slug/excerpt/body, slug-транслитерация)
  → Strapi: POST /api/posts?status=draft
      data: status=pending_review, source=n8n
  → Telegram bot POST /webhooks/draft
  → превью в Telegram
```

Webhook отвечает сразу (`responseMode=onReceived`), а генерация продолжается
в фоне. Бот показывает «Генерирую…», затем присылает превью отдельным
сообщением. Секрет проверяется в Code-узле `Check generate secret`.

AI возвращает только JSON:

```json
{
  "title": "...",
  "slug": "...",
  "excerpt": "...",
  "body": "Markdown..."
}
```

Промпт запрещает выдумывать факты о работодателях, клиентах и метриках.
Темы берутся из `BLOG_TOPICS`, а последние опубликованные заголовки передаются
как список того, что повторять нельзя.

Стиль постов задан жёстко: промпт требует писать как разработчик для
разработчика и запрещает длинные тире (`—`, `–`), типичные AI-клише
(«in today's fast-paced world», «delve», «landscape», «unlock», «leverage»,
«seamless», «game-changer», «it is important to note», «in conclusion» и т.п.),
риторические вопросы и пустые триады. Дополнительно Code-узел **Parse AI post**
заменяет em/en dash и похожие символы на обычный дефис, даже если модель
проигнорировала инструкцию. Правило действует и на заголовок, и на excerpt,
и на тело поста.

> Важно: Strapi 5 создаёт опубликованную запись, если не передать `?status=draft`.
> Workflow всегда создаёт именно черновик.

## Переменные окружения n8n

Добавьте в окружение n8n (не в клиент и не в git):

```env
# Strapi и бот
STRAPI_URL=http://backend:1337
STRAPI_API_TOKEN=replace-me
TELEGRAM_BOT_WEBHOOK_URL=http://telegram-bot:8080
TELEGRAM_BOT_WEBHOOK_SECRET=replace-me
TELEGRAM_CHAT_ID=123456789

# Только для blog-draft.workflow.json (внешний webhook)
BLOG_WEBHOOK_SECRET=replace-me

# Bot -> n8n: кнопка «Сгенерировать» (должно совпадать с
# N8N_GENERATE_WEBHOOK_SECRET в telegram-bot/.env)
BLOG_GENERATE_SECRET=replace-me

# AI-генерация (по умолчанию OpenRouter)
AI_CHAT_URL=https://openrouter.ai/api/v1/chat/completions
AI_API_KEY=replace-me
AI_MODEL=openai/gpt-4.1-mini
AI_TEMPERATURE=0.7
AI_MAX_TOKENS=2500
AI_JSON_MODE=true

# Контент
BLOG_TOPICS=frontend development, AI tools, Next.js, Strapi, side projects
BLOG_LANGUAGE=ru
BLOG_POST_WORDS=600
BLOG_TONE=practical, honest, no hype, no corporate buzzwords
BLOG_AUTHOR_CONTEXT=Personal blog of a frontend developer working with React, Next.js, TypeScript, Strapi, AI tools and side projects.
BLOG_EXTRA_PROMPT=
BLOG_SOURCE_TEXT=
```

`TELEGRAM_BOT_WEBHOOK_SECRET` — не токен Telegram, а случайная строка, которую
вы генерируете сами. Она защищает `POST /webhooks/draft` на стороне бота: n8n
отправляет её в заголовке `x-bot-secret`. Значение должно совпадать в
`automation/n8n/.env` и `telegram-bot/.env`.

`BLOG_GENERATE_SECRET` — такая же случайная строка для обратного вызова
(бот → n8n). Должна совпадать с `N8N_GENERATE_WEBHOOK_SECRET` в
`telegram-bot/.env`.

`AI_CHAT_URL` — любой OpenAI-совместимый endpoint: OpenRouter (по умолчанию),
OpenAI, Groq, Together, локальный Ollama
(`http://ollama:11434/v1/chat/completions`) и т.п.
Если провайдер не поддерживает `response_format: json_object`, поставьте
`AI_JSON_MODE=false` — парсер всё равно вытащит JSON из ответа.

`BLOG_SOURCE_TEXT` — необязательный сырой материал (заметки, наблюдения,
«ситуация»), который AI должен сократить и превратить в пост. Если он пуст, AI
выбирает тему из `BLOG_TOPICS` и свежий угол сам.

Если n8n не видит `$env` в Code node, проверьте:

```env
N8N_BLOCK_ENV_ACCESS_IN_NODE=false
```

Если вы используете n8n Cloud и не можете задать произвольные env-переменные,
запустите self-hosted n8n либо замените `$env.X` в узлах на n8n Variables
(`$vars.X`) и создайте переменные в настройках проекта. Секреты в workflow
не вписывайте — они попадут в экспорт.

## Локальный запуск (Windows)

n8n v1 поддерживается до **31.01.2027**, поэтому проект переведён на **n8n
2.50.7** и **Node 24**. Node 24 ставится через nvm-windows, а n8n v2 — в
отдельный prefix, чтобы не менять Node 22 для Strapi/backend.

```powershell
nvm install 24.12.0

$node = Join-Path $env:APPDATA "nvm\v24.12.0"
$prefix = Join-Path $env:LOCALAPPDATA "n8n-v2"
$env:PATH = "$node;$env:PATH"   # npm-скрипты должны видеть Node 24
& "$node\npm.cmd" install --prefix $prefix n8n@2.50.7 --no-fund --no-audit

cd automation/n8n
if (-not (Test-Path .env)) { Copy-Item env.example .env }
notepad .env   # заполнить токены

.\backup-n8n.cmd         # бэкап %USERPROFILE%\.n8n перед миграцией
.\import-workflows.cmd   # импорт или обновление workflow по имени
.\start-n8n.cmd          # запустить n8n
# .\stop-n8n.cmd         # остановить n8n
```

> При установке n8n v2 важен Node 24 в `PATH`: npm-скрипты собирают
> нативный модуль `isolated-vm`, и для Node 24 есть готовый prebuild, а для
> Node 22 — нет. Если `npm install` падает на `isolated-vm`/`node-gyp`,
> поставьте Node 24 первым в `PATH` и повторите установку.

`start-n8n.cmd` и `import-workflows.cmd` через `n8n-runtime.ps1` сами находят
v2 в `%LOCALAPPDATA%\n8n-v2` и подставляют Node 24. Если v2 не установлен,
используется глобальный v1 (с предупреждением).

Либо двойным кликом: `import-workflows.cmd`, затем `start-n8n.cmd`.
Остановка — `stop-n8n.cmd`. Повторный импорт обновляет workflow с тем же
именем, а не создаёт дубликат, и публикует его (в v2 — `publish:workflow`,
в v1 — `update:workflow --active=true`). Импорт лучше делать при
остановленном n8n.

### Миграция с v1 на v2

Отчёт n8n: **2 из 2 workflow совместимы с v2**. Критические изменения, которые
нас не затрагивают: OAuth callback auth (не используем), удаление task runner
из Docker-образа (у нас npm/local), `n8n --tunnel`, frontend-хуки и
in-memory binary data. Учитываем:

- **SQLite WAL:** перед первым запуском v2 остановите n8n и сделайте бэкап
  `%USERPROFILE%\.n8n` через `.\backup-n8n.cmd` (копирует базу, WAL/SHM,
  `config`, `ssh`, `nodes`).
- **Task runners:** в v2 включены по умолчанию; при локальном npm-запуске
  используется внутренний режим, отдельный `n8nio/runners` не нужен.
- **CLI:** `import:workflow` в v2 деактивирует workflow; `update:workflow`
  заменён на `publish:workflow` / `unpublish:workflow` (без `--all`).
  `import-workflows.cmd` сам публикует оба workflow по ID. В UI публикацию
  можно переключать вручную.
- **dotenv:** у нас простой `.env` с `KEY=VALUE`, парсер v2 его читает.

Первый `start-n8n.cmd` на v2 сам применяет миграции БД. Если что-то пойдёт не
так — остановите n8n, верните файлы из бэкапа и запустите v1.

Миграция на этом проекте выполнена 2026-12-06: оба workflow опубликованы,
webhook `blog-generate` и реальная AI-генерация проверены. Важные нюансы:

- `publish:workflow` из CLI требует, чтобы v2 хотя бы раз стартовал: при
  первом старте синхронизируются scopes владельца. До этого публикация падает
  с «without permissions». `import-workflows.cmd` рассчитан на запуск после
  первого старта (или при уже работающем n8n).
- В логах будет предупреждение про Python task runner: он не установлен и не
  нужен, Code-узлы на JavaScript работают через встроенный JS runner.
- npm-пакет n8n 2.x получает только security-фиксы; для долгосрочной
  эксплуатации стоит перейти на официальный Docker-образ.
- В v3 папка `binaryData` станет `storage`; при желании мигрируйте заранее
  через `N8N_MIGRATE_FS_STORAGE_PATH=true`.

- UI: http://localhost:5678
- Если базы n8n ещё нет, при первом запуске он попросит создать локальный
  owner-аккаунт (email + пароль). Это аккаунт входа в сам n8n, не Strapi.
- База n8n и настройки лежат в `%USERPROFILE%\.n8n`.
- Если PowerShell блокирует скрипты, `.cmd`-обёртки уже запускают их с
  `-ExecutionPolicy Bypass`.

`.env` не коммитится. После изменения env перезапустите n8n.
Если остался старый `n8n.env`, он тоже читается (но `.env` имеет приоритет).

## Импорт вручную

Если n8n уже установлен в другом месте:

1. n8n → **Workflows → Import from file**.
2. Импортируйте `blog-autopost.workflow.json` и `blog-draft.workflow.json`.
3. Проверьте, что имена env совпадают с вашими.
4. Активируйте нужные workflow (в n8n v2 кнопка публикации/включения workflow).

Для AI-автопостинга ничего вызывать вручную не нужно: после активации он
сработает по расписанию. Для проверки нажмите **Execute workflow** — в Telegram
должно прийти превью.

## Расписание и лимиты

По умолчанию пост создаётся **раз в неделю, в понедельник в 10:00** (cron
`0 10 * * 1`). Измените выражение в узле **Schedule Trigger**, если нужна другая
частота (например, `0 10 * * *` — каждый день). Время берётся из timezone
инстанса n8n (`GENERIC_TIMEZONE`), а не из timezone зрителя.

За один запуск создаётся ровно один пост. Защита от повторов:

- в промпт передаются до 10 последних published-заголовков;
- если AI предложил slug из последних 10 постов, к нему добавляется `-2`, `-3`, …;
- AI-запрос и создание в Strapi имеют retry (2 попытки), отправка боту — 3.

Стоимость AI-запроса ограничивается `AI_MAX_TOKENS` и выбранной моделью.

## Если бот недоступен

Strapi-черновик уже создан. Его можно переотправить в бота:

- командой `/pending` в Telegram;
- вручную через `POST /webhooks/draft` (см. `telegram-bot/README.md`).

## Ручной workflow (webhook)

`blog-draft.workflow.json` принимает черновик по webhook:

```text
POST /webhook/blog-draft
  → валидация payload + slug
  → Strapi POST /api/posts?status=draft (новый) или
    PUT /api/posts/:documentId?status=draft (если передан documentId)
    data: status=pending_review, source=n8n
  → Telegram bot POST /webhooks/draft
  → превью в Telegram
```

URL после активации:

```text
https://<n8n-host>/webhook/blog-draft
```

Пример запроса:

```bash
curl -X POST "http://localhost:5678/webhook/blog-draft" \
  -H "Content-Type: application/json" \
  -H "x-webhook-secret: $BLOG_WEBHOOK_SECRET" \
  -d '{
    "title": "Почему Strapi 5 и Next.js — хорошая пара",
    "slug": "strapi-5-nextjs",
    "excerpt": "Короткое описание поста",
    "body": "## Введение\n\nТекст поста в Markdown.",
    "chatId": "123456789"
  }'
```

`chatId` необязателен, если в n8n задан `TELEGRAM_CHAT_ID`.

`documentId` необязателен. Если передать существующий `documentId`, workflow
обновит этот черновик (`PUT`), иначе создаст новый (`POST`):

```json
{
  "documentId": "abc123",
  "title": "Обновлённый заголовок",
  "body": "Новый текст поста"
}
```

Ответ:

```json
{
  "ok": true,
  "documentId": "abc123",
  "slug": "strapi-5-nextjs"
}
```

## Безопасность

- Все токены (`STRAPI_API_TOKEN`, `AI_API_KEY`, webhook-секреты) живут только
  в env n8n и env бота. В клиент они не попадают.
- `TELEGRAM_BOT_WEBHOOK_SECRET` защищает `/webhooks/draft`;
  `TELEGRAM_WEBHOOK_SECRET` (в боте) — `/telegram/webhook`;
  `BLOG_WEBHOOK_SECRET` — webhook n8n.
- В промпте нет доступа к env и секретам: AI получает только `BLOG_TOPICS`,
  `BLOG_SOURCE_TEXT` (если задан) и последние заголовки.
