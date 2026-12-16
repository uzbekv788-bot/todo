import type {
  Design,
  Project,
  ResumeData,
  ResumeDoc,
  SectionConfig,
  SectionType,
  SiteSettings,
} from './types';

export function uid(prefix = ''): string {
  const r = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  return prefix ? `${prefix}_${r}` : r;
}

export const SECTION_CATALOG: { type: SectionType; title: string; hint: string }[] = [
  { type: 'summary', title: 'Профиль', hint: 'Коротко о себе и ценности для работодателя' },
  { type: 'experience', title: 'Опыт работы', hint: 'Должности, обязанности, достижения' },
  { type: 'education', title: 'Образование', hint: 'Вузы, степени, специальности' },
  { type: 'courses', title: 'Курсы', hint: 'Дополнительное обучение' },
  { type: 'certificates', title: 'Сертификаты', hint: 'Подтверждённые квалификации' },
  { type: 'skills', title: 'Навыки', hint: 'Технологии и компетенции' },
  { type: 'languages', title: 'Языки', hint: 'Уровни владения' },
  { type: 'projects', title: 'Проекты', hint: 'Пет-проекты, кейсы, открытый код' },
  { type: 'references', title: 'Рекомендации', hint: 'Контакты рекомендателей' },
  { type: 'custom', title: 'Свой раздел', hint: 'Волонтёрство, публикации, хобби…' },
];

export const FONTS: { id: string; label: string; kind: 'sans' | 'serif' | 'mono' }[] = [
  { id: 'Inter', label: 'Inter', kind: 'sans' },
  { id: 'IBM Plex Sans', label: 'IBM Plex Sans', kind: 'sans' },
  { id: 'Roboto', label: 'Roboto', kind: 'sans' },
  { id: 'Montserrat', label: 'Montserrat', kind: 'sans' },
  { id: 'PT Serif', label: 'PT Serif', kind: 'serif' },
  { id: 'Lora', label: 'Lora', kind: 'serif' },
  { id: 'Literata', label: 'Literata', kind: 'serif' },
  { id: 'Playfair Display', label: 'Playfair Display', kind: 'serif' },
  { id: 'JetBrains Mono', label: 'JetBrains Mono', kind: 'mono' },
];

export function fontStack(font: string): string {
  const f = FONTS.find((x) => x.id === font);
  const fallback = f?.kind === 'serif' ? 'Georgia, serif' : f?.kind === 'mono' ? 'monospace' : 'Arial, sans-serif';
  return `'${font}', ${fallback}`;
}

export const PALETTES: { name: string; accent: string; background: string; text: string }[] = [
  { name: 'Графит', accent: '#2B2B2B', background: '#FFFFFF', text: '#1F1F1F' },
  { name: 'Киноварь', accent: '#C2412B', background: '#FFFFFF', text: '#1E1B18' },
  { name: 'Сосна', accent: '#2F6B4F', background: '#FFFFFF', text: '#17201B' },
  { name: 'Индиго', accent: '#2E4A8B', background: '#FFFFFF', text: '#141A26' },
  { name: 'Слива', accent: '#6D3B6B', background: '#FFFDFB', text: '#221A21' },
  { name: 'Охра', accent: '#B07A1E', background: '#FFFCF5', text: '#231D12' },
  { name: 'Бирюза', accent: '#137C80', background: '#FFFFFF', text: '#122022' },
  { name: 'Бумага', accent: '#7A4E2D', background: '#FBF7EF', text: '#2A2119' },
];

export const BASE_DESIGN: Design = {
  template: 'classic',
  accent: '#2B2B2B',
  background: '#FFFFFF',
  text: '#1F1F1F',
  headingFont: 'PT Serif',
  bodyFont: 'PT Serif',
  fontSize: 10,
  lineHeight: 1.4,
  pageMargin: 16,
  sectionGap: 14,
  showPhoto: true,
};

export function defaultSections(): SectionConfig[] {
  const order: SectionType[] = [
    'summary',
    'experience',
    'education',
    'skills',
    'languages',
    'projects',
    'courses',
    'certificates',
  ];
  return order.map((type) => ({
    id: type,
    type,
    title: SECTION_CATALOG.find((s) => s.type === type)!.title,
    visible: true,
  }));
}

export function emptyData(): ResumeData {
  return {
    basics: {
      fullName: '',
      title: '',
      city: '',
      email: '',
      phone: '',
      website: '',
      socials: [],
      summary: '',
    },
    experience: [],
    education: [],
    courses: [],
    certificates: [],
    skills: [],
    languages: [],
    projects: [],
    references: [],
    custom: {},
  };
}

export function emptyDoc(): ResumeDoc {
  return { data: emptyData(), sections: defaultSections(), design: { ...BASE_DESIGN }, locale: 'ru' };
}

export function sampleData(): ResumeData {
  return {
    basics: {
      fullName: 'Анна Соколова',
      title: 'Frontend-разработчик',
      city: 'Санкт-Петербург',
      email: 'anna.sokolova@example.com',
      phone: '+7 900 123-45-67',
      website: 'annasokolova.dev',
      socials: [
        { id: uid('s'), label: 'GitHub', url: 'github.com/annasokolova' },
        { id: uid('s'), label: 'Telegram', url: 't.me/anna_dev' },
      ],
      summary:
        'Frontend-разработчик с 5 годами опыта в продуктовых командах. Строю быстрые интерфейсы на React и TypeScript, внедряю дизайн-системы и слежу за доступностью. Люблю измеримые улучшения: сократила время загрузки личного кабинета на 38%.',
    },
    experience: [
      {
        id: uid('e'),
        position: 'Senior Frontend-разработчик',
        company: 'ФинТех Лаб',
        city: 'Санкт-Петербург',
        start: '2022-03',
        end: '',
        current: true,
        description: 'Разработка личного кабинета для 400 тыс. клиентов банка; команда из 6 frontend-разработчиков.',
        achievements: [
          'Перевела кабинет с Webpack на Vite и сократила время сборки с 4 минут до 40 секунд',
          'Внедрила дизайн-систему на React и Storybook: 60 компонентов, единые токены',
          'Сократила время загрузки главной страницы на 38% за счёт code splitting и SSR',
        ],
      },
      {
        id: uid('e'),
        position: 'Frontend-разработчик',
        company: 'Студия «Пиксель»',
        city: 'Москва',
        start: '2019-09',
        end: '2022-02',
        current: false,
        description: 'Разработка сайтов и SPA для клиентов из ритейла и e-commerce.',
        achievements: [
          'Запустила 14 проектов на React и Vue от прототипа до продакшена',
          'Настроила CI/CD на GitLab и покрытие unit-тестами Jest до 70%',
        ],
      },
    ],
    education: [
      {
        id: uid('ed'),
        institution: 'Университет ИТМО',
        degree: 'Бакалавр',
        field: 'Программная инженерия',
        start: '2015',
        end: '2019',
        description: '',
      },
    ],
    courses: [{ id: uid('c'), name: 'Advanced React Patterns', provider: 'Frontend Masters', year: '2023' }],
    certificates: [
      { id: uid('ce'), name: 'Web Accessibility (WAS)', issuer: 'IAAP', year: '2024', url: '' },
    ],
    skills: [
      { id: uid('sk'), name: 'TypeScript', level: 5, group: 'Технологии' },
      { id: uid('sk'), name: 'React', level: 5, group: 'Технологии' },
      { id: uid('sk'), name: 'Next.js', level: 4, group: 'Технологии' },
      { id: uid('sk'), name: 'Vite', level: 4, group: 'Технологии' },
      { id: uid('sk'), name: 'Jest', level: 4, group: 'Технологии' },
      { id: uid('sk'), name: 'Storybook', level: 4, group: 'Технологии' },
      { id: uid('sk'), name: 'CSS / SCSS', level: 5, group: 'Технологии' },
      { id: uid('sk'), name: 'Доступность (a11y)', level: 4, group: 'Практики' },
      { id: uid('sk'), name: 'Наставничество', level: 3, group: 'Практики' },
    ],
    languages: [
      { id: uid('l'), name: 'Русский', level: 'Родной' },
      { id: uid('l'), name: 'Английский', level: 'B2 — Upper-Intermediate' },
    ],
    projects: [
      {
        id: uid('p'),
        name: 'a11y-lint',
        role: 'Автор',
        description: 'Open-source плагин для ESLint, проверяющий доступность JSX-разметки. 300+ звёзд на GitHub.',
        url: 'github.com/annasokolova/a11y-lint',
        tags: ['TypeScript', 'ESLint', 'Open Source'],
      },
      {
        id: uid('p'),
        name: 'Трекер привычек',
        role: 'Разработчик',
        description: 'PWA с офлайн-режимом и синхронизацией, 2 тыс. активных пользователей.',
        url: '',
        tags: ['React', 'PWA', 'IndexedDB'],
      },
    ],
    references: [],
    custom: {},
  };
}

export function sampleDoc(): ResumeDoc {
  return { data: sampleData(), sections: defaultSections(), design: { ...BASE_DESIGN }, locale: 'ru' };
}

export function defaultSite(): SiteSettings {
  return {
    template: 'atelier',
    accent: '#C2412B',
    font: 'Inter',
    animation: 'soft',
    sections: (['about', 'experience', 'projects', 'skills', 'education', 'contacts'] as const).map((id) => ({
      id,
      visible: true,
    })),
  };
}

export function newProject(name: string, doc: ResumeDoc): Project {
  const now = Date.now();
  return {
    id: uid('prj'),
    name,
    createdAt: now,
    updatedAt: now,
    doc,
    site: defaultSite(),
    versions: [],
  };
}

export const MONTHS_RU = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

export function formatDate(v: string, locale = 'ru'): string {
  if (!v) return '';
  const m = /^(\d{4})-(\d{2})$/.exec(v);
  if (m) {
    const mi = parseInt(m[2], 10) - 1;
    if (locale === 'ru') return `${MONTHS_RU[mi] ?? ''} ${m[1]}`;
    return new Date(Number(m[1]), mi, 1).toLocaleDateString(locale, { month: 'short', year: 'numeric' });
  }
  return v;
}

export function formatRange(start: string, end: string, current: boolean, locale = 'ru'): string {
  const s = formatDate(start, locale);
  const e = current ? (locale === 'ru' ? 'н.в.' : 'present') : formatDate(end, locale);
  if (!s && !e) return '';
  if (!e) return s;
  if (!s) return e;
  return `${s} — ${e}`;
}

export function sectionHasContent(doc: ResumeDoc, s: SectionConfig): boolean {
  const d = doc.data;
  switch (s.type) {
    case 'summary':
      return !!d.basics.summary.trim();
    case 'custom':
      return (d.custom[s.id] ?? []).length > 0;
    default:
      return (d[s.type] as unknown[]).length > 0;
  }
}
