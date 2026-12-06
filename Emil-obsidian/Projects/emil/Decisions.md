# Emil — Decisions

## 2026-12-05

- **Нет public case studies** из резюме (NDA). Resume/About — обобщения; proof через Labs/Blog/Tools.
- **Blog контент в Strapi** (`Post`), не в Django.
- **Time tracker** планируется в Django (`python-backend`).
- **Auth трекера/сайта:** Telegram Mini App (`initData` → Django session) и Telegram Login Widget для входа на сайте; пароль не обязателен, один Telegram = один пользователь.
- **Scope Mini App:** сначала одно приложение на весь сайт (публичные страницы + трекер), позже — разделение на несколько mini apps с отдельными URL/меню-кнопками и общим backend-auth.
- **Видимость поста:** Strapi draft&publish **и** поле `status=published` (готово к n8n).
- **Body** = richtext/markdown → `react-markdown` + remark-gfm на клиенте.
- **AI context:** `AI_CONTEXT.md` в репо + зеркало в Obsidian `Projects/emil/`.
- **Фаза 3:** бот — отдельный Node-сервис `telegram-bot/` (без зависимостей), n8n создаёт/обновляет черновик и вызывает `POST /webhooks/draft`; Telegram-кнопки работают через callback data, без хранения состояния в БД.
- **Strapi 5:** создание всегда с `?status=draft`, иначе Strapi сразу публикует запись; публикация — `PUT /api/posts/:documentId?status=published`.
- **Доступ к боту:** whitelist `TELEGRAM_ADMIN_IDS`, fail-closed; `*` только для локальных тестов.

## 2026-12-06

- **AI-автопостинг:** отдельный scheduled workflow `blog-autopost.workflow.json`; AI выбирает тему из `BLOG_TOPICS`, учитывает последние заголовки и возвращает JSON `{title, slug, excerpt, body}`. Провайдер — OpenRouter по умолчанию, ключ только в env n8n.
- **AI по запросу:** тот же workflow имеет webhook `POST /webhook/blog-generate`; бот вызывает его кнопкой «Сгенерировать». Секрет `BLOG_GENERATE_SECRET` = `N8N_GENERATE_WEBHOOK_SECRET`.
- **Telegram UX:** постоянная нижняя клавиатура «Написать пост» / «Сгенерировать» / «Отменить»; после публикации кнопка Publish превращается в «Опубликовано»; редактирование можно отменить inline-кнопкой или `/cancel`.
- **n8n v2:** v1 поддерживается до 31.01.2027; миграция выполнена 06.12.2026 — n8n 2.50.7 на Node 24 в отдельном prefix (`%LOCALAPPDATA%\n8n-v2`), чтобы не менять Node 22 для Strapi. Оба workflow опубликованы, генерация и webhook проверены. Бэкап БД — `automation/n8n/backups/`.
- **Telegram URL:** inline-кнопка «Открыть на сайте» добавляется только при публичном HTTP(S) `CLIENT_URL`; `localhost`/приватные адреса отбрасываются, иначе `editMessageText` падает с `Wrong HTTP URL`.
