# Folio — AI-конструктор резюме A4 и сайтов-портфолио

Next.js 16 (App Router) · TypeScript · Gemini + Groq с fallback · векторный PDF · DOCX · публикация портфолио.

Документация: [PRD](docs/PRD.md) · [SPEC](docs/SPEC.md) · [TASKS](docs/TASKS.md)

## Быстрый старт

```bash
cd folio
npm install
cp .env.example .env.local   # впишите GEMINI_API_KEY и/или GROQ_API_KEY
npm run dev                  # http://localhost:3000
```

Без ключей приложение работает: конструктор, шаблоны, экспорт и анализ вакансии (локальным алгоритмом).
Для демо без сети: `AI_MOCK=1 npm run dev`.

PDF рендерится Chromium. Локально используется браузер Playwright (`npx playwright install chromium`,
либо путь в `CHROMIUM_PATH`).

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `AI_PRIMARY` | `gemini` или `groq` — первый провайдер в режиме «Авто» |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_BASE_URL` | Gemini (модель Hydrogen — укажите её id) |
| `GROQ_API_KEY`, `GROQ_MODEL` | Groq, по умолчанию `openai/gpt-oss-120b` |
| `AI_TIMEOUT_MS` | таймаут запроса к провайдеру, после него — fallback |
| `AI_MOCK` | `1` — детерминированные ответы (тесты) |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob для опубликованных портфолио и сессий тренажёра |
| `TRAINER_BOT_USERNAME` | имя Telegram-бота → ссылка `t.me/<bot>?start=<token>` |
| `TRAINER_WEBHOOK_URL` | POST payload (должность, вакансия, недостающие навыки) во внешний тренажёр |
| `NEXT_PUBLIC_APP_URL` | публичный URL для ссылок |

## Деплой на Vercel

1. Импортируйте репозиторий, Root Directory — `folio`.
2. Storage → Create → **Blob** и подключите к проекту (появится `BLOB_READ_WRITE_TOKEN`).
3. Добавьте ключи LLM в Environment Variables.
4. PDF-функции используют `@sparticuz/chromium` (настроено в `next.config.ts` и `vercel.json`, 1769 МБ памяти).
   Если включена Deployment Protection, задайте `VERCEL_AUTOMATION_BYPASS_SECRET`: функция PDF открывает `/print` своего деплоя.

## Тесты

```bash
npm run build
npx playwright test --trace off
```

17 сценариев (`tests/e2e`): дашборд, форма → превью, правка на листе и Undo/Redo, 5 шаблонов, DnD разделов,
многостраничность и «Уместить», AI с diff, анализ вакансии и подсветка, отклонение выдуманного навыка,
тренажёр, перевод, письмо, PDF/DOCX/импорт, портфолио (устройства, публикация, ZIP), адаптивность 390/820/1440.
Тесты поднимают сервер с `AI_MOCK=1` на порту 3100.

## Деплой на Netlify

1. `netlify.toml` уже в проекте (Next.js runtime подхватывается автоматически).
2. Переменные окружения сайта: `AI_PRIMARY=groq`, `AI_TIMEOUT_MS=8500` (лимит функций Free ≈10 с), `GROQ_MODEL`, `GEMINI_MODEL`, `FOLIO_STORAGE=netlify` (портфолио хранятся в Netlify Blobs), `NEXT_PUBLIC_APP_URL`, плюс ключи `GROQ_API_KEY` / `GEMINI_API_KEY`.
3. `netlify deploy --prod` (или подключите репозиторий в UI, base directory — `folio`).
4. Если серверный PDF не успевает за лимит функции, редактор автоматически переключается на печать в PDF средствами браузера.
