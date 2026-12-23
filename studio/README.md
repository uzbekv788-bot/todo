# Usta Studio — конструктор сайтов и мини-CMS

Визуальный редактор блоков в духе Tilda / Elementor: адаптивные стили (Desktop / Tablet / Mobile), загрузка фото с автоматическим сжатием в WebP, контент на RU / UZ с ИИ-переводом, приём блоков из Chrome-расширения и выгрузка сайта в автономный ZIP.

![Редактор Usta Studio](docs/editor.png)

План, ТЗ и дизайн-система лежат в [`../PLAN.md`](../PLAN.md).

## Запуск

```bash
cd studio
npm install
cp .env.example .env      # ключи ИИ и токен импорта — по желанию
npm run dev               # http://localhost:3000
# или production:
npm run build && npm run start
```

Данные хранятся в `data/db.json` (локальная JSON-БД создаётся сама), фото — в `public/uploads/`. Для Neon / Supabase есть готовая схема `db/schema.sql`.

## Разделы

- `/` — редактор: библиотека блоков, слои, страницы, «Мои блоки из Chrome», медиа, шаблоны, тема; холст с Drag-and-Drop и правкой текста на месте; инспектор «Контент / Дизайн».
- `/cms` — записи (статьи или товары в UZS) и категории: таблица и шторка с редактированием RU | UZ.

Горячие клавиши: `Ctrl+Z` — отменить, `Ctrl+Shift+Z` / `Ctrl+Y` — повторить, `Esc` — снять выделение, `Delete` — удалить выделенный блок.

## Анимация и готовые секции

- **Дизайн → Анимация** у каждого блока: появление (проявление, снизу, масштаб, сбоку, шторка), скорость, реакция на наведение, параллакс фонового фото и кнопка «Проиграть ещё раз». Цифры в блоке показателей набегают сами.
- **Готовые секции** в библиотеке блоков: раскрывающийся кадр, стопка карточек, заполняющийся текст, вопросы и ответы, бегущая строка. Тексты есть на RU и UZ, по умолчанию цвета берутся из палитры сайта.
- Холст и экспорт используют один файл `public/motion.js` (в ZIP он входит в `app.js`). Без JavaScript и при системной настройке «уменьшить движение» всё содержимое видно сразу.
- Новая секция добавляется в `src/lib/presets.ts`. Чужие компоненты записывайте в `THIRD_PARTY.md`.

## API для Chrome-расширения

| Метод | URL | Описание |
|---|---|---|
| `OPTIONS` / `POST` | `/api/blocks/import` | приём блока (CORS открыт, см. `CORS_ALLOW_ORIGIN`) |
| `GET` | `/api/blocks/custom` | список импортированных блоков |
| `DELETE` | `/api/blocks/custom/:id` | удаление блока |

Если в `.env` задан `CMS_IMPORT_TOKEN`, нужен заголовок `x-cms-token: <токен>` или `Authorization: Bearer <токен>`.

```bash
curl -X POST http://localhost:3000/api/blocks/import \
  -H 'Content-Type: application/json' \
  -H 'x-cms-token: <токен>' \
  -d '{
    "name": "Промо-секция",
    "category": "cta",
    "sourceUrl": "https://example.com/promo",
    "previewImage": "data:image/png;base64,...",
    "html": "<section class=\"bg-white py-16 text-center\"><h2 class=\"text-4xl font-bold\" data-field=\"title\">Доставка за 2 часа</h2><a class=\"bg-indigo-600 text-white px-6 py-3 rounded-lg\" data-field=\"cta\">Заказать</a></section>",
    "designPrompt": "Центрированная промо-секция, индиго-акцент, жирный заголовок 48px",
    "fields": { "ru": { "title": "Доставка за 2 часа" }, "uz": {} },
    "autoTranslate": true
  }'
```

- `category`: `hero`, `features`, `pricing`, `testimonials`, `cta`, `footer` или `custom`.
- HTML очищается: удаляются `<script>`, `on*`-обработчики, `iframe` и `javascript:`-ссылки.
- Поля `data-field` без значений в `fields.ru` берутся из самого HTML. Для `<img data-field>` значением считается `src`.
- `autoTranslate: true` переводит RU → UZ при импорте. Если ключей ИИ нет или запрос не прошёл, блок всё равно сохраняется, а в ответе будут `translated: false` и `translationError`.

## Медиа

`POST /api/media/upload` (multipart, поле `file`): JPG / PNG / WebP / GIF / AVIF / HEIC до 10 МБ → ресайз до 1600px → `.webp`. Отдача идёт через `GET /api/media/file/:name`, поэтому фото работают и в `next dev`, и в `next start`. Ещё есть `GET /api/media` и `DELETE /api/media/:name`.

## ИИ-перевод

`POST /api/ai/translate` с телом `{ data, from: "ru", to: "uz" }` переводит любую JSON-структуру с сохранением ключей. Ссылки, телефоны и e-mail не трогает. Сначала используется Gemini (`GEMINI_API_KEY`), при ошибке — Groq (`GROQ_API_KEY`). Если нужная модель Groq недоступна, перебираются запасные модели.

> Если сервер работает за HTTP-прокси (корпоративная сеть), запускайте Node с `NODE_USE_ENV_PROXY=1`, иначе встроенный `fetch` пойдёт мимо прокси.

## Экспорт

Кнопка «Экспорт ZIP» собирает архив прямо в браузере:

```
index.html, <slug>.html        страницы
items/<slug>.html              статьи и товары
styles.css                     шрифты, база, переменные блоков, @media (max-width:1024px / 768px),
                               скомпилированный Tailwind Chrome-блоков, бренд-адаптация
app.js                         словарь RU/UZ, переключатель языка, фильтр категорий
assets/                        WebP-фото, встроенная графика, шрифты
```

Все пути относительные: архив открывается через `file://` и заливается на любой хостинг или GitHub Pages.

## Публикация на Netlify

`netlify.toml` уже настроен. В переменных проекта задайте:

- `STORAGE=blobs`: сайт, блоки и фото хранятся в Netlify Blobs;
- `STUDIO_PASSWORD`: пароль на вход (логин любой). Без него студия не откроется;
- `CMS_IMPORT_TOKEN`: токен для Chrome-расширения, заголовок `x-cms-token`;
- `GEMINI_API_KEY` или `GROQ_API_KEY`: для ИИ-перевода.

## Проверка качества

```bash
npm run lint
npx tsc --noEmit
npm run build
npm run start & npx playwright test --trace off   # 7 E2E-сценариев
```
