# Portfolio & Marketplace App — Fullstack Ecosystem

Комплексный веб-проект, объединяющий современное портфолио, CMS для управления контентом и Python-бэкенд для маркетплейса и строительных калькуляторов.

---

## 🏗 Архитектура проекта

Проект организован по схеме **Monorepo** и состоит из трех независимых сервисов:

```text
├── client/          # Frontend: Next.js 15/16 (App Router), React 19, TailwindCSS, Radix UI
├── backend/         # Content CMS: Strapi 5 (TypeScript, REST API, WebSockets, Uploads)
├── python-backend/  # Services & Marketplace: Django 5, Django REST Framework, WhiteNoise
├── Dockerfile       # Корневой Dockerfile для сборки Strapi на Amvera
└── amvera.yaml      # Конфигурация деплоя бэкенда на облако Amvera
```

### Технологический стек:
- **База данных**: [Neon Tech](https://neon.tech/) Serverless PostgreSQL (общая база данных для Strapi и Django).
- **Frontend**: Next.js (App Router), React 19, TanStack Query, Redux Toolkit, Lucide Icons, Radix UI.
- **CMS**: Strapi 5 (Node.js 22, TypeScript, автогенерация API).
- **Microservice / Marketplace**: Python 3.11+, Django REST Framework, JWT-аутентификация (совместимая с токенами Strapi).
- **Хостинг**:
  - Фронтенд (`client`) ➔ **Vercel**
  - CMS (`backend`) ➔ **Amvera Cloud** (Docker)
  - Сервис маркетплейса (`python-backend`) ➔ **Vercel** (Serverless WSGI)

---

## 💻 Локальный запуск (Local Development)

### Требования:
- Node.js >= 20.x (рекомендуется 22.x)
- Python >= 3.11
- npm / pip

---

### 1. Запуск Strapi CMS (`backend`)

1. Перейдите в папку бэкенда:
   ```bash
   cd backend
   ```
2. Установите зависимости:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Создайте файл `.env` на основе `.env.example`:
   ```bash
   cp .env.example .env
   ```
   *(Заполните параметры подключения к базе данных или оставьте SQLite по умолчанию `DATABASE_CLIENT=sqlite`)*.
4. Запустите в режиме разработки:
   ```bash
   npm run develop
   ```
   - Strapi API: `http://localhost:1337`
   - Админ-панель: `http://localhost:1337/admin`

---

### 2. Запуск Python Backend (`python-backend`)

1. Перейдите в папку сервиса:
   ```bash
   cd python-backend
   ```
2. Создайте и активируйте виртуальное окружение:
   - **Windows (PowerShell)**:
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   - **Linux / macOS**:
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```
3. Установите зависимости:
   ```bash
   pip install -r requirements.txt
   ```
4. Создайте `.env` и включите локальный дебаг:
   ```env
   DEBUG=True
   SECRET_KEY=django-insecure-local-dev-key
   # Локальная разработка: SQLite (файл создаётся автоматически)
   DATABASE_URL=sqlite:///db.sqlite3
   # Продакшн/общая БД: PostgreSQL (Neon)
   # DATABASE_URL=postgres://user:password@host:5432/dbname?sslmode=require
   JWT_SECRET=your-strapi-jwt-secret
   ```
   `JWT_SECRET` должен совпадать с `JWT_SECRET` Strapi: Django принимает JWT пользователя Strapi и создаёт локального пользователя `strapi_<id>`.
   Если `DATABASE_URL` не задан, Django также использует `db.sqlite3` рядом с `manage.py`.
5. Примените миграции:
   ```bash
   python manage.py migrate
   ```
6. (Опционально) Создайте суперпользователя:
   ```bash
   python manage.py createsuperuser
   ```
7. Запустите сервер:
   ```bash
   python manage.py runserver 8000
   ```
   - Marketplace API: `http://localhost:8000/api/marketplace/`
   - Time tracker API: `http://localhost:8000/api/tracker/`
   - Django Admin: `http://localhost:8000/admin/`

---

### 3. Запуск Frontend клиента (`client`)

1. Перейдите в папку клиента:
   ```bash
   cd client
   ```
2. Установите зависимости:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Настройте файл `.env`:
   ```env
   NEXT_PUBLIC_STRAPI_URL=http://localhost:1337
   NEXT_PUBLIC_API_URL=http://localhost:1337/api
   NEXT_PUBLIC_PYTHON_API_URL=http://localhost:8000
   ```
4. Запустите dev-сервер:
   ```bash
   npm run dev
   ```
   - Приложение откроется на: `http://localhost:3000`

---

## ⏱ Time tracker

Приватный трекер доступен на `http://localhost:3000/tools/tracker` и требует входа. Поддерживаются три способа:

- **Strapi JWT** (приоритетный): клиент отправляет `Authorization: Bearer <strapi-jwt>`, Django проверяет подпись общим `JWT_SECRET`.
- **Django-сессия** (после входа через Telegram): HttpOnly cookie + CSRF для unsafe-запросов.
- **Telegram Mini App**: приложение само валидирует `Telegram.WebApp.initData` и создаёт сессию.

API (`python-backend/tracker`), база `/api/tracker/`:

| Метод | Эндпоинт | Назначение |
| --- | --- | --- |
| `GET` | `me/` | текущий пользователь Django |
| `GET/POST/PATCH/DELETE` | `projects/` | проекты пользователя; удаление каскадно удаляет задачи и записи времени |
| `GET/POST/PATCH/DELETE` | `tasks/` | задачи проекта; удаление задачи сохраняет записи времени (`task = null`) |
| `GET` | `time-entries/` | последние записи времени |
| `GET` | `time-entries/active/` | активный таймер (или `null`) |
| `POST` | `time-entries/start/` | запустить таймер (`project`, опционально `task`) |
| `POST` | `time-entries/stop/` | остановить активный таймер |
| `GET` | `time-entries/summary/` | суммы за сегодня/всё время, по проектам и за 7 дней |

Правило «один активный таймер на пользователя» гарантируется partial unique constraint в БД. Локальные тесты: `python manage.py test tracker`.

### Вход через Telegram и Mini App

Django-приложение `python-backend/telegram_auth`:

| Метод | Эндпоинт | Назначение |
| --- | --- | --- |
| `POST` | `/api/auth/telegram/webapp/` | вход по `initData` из Telegram Mini App (заголовок `X-Telegram-Init-Data`) |
| `POST` | `/api/auth/telegram/link/` | создать одноразовую ссылку входа через бота (`tg://resolve?...`) |
| `GET` | `/api/auth/telegram/link/<token>/` | дождаться подтверждения в боте и получить Django-сессию |
| `POST` | `/api/auth/telegram/webhook/` | webhook бота: подтверждает вход по `/start login_<token>` |
| `POST` | `/api/auth/telegram/login/` | устаревший вход по данным Login Widget (оставлен для совместимости) |
| `GET` | `/api/auth/csrf/` | CSRF-токен для session-auth |
| `GET` | `/api/auth/me/` | текущий пользователь (Strapi JWT или Telegram-сессия) |
| `POST` | `/api/auth/logout/` | выход, очистка сессии |

- `initData` проверяется по HMAC-подписи с `TELEGRAM_BOT_TOKEN` и TTL `TELEGRAM_AUTH_MAX_AGE`. `initDataUnsafe` не используется.
- Вход на обычном сайте идёт через бота: сайт создаёт одноразовый токен, открывает `tg://resolve?domain=cv_emil_bot&start=login_<token>`, а после `/start` в боте подтверждает вход. Это не зависит от `telegram.org`/`oauth.telegram.org` (в некоторых сетях они недоступны) и работает в том числе внутри Telegram. Ссылка живёт `TELEGRAM_LOGIN_LINK_MAX_AGE` секунд, одноразовая; повторный poll возвращает `409`, истёкшая — `410`.
- Новый Telegram Login 2.0 (OIDC/попап, Client ID и Client Secret из BotFather) требует, чтобы браузер открыл `oauth.telegram.org/auth`. Если этот домен недоступен (как в текущей сети), используется вход через бота выше; Client Secret в клиент не попадает и для этого сценария не нужен.
- Webhook бота проверяет заголовок `X-Telegram-Bot-Api-Secret-Token`. Секрет берётся из `TELEGRAM_WEBHOOK_SECRET`, а если он не задан — детерминированно из `TELEGRAM_BOT_TOKEN`. Регистрация: `python manage.py set_telegram_webhook --url https://<backend>/api/auth/telegram/webhook/`.
- Telegram-пользователи создаются как Django User `tg_<telegram_id>` и связаны с `TelegramAccount`; один Telegram-аккаунт = один пользователь.
- Сессия — HttpOnly cookie (`SESSION_COOKIE_SECURE` в проде) + CSRF (`X-CSRFToken`). В браузере запросы к Django идут через same-origin прокси Next.js `/python-api/*` (см. `client/app/python-api/[...path]/route.ts`), поэтому cookie первого лица и не блокируются в Telegram WebView/Safari. CORS остаётся явным: `SITE_ORIGIN` / `CORS_ALLOWED_ORIGINS`, `CORS_ALLOW_CREDENTIALS=True`, разрешён заголовок `X-Telegram-Init-Data`.
- Mini App shell (`client/components/telegram/`) вызывается только при наличии `window.Telegram.WebApp.initData`: `ready()`, `expand()`, тема, viewport/safe-area, BackButton. В обычном браузере ничего не меняется. `telegram-web-app.js` отдаётся с нашего домена (`client/public/telegram/telegram-web-app.js`), чтобы не зависеть от доступности `telegram.org`.
- Кнопка «Войти через Telegram» на сайте показывается всегда; после подтверждения в боте страница автоматически подхватывает сессию. Если бот вернул кнопку «Открыть сайт» со ссылкой `?telegram_login=<token>`, вход завершится и в новой вкладке.
- Для Mini App нужен публичный HTTPS (`TELEGRAM_WEBAPP_URL`) и кнопка меню бота типа `web_app` — `python manage.py set_telegram_menu_button` (или вручную: Bot Settings → Menu Button). На `localhost` Telegram-вход не сработает — для локальной проверки можно подменить `window.Telegram.WebApp.initData`.

Переменные окружения backend: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_AUTH_MAX_AGE`, `TELEGRAM_LOGIN_BOT_USERNAME`, `TELEGRAM_WEBAPP_URL`, `TELEGRAM_LOGIN_LINK_MAX_AGE`, `TELEGRAM_WEBHOOK_SECRET` (опционально), `TELEGRAM_WEBHOOK_URL` (для команды), `SITE_ORIGIN`, `CORS_ALLOWED_ORIGINS`, `SESSION_COOKIE_SECURE`. Тесты: `python manage.py test telegram_auth tracker`.

---

## 🚀 Развёртывание в продакшн (Production Deployment)

### 1. Strapi CMS ➔ Amvera Cloud

Сборка Strapi настроена через корневой [Dockerfile](./Dockerfile) и [amvera.yaml](./amvera.yaml).

1. Создайте проект типа **Docker** в [Amvera Cloud](https://cloud.amvera.ru/).
2. Подключите Git-репозиторий (ветка `main`).
3. В разделе **Конфигурация** проверьте:
   - Сборка: `Dockerfile`
   - Порт: `1337`
   - Постоянное хранилище (Persistence): `/app/public/uploads`
4. В разделе **Переменные окружения** добавьте:
   ```env
   NODE_ENV=production
   NODE_OPTIONS=--dns-result-order=ipv4first
   HOST=0.0.0.0
   PORT=1337
   DATABASE_CLIENT=postgres
   DATABASE_URL=postgres://default:PASSWORD@NEON_HOST:5432/verceldb?sslmode=require
   DATABASE_SSL=true
   DATABASE_SSL_REJECT_UNAUTHORIZED=false
   # Public site URL(s) allowed by Strapi CORS (comma-separated)
   CLIENT_URL=https://cv-emil.vercel.app
   APP_KEYS=key1,key2,key3,key4
   API_TOKEN_SALT=generated_salt
   ADMIN_JWT_SECRET=generated_secret
   TRANSFER_TOKEN_SALT=generated_salt
   JWT_SECRET=generated_secret
   ```
5. Сделайте `git push origin main` — Amvera автоматически соберет контейнер на базе `node:22-alpine` и запустит Strapi.

---

### 2. Python Backend ➔ Vercel (Serverless WSGI)

Разворачивается как Serverless-функция Python 3.12 без Docker:

1. Зайдите в [Vercel](https://vercel.com/) ➔ **Add New...** ➔ **Project**.
2. Выберите репозиторий `portfolio-app`.
3. **ВАЖНО**: В настройках проекта найдите пункт **Root Directory**, нажмите **Edit** и выберите:
   ```text
   python-backend
   ```
4. В разделе **Environment Variables** укажите:
   ```env
   SECRET_KEY=your-production-django-secret
   DATABASE_URL=postgres://default:PASSWORD@NEON_HOST:5432/verceldb?sslmode=require
   DEBUG=False
   JWT_SECRET=your-strapi-jwt-secret
   ```
5. Нажмите **Deploy**. Vercel автоматически соберет зависимости через `uv` и запустит точку входа `config/wsgi.py`.

---

### 3. Frontend Client ➔ Vercel

1. В [Vercel](https://vercel.com/) создайте проект для клиента.
2. В **Root Directory** выберите:
   ```text
   client
   ```
3. В разделе **Environment Variables** укажите боевые URL сервисов:
   ```env
   NEXT_PUBLIC_STRAPI_URL=https://strapi-back-emilibramovich.waw0.amvera.tech
   NEXT_PUBLIC_API_URL=https://strapi-back-emilibramovich.waw0.amvera.tech/api
   NEXT_PUBLIC_PYTHON_API_URL=https://<your-python-backend>.vercel.app
   ```
4. Нажмите **Deploy**.
5. Если используются внешние изображения со Strapi, они уже разрешены в [next.config.ts](./client/next.config.ts) (`remotePatterns` для домена Strapi на Amvera).

---

## 🔑 Сводка переменных окружения (Environment Variables)

| Сервис | Переменная | Описание |
|---|---|---|
| **Strapi** | `DATABASE_URL` | Строка подключения к PostgreSQL (Neon DB) |
| **Strapi** | `DATABASE_SSL` | `true` (для облачных баз данных) |
| **Strapi** | `JWT_SECRET` | Ключ подписи токенов пользователей |
| **Strapi** | `APP_KEYS` | Секретные ключи приложения Strapi (через запятую) |
| **Python** | `DATABASE_URL` | Строка подключения к PostgreSQL |
| **Python** | `JWT_SECRET` | Тот же секрет JWT, что и в Strapi (для сквозной авторизации) |
| **Python** | `SECRET_KEY` | Секретный ключ Django |
| **Client** | `NEXT_PUBLIC_STRAPI_URL` | URL Strapi (без `/api`) |
| **Client** | `NEXT_PUBLIC_API_URL` | URL Strapi API (`<url>/api`) |
| **Client** | `NEXT_PUBLIC_PYTHON_API_URL` | URL Python/Django микросервиса |

---

## 📝 Настройка Strapi после деплоя (First Run Checklist)

1. Откройте `https://<ваш-домен-strapi>/admin` и зарегистрируйте аккаунт Super Admin.
2. Перейдите в **Settings** ➔ **Users & Permissions** ➔ **Roles** ➔ **Public**:
   - Отметьте `find` и `findOne` для публичных коллекций (`Skill`, `Company`, `Practice`, `Vacancy`, `Post`).
   - Нажмите **Save**.
   - При старте Strapi bootstrap также пытается выдать Public `find`/`findOne` для `Post`.
3. В **Content Manager** создайте и **ОПУБЛИКУЙТЕ (Publish)** записи.
4. Для блога (`Post`): заполните `title`, `slug`, `body` (markdown), выставьте **status = published**, затем **Publish**. Сайт: `/blog`, `/blog/[slug]`.

---

## 🤖 Автопостинг: Telegram-бот + n8n (фазы 3–3b)

Полный цикл: **черновик → Telegram-превью → Publish / Edit / Reject → сайт**.

- **Бот:** [`telegram-bot/`](./telegram-bot/README.md) — отдельный Node.js 20+ сервис без npm-зависимостей.
  - кнопки внизу **✍️ Написать пост**, **🤖 Сгенерировать** и **❌ Отменить**;
  - `/draft Заголовок` + текст — создать черновик;
  - `/generate` — AI-генерация по запросу;
  - `/pending` — посты на проверке;
  - кнопки Publish / Edit / Reject под превью; после публикации Publish становится «Опубликовано»;
  - whitelist через `TELEGRAM_ADMIN_IDS` (пустой список блокирует всех);
  - `POST /webhooks/draft` — приём черновиков от n8n.
- **n8n:** [`automation/n8n/`](./automation/n8n/README.md) — два workflow:
  - `blog-autopost.workflow.json` — по расписанию или webhook `blog-generate`: AI выбирает тему, пишет пост, создаёт черновик `pending_review` и отправляет его боту;
  - `blog-draft.workflow.json` — webhook для создания/обновления черновика из внешнего запроса.
- **AI:** OpenRouter по умолчанию (`https://openrouter.ai/api/v1/chat/completions`); подойдёт любой OpenAI-совместимый endpoint (`AI_CHAT_URL`, `AI_MODEL`, `AI_API_KEY`). Ключ хранится только в env n8n.
- **Strapi API token:** нужен для `find/findOne/create/update` Post; хранится только в env бота/n8n.

Быстрый старт:

```bash
cd telegram-bot
cp .env.example .env
# заполнить TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_IDS, STRAPI_API_TOKEN
npm start
```

Затем в Telegram: `/start` → кнопка **✍️ Написать пост** (заголовок, затем текст)
или **🤖 Сгенерировать** для AI-поста по запросу.

Локальный n8n (Windows, n8n v2 + Node 24; v1 поддерживается до 31.01.2027):

```powershell
nvm install 24.12.0
$node = Join-Path $env:APPDATA "nvm\v24.12.0"
$prefix = Join-Path $env:LOCALAPPDATA "n8n-v2"
$env:PATH = "$node;$env:PATH"
& "$node\npm.cmd" install --prefix $prefix n8n@2.50.7 --no-fund --no-audit

cd automation/n8n
if (-not (Test-Path .env)) { Copy-Item env.example .env }   # заполнить токены
.\backup-n8n.cmd
.\import-workflows.cmd
.\start-n8n.cmd
```

UI: http://localhost:5678. Подробнее — в [`automation/n8n/README.md`](./automation/n8n/README.md).

> Бот — long-running процесс (Docker/VPS). n8n в облаке должен видеть публичный URL бота; локально n8n может обращаться к `http://telegram-bot:8080`.