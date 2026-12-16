# SPEC — техническая спецификация «Folio»

## 1. Стек

| Слой | Технология | Почему |
|---|---|---|
| Фреймворк | Next.js 16 (App Router), React 19, TypeScript | Route Handlers для AI/экспорта, деплой на Vercel |
| Состояние | Zustand + собственная история Undo/Redo | Мелкие подписки, простой снапшот-стек |
| Хранилище клиента | IndexedDB (`idb-keyval`) | Фото и десятки проектов не влезают в localStorage |
| DnD | `@dnd-kit/core` + `@dnd-kit/sortable` | Доступный (клавиатура), работает в списках разделов и элементов |
| Валидация | `zod` | Схемы ответов LLM и тел запросов |
| PDF | `playwright-core` (локально Chromium) / `@sparticuz/chromium` (Vercel) | Векторный PDF из того же HTML, что и превью |
| DOCX | `docx` | Нативный редактируемый Word |
| Импорт | `unpdf` (PDF → текст), `mammoth` (DOCX → текст) | Работают в serverless |
| ZIP | `jszip` | Экспорт статического сайта на клиенте |
| Diff | `diff` (word-level) | Сравнение «до/после» |
| Хранилище портфолио | Vercel Blob (`@vercel/blob`), fallback — файловая система `.data/` | Облако в проде, ноль настройки локально |
| Шрифты | `@fontsource/*` (с кириллицей), самохостинг | Нет зависимости от Google Fonts при сборке/PDF |
| Тесты | Playwright (`@playwright/test`) | E2E ключевых сценариев |

## 2. Структура проекта

```
folio/
├─ docs/                     PRD.md, SPEC.md, TASKS.md
├─ app/
│  ├─ layout.tsx, globals.css
│  ├─ page.tsx                Дашборд проектов
│  ├─ editor/[id]/page.tsx    Редактор резюме
│  ├─ site/[id]/page.tsx      Конструктор портфолио
│  ├─ print/page.tsx          Чистый рендер листов для PDF (Chromium)
│  ├─ p/[slug]/route.ts       Опубликованное портфолио (HTML)
│  ├─ trainer/[token]/page.tsx Веб-тренажёр (fallback без Telegram)
│  └─ api/
│     ├─ ai/route.ts          POST: все AI-задачи
│     ├─ ai/status/route.ts   GET: провайдеры, модели, наличие ключей
│     ├─ extract/route.ts     POST multipart: PDF/DOCX/TXT → текст
│     ├─ export/pdf/route.ts  POST: ResumeDoc → application/pdf
│     ├─ publish/route.ts     POST/DELETE: публикация портфолио
│     ├─ p/[slug]/pdf/route.ts GET: PDF опубликованного резюме
│     └─ trainer/route.ts     POST: handoff в тренажёр → ссылка
├─ components/                UI: editor/, preview/, ai/, site/, ui/
├─ lib/
│  ├─ types.ts               Модель данных
│  ├─ defaults.ts            Пустой/пример документа, каталог разделов
│  ├─ store.ts               Zustand: проекты, текущий документ, история
│  ├─ templates/             5 шаблонов резюме + реестр + пагинация
│  ├─ ai/                    providers (gemini, groq, mock), router, prompts, guard
│  ├─ match.ts               Детерминированный расчёт совпадения
│  ├─ portfolio/             Генератор статического сайта (HTML/CSS/JS-строки)
│  ├─ export/docx.ts, zip.ts
│  └─ storage.ts             Blob / FS драйвер
└─ tests/e2e/*.spec.ts
```

## 3. Модель данных (`lib/types.ts`)

```ts
type SectionType = 'summary'|'experience'|'education'|'courses'|'certificates'|'skills'
                 |'languages'|'projects'|'references'|'custom';

interface ResumeData {
  basics: { photo?: string /*dataURL*/; fullName; title; city; email; phone; website;
            socials: {id,label,url}[]; summary };
  experience:   {id, position, company, city, start, end, current, description, achievements: string[]}[];
  education:    {id, institution, degree, field, start, end, description}[];
  courses:      {id, name, provider, year}[];
  certificates: {id, name, issuer, year, url}[];
  skills:       {id, name, level /*0-5*/, group}[];
  languages:    {id, name, level}[];
  projects:     {id, name, role, description, url, image?, tags: string[]}[];
  references:   {id, name, position, company, contact}[];
  custom:       Record<sectionId, {id, title, subtitle, description}[]>;
}
interface SectionConfig { id; type: SectionType; title; visible: boolean }
interface Design { template: TemplateId; accent; background; text; headingFont; bodyFont;
                   fontSize /*pt*/; lineHeight; pageMargin /*mm*/; sectionGap /*px*/; showPhoto; }
interface ResumeDoc { data: ResumeData; sections: SectionConfig[]; design: Design; locale }
interface SiteSettings { template: 'atelier'|'grid'|'mono'; accent; font; animation: 'none'|'soft'|'bold';
                         sections: {id, visible}[]; publishedSlug?; publishedAt? }
interface Project { id; name; createdAt; updatedAt; doc: ResumeDoc; site: SiteSettings;
                    versions: {id, label, createdAt, doc}[]; parentId?; vacancyLabel?;
                    vacancy?: {text; analysis?: MatchResult} }
```

Порядок разделов задаётся массивом `sections`. Шаблон решает, в какую колонку попадает раздел
(`template.columnOf(type)`), порядок внутри колонки — глобальный порядок пользователя.

## 4. Шаблоны и пагинация

Шаблон = метаданные (`lib/templates.ts`: `side[]` — разделы боковой колонки, `sidePosition`, `skillsStyle`,
`defaults` дизайна) + каркас страницы и шапка (`components/resume/Resume.tsx`) + CSS (`components/resume/resume.css`,
префикс `.rs-<id>`). Элементы разделов общие (`Blocks.tsx`), а композицию задают каркас и CSS — поэтому превью,
печать и PDF используют один и тот же код.
**Алгоритм пагинации** (`components/resume/Resume.tsx`, `ResumeView`):
1. Документ разбивается на *блоки*: заголовок раздела склеен с первым элементом (keep-with-next), далее каждый элемент — отдельный блок.
2. В скрытом слое измерения рендерятся: пустой каркас первой страницы и последующей (для доступной высоты колонок)
   и все блоки в колонках той же ширины (`height:auto`).
3. Блоки каждой колонки жадно упаковываются в страницы независимо; число страниц = max по колонкам.
4. Повторное измерение — при изменении данных/дизайна и после `document.fonts.ready`.
5. «Уместить»: пошаговое уменьшение `fontSize` (−0.25 pt, ≥ 8.5) и `sectionGap`, пока число страниц не уменьшится.

Inline-редактирование: компонент `<Field path="experience.2.position">` — `contentEditable="plaintext-only"`,
коммит в стор на `input` (с коалесценцией истории 600 мс); пока поле в фокусе, его HTML «заморожен», чтобы React не сбивал курсор. При активной подсветке вакансии вне фокуса текст
оборачивается в `<mark>` для совпавших ключевых слов.

## 5. Состояние, история, автосохранение
- `store.projects: Record<id, ProjectMeta>` + `store.current: Project`.
- `history.past / future` — снапшоты `ResumeDoc` (до 100). Правки текста в пределах 600 мс в одном поле объединяются.
- Автосохранение: подписка на `current` → debounce 500 мс → `idb.set('project:'+id)`; индикатор «Сохранено · 12:04».
- Снапшот версии создаётся вручную и автоматически перед применением AI-правок и импорта.

## 6. AI-слой

### 6.1 Провайдеры (`lib/ai/providers.ts`)
| Провайдер | Endpoint | Env |
|---|---|---|
| gemini | `POST {GEMINI_BASE_URL}/models/{GEMINI_MODEL}:generateContent` | `GEMINI_API_KEY`, `GEMINI_MODEL` |
| groq | `POST https://api.groq.com/openai/v1/chat/completions` | `GROQ_API_KEY`, `GROQ_MODEL=openai/gpt-oss-120b` |
| mock | детерминированные ответы для e2e | `AI_MOCK=1` |

Роутер: `mode = auto|gemini|groq`. Исходящие запросы идут через `HTTPS_PROXY`, если он задан (undici `EnvHttpProxyAgent`). В `auto` порядок `AI_PRIMARY` → другой. Переход на следующий при: нет ключа,
HTTP ≥ 400, таймаут `AI_TIMEOUT_MS` (по умолчанию 45 000), невалидный JSON после 1 ремонта. Ответ:
`{ ok, result, provider, model, fallbackFrom?, warnings[] }`.

### 6.2 Задачи `POST /api/ai` — `{ task, mode, payload }`
| task | payload | result |
|---|---|---|
| `improve` | `{text, kind, tone?}` | `{text}` |
| `fix` | `{text}` | `{text}` |
| `tone` | `{text, tone}` | `{text}` |
| `summary` | `{resume}` | `{text}` — профиль из имеющихся фактов |
| `bullets` | `{position, company, description}` | `{achievements[]}` — с плейсхолдерами `[X]` вместо выдуманных цифр |
| `translate` | `{resume, target}` | `{resume}` (те же id) |
| `coverLetter` | `{resume, vacancy, tone}` | `{text}` |
| `analyzeVacancy` | `{vacancy}` | `{title, company, requirements:[{text, keywords[], kind, weight}]}` |
| `tailor` | `{doc, vacancy, missing[]}` | `{changes:[{path, before, after, reason, suspicious?}]}` |
| `parseResume` | `{text}` | `{resume: ResumeData}` |
| `trainerPlan` | `{title, missing[]}` | `{topics:[{skill, why, questions[]}]}` |

### 6.3 Анти-галлюцинации (`lib/ai/guard.ts`)
- System prompt: «используй только факты из входных данных; если данных нет — оставь плейсхолдер `[уточните]`».
- `tailor`: правки разрешены только для путей `basics.title|basics.summary|experience.*.description|experience.*.achievements.*|skills.*.name`(переупорядочивание).
  Навык в `after`, отсутствующий в исходном резюме, → правка отбрасывается с warning.
- Новые числа/проценты в `after`, которых нет в резюме, и **пропавшие** числа из `before` → флаг `suspicious` (подсвечивается в diff, по умолчанию не отмечено).
- Пути от модели нормализуются (`experience[0].description` → `experience.0.description`).
- Анализ вакансии: цитата-доказательство от AI засчитывается, только если дословно найдена в тексте резюме.

### 6.4 Расчёт совпадения (`lib/match.ts`)
- Нормализация: нижний регистр, ё→е, удаление пунктуации, простое стеммирование RU/EN (обрезка окончаний), словарь синонимов
  (`js↔javascript`, `postgres↔postgresql`, `k8s↔kubernetes`, …).
- Требование совпало, если ≥ 1 ключевое слово найдено в корпусе резюме (навыки ×1.0, опыт/проекты ×1.0, прочее ×0.8).
- `score = round(100 * Σ(weight·hit) / Σ weight)`, weight: must=3, nice=1, soft=1.
- Возвращает `matched[], missing[], keywordsFound[]` (для подсветки на листе) и ATS-рекомендации
  (детерминированные правила + AI-советы).
- Если AI недоступен — эвристическое извлечение требований (строки-списки + словарь технологий).

## 7. Экспорт / импорт
- **PDF** `POST /api/export/pdf {doc}`: запуск Chromium (`@sparticuz/chromium` при `VERCEL`, иначе локальный),
  `addInitScript(window.__FOLIO_DOC__=doc)`, `goto /print`, ожидание `[data-ready="1"]` и `document.fonts.ready`,
  `page.pdf({preferCSSPageSize:true, printBackground:true})`. Тот же Paginator → 1:1 с превью.
- **DOCX** (`lib/export/docx.ts`): клиентская генерация; шрифт/цвет шаблона; двухколоночные шаблоны → таблица 2 колонки без рамок.
- **Импорт** `POST /api/extract` (multipart, ≤ 8 МБ) → `{text}`; затем `parseResume` → предпросмотр → применить.

## 8. Портфолио
- `lib/portfolio/render.ts`: `renderSite(doc, settings, {pdfHref}) → {html, css, js}` — чистые строки, без фреймворка.
  Используется в iframe-превью (`srcDoc`), публикации и ZIP.
- Шаблоны: `atelier` (редакционный, крупная типографика), `grid` (карточки-бенто), `mono` (тёмный, моноширинный).
- Анимации: IntersectionObserver reveal; `prefers-reduced-motion` отключает.
- Публикация `POST /api/publish {slug?, doc, site}` → сохраняет `sites/<slug>.json` в Blob/FS, отдаёт `{slug, url}`.
  `GET /p/<slug>` — HTML; `GET /api/p/<slug>/pdf` — PDF резюме.

## 9. Тренажёр
`POST /api/trainer {title, vacancy, missing[], score}` → `token` (nanoid 16) + сохранение payload в хранилище.
- Если задан `TRAINER_WEBHOOK_URL` — payload отправляется POST’ом во внешний тренажёр.
- Ссылка: `https://t.me/<TRAINER_BOT_USERNAME>?start=<token>` при заданном боте, иначе `<APP_URL>/trainer/<token>`
  (веб-тренажёр с AI-планом вопросов по недостающим навыкам).

## 10. Переменные окружения (`.env.example`)
```
AI_PRIMARY=gemini            # gemini | groq
AI_TIMEOUT_MS=45000
GEMINI_API_KEY=
GEMINI_MODEL=gemini-hydrogen
GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
AI_MOCK=0
BLOB_READ_WRITE_TOKEN=       # Vercel Blob; пусто → .data/
TRAINER_BOT_USERNAME=
TRAINER_WEBHOOK_URL=
NEXT_PUBLIC_APP_URL=
```

## 11. Дизайн-система UI
Тёплая «бумажная» нейтраль (`#F4F1EA`), чернильный текст (`#1B1A17`), один акцент — киноварь (`#D2462C`),
вспомогательный — зелёный «ОК» (`#2F6B4F`). Тонкие линейки 1px вместо теней, радиусы 6px, PT Serif / Literata для
заголовков, IBM Plex Sans для интерфейса, JetBrains Mono для меток и чисел. Никаких градиентов и стекла.

## 12. Тестирование (Playwright, `AI_MOCK=1`)
| Спека | Проверяет |
|---|---|
| `dashboard.spec` | создание, переименование, дублирование, удаление, сохранение после перезагрузки |
| `editor.spec` | форма → превью, inline-правка, undo/redo, DnD разделов, скрытие, 5 шаблонов, многостраничность и «Уместить» |
| `ai.spec` | улучшение с diff и подтверждением, автоснимок версии, анализ вакансии, %, подсветка `<mark>`, отклонение выдуманного навыка, тренажёр, перевод, письмо, статус провайдеров |
| `export.spec` | PDF (`%PDF`, число страниц = превью, кириллица извлекается, встроенное фото), DOCX (таблица для 2 колонок), импорт DOCX → форма |
| `site.spec` | генерация, переключение устройств, публикация и открытие `/p/<slug>`, ZIP |
| `responsive.spec` | 390/820/1440: нет горизонтального скролла, мобильные вкладки |
