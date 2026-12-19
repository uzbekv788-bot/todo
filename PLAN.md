# Usta Studio — конструктор сайтов и мини-CMS

> «Usta» по-узбекски — мастер, ремесленник. Студия задумана как верстак: точный инструмент, а не витрина.
> Код живёт в папке `studio/`. Статичный демо-сайт PlayZone в корне репозитория не меняется.

---

## Часть 1. PRD — что и для кого

### 1.1 Проблема
Владельцам малого бизнеса в Узбекистане нужен двуязычный (RU/UZ) сайт: новости, магазин с ценами в сумах, лендинг или сайт услуг. Конструкторы вроде Tilda и Elementor дают тонкую вёрстку, но плохо работают с узбекским языком, не умеют брать блоки с других сайтов и привязывают к своему хостингу.

### 1.2 Пользователи
- **Верстальщик / фрилансер.** Собирает сайт из блоков, тонко настраивает отступы и адаптив, приносит понравившиеся секции с чужих сайтов через Chrome-расширение.
- **Контент-менеджер.** Ведёт статьи или товары с категориями на двух языках и пользуется ИИ-переводом.
- **Владелец.** Получает ZIP-архив, который можно открыть локально и залить на любой хостинг.

### 1.3 Цели и метрики
| Цель | Критерий |
|---|---|
| Сайт из шаблона за 10 минут | 4 стартовых шаблона с реальным RU/UZ контентом |
| Вёрстка уровня Tilda / Elementor | ≥ 30 параметров дизайна, у каждого — отдельные значения Desktop / Tablet / Mobile |
| Двуязычность | индикатор полноты RU ✓ / UZ ! на блоке, странице, записи и в экспорте |
| Автономный экспорт | ZIP работает с `file://` и на GitHub Pages: без 404, переключатель языка и фильтры работают |
| Импорт из Chrome | блок из POST-запроса сразу появляется в панели «Мои блоки из Chrome» |

### 1.4 Объём (MVP)
1. Визуальный редактор: 3 колонки, Drag-and-Drop, Undo / Redo, правка текста прямо на холсте, инспектор «Контент / Дизайн».
2. Адаптивные стили: Desktop 1280 / Tablet 768 / Mobile 390 → `@media (max-width:1024px)` и `@media (max-width:768px)`.
3. Медиабиблиотека: загрузка фото, авто-ресайз до 1600px и сжатие в WebP (sharp), отдача без 404.
4. Мини-CMS: статьи или товары (UZS), категории, лента записей с фильтрами.
5. Языки: интерфейс студии и контент на RU / UZ (латиница), ИИ-перевод через Gemini с запасным вариантом Groq.
6. API для Chrome-расширения: импорт, список и удаление кастомных блоков, санитизация, Tailwind-компиляция.
7. Экспорт в ZIP: страницы, `items/*.html`, `styles.css`, `app.js`, `assets/`.

### 1.5 Вне объёма
Многопользовательская работа, авторизация в студии, хостинг сайтов, оплата, произвольные формы.

---

## Часть 2. SPEC — как устроено

### 2.1 Стек
- Next.js 15 (App Router), React 19, TypeScript strict, Tailwind CSS 3.4 для интерфейса студии.
- Zustand: состояние редактора и история Undo / Redo через снимки.
- sharp: преобразование фото в WebP. sanitize-html: очистка импортированного HTML. node-html-parser: подстановка значений data-field.
- tailwindcss + postcss на сервере: runtime-компиляция классов Chrome-блоков (`POST /api/tailwind/compile`).
- JSZip и `react-dom/server` (renderToStaticMarkup): экспорт собирается в браузере из тех же React-компонентов, которые рисуют холст. Рендерер один.
- Хранилище: локальная персистентная JSON-БД `studio/data/db.json` (атомарная запись) и готовая схема `studio/db/schema.sql` для Neon / Supabase.
- Шрифты подключены локально (woff2 в `public/fonts`), поэтому студия и экспорт работают без интернета.

### 2.2 Модель данных (`src/lib/types.ts`)
```ts
type Lang = 'ru' | 'uz';
type Breakpoint = 'desktop' | 'tablet' | 'mobile';
interface StyleSettings {
  width: number; containerWidth: number; minHeight: number;          // % / px / px
  alignX: 'left'|'center'|'right'; alignY: 'top'|'center'|'bottom';
  layout: 'text-left'|'media-left'|'column'; columns: 1|2|3|4; gap: number;
  paddingTop; paddingBottom; paddingX; marginTop; marginBottom: number;
  radius; cardRadius; buttonRadius: number;                           // 999 = Pill
  borderWidth: number; borderColor: string; shadow: 'none'|'s'|'m'|'l'|'xl'; opacity: number;
  theme: 'light'|'muted'|'dark'|'accent'; bgColor: string; bgGradient: string;
  bgImage: string; overlay: number; textColor: string; accentColor: string;
  headingFont: 'auto'|'sans'|'serif'|'mono'; headingSize; bodySize: number;
  headingWeight: 400|500|600|700|800; lineHeight: number; letterSpacing: number;
}
interface Block {
  id: string; type: BlockType; hidden?: boolean;
  content: Record<Lang, Record<string, unknown>>;   // локализуемые тексты и списки
  media: Record<string, string>;                    // изображения, общие для обоих языков
  style: StyleSettings;
  responsive: { tablet?: Partial<StyleSettings>; mobile?: Partial<StyleSettings> };
  customBlockId?: string; adaptPalette?: boolean;   // для блоков из Chrome
}
interface Page { id; slug; title: Record<Lang,string>; blocks: Block[] }
interface Category { id; slug; name: Record<Lang,string> }
interface Item { id; slug; kind: 'article'|'product'; categoryId; image; price?: number;
  title, excerpt, body, badge: Record<Lang,string>; date; published }
interface Project { id; name; niche: 'news'|'shop'|'landing'|'corporate'; theme: SiteTheme;
  pages: Page[]; categories: Category[]; items: Item[]; updatedAt }
interface CustomBlock { id; name; category; sourceUrl; domain; previewImage; html;
  designPrompt; fields: Record<Lang, Record<string,string>>; translated: boolean; createdAt }
```

### 2.3 Генерация CSS (`src/lib/css.ts`)
- Каждый параметр стиля превращается в CSS-переменную блока: `#b-<id>{--pt:64px;--cols:3;…}`.
- Базовая таблица стилей сайта (`site.css`) берёт значения из переменных. Поэтому адаптив — это просто переопределение переменных.
- Режим `media` (экспорт): `@media (max-width:1024px){#b-x{…tablet}}` и `@media (max-width:768px){#b-x{…mobile}}`.
- Режим `container` (холст): те же правила внутри `@container site (…)`. Холст — это контейнер шириной 1280 / 768 / 390 px, поэтому превью точно повторяет экспорт без iframe.
- Скомпилированный Tailwind Chrome-блоков на холсте переписывается: `@media (min-width:X)` → `@container site (min-width:X)`.

### 2.4 API
| Метод | Маршрут | Назначение |
|---|---|---|
| GET / PUT | `/api/project` | текущий проект (автосохранение) |
| POST | `/api/project/template` | применить стартовый шаблон |
| OPTIONS / POST | `/api/blocks/import` | приём блока из расширения: CORS, `x-cms-token` или `Authorization: Bearer`, санитизация, `autoTranslate` |
| GET | `/api/blocks/custom` | список кастомных блоков |
| DELETE | `/api/blocks/custom/[id]` | удаление кастомного блока |
| POST | `/api/media/upload` | jpg / png / webp / gif / avif до 10 МБ → ресайз до 1600px → `.webp` в `public/uploads` |
| GET | `/api/media` | медиабиблиотека |
| DELETE | `/api/media/[filename]` | удаление файла |
| GET | `/api/media/file/[filename]` | динамическая отдача файла (работает в `next dev` и `next start`) |
| POST | `/api/ai/translate` | Gemini → fallback Groq, перевод JSON-структуры с сохранением ключей |
| POST | `/api/tailwind/compile` | runtime-компиляция Tailwind по HTML |

Ошибки возвращаются как `{ error: string }` с подходящим HTTP-кодом. Если ключи ИИ не заданы, `/api/ai/translate` отвечает 503, а импорт с `autoTranslate` всё равно сохраняет блок и помечает его `translated:false`.

### 2.5 Экспорт ZIP
`index.html`, `<slug>.html` для остальных страниц, `items/<slug>.html`, `styles.css` (шрифты, база, переменные блоков, @media, Tailwind, бренд-адаптация), `app.js` (словарь RU / UZ, переключатель языка с сохранением в localStorage, фильтр категорий), `assets/` (WebP-фото, встроенные SVG, шрифты). Все пути относительные, `/api/media/file/x.webp` переписывается в `assets/x.webp`.

### 2.6 Качество
После каждого этапа: `npm run lint`, `npx tsc --noEmit`, `npm run build`. В конце — E2E на Playwright (`e2e/studio.spec.ts`) по всем сценариям из раздела 7 ТЗ.

---

## Часть 3. DESIGN — визуальный язык «Верстак»

### 3.1 Принципы (защита от нейрослопа)
- Никаких фиолетовых градиентов, стеклянных эффектов, эмодзи вместо иконок и «AI-сияния».
- Один акцент — **хурма `#E2572B`**: выделение, линия вставки, активный контрол. Всё остальное — графит и бумага.
- Иерархию задают линии толщиной 1px, а не тени. Тень есть только у всплывающих слоёв (шторка, меню).
- Числа, размеры, слаги и цены набраны моноширинным шрифтом, как разметка на чертеже.

### 3.2 Токены
| Токен | Значение |
|---|---|
| `ink` | `#1C1B19` основной текст, тёмные плашки |
| `paper` | `#F4F1EA` фон студии · `#FBFAF6` поверхности панелей |
| `line` | `#DDD8CC` линии 1px · `#C9C3B4` линии при наведении |
| `muted` | `#6F6A60` вторичный текст |
| `accent` | `#E2572B` хурма · `#FBE3D9` акцентная подложка |
| `ok / warn` | `#2F7D4F` / `#B7791F` (RU ✓ / UZ !) |
| Шрифты | Manrope (интерфейс), IBM Plex Mono (числа, метки) |
| Плотность | строка контрола 28px, текст 12–13px, иконки 16px |
| Радиусы | 6px контролы, 8px панели и карточки |
| Движение | 140ms ease-out, только функциональное, учитывает `prefers-reduced-motion` |

### 3.3 Компоновка
- **Шапка (44px):** знак Usta · название проекта · выбор страницы | сегмент Desktop / Tablet / Mobile с подписями px | Undo / Redo | контент RU / UZ с индикатором | ИИ-перевод | CMS | Экспорт. Язык интерфейса переключается в правом углу.
- **Слева:** рельс 44px (Блоки, Слои, Страницы, Chrome, Медиа, Шаблоны) и панель 272px, у которой своя прокрутка.
- **Холст:** бумажный фон с точечной сеткой, по центру сайт заданной ширины, линейка с шириной в px. Выделенный блок — рамка 1.5px цвета хурмы, ярлык-вкладка «02 · HERO» и мини-тулбар ↑ ↓ ⧉ ◌ ✕. Линия вставки при Drag-and-Drop — хурма с кружками на концах.
- **Справа:** инспектор 300px, вкладки «Контент / Дизайн», переключатель брейкпоинта, секции-аккордеоны. Переопределённое на Tablet или Mobile значение помечается точкой цвета хурмы и сбрасывается отдельно.
- **CMS:** таблица со строками 32px, миниатюрами, моноширинными ценами «1 290 000 so‘m», чипами RU ✓ UZ ! и шторкой справа (две колонки RU | UZ).
- **Уведомления:** статус-строка внизу слева.

### 3.4 Шаблоны сайтов (визуально несхожие)
| Шаблон | Характер |
|---|---|
| **Новостной портал «Kundalik»** | газетный serif Lora, чёрно-белый с красной плашкой, плотная лента |
| **Магазин «Rishton Sopol»** (керамика, UZS) | тёплый терракот и кобальт, карточки товаров со скруглением 16px |
| **Бизнес-лендинг «Tezkor Logistika»** | тёмный hero, лаймовый акцент, крупный гротеск 800 |
| **Корпоративный сайт «Samarqand Audit»** | строгий navy и латунь, serif-заголовки, сетки услуг |

---

## Задачи

### Шаг 1. Визуальная основа
- 1.1 Каркас Next.js в `studio/`, Tailwind-токены «Верстак», локальные шрифты, `.env.example` и `.env`.
- 1.2 Оболочка студии: шапка, рельс, панели, холст, инспектор, независимая прокрутка трёх колонок.
- 1.3 Примитивы UI: Slider + NumberField, Segmented, ColorField, Accordion, Toggle, SlideOver, Toast-статус.
- 1.4 Словари интерфейса RU / UZ.

### Шаг 2. Блоки, шаблоны и рендер
- 2.1 Типы, дефолтные стили, генератор CSS (media / container).
- 2.2 Библиотека блоков (navbar, hero, features, feed, about, stats, testimonials, pricing, cta, contacts, footer, custom) и базовый `site.css`.
- 2.3 Четыре стартовых шаблона с реальным RU/UZ контентом и встроенной SVG-графикой.

### Шаг 3. Редактор
- 3.1 Store, Undo / Redo (Ctrl+Z / Ctrl+Shift+Z), автосохранение.
- 3.2 Холст: выделение, тулбар, правка текста на месте, Drag-and-Drop с линией вставки (библиотека → холст, перестановка, слои).
- 3.3 Инспектор «Контент»: поля, списки, изображения.
- 3.4 Инспектор «Дизайн»: все секции, редактирование по брейкпоинтам, сброс.

### Шаг 4. Медиа
- 4.1 API загрузки и отдачи, sharp → WebP.
- 4.2 ImageUploader (Drag-and-Drop, «Загруженные / Встроенные», URL).

### Шаг 5. Мини-CMS
- 5.1 Категории и записи (статьи / товары UZS), таблица и шторка RU | UZ.
- 5.2 Блок ленты с фильтрами категорий.

### Шаг 6. Chrome-интеграция
- 6.1 JSON-БД, `db/schema.sql`, API импорта / списка / удаления, CORS, токен, санитизация.
- 6.2 Панель «Мои блоки из Chrome»: живое превью, домен, категория, шторка с Design Prompt.
- 6.3 Рендер data-field на RU/UZ, Tailwind runtime, тумблер «Адаптировать под палитру сайта».

### Шаг 7. Языки и ИИ
- 7.1 `/api/ai/translate`: Gemini, затем Groq.
- 7.2 Перевод блока, страницы и записи, индикаторы полноты.

### Шаг 8. Экспорт
- 8.1 Модалка экспорта: проверка локализации, список файлов.
- 8.2 Сборка ZIP: страницы, записи, `styles.css`, `app.js`, `assets/`.

### Шаг 9. Качество
- 9.1 lint / tsc / build после каждого этапа.
- 9.2 E2E на Playwright по всем сценариям раздела 7.
