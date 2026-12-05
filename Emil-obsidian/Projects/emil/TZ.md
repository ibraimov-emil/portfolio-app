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

### 3 — n8n + Telegram
- draft → pending_review → Telegram approve/edit/reject → published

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
