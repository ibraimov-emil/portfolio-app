# Emil — ТЗ по фазам

Источник правды также: `AI_CONTEXT.md` в репо (gitignored).

## Позиционирование

Сайт = portfolio + tools + content + film themes. **Без** публичных NDA-кейсов из резюме.

Proof: Labs, Blog, Time tracker, Film themes.

## Фазы

### 0 — Context ✅
- `AI_CONTEXT.md` + Obsidian MCP + `Projects/emil/`

### 1 — Каркас без NDA ✅
- Home, About, CV, Labs (`/labs` + `/practice/*`), stubs Tools, nav

### 2 — Blog MVP ✅
- Strapi `Post`: title, slug, excerpt, body (markdown), cover, status, source
- Next: `/blog`, `/blog/[slug]`
- Public find/findOne (bootstrap) + filter `status=published`
- Home teaser (до 2 постов)
- **Ручная публикация:** status=`published` + Publish в Strapi

### 3 — n8n + Telegram ✅
- n8n workflow: `automation/n8n/blog-draft.workflow.json` → create/update Post `pending_review` (всегда `?status=draft`)
- Бот: `telegram-bot/` — whitelist, `/draft`, `/pending`, preview, Publish / Edit / Reject
- Нижние кнопки: «✍️ Написать пост» (визард) и «🤖 Сгенерировать» (AI по запросу)
- Edit → patch `body` → новое превью; отмена — inline-кнопка или `/cancel`
- Publish → `published` + `publishedAt`, кнопка меняется на «Опубликовано»; Reject → `rejected`
- Кнопка «Открыть на сайте» только для публичного HTTP(S); `localhost` Telegram не принимает

### 3b — AI-автопостинг ✅
- `automation/n8n/blog-autopost.workflow.json`: schedule или `POST /webhook/blog-generate` → последние published-посты → промпт → AI → Strapi `pending_review` → Telegram
- AI: OpenRouter по умолчанию (`AI_CHAT_URL`, `AI_MODEL`, `AI_API_KEY`); подойдёт любой OpenAI-compatible endpoint
- Настройки контента: `BLOG_TOPICS`, `BLOG_SOURCE_TEXT` (что сокращать), `BLOG_LANGUAGE`, `BLOG_POST_WORDS`, `BLOG_TONE`, `BLOG_AUTHOR_CONTEXT`
- Дедупликация: последние 10 заголовков + суффикс к занятому slug
- Расписание по умолчанию: понедельник 10:00
- **n8n v2:** миграция с v1 выполнена 06.12.2026 (n8n 2.50.7 + Node 24, workflow опубликованы, webhook и AI-генерация проверены)

### 4 — Time tracker
- Django Project/Task/TimeEntry, Start/Stop, `/tools/tracker`

### 5 — Film pages
- `/films/[slug]` в стиле фильмов (tokens)

### 6 — Global film theme
- Переключатель темы всего сайта

### 7 — Полировка
- SEO, связка, пост про свой продукт

## Порядок

0 → 1 → 2 → 3 → 4 → 5 → 6 → 7  
(4 можно параллельно с 3; 6 после 5)
