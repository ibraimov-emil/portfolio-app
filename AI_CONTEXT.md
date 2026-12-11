# AI Context — накопитель контекста проекта

> Локальный файл. Не коммитится в git (см. `.gitignore`).
> Сюда складывай выводы, решения и важные детали из чатов с разными ИИ.
> Для долговременного knowledge base — дублировать/синхронизировать в Obsidian через MCP (см. ниже).

---

## Как пользоваться

1. После полезного чата — кратко допиши сюда итог (не весь диалог).
2. Группируй по темам, а не по дате.
3. Если информация устарела — правь или помечай `[устарело]`.
4. Крупные решения и ТЗ держи в секциях ниже; лог чатов — в конце.

---

## Стек и структура

- Monorepo: `client/` (Next.js App Router), `backend/` (Strapi 5), `python-backend/` (Django DRF).
- DB: Neon PostgreSQL (общая идея для Strapi + Django).
- Deploy: client → Vercel, Strapi → Amvera, python → Vercel serverless.
- Auth: JWT (Strapi) + совместимость с Django.
- Локальный контекст ИИ: этот файл `AI_CONTEXT.md`.
- Knowledge base (план): Obsidian vault + MCP.

---

## Продуктовое позиционирование

**Сайт = portfolio + tools + content + cinematic themes**, не витрина NDA-кейсов работодателя.

Публичный proof:
- Labs (`/practice/*`) — живые демо навыков
- Blog — экспертиза без секретов заказчиков
- Time tracker — свой fullstack-tool
- Film themes — визуальный playground + глобальный theme switcher

**Ограничение:** кейсы из резюме (Multikey и др.) **нельзя публиковать** как узнаваемые case studies. На About/Resume — только обобщения (направление, стек, годы), без деталей работодателей/клиентов.

---

## Архитектура и ключевые решения

| Область | Решение |
|--------|---------|
| Контент блога | Strapi (`Post`) |
| Time tracker | Django (`python-backend`): Project / Task / TimeEntry |
| Автопостинг | n8n + Telegram bot (approve / edit / reject) → Strapi |
| Публичные кейсы работы | Не публикуем (NDA) |
| Film pages + global theme | CSS variables / theme tokens на клиенте; позже — preference в localStorage / user |
| AI context | `AI_CONTEXT.md` (gitignored) + опционально Obsidian MCP |
| Резюме PDF в репо | `Резюме Ибраимов Э.И.pdf` — источник фактов для About/CV, не для public case pages |

---

## Домен / бизнес-логика (черновик сущностей)

### Blog
- `Post`: title, slug, body, cover, status (`draft` \| `pending_review` \| `scheduled` \| `published` \| `rejected`), publishedAt, source (`manual` \| `n8n`)

### Time tracker
- `Project`: name, color, archived, owner
- `Task`: project, title, status
- `TimeEntry`: task, startedAt, endedAt, duration, note
- Правило: **один активный таймер на пользователя**

### Film themes
- `FilmTheme` (конфиг на клиенте или Strapi): id/slug, displayName, tokens (colors, fonts, motion, effects), preview route `/themes/[slug]` или `/films/[slug]`
- Global preference: `siteTheme = default | <filmSlug>` (localStorage → позже профиль)

### n8n / Telegram
- Черновик → Telegram preview → Publish / Edit / Reject → статус в Strapi
- Admin = whitelist `telegram_user_id`

---

## API и интеграции (план)

- Strapi: CRUD Post; public find только `published`
- Django: `/api/tracker/...` (projects, tasks, start/stop, reports); auth: `/api/auth/telegram/webapp/` (initData) и `/api/auth/telegram/login/` (Login Widget)
- n8n: webhooks ↔ Strapi ↔ Telegram Bot API
- Obsidian MCP: чтение/запись заметок vault (ТЗ, идеи постов, лог решений) — см. секцию Obsidian

---

## ТЗ по фазам

### Фаза 0 — Контекст и knowledge base
**Цель:** единый контекст для всех ИИ-чатов + путь в Obsidian.

- [x] `AI_CONTEXT.md` + ignore в git
- [x] Подключить Obsidian MCP в Cursor (сервер `project-0-emil-obsidian`) — ready
- [x] В vault завести папку `Projects/emil/` и зеркало: `TZ.md`, `Decisions.md`, `Ideas.md`
- [x] После крупных решений — апдейт и `AI_CONTEXT.md`, и Obsidian

**DoD:** агент в Cursor видит MCP Obsidian; заметка ТЗ открывается из vault. ✅

---

### Фаза 1 — Каркас сайта без NDA-кейсов
**Цель:** IA под новое позиционирование.

- [x] Home: роль, одна фраза, CTA → Labs / Blog / Tools / Resume / About
- [x] About + Resume: обобщённый опыт из PDF, **без** публичных case studies работодателей
- [x] Nav: Home · Labs · Blog · Tools · About · CV (Themes — позже)
- [x] Labs = `/labs` + демо на `/practice/*`
- [x] Раздел Work с кейсами из резюме не делаем
- [x] Заглушки `/blog`, `/tools`; redirect `/resume` → `/cv`

**DoD:** главная и CV не обещают «кейсы с работы»; Labs отделены по смыслу. ✅ 2026-12-05

---

### Фаза 2 — Blog (MVP)
**Цель:** публиковать статьи с сайта.

- [x] Strapi content-type `Post` (title, slug, excerpt, body, cover, status, source)
- [x] Next: `/blog`, `/blog/[slug]` (revalidate 60, SEO/OG metadata, markdown body)
- [x] Public find/findOne: bootstrap в `backend/src/index.ts` + фильтр `status=published`
- [x] Blog в nav; на home — до 2 последних постов

**Как опубликовать вручную:** Strapi → Content Manager → Post → status=`published` → **Publish**.

**DoD:** ручной пост из Strapi виден на сайте. ✅ 2026-12-05 (нужен запущенный Strapi + хотя бы один published Post)

---

### Фаза 3 — Автопостинг: n8n + Telegram
**Цель:** черновик → подтверждение в Telegram → публикация.

- [x] Workflow n8n: create/update draft в Strapi (`pending_review`) — `automation/n8n/blog-draft.workflow.json` (POST или PUT по `documentId`, всегда `?status=draft`)
- [x] Бот: превью + кнопки Publish / Edit / Reject — `telegram-bot/`
- [x] Edit: запрос правок в чат → patch body → снова превью
- [x] Publish: `published` + `publishedAt` (Strapi draft&publish)
- [x] Reject: `rejected`, снятие публикации
- [x] Secrets только в n8n/env, не в клиенте
- [x] Исправлена кнопка «Открыть на сайте»: Telegram не принимает `localhost` / приватные URL — кнопка добавляется только для публичного HTTP(S), иначе опускается

**DoD:** полный цикл approve из Telegram меняет пост на сайте. ✅ 2026-12-05 (код готов; нужны токены Telegram/Strapi и запущенный бот)

---

### Фаза 3b — AI-автопостинг
**Цель:** AI сам выбирает тему и готовит пост, n8n создаёт черновик, бот согласует.

- [x] `automation/n8n/blog-autopost.workflow.json`: Schedule → последние published-посты → промпт → AI → Strapi `pending_review` → Telegram
- [x] AI-провайдер: OpenRouter (`https://openrouter.ai/api/v1/chat/completions`, модель `openai/gpt-4.1-mini`); поддерживается любой OpenAI-compatible endpoint (`AI_CHAT_URL`, `AI_MODEL`, `AI_API_KEY`)
- [x] Промпт: темы `BLOG_TOPICS`, опциональный `BLOG_SOURCE_TEXT` для сокращения, язык, тон, длина, контекст автора, запрет выдуманных фактов
- [x] Стиль: без длинных тире (`—`, `–`) и типичных AI-клише; `Parse AI post` дополнительно заменяет em/en dash на обычный дефис в title/excerpt/body
- [x] Дедупликация: последние 10 заголовков в промпте + суффикс к занятому slug
- [x] Расписание по умолчанию: понедельник 10:00 (`0 10 * * 1`), меняется в Schedule Trigger
- [x] Secrets только в env n8n
- [x] Проверка на реальных токенах AI/Telegram/Strapi: 2026-12-06, webhook-запуски #5/#6 успешны, черновик и Telegram-превью созданы

**DoD:** после активации workflow пост сам появляется в Strapi и в Telegram на approve. ✅ 2026-12-06 (проверено; approve в Telegram остаётся ручным)

---

### Фаза 4 — Time tracker (MVP)
**Цель:** проекты/задачи + Start/Stop таймер.

- [x] Django models + API + auth (Strapi JWT → `strapi_<id>`, session-auth вторым классом)
- [x] UI `/tools/tracker` (или `/practice/tracker`): проекты → задачи → Start/Stop
- [x] Один активный таймер; экран «сегодня / неделя»
- [x] Только для авторизованных

**Telegram Mini App (весь сайт; позже — отдельные mini apps):**
- [x] Mini App = всё веб-приложение: из бота открывается `/` (или `/tg`), доступны публичные страницы и `/tools/tracker`; отдельную урезанную версию не делаем
- [x] Общий Telegram-shell в корневом layout: `ready()`, `expand()`, `themeParams`, viewport + safe area, `BackButton` → history.back(); `setClosingConfirmation` есть в контексте, но формы пока не включают его для несохранённых данных
- [x] Auth-провайдер на всё приложение: при старте один раз валидирует `initData`, хранит сессию; публичные страницы доступны без входа, защищённые (трекер) — 401/redirect на `/login`
- [ ] Публичный HTTPS-домен (Mini App не работает на `http://localhost` и приватных IP) — нужен ручной шаг
- [x] Подключить `https://telegram.org/js/telegram-web-app.js`, вызывать `Telegram.WebApp.ready()` и `expand()`
- [x] Учесть viewport и safe area: `viewport-fit=cover`, `--tg-viewport-height`, `safe-area-inset-*`; тема из `themeParams` → CSS-переменные; не ломать скролл и нижние кнопки
- [x] Вход в Mini App: фронтенд передаёт `Telegram.WebApp.initData` на backend (заголовок `X-Telegram-Init-Data`, не в query string)
- [x] Backend `POST /api/auth/telegram/webapp/`: валидировать подпись `initData` (`secret = HMAC_SHA256(key="WebAppData", msg=bot_token)`, затем `hash = HMAC_SHA256(key=secret, msg=data_check_string)`; порядок key/msg критичен), проверять `auth_date` (Mini App `initData` живёт до 24 ч, Login Widget — 10 мин) и `query_id`; не доверять `initDataUnsafe`
- [x] После валидации — find-or-create Django User по `telegram_id`, выдать HttpOnly session cookie (или короткоживущий JWT); связать с существующим пользователем, если он уже входил через Telegram
- [x] Кнопка/меню в боте: BotFather → Menu Button или `setChatMenuButton` с `web_app.url = https://<домен>/`; опционально `start_param` для проекта/задачи (настраивается только при заданном `TELEGRAM_WEBAPP_URL`)
- [ ] Deep links: `start_param` / `?tgWebAppStartParam=` → нужный маршрут (например `tracker`, `blog/<slug>`); навигация внутри WebView без полной перезагрузки
- [x] CORS/CSRF: разрешить только свой origin, cookie `Secure` + `SameSite=Lax`, CSRF для session-auth; rate limit на auth-эндпоинт пока не сделан
- [ ] Внешние ссылки и `t.me` — только через `Telegram.WebApp.openLink` / `openTelegramLink`, без `window.open` и выхода в браузер
- [ ] Проверка: все основные маршруты (home, blog, CV, tracker) в iOS/Android/Desktop, светлая/тёмная тема, узкий экран, back-кнопка, повторный вход после истечения сессии — проверено локально симуляцией `initData`, реальные устройства ждут публичного HTTPS
- [ ] Разделение на несколько Mini Apps позже: каждая — отдельный URL/меню-кнопка (например `/tg/tracker`, `/tg/blog`) при общем backend-auth; отдельный бот не обязателен

**Вход на сайте через Telegram:**
- [ ] В BotFather привязать домен сайта (`/setdomain`) и указать `TELEGRAM_LOGIN_BOT_USERNAME` — username бота ещё не получен, Login Widget скрыт
- [x] На `/login` добавить кнопку **«Войти через Telegram»** (Telegram Login Widget или OAuth `oauth.telegram.org`), без ввода пароля — виджет показывается только при заданном `bot_username`; внутри Telegram используется `initData`
- [x] Backend endpoint (например `POST /api/auth/telegram/login/`): валидировать `hash` по алгоритму Login Widget (`secret = SHA256(bot_token)`, затем `hash = HMAC_SHA256(key=secret, msg=data_check_string)`), проверять `auth_date`, отклонять повторное использование
- [x] Find-or-create пользователя по `telegram_id`; хранить `telegram_id`, `username`, `first_name`, `last_name`, `photo_url` (опционально); не запрашивать телефон без необходимости
- [x] Один Telegram-аккаунт = один пользователь; при конфликте — явная привязка к существующему аккаунту, без дублей
- [x] Выдать HttpOnly session cookie (`Secure`, `SameSite=Lax`) + CSRF; logout и истечение сессии работают
- [x] Ошибки: домен не привязан, устаревший `auth_date`, неверная подпись, пользователь заблокирован — понятные сообщения без утечки деталей
- [x] Env: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_LOGIN_BOT_USERNAME`, `TELEGRAM_WEBAPP_URL`, `TELEGRAM_AUTH_MAX_AGE`, `SITE_ORIGIN`; секреты только на backend
- [x] Ник в профиле: при входе через Telegram в `TelegramAccount.nickname` записывается Telegram `username`; если его нет — при входе показывается диалог «Choose a nickname» (и всегда доступен пункт **Edit nickname** в меню); ник меняется через `PATCH /api/auth/profile/` (только для Telegram-аккаунтов, trim + лимит 64)
- [x] Страница `/profile`: имя из Telegram (`first_name` + `last_name`, только чтение), Telegram-username `@...`, ник, фото и bio; фото сжимается в браузере до 256×256 JPEG и хранится как data URL в `TelegramAccount.avatar` (файловая система Vercel эфемерна), bio — до 500 символов; в меню профиля добавлен пункт **Profile**, аватар показывается в меню и на странице
- [ ] Проверка: вход с сайта в обычном браузере и из Telegram WebView; после входа `/tools/tracker` доступен, без входа — 401/redirect на `/login` — локально проверены обычный браузер и симуляция `initData`, реальный WebView ждёт HTTPS

**DoD:** можно завести проект, стартовать задачу, остановить, увидеть сумму времени. Весь сайт открывается как Telegram Mini App (публичные страницы + трекер), а на сайте работает вход через Telegram без пароля.

**Трекер ↔ бот `@cv_emil_bot` (Фаза 4b):**
- [x] Django-webhook бота обрабатывает `callback_query` (inline-кнопки) и команды трекера; отдельный Node-бот блога не затронут
- [x] Команды `/start`, `/tracker`, `/status`, `/menu`, `/help` показывают панель: запущенный таймер (проект/задача, сколько идёт, время старта) или список проектов для запуска
- [x] Кнопки: **▶️ проект** — старт, **⏹ Остановить** — стоп, **🔄 Обновить** — перерисовать сообщение, **▶️ Запустить снова** после стопа (с той же задачей, если она была); всё привязано к Telegram-аккаунту, чужие проекты недоступны
- [x] Start/Stop из веб-UI (`/api/tracker/time-entries/start|stop`) присылают уведомление в Telegram, если аккаунт привязан; Stop **редактирует** сообщение запущенного таймера (`TimeEntry.telegram_chat_id/message_id`), а не присылает новое
- [x] UI трекера опрашивает активный таймер каждые 15 с и обновляет суммы при старте/стопе из бота (Mini App остаётся открытым)
- [x] Часовое напоминание, пока таймер идёт (`last_reminder_at`, интервал 55 мин): endpoint `GET/POST /api/tracker/reminders/` + `manage.py send_tracker_reminders`; защищено `TRACKER_REMINDER_SECRET` / `CRON_SECRET`
  - Планировщик: готовый workflow `.github/workflows/tracker-reminders.yml` (раз в час; нужен GitHub secret `TRACKER_REMINDER_SECRET`, совпадающий с Vercel env). Альтернативы: Vercel Cron на Pro, cron-job.org, systemd timer. Endpoint принимает `X-Tracker-Reminder-Secret` или `Authorization: Bearer <secret>`.
- [x] Отказ от напоминаний: кнопка **🔕 Не напоминать** и команда `/reminders on|off` (`TelegramAccount.tracker_reminders`)
- [x] Env: `TRACKER_REMINDER_SECRET` (или `CRON_SECRET`), `TELEGRAM_WEBAPP_URL`; секрет напоминаний не попадает во фронтенд
- [x] Тесты: webhook-команды, callback start/stop, уведомления из API, дедупликация напоминаний, авторизация endpoint'а

**Позже (4c):** CSV export, теги, связка «время на пост/фичу», кнопка смены проекта без остановки.

---

### Фаза 5 — Film pages (страницы в стиле фильмов)
**Цель:** отдельные маршруты-витрины в эстетике выбранных фильмов.

- [ ] Выбрать 2–3 пилотных фильма (IP: стилизация «в духе», без копирования чужих ассетов/логотипов правообладателей)
- [ ] Роут `/films/[slug]` (или `/themes/[slug]`): hero + типографика + палитра + 1–2 motion
- [ ] Тема = набор CSS variables / tokens (не хаос по компонентам)
- [ ] Список фильмов-тем на `/films`

**DoD:** ≥2 страницы визуально различимы и не ломают a11y (контраст, фокус).

---

### Фаза 6 — Global film theme для всего сайта
**Цель:** переключатель «весь сайт в стиле фильма X».

- [x] Theme provider: `default` + film tokens
- [x] Переключатель в UI (header/settings)
- [x] Persist: localStorage → позже user preference
- [x] Совместимость с существующим dark/light (иерархия: color-scheme × film skin)
- [x] Не все компоненты обязаны быть cinematic — fallback на нейтральные токены

**DoD:** выбор темы перекрашивает shell (nav, background, typography accents) на основных страницах; сброс на default работает.

**Реализация (2026-12-10):**
- `FilmThemeProvider` (`client/components/shared/film-theme-provider.tsx`) хранит skin в `localStorage` под ключом `film-theme` и ставит `data-film` на `<html>`; слушает `storage` для других вкладок.
- Переключатель `FilmThemeToggle` добавлен в нижний dock рядом с dark/light: Neutral / Pirates of the Caribbean / Hogwarts + Reset.
- Токены в `client/app/globals.css`: `html[data-film="pirates"]` и `html[data-film="hogwarts"]` переопределяют shadcn-переменные (`--background`, `--primary`, `--border`, `--ring`, ...) для light и `.dark`; добавлены фон-градиенты, serif-акценты заголовков и тень dock.
- `client/app/layout.tsx` до гидратации применяет сохранённый skin inline-скриптом, чтобы не мигал neutral.
- Локализация подписей: `navbar.filmTheme*` в `client/i18n/messages/{en,ru}.json`.
- Практики `pirates-of-the-caribbean` и `hp-story-book` сохраняют собственные scoped-темы; глобальный skin меняет shell вокруг них.
- Проверено: EN/RU, light/dark, persist после reload, reset, 390 px без горизонтального скролла; `tsc` и `next build --turbopack` проходят.

---

### Фаза 7 — Полировка и связка
- [x] SEO, OG для blog/films
- [x] Home рассказывает историю продукта (Labs + Blog + Tracker + Themes)
- [ ] Опционально: пост в блоге «как сделан tracker / n8n / film themes» = публичный кейс **своего** продукта
- [ ] Синхронизация актуального ТЗ в Obsidian

**Реализация SEO (2026-12-11):**
- Центральный конфиг `client/lib/site.ts`: `SITE_URL` (env `NEXT_PUBLIC_SITE_URL`, fallback `https://cv-emil.vercel.app`), контакты, EN/RU тексты, реестр маршрутов для sitemap.
- `client/lib/seo.ts` — общие билдеры metadata: canonical, Open Graph (`og:image` 1200×630), Twitter `summary_large_image`, RSS alternate, article-поля для постов.
- Корневой `client/app/layout.tsx`: `metadataBase`, title template, description, keywords, authors, robots (+`max-image-preview:large`), verification через `GOOGLE_SITE_VERIFICATION` / `YANDEX_VERIFICATION` (или старые `NEXT_PUBLIC_*`), manifest, viewport/theme-color.
- Технические маршруты: `app/sitemap.ts` (статические разделы + published посты), `app/robots.ts` (закрыты `/api`, `/python-api`, `/profile`, `/tools/tracker`, storybook), `app/manifest.ts`, `app/(main)/blog/rss.xml/route.ts`.
- OG-картинки генерируются через `next/og`: `app/opengraph-image.tsx`, `app/twitter-image.tsx`, `app/(main)/blog/[slug]/opengraph-image.tsx` (+ twitter). У постов с обложкой используется обложка, иначе — сгенерированная карточка.
- JSON-LD: `Person` + `WebSite` + `ProfilePage` + `ItemList` (навигация) на главной; `AboutPage`/`ProfilePage` на About/CV; `CollectionPage` + `ItemList` на Labs/Blog; `BlogPosting` + `BreadcrumbList` в постах; `WebApplication` в practice-разделах.
- Видимые хлебные крошки на страницах постов; футер с текстовыми ссылками на все разделы; на главной — блок «Sections» с описательными ссылками (Labs, Blog, Tools, CV, About, Film themes) для внутренней перелинковки и sitelinks.
- Исправлен SSR: `Providers` больше не возвращает `null` до клиентского эффекта — локализованные сообщения приходят с сервера, поэтому HTML страниц содержит контент, заголовки и JSON-LD (раньше краулер видел пустой shell).
- Axios timeout 10s, чтобы sitemap/SSR не зависали при недоступном Strapi. `poweredByHeader: false`.
- Проверено в production-сборке: `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/blog/rss.xml`, `og:image`, `twitter:image`, JSON-LD, EN/RU (`<html lang>` из cookie), 404 для неизвестных путей.

**Подключение Google Search Console и Яндекс Вебмастера:**
- Яндекс: файл подтверждения лежит в `client/public/yandex_cf75a4235b5a491b.html` и отдаётся по адресу `https://cv-emil.vercel.app/yandex_cf75a4235b5a491b.html`. В Вебмастере достаточно нажать «Подтвердить» (файл уже в деплое). Дополнительно в HTML выводится `<meta name="yandex-verification">`.
- Google: `cv-emil.vercel.app` — домен Vercel, DNS-записи менять нельзя, поэтому проверка через TXT-запись для ресурса-домена недоступна. Нужно добавить ресурс с префиксом URL `https://cv-emil.vercel.app/` и подтвердить его HTML-тегом.
- Значения подтверждения берутся из `GOOGLE_SITE_VERIFICATION` / `YANDEX_VERIFICATION` (или старых `NEXT_PUBLIC_*`), а при их отсутствии — из публичных констант в `client/app/layout.tsx`, поэтому подтверждение работает и без настройки env в Vercel.
- После деплоя отправить `https://cv-emil.vercel.app/sitemap.xml` в Google Search Console и Яндекс Вебмастер; в Яндексе дополнительно включить «Переобход страниц».
- Коды подтверждения публичны по своей природе — мета-теги и файл видны в HTML, это нормально.

Примечание: sitelinks под поисковой выдачей Google не настраиваются вручную — они появляются автоматически при понятной структуре разделов, внутренних ссылках, sitemap и уникальных title/description (всё это уже добавлено).

---

## Порядок приоритетов (рекомендуемый)

0 → 1 → 2 → 3 → 4 → 5 → 6 → 7  

Параллелить можно: **4** с **2/3**; **5** с **4**.  
**6** только после стабильных tokens из **5**.

---

## Obsidian через MCP

В Cursor **сейчас нет** подключённого Obsidian MCP. Подключается локально.

### Рекомендуемый способ (официальный плагин)

1. В Obsidian: Community plugins → **Local REST API** (`obsidian-local-rest-api`) — у него встроенный MCP endpoint.
2. Включить плагин, скопировать **API key**.
3. Для простоты с сертификатами: Settings → Local REST API → **Enable HTTP server** (порт `27123`).
4. Добавить в Cursor MCP config (`~/.cursor/mcp.json` или проектный `.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "obsidian": {
      "url": "http://127.0.0.1:27123/mcp/",
      "headers": {
        "Authorization": "Bearer <YOUR_API_KEY>"
      }
    }
  }
}
```

HTTPS вариант: `https://127.0.0.1:27124/mcp/` — нужно доверить локальный сертификат плагина.

5. Obsidian должен быть **запущен**; в Cursor перезапустить MCP / окно.
6. Структура vault (предложение):

```text
Projects/emil/
  TZ.md           # зеркало фаз ТЗ
  Decisions.md    # ADR / решения
  Ideas.md        # сырые идеи
  AI-sync.md      # выжимки из чатов
```

### Альтернатива
- `cyanheads/obsidian-mcp-server` или `mcp-obsidian` (через Local REST API) — если нужен отдельный процесс.
- FS MCP на папку vault — без REST, но Obsidian metadata/commands недоступны.

### Как жить с двумя хранилищами
- **`AI_CONTEXT.md`** — быстрый контекст агента в репо (всегда под рукой, gitignored).
- **Obsidian** — долгая база, связи, бэкап, ручное редактирование с телефона.
- После крупного чата: обновить `AI_CONTEXT.md`; по просьбе — прогнать sync в vault через MCP.

---

## Открытые вопросы

- [ ] Список пилотных фильмов для фаз 5–6?
- [ ] Tracker только personal или публичное demo с гостевым режимом?
- [ ] Blog на RU / EN / оба (i18n уже есть в client)?
- [x] n8n self-hosted или cloud? — поддерживаются оба: бот long polling (self-hosted) или webhook (cloud).
- [x] AI-провайдер: OpenRouter (`https://openrouter.ai/api/v1/chat/completions`), модель по умолчанию `openai/gpt-4.1-mini`
- [ ] Нужен ли авто-источник новостей (RSS/API) вместо `BLOG_TOPICS` + `BLOG_SOURCE_TEXT`?
- [ ] Путь к Obsidian vault на этой машине?

---

## Известные баги и долги

- About/CV на сайте ещё с устаревшими формулировками (3.5 years и т.п.) относительно PDF (4+).
- `/cv` сейчас по сути дублирует practice-list, а не структуру резюме.
- `Post.status` конфликтует с системным query-параметром Strapi (`draftAndPublish`) — есть warning; при желании переименовать в `workflowStatus` (нужна миграция данных).
- Telegram-бот хранит состояние Edit в памяти; после рестарта помогает reply-маркер, но сам state теряется.

---

## Лог чатов (краткие выжимки)

### 2026-12-05 — Cursor
- Тема: контекст-файл + переосмысление сайта по PDF-резюме
- Итог: создан `AI_CONTEXT.md` (gitignored); кейсы из резюме публиковать нельзя; план смещён на Labs + Blog + Tracker + Film themes; автопостинг через n8n/Telegram; Obsidian — через Local REST API MCP
- Файлы: `AI_CONTEXT.md`, `.gitignore`

### 2026-12-05 — Cursor
- Тема: идеи tracker, blog+n8n+Telegram, film pages + global theme
- Итог: собрано поэтапное ТЗ (фазы 0–7) в этом файле; инструкция MCP Obsidian
- Файлы: `AI_CONTEXT.md`

### 2026-12-05 — Cursor
- Тема: реализация фазы 1
- Итог: новый Home, `/labs`, About/CV без NDA-кейсов, nav Labs/Blog/Tools, stubs blog/tools; Obsidian MCP в сессии ещё error на discovery
- Файлы: `client/app/(main)/page.tsx`, `labs/`, `about/`, `cv/`, `blog/`, `tools/`, `navbar.tsx`, `data/index.tsx`, i18n, `next.config.ts`

### 2026-12-05 — Cursor
- Тема: фаза 2 Blog MVP + sync Obsidian
- Итог: Strapi `Post`, `/blog` + `/blog/[slug]`, bootstrap Public permissions, teaser на home; vault `Projects/emil/`
- Файлы: `backend/src/api/post/**`, `backend/src/index.ts`, `client/services/post.ts`, `client/app/(main)/blog/**`, `BlogPostCard`, `Markdown`

### 2026-12-09 — Cursor
- Тема: полный редизайн `/practice/pirates-of-the-caribbean`
- Итог: стиль «Admiralty Broadside» (чернильная бездна, кость, латунь, тонкие линии вместо карточек), шрифты Playfair Display + Golos Text, карта и штурвал без canvas, переключатель курсора компас/сабли
- Файлы: `pirates.module.css`, `pirates-of-the-caribbean.tsx`, `acts.tsx`, `skull-emblems.tsx`, `page.tsx`, `docs/pirates-of-the-caribbean-tz.md`

### 2026-12-05 — OpenCode
- Тема: фаза 2 Blog MVP — проверка и доведение до сборки
- Итог: перегенерированы Strapi-типы (`Post` появился в `contentTypes.d.ts`, без этого `strapi build` падал); client build + typecheck зелёные; обложки через `getStrapiMediaUrl`; home грузит ровно 2 поста; `/resume` → `/cv` перенесён в активный `next.config.mjs`
- Файлы: `backend/types/generated/contentTypes.d.ts`, `client/lib/utils.ts`, `client/services/post.ts`, `client/services/axios.ts`, `client/app/(main)/page.tsx`, `client/app/(main)/blog/**`, `client/components/shared/blog-post-card.tsx`, `client/next.config.mjs`

### 2026-12-05 — OpenCode
- Тема: фаза 3 — n8n + Telegram approval
- Итог: standalone Telegram-бот (`telegram-bot/`, Node 20+, без зависимостей): whitelist (fail-closed, `*` только для локальных тестов), `/draft`, `/pending`, превью, Publish/Edit/Reject, webhook `/webhooks/draft` для n8n, long polling или Telegram webhook; n8n workflow `automation/n8n/blog-draft.workflow.json` создаёт/обновляет Post `pending_review` (`?status=draft`) и отправляет в бота. Добавлен статус `rejected`. Исправлено: Strapi 5 по умолчанию публикует созданную запись, поэтому и бот, и n8n явно передают `status=draft`.
- Файлы: `telegram-bot/**`, `automation/n8n/**`, `backend/src/api/post/content-types/post/schema.json`, `client/types/post.ts`, `backend/types/generated/contentTypes.d.ts`, `.gitignore`

### 2026-12-06 — OpenCode
- Тема: фаза 3b — AI-автопостинг + фикс кнопки Telegram
- Итог: добавлен `blog-autopost.workflow.json` (schedule → recent published posts → OpenAI-compatible AI → `pending_review` → Telegram); дедупликация по заголовкам/slug, настройки через `BLOG_*` и `AI_*` env. В боте `isPublicHttpUrl`: кнопка «Открыть на сайте» и media-URL добавляются только для публичных HTTP(S), `localhost`/приватные адреса больше не ломают `editMessageText`.
- Файлы: `telegram-bot/src/format.js`, `telegram-bot/src/bot.js`, `telegram-bot/src/index.js`, `telegram-bot/README.md`, `telegram-bot/.env.example`, `automation/n8n/blog-autopost.workflow.json`, `automation/n8n/README.md`, `Readme.md`
- n8n установлен локально: `n8n@1.123.103` (Node 22.13; ветка 2.x требует Node ≥22.16/24). Оба workflow импортированы, UI — http://localhost:5678. Добавлены `automation/n8n/env.example`, `start-n8n.ps1/.cmd`, `import-workflows.ps1/.cmd`; локальный `.env` — gitignored (в нём уже были AI/BLOG-настройки, добавлены Strapi/Telegram-ключи).
- В `%USERPROFILE%\.n8n` уже была база n8n 1.117.3 с owner-аккаунтом (создан 2025-11-01). Миграции до 1.123.103 прошли; workflow привязаны к существующему personal project, новый аккаунт создавать не нужно.
- В `automation/n8n/.env` подтянуты `STRAPI_URL`, `STRAPI_API_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_BOT_WEBHOOK_SECRET`, `TELEGRAM_BOT_WEBHOOK_URL` из `telegram-bot/.env`; `BLOG_WEBHOOK_SECRET` сгенерирован; AI-ключ уже был в `.env`. n8n запущен detached, healthz 200; workflow готовы к Execute, но реальный прогон не делался (создаст черновик и сообщение в Telegram).
- AI переключён на OpenRouter: `AI_CHAT_URL=https://openrouter.ai/api/v1/chat/completions`, `AI_MODEL=openai/gpt-4.1-mini`. Ключ проверен прямым запросом (JSON-ответ получен). `env.example`, README и n8n перезапущен с новым env. Добавлены `stop-n8n.ps1/.cmd`.
- UI бота: постоянная нижняя клавиатура «✍️ Написать пост» (визард заголовок → текст) и «🤖 Сгенерировать» (POST в n8n webhook `blog-generate`), команда `/generate`. После Publish кнопка меняется на «✅ Опубликовано» (callback-заглушка), после Reject — «🗑 Отклонено»; ссылка «Открыть на сайте» остаётся отдельной строкой. Логика вынесена в `buildFinishedMessage`.
- n8n: в `blog-autopost.workflow.json` добавлены `Generate Webhook` (`POST /webhook/blog-generate`, responseMode=onReceived) и `Check generate secret` (header `x-generate-secret`, env `BLOG_GENERATE_SECRET`). Workflow активирован, webhook проверен (200). `BLOG_GENERATE_SECRET` и `N8N_GENERATE_WEBHOOK_SECRET` сгенерированы и синхронизированы; бот перезапущен на 8080, health 200.
- `TELEGRAM_BOT_WEBHOOK_SECRET` — произвольная случайная строка (не токен Telegram), защищает `POST /webhooks/draft`; должна совпадать в bot и n8n env.
- Отмена редактирования: подсказка после «✏️ Редактировать» содержит inline-кнопку «❌ Отменить редактирование» (`cancel_edit:<id>`); в нижней клавиатуре добавлена «❌ Отменить», которая очищает и edit-, и draft-состояние. `/cancel` работает так же.
- Phase 3b проверена на реальных ключах: webhook-запуски n8n #5 и #6 (`mode=webhook`) успешны, создан `pending_review` пост `klh7yg8h6jre8nuuuj5hn29t` (title/slug/body заполнены), финальный Telegram HTTP — 200. В Strapi сейчас: 1 pending_review, 2 published (кастомный status), 1 rejected.
- Полный цикл Publish подтверждён: пост `typical-typescript-mistakes-in-nextjs` (`source=n8n`, создан 13:11:13) опубликован в 13:11:55 через Telegram-кнопку и отдаётся на `/blog/typical-typescript-mistakes-in-nextjs` (HTTP 200). Edit-cancel и новая нижняя кнопка «❌ Отменить» ждут ручной проверки в Telegram.
- n8n v2: Node 24.12.0 установлен через nvm-windows, n8n 2.50.7 — локально в `%LOCALAPPDATA%\n8n-v2` (не глобально, чтобы не ломать backend на Node 22). `n8n-runtime.ps1` предпочитает v2 и подставляет Node 24; fallback — глобальный v1. Для установки нужен Node 24 первым в `PATH`: `isolated-vm` имеет prebuild только под Node 24 (abi137), под Node 22 npm пытается собрать его через node-gyp и падает без Visual Studio. Перед первым запуском v2 — `automation/n8n/backup-n8n.cmd` (копия `%USERPROFILE%\.n8n` в `automation/n8n/backups/`, папка gitignored). Все `.ps1` в `automation/n8n` сохранены в UTF-8 с BOM, иначе PowerShell 5.1 читает кириллицу как ANSI и ломает строки.
- Миграция на n8n v2 выполнена 2026-12-06: бэкап `backups/n8n-20261206-164605`, n8n 2.50.7 запущен на Node 24, БД мигрирована. Оба workflow опубликованы (`active=1`, `activeVersionId`), генерация проверена: execution #8 success, создан `pending_review` пост `j2irjqs2yliyueefa86ngnqw`, Telegram-превью отправлено. CLI `publish:workflow` работает только после первого старта v2 (иначе scopes владельца ещё v1 и публикация падает «without permissions»). В логах v2: Python task runner недоступен (не используется), npm-пакет n8n 2.x получает только security-фиксы и в будущем заменяется Docker-образом; `binaryData` переименуют в `storage` в v3.

### 2026-12-06 — OpenCode
- Тема: фаза 4 — Time tracker MVP (backend + UI, без Telegram auth)
- Backend: Django app `tracker` (`Project`, `Task`, `TimeEntry`), DRF-роутер `/api/tracker/`, `StrapiJWTAuthentication` + session-auth, ownership на уровне queryset/сериализатора. Один активный таймер — partial unique constraint `tracker_one_active_timer_per_user` (+ проверка `ended_at` после старта).
- API: `me/`, CRUD `projects/` и `tasks/`, `time-entries/`, `active/`, `start/`, `stop/`, `summary/` (сегодня/всего, по проектам, 7 дней). 9 тестов проходят.
- UI: `/tools/tracker` — проекты → задачи → Start/Stop, живой таймер, суммы «Today/All time», график за 7 дней, последние записи, создание проекта/задачи, отметка задачи выполненной. Активный таймер восстанавливается после reload. Ссылка добавлена на `/tools` (en/ru).
- Локальная разработка переведена на SQLite (`python-backend/db.sqlite3`, gitignored), чтобы не зависеть от Neon. `.env` с Neon сохранён в `%TEMP%/opencode/python-backend.env.neon.bak`; миграция `tracker` в Neon пока не применена — `python manage.py migrate` к pooler падает `server closed the connection unexpectedly`, хотя прямой `psycopg2` работает. Для продакшна нужно повторить migrate с direct endpoint (без `-pooler`) или `CONN_MAX_AGE=0`.
- Документация: README — локальный SQLite, JWT от Strapi, таблица эндпоинтов трекера; AI_CONTEXT — чеклист фазы 4.
- Дальше: Telegram Mini App shell + Telegram Login Widget (`/api/auth/telegram/webapp/`, `/api/auth/telegram/login/`).

### 2026-12-07 — OpenCode
- Тема: фаза 4 — Telegram Mini App shell, вход через Telegram, session-auth.
- Backend: Django app `telegram_auth` — `TelegramAccount`, HMAC-валидация `initData` (`secret = HMAC_SHA256(key="WebAppData", msg=bot_token)`) и Login Widget (`secret = SHA256(bot_token)`), TTL `TELEGRAM_AUTH_MAX_AGE` (Widget) / `TELEGRAM_WEBAPP_AUTH_MAX_AGE` (Mini App), replay-защита Login Widget через `django.core.cache`. Эндпоинты: `telegram/webapp/`, `telegram/login/`, `telegram/config/`, `csrf/`, `me/`, `logout/`.
- Пользователи: find-or-create Django User `tg_<telegram_id>` + `TelegramAccount`; Strapi JWT остаётся приоритетным, если он есть. Сессия — HttpOnly cookie + CSRF для unsafe-запросов.
- CORS: `CORS_ALLOW_ALL_ORIGINS=False`, explicit `CORS_ALLOWED_ORIGINS`/`SITE_ORIGIN`, `CORS_ALLOW_CREDENTIALS=True`, разрешён `X-Telegram-Init-Data`; `SESSION_COOKIE_SECURE` для продакшна.
- Frontend: `TelegramProvider` + `TelegramScript` в корневом layout (`ready`, `expand`, тема, viewport/safe-area, BackButton, `telegram:ready`); auth-контекст: Strapi → Django session → `initData` auto-login; Login Widget в login dialog (показывается только при `bot_username`); `trackerApi` с `withCredentials` и CSRF.
- Bot: `TELEGRAM_WEBAPP_URL` → `setChatMenuButton` и кнопка «📱 Открыть приложение»; добавляются только для публичного HTTP(S).
- Проверено: `python manage.py test telegram_auth tracker` — 18 OK; `npx tsc --noEmit`; `node --check`; локально в браузере — auto-login по симулированному `initData` без reload, создание проекта/задачи, Start/Stop, восстановление таймера после reload, logout, обычный браузер без Telegram (страницы и login dialog без пустого виджета), CORS/credentials.
- Ограничения: миграции `tracker`/`telegram_auth` в Neon не применены (`server closed the connection unexpectedly`); `TELEGRAM_LOGIN_BOT_USERNAME` и `TELEGRAM_WEBAPP_URL` пусты, BotFather `/setdomain` не выполнен — Login Widget скрыт, Menu Button не настраивается; реальный iOS/Android/WebView не проверен без публичного HTTPS.
- Трекер: добавлены редактирование и удаление проектов/задач в UI `/tools/tracker` — inline-редактор названия и цвета проекта, переименование задачи, подтверждение удаления через `AlertDialog`. API-клиент: `updateProject`, `deleteProject`, `deleteTask`; backend уже поддерживал `PATCH/DELETE` через ModelViewSet. Удаление проекта каскадно удаляет задачи и записи времени, удаление задачи сохраняет записи (`task = null`).
- Исправлен гонка-запрос: после удаления выбранного проекта задачи больше не запрашиваются для несуществующего `project` (400), query удаляется из кеша, а `tasksQuery` включается только для проекта из списка.
- Проверено: 14 backend-тестов трекера (добавлены ownership/update/delete/cascade тесты), `npx tsc --noEmit`; в браузере — переименование проекта и задачи, смена цвета, отмена редактирования, удаление задачи и проекта с подтверждением, отсутствие ошибок в консоли.
- Дальше: применить миграции к Neon (direct endpoint или monkeypatch `MigrationRecorder.has_table`), задать username/webapp URL, `/setdomain`, перезапустить бота; deep links и `openLink`; rate limit на auth.

### 2026-12-07 — OpenCode (навигация и CV)
- Навигация: активный раздел подсвечивается через `usePathname` + `aria-current="page"` (`bg-primary/10 text-primary`); вложенные маршруты (`/tools/tracker`, `/blog/[slug]`) подсвечивают родительский пункт.
- Мобильная навигация: социальные иконки, разделители и текстовые подписи скрыты до `sm`, иконки/кнопки уменьшены до 32px (`size-8`), dock ужат до `px-1`; на ширине 360px dock занимает ~298px и не переполняет экран, на 320px тоже помещается.
- Главная: с кнопки Tools убрана пометка «Скоро»/«Soon», добавлена стрелка.
- CV: страница полностью переписана под PDF «Резюме Ибраимов Э.И.» — контакты, «О себе», опыт с 5 проектами Multikey, стек по каждому проекту, образование, курсы, навыки. Данные вынесены в `client/data/cv.ts` (ru/en), контакты кликабельны: `tel:`, `https://t.me/tg_emil`, `mailto:`, GitHub (внешние — `target="_blank" rel="noopener noreferrer"`).
- CV больше не зависит от Strapi/Labs: убраны блок «Навыки → Labs», `ShareResumeButton`, `FiltersProvider`-layout и запрос `getSkills`; страница рендерится без ошибок при выключенном Strapi.
- Проверено: `npx tsc --noEmit`; в браузере — активные пункты для `/`, `/labs`, `/blog`, `/tools/tracker`, `/about`, `/cv`, отсутствие «Скоро» на главной, RU/EN CV без ошибок в консоли, кликабельные контакты, мобильный dock на 360px.
