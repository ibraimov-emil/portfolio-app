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

**Telegram Mini App (весь сайт; позже — отдельные mini apps):**
- Mini App = всё веб-приложение: из бота открывается `/` (или `/tg`), доступны публичные страницы и `/tools/tracker`
- Публичный HTTPS-домен, `telegram-web-app.js`, `ready()`/`expand()`, viewport + safe area, `themeParams` → CSS-переменные, `BackButton` → history.back(), closing confirmation
- Auth-провайдер на всё приложение: при старте один раз валидирует `initData`; публичные страницы — без входа, защищённые (трекер) — 401/redirect на `/login`
- Авторизация по `Telegram.WebApp.initData`: `secret = HMAC_SHA256(key="WebAppData", msg=bot_token)` (порядок key/msg критичен), `hash = HMAC_SHA256(key=secret, msg=data_check_string)`, проверка `auth_date` и `query_id`, только backend; `initDataUnsafe` не доверять
- Django endpoint `POST /api/auth/telegram/webapp/` → find-or-create User по `telegram_id` → HttpOnly session/JWT
- Меню бота (`setChatMenuButton`/BotFather) ведёт на `/`; `start_param`/`?tgWebAppStartParam=` → нужный маршрут (tracker, blog/…), навигация без полной перезагрузки
- CORS/CSRF только свой origin, Secure + SameSite cookie, rate limit; внешние ссылки через `Telegram.WebApp.openLink` / `openTelegramLink`
- Проверка: home, blog, CV, tracker на iOS/Android/Desktop, обе темы, back-кнопка, повторный вход после истечения сессии
- Позже — разделение на несколько mini apps: отдельные URL/меню-кнопки (`/tg/tracker`, `/tg/blog`) при общем backend-auth; отдельный бот не обязателен

**Вход на сайте через Telegram:**
- BotFather: `/setdomain`; кнопка «Войти через Telegram» на `/login` (Login Widget или OAuth `oauth.telegram.org`)
- Backend валидирует `hash` (`secret = SHA256(bot_token)`, затем `hash = HMAC_SHA256(key=secret, msg=data_check_string)`), проверяет `auth_date`, защита от replay
- Find-or-create по `telegram_id`, хранение username/имени/photo_url, один Telegram = один пользователь, без дублей
- HttpOnly session (`Secure`, `SameSite=Lax`) + CSRF, logout; понятные ошибки без утечки деталей
- Env: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_LOGIN_BOT_USERNAME`, `TELEGRAM_WEBAPP_URL`, `TELEGRAM_AUTH_MAX_AGE`, `SITE_ORIGIN`
- DoD: весь сайт открывается как Mini App из бота, трекер стартует/останавливает таймер; на сайте вход через Telegram даёт доступ к `/tools/tracker` без пароля

### 5 — Film pages
- `/films/[slug]` в стиле фильмов (tokens)

### 6 — Global film theme
- Переключатель темы всего сайта

### 7 — Полировка
- SEO, связка, пост про свой продукт

## Порядок

0 → 1 → 2 → 3 → 4 → 5 → 6 → 7  
(4 можно параллельно с 3; 6 после 5)
