import type { Block, BlockType, Content, Lang, StyleSettings } from './types';
import { uid } from './utils';

export const DEFAULT_STYLE: StyleSettings = {
  width: 100,
  containerWidth: 1160,
  minHeight: 0,
  alignX: 'left',
  alignY: 'center',
  layout: 'text-left',
  columns: 3,
  gap: 24,
  paddingTop: 80,
  paddingBottom: 80,
  paddingX: 32,
  marginTop: 0,
  marginBottom: 0,
  radius: 0,
  cardRadius: 12,
  buttonRadius: 8,
  borderWidth: 0,
  borderColor: '#DDD8CC',
  shadow: 'none',
  opacity: 100,
  theme: 'light',
  bgColor: '',
  bgGradient: '',
  bgImage: '',
  overlay: 40,
  textColor: '',
  accentColor: '',
  headingFont: 'auto',
  headingSize: 40,
  bodySize: 16,
  headingWeight: 700,
  lineHeight: 1.6,
  letterSpacing: 0,
};

export type FieldKind = 'text' | 'textarea' | 'list';
export interface FieldDef {
  key: string;
  kind: FieldKind;
  label: Record<Lang, string>;
  itemFields?: FieldDef[];
}

export interface BlockDef {
  type: BlockType;
  label: Record<Lang, string>;
  hint: Record<Lang, string>;
  fields: FieldDef[];
  media: { key: string; label: Record<Lang, string> }[];
  hasLayout?: boolean;
  hasColumns?: boolean;
  style: Partial<StyleSettings>;
  mobile?: Partial<StyleSettings>;
  tablet?: Partial<StyleSettings>;
  content: Record<Lang, Content>;
  mediaDefaults?: Record<string, string>;
  props?: Record<string, string | number | boolean>;
}

const f = (key: string, ru: string, uz: string, kind: FieldKind = 'text', itemFields?: FieldDef[]): FieldDef => ({
  key,
  kind,
  label: { ru, uz },
  itemFields,
});

export const BLOCK_DEFS: Record<Exclude<BlockType, 'custom'>, BlockDef> = {
  navbar: {
    type: 'navbar',
    label: { ru: 'Шапка сайта', uz: 'Sayt sarlavhasi' },
    hint: { ru: 'Логотип, меню и кнопка', uz: 'Logotip, menyu va tugma' },
    fields: [
      f('brand', 'Название', 'Nomi'),
      f('links', 'Пункты меню', 'Menyu bandlari', 'list', [f('label', 'Текст', 'Matn'), f('href', 'Ссылка', 'Havola')]),
      f('cta', 'Кнопка', 'Tugma'),
    ],
    media: [],
    style: { paddingTop: 18, paddingBottom: 18, headingSize: 20, headingWeight: 800 },
    mobile: { paddingX: 18 },
    content: {
      ru: { brand: 'Компания', links: [{ label: 'О нас', href: '#about' }, { label: 'Услуги', href: '#features' }, { label: 'Контакты', href: '#contacts' }], cta: 'Связаться' },
      uz: { brand: 'Kompaniya', links: [{ label: 'Biz haqimizda', href: '#about' }, { label: 'Xizmatlar', href: '#features' }, { label: 'Aloqa', href: '#contacts' }], cta: 'Bog‘lanish' },
    },
  },
  hero: {
    type: 'hero',
    label: { ru: 'Первый экран', uz: 'Birinchi ekran' },
    hint: { ru: 'Заголовок, текст, фото, кнопки', uz: 'Sarlavha, matn, rasm, tugmalar' },
    fields: [
      f('eyebrow', 'Надзаголовок', 'Ustki sarlavha'),
      f('title', 'Заголовок', 'Sarlavha', 'textarea'),
      f('subtitle', 'Подзаголовок', 'Tagsarlavha', 'textarea'),
      f('primary', 'Основная кнопка', 'Asosiy tugma'),
      f('secondary', 'Вторая кнопка', 'Ikkinchi tugma'),
    ],
    media: [{ key: 'image', label: { ru: 'Фото', uz: 'Rasm' } }],
    hasLayout: true,
    style: { paddingTop: 96, paddingBottom: 96, headingSize: 56, headingWeight: 800, lineHeight: 1.55, gap: 56, minHeight: 0 },
    tablet: { headingSize: 44, gap: 32 },
    mobile: { layout: 'column', headingSize: 34, paddingTop: 56, paddingBottom: 56, paddingX: 20, gap: 28 },
    content: {
      ru: { eyebrow: 'С 2009 года', title: 'Делаем сложное понятным', subtitle: 'Расскажите о главном преимуществе компании в одном-двух предложениях.', primary: 'Оставить заявку', secondary: 'Подробнее' },
      uz: { eyebrow: '2009-yildan beri', title: 'Murakkabni tushunarli qilamiz', subtitle: 'Kompaniyaning asosiy afzalligi haqida bir-ikki gapda aytib bering.', primary: 'Ariza qoldirish', secondary: 'Batafsil' },
    },
    mediaDefaults: { image: '/builtin/office.svg' },
  },
  features: {
    type: 'features',
    label: { ru: 'Преимущества', uz: 'Afzalliklar' },
    hint: { ru: 'Сетка карточек 1–4 колонки', uz: '1–4 ustunli kartalar' },
    fields: [
      f('eyebrow', 'Надзаголовок', 'Ustki sarlavha'),
      f('title', 'Заголовок', 'Sarlavha'),
      f('subtitle', 'Описание', 'Tavsif', 'textarea'),
      f('items', 'Карточки', 'Kartalar', 'list', [f('title', 'Заголовок', 'Sarlavha'), f('text', 'Текст', 'Matn', 'textarea')]),
    ],
    media: [],
    hasColumns: true,
    style: { columns: 3, headingSize: 36 },
    tablet: { columns: 2 },
    mobile: { columns: 1, headingSize: 28, paddingTop: 56, paddingBottom: 56, paddingX: 20 },
    content: {
      ru: { eyebrow: 'Почему мы', title: 'Три причины работать с нами', subtitle: '', items: [{ title: 'Сроки', text: 'Фиксируем дату сдачи в договоре и отвечаем за неё.' }, { title: 'Прозрачность', text: 'Еженедельный отчёт и доступ к рабочим материалам.' }, { title: 'Поддержка', text: 'Менеджер на связи в Telegram с 9:00 до 21:00.' }] },
      uz: { eyebrow: 'Nega biz', title: 'Biz bilan ishlashning uch sababi', subtitle: '', items: [{ title: 'Muddatlar', text: 'Topshirish sanasini shartnomada belgilaymiz va unga javob beramiz.' }, { title: 'Shaffoflik', text: 'Haftalik hisobot va ish materiallariga kirish.' }, { title: 'Qo‘llab-quvvatlash', text: 'Menejer Telegramda 9:00 dan 21:00 gacha aloqada.' }] },
    },
  },
  feed: {
    type: 'feed',
    label: { ru: 'Лента записей', uz: 'Yozuvlar lentasi' },
    hint: { ru: 'Статьи или товары из CMS с фильтром', uz: 'CMS dan maqola yoki mahsulotlar' },
    fields: [
      f('eyebrow', 'Надзаголовок', 'Ustki sarlavha'),
      f('title', 'Заголовок', 'Sarlavha'),
      f('allLabel', 'Кнопка «Все»', '«Barchasi» tugmasi'),
      f('moreLabel', 'Ссылка «Подробнее»', '«Batafsil» havolasi'),
    ],
    media: [],
    hasColumns: true,
    style: { columns: 3, headingSize: 32 },
    tablet: { columns: 2 },
    mobile: { columns: 1, headingSize: 26, paddingTop: 48, paddingBottom: 48, paddingX: 20 },
    content: {
      ru: { eyebrow: '', title: 'Последние публикации', allLabel: 'Все', moreLabel: 'Читать' },
      uz: { eyebrow: '', title: 'So‘nggi nashrlar', allLabel: 'Barchasi', moreLabel: 'O‘qish' },
    },
    props: { limit: 6, showFilter: true },
  },
  about: {
    type: 'about',
    label: { ru: 'Текст и медиа', uz: 'Matn va media' },
    hint: { ru: 'История, описание, список', uz: 'Tarix, tavsif, ro‘yxat' },
    fields: [
      f('eyebrow', 'Надзаголовок', 'Ustki sarlavha'),
      f('title', 'Заголовок', 'Sarlavha'),
      f('text', 'Текст', 'Matn', 'textarea'),
      f('bullets', 'Список', 'Ro‘yxat', 'list', [f('text', 'Пункт', 'Band')]),
      f('button', 'Кнопка', 'Tugma'),
    ],
    media: [{ key: 'image', label: { ru: 'Фото', uz: 'Rasm' } }],
    hasLayout: true,
    style: { layout: 'media-left', headingSize: 36, gap: 56 },
    mobile: { layout: 'column', headingSize: 28, paddingTop: 56, paddingBottom: 56, paddingX: 20, gap: 24 },
    content: {
      ru: { eyebrow: 'О компании', title: 'Небольшая команда с большим опытом', text: 'Мы начинали с одного офиса в Ташкенте, а сегодня работаем с клиентами во всех областях Узбекистана.', bullets: [{ text: 'Более 300 завершённых проектов' }, { text: 'Собственная команда без субподрядчиков' }], button: 'Узнать больше' },
      uz: { eyebrow: 'Kompaniya haqida', title: 'Katta tajribali kichik jamoa', text: 'Biz Toshkentdagi bitta ofisdan boshlaganmiz, bugun esa O‘zbekistonning barcha viloyatlaridagi mijozlar bilan ishlaymiz.', bullets: [{ text: '300 dan ortiq yakunlangan loyiha' }, { text: 'Pudratchilarsiz o‘z jamoamiz' }], button: 'Ko‘proq bilish' },
    },
    mediaDefaults: { image: '/builtin/team.svg' },
  },
  stats: {
    type: 'stats',
    label: { ru: 'Цифры', uz: 'Raqamlar' },
    hint: { ru: 'Ключевые показатели', uz: 'Asosiy ko‘rsatkichlar' },
    fields: [f('title', 'Заголовок', 'Sarlavha'), f('items', 'Показатели', 'Ko‘rsatkichlar', 'list', [f('value', 'Число', 'Raqam'), f('label', 'Подпись', 'Izoh')])],
    media: [],
    hasColumns: true,
    style: { columns: 4, headingSize: 48, paddingTop: 64, paddingBottom: 64, theme: 'dark' },
    tablet: { columns: 2 },
    mobile: { columns: 2, headingSize: 34, paddingX: 20 },
    content: {
      ru: { title: '', items: [{ value: '15 лет', label: 'на рынке' }, { value: '320+', label: 'проектов' }, { value: '14', label: 'областей' }, { value: '24/7', label: 'поддержка' }] },
      uz: { title: '', items: [{ value: '15 yil', label: 'bozorda' }, { value: '320+', label: 'loyiha' }, { value: '14', label: 'viloyat' }, { value: '24/7', label: 'qo‘llab-quvvatlash' }] },
    },
  },
  testimonials: {
    type: 'testimonials',
    label: { ru: 'Отзывы', uz: 'Fikrlar' },
    hint: { ru: 'Цитаты клиентов', uz: 'Mijozlar iqtiboslari' },
    fields: [f('title', 'Заголовок', 'Sarlavha'), f('items', 'Отзывы', 'Fikrlar', 'list', [f('quote', 'Цитата', 'Iqtibos', 'textarea'), f('name', 'Имя', 'Ism'), f('role', 'Должность', 'Lavozim')])],
    media: [],
    hasColumns: true,
    style: { columns: 2, headingSize: 32, theme: 'muted' },
    mobile: { columns: 1, paddingX: 20, headingSize: 26 },
    content: {
      ru: { title: 'Что говорят клиенты', items: [{ quote: 'Сделали всё в срок и объяснили каждый шаг простыми словами.', name: 'Дилноза Каримова', role: 'директор, «Baraka Textile»' }, { quote: 'Работаем третий год, ни одного сорванного дедлайна.', name: 'Рустам Юлдашев', role: 'основатель, «Navoi Build»' }] },
      uz: { title: 'Mijozlar fikri', items: [{ quote: 'Hammasini o‘z vaqtida qilishdi va har bir qadamni oddiy so‘zlar bilan tushuntirishdi.', name: 'Dilnoza Karimova', role: 'direktor, «Baraka Textile»' }, { quote: 'Uchinchi yildirki ishlaymiz, birorta muddat buzilmadi.', name: 'Rustam Yo‘ldoshev', role: 'asoschi, «Navoi Build»' }] },
    },
  },
  pricing: {
    type: 'pricing',
    label: { ru: 'Тарифы', uz: 'Tariflar' },
    hint: { ru: 'Пакеты услуг с ценами', uz: 'Narxli xizmat paketlari' },
    fields: [
      f('title', 'Заголовок', 'Sarlavha'),
      f('subtitle', 'Описание', 'Tavsif', 'textarea'),
      f('items', 'Тарифы', 'Tariflar', 'list', [f('name', 'Название', 'Nomi'), f('price', 'Цена', 'Narx'), f('period', 'Период', 'Davr'), f('features', 'Что входит (по строкам)', 'Nimalar kiradi (qatorlab)', 'textarea'), f('cta', 'Кнопка', 'Tugma')]),
    ],
    media: [],
    hasColumns: true,
    style: { columns: 3, headingSize: 36, alignX: 'center' },
    tablet: { columns: 1 },
    mobile: { columns: 1, paddingX: 20, headingSize: 28 },
    content: {
      ru: { title: 'Тарифы', subtitle: 'Цены указаны в сумах, НДС включён.', items: [{ name: 'Старт', price: '1 900 000', period: 'в месяц', features: 'До 5 сотрудников\nОтчёт раз в месяц', cta: 'Выбрать' }, { name: 'Бизнес', price: '4 500 000', period: 'в месяц', features: 'До 25 сотрудников\nЕженедельный отчёт\nЛичный менеджер', cta: 'Выбрать' }, { name: 'Корпорация', price: 'от 9 000 000', period: 'в месяц', features: 'Без ограничений\nВыезд специалиста', cta: 'Обсудить' }] },
      uz: { title: 'Tariflar', subtitle: 'Narxlar so‘mda, QQS kiritilgan.', items: [{ name: 'Start', price: '1 900 000', period: 'oyiga', features: '5 tagacha xodim\nOyiga bir marta hisobot', cta: 'Tanlash' }, { name: 'Biznes', price: '4 500 000', period: 'oyiga', features: '25 tagacha xodim\nHaftalik hisobot\nShaxsiy menejer', cta: 'Tanlash' }, { name: 'Korporatsiya', price: '9 000 000 dan', period: 'oyiga', features: 'Cheklovsiz\nMutaxassis chiqishi', cta: 'Muhokama qilish' }] },
    },
    props: { highlight: 1 },
  },
  cta: {
    type: 'cta',
    label: { ru: 'Призыв к действию', uz: 'Harakatga chaqiruv' },
    hint: { ru: 'Короткий текст и кнопка', uz: 'Qisqa matn va tugma' },
    fields: [f('title', 'Заголовок', 'Sarlavha'), f('text', 'Текст', 'Matn', 'textarea'), f('button', 'Кнопка', 'Tugma'), f('note', 'Примечание', 'Izoh')],
    media: [],
    style: { theme: 'accent', alignX: 'center', headingSize: 40, paddingTop: 72, paddingBottom: 72, containerWidth: 760 },
    mobile: { headingSize: 28, paddingX: 20 },
    content: {
      ru: { title: 'Обсудим вашу задачу?', text: 'Перезвоним в течение 15 минут в рабочее время.', button: 'Заказать звонок', note: '+998 71 200-00-00' },
      uz: { title: 'Vazifangizni muhokama qilamizmi?', text: 'Ish vaqtida 15 daqiqa ichida qo‘ng‘iroq qilamiz.', button: 'Qo‘ng‘iroq buyurtma qilish', note: '+998 71 200-00-00' },
    },
  },
  contacts: {
    type: 'contacts',
    label: { ru: 'Контакты', uz: 'Kontaktlar' },
    hint: { ru: 'Адрес, телефон, часы работы', uz: 'Manzil, telefon, ish vaqti' },
    fields: [f('title', 'Заголовок', 'Sarlavha'), f('address', 'Адрес', 'Manzil', 'textarea'), f('phone', 'Телефон', 'Telefon'), f('email', 'E-mail', 'E-mail'), f('hours', 'Часы работы', 'Ish vaqti')],
    media: [],
    hasColumns: true,
    style: { columns: 4, headingSize: 32 },
    tablet: { columns: 2 },
    mobile: { columns: 1, paddingX: 20, headingSize: 26 },
    content: {
      ru: { title: 'Контакты', address: 'Ташкент, Мирабадский район, ул. Шахрисабз, 16', phone: '+998 71 200-00-00', email: 'info@example.uz', hours: 'Пн–Пт, 9:00–18:00' },
      uz: { title: 'Kontaktlar', address: 'Toshkent, Mirobod tumani, Shahrisabz ko‘chasi, 16', phone: '+998 71 200-00-00', email: 'info@example.uz', hours: 'Du–Ju, 9:00–18:00' },
    },
  },
  footer: {
    type: 'footer',
    label: { ru: 'Подвал', uz: 'Pastki qism' },
    hint: { ru: 'Копирайт и ссылки', uz: 'Mualliflik huquqi va havolalar' },
    fields: [f('brand', 'Название', 'Nomi'), f('text', 'Текст', 'Matn', 'textarea'), f('links', 'Ссылки', 'Havolalar', 'list', [f('label', 'Текст', 'Matn'), f('href', 'Ссылка', 'Havola')]), f('copyright', 'Копирайт', 'Mualliflik huquqi')],
    media: [],
    style: { theme: 'dark', paddingTop: 48, paddingBottom: 40, headingSize: 20, bodySize: 14 },
    mobile: { paddingX: 20 },
    content: {
      ru: { brand: 'Компания', text: 'Работаем по всему Узбекистану.', links: [{ label: 'Telegram', href: 'https://t.me/' }, { label: 'Instagram', href: 'https://instagram.com/' }], copyright: '© 2026 Все права защищены' },
      uz: { brand: 'Kompaniya', text: 'Butun O‘zbekiston bo‘ylab ishlaymiz.', links: [{ label: 'Telegram', href: 'https://t.me/' }, { label: 'Instagram', href: 'https://instagram.com/' }], copyright: '© 2026 Barcha huquqlar himoyalangan' },
    },
  },
};

export const CUSTOM_DEF_LABEL = { ru: 'Блок из Chrome', uz: 'Chrome bloki' };

export function blockLabel(type: BlockType, lang: Lang): string {
  if (type === 'custom') return CUSTOM_DEF_LABEL[lang];
  return BLOCK_DEFS[type].label[lang];
}

/** Create a fresh block of the given type with default content and styles. */
export function createBlock(
  type: Exclude<BlockType, 'custom'>,
  overrides: {
    content?: Partial<Record<Lang, Content>>;
    style?: Partial<StyleSettings>;
    mobile?: Partial<StyleSettings>;
    tablet?: Partial<StyleSettings>;
    media?: Record<string, string>;
    props?: Record<string, string | number | boolean>;
  } = {},
): Block {
  const def = BLOCK_DEFS[type];
  const base = JSON.parse(JSON.stringify(def.content)) as Record<Lang, Content>;
  return {
    id: uid('b'),
    type,
    content: {
      ru: { ...base.ru, ...(overrides.content?.ru ?? {}) },
      uz: { ...base.uz, ...(overrides.content?.uz ?? {}) },
    },
    media: { ...(def.mediaDefaults ?? {}), ...(overrides.media ?? {}) },
    props: { ...(def.props ?? {}), ...(overrides.props ?? {}) },
    style: { ...DEFAULT_STYLE, ...def.style, ...(overrides.style ?? {}) },
    responsive: {
      tablet: { ...(def.tablet ?? {}), ...(overrides.tablet ?? {}) },
      mobile: { ...(def.mobile ?? {}), ...(overrides.mobile ?? {}) },
    },
  };
}

export type Motion = 'none' | 'fade' | 'up' | 'zoom' | 'slide' | 'mask';
export type MotionSpeed = 'fast' | 'normal' | 'slow';

const DEFAULT_MOTION: Record<BlockType, Motion> = {
  navbar: 'none',
  hero: 'mask',
  features: 'up',
  feed: 'zoom',
  about: 'slide',
  stats: 'up',
  testimonials: 'fade',
  pricing: 'up',
  cta: 'zoom',
  contacts: 'fade',
  footer: 'none',
  custom: 'none',
};

/** Animation settings of a block; blocks saved before these existed get the defaults of their type. */
export function motionOf(b: Block): { motion: Motion; speed: MotionSpeed; hover: boolean; parallax: boolean } {
  return {
    motion: (b.props.motion as Motion) ?? DEFAULT_MOTION[b.type],
    speed: (b.props.motionSpeed as MotionSpeed) ?? 'normal',
    hover: b.props.hover !== false,
    parallax: b.props.parallax === true,
  };
}

export function customStyle(preset?: string): StyleSettings {
  return { ...DEFAULT_STYLE, paddingTop: 0, paddingBottom: 0, paddingX: 0, containerWidth: preset ? 2560 : 1600 };
}

export function createCustomBlockInstance(custom: { id: string; preset?: string; fields: Record<Lang, Record<string, string>> }): Block {
  return {
    id: uid('b'),
    type: 'custom',
    customBlockId: custom.id,
    adaptPalette: Boolean(custom.preset),
    content: { ru: { ...custom.fields.ru }, uz: { ...custom.fields.uz } },
    media: {},
    props: custom.preset ? { motion: 'up' } : {},
    style: customStyle(custom.preset),
    responsive: { tablet: {}, mobile: {} },
  };
}

/** Effective style for a breakpoint: desktop → tablet overrides → mobile overrides. */
export function effectiveStyle(block: Block, bp: 'desktop' | 'tablet' | 'mobile'): StyleSettings {
  if (bp === 'desktop') return block.style;
  const t = { ...block.style, ...(block.responsive.tablet ?? {}) };
  if (bp === 'tablet') return t;
  return { ...t, ...(block.responsive.mobile ?? {}) };
}
