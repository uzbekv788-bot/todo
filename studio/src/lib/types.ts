export type Lang = 'ru' | 'uz';
export const LANGS: Lang[] = ['ru', 'uz'];
export type Breakpoint = 'desktop' | 'tablet' | 'mobile';
export type Niche = 'news' | 'shop' | 'landing' | 'corporate';

export type AlignX = 'left' | 'center' | 'right';
export type AlignY = 'top' | 'center' | 'bottom';
export type Layout = 'text-left' | 'media-left' | 'column';
export type Shadow = 'none' | 's' | 'm' | 'l' | 'xl';
export type SectionTheme = 'light' | 'muted' | 'dark' | 'accent';
export type HeadingFont = 'auto' | 'sans' | 'serif' | 'mono';

export interface StyleSettings {
  width: number;
  containerWidth: number;
  minHeight: number;
  alignX: AlignX;
  alignY: AlignY;
  layout: Layout;
  columns: number;
  gap: number;
  paddingTop: number;
  paddingBottom: number;
  paddingX: number;
  marginTop: number;
  marginBottom: number;
  radius: number;
  cardRadius: number;
  buttonRadius: number;
  borderWidth: number;
  borderColor: string;
  shadow: Shadow;
  opacity: number;
  theme: SectionTheme;
  bgColor: string;
  bgGradient: string;
  bgImage: string;
  overlay: number;
  textColor: string;
  accentColor: string;
  headingFont: HeadingFont;
  headingSize: number;
  bodySize: number;
  headingWeight: number;
  lineHeight: number;
  letterSpacing: number;
}

export type StyleKey = keyof StyleSettings;

export type BlockType =
  | 'navbar'
  | 'hero'
  | 'features'
  | 'feed'
  | 'about'
  | 'stats'
  | 'testimonials'
  | 'pricing'
  | 'cta'
  | 'contacts'
  | 'footer'
  | 'custom';

export type Content = Record<string, unknown>;

export interface Block {
  id: string;
  type: BlockType;
  hidden?: boolean;
  content: Record<Lang, Content>;
  media: Record<string, string>;
  props: Record<string, string | number | boolean>;
  style: StyleSettings;
  responsive: { tablet?: Partial<StyleSettings>; mobile?: Partial<StyleSettings> };
  customBlockId?: string;
  adaptPalette?: boolean;
}

export interface Page {
  id: string;
  slug: string;
  title: Record<Lang, string>;
  blocks: Block[];
}

export interface Category {
  id: string;
  slug: string;
  name: Record<Lang, string>;
}

export interface Item {
  id: string;
  slug: string;
  kind: 'article' | 'product';
  categoryId: string;
  image: string;
  price?: number;
  title: Record<Lang, string>;
  excerpt: Record<Lang, string>;
  body: Record<Lang, string>;
  badge: Record<Lang, string>;
  date: string;
  published: boolean;
}

export type FontKey = 'sans' | 'serif' | 'mono' | 'display';

export interface SiteTheme {
  ink: string;
  paper: string;
  surface: string;
  dark: string;
  darkInk: string;
  accent: string;
  accentInk: string;
  headingFont: FontKey;
  bodyFont: FontKey;
}

export interface Project {
  id: string;
  name: string;
  niche: Niche;
  templateId: string;
  theme: SiteTheme;
  pages: Page[];
  categories: Category[];
  items: Item[];
  updatedAt: string;
}

export type CustomCategory = 'hero' | 'features' | 'pricing' | 'testimonials' | 'cta' | 'footer' | 'custom';
export const CUSTOM_CATEGORIES: CustomCategory[] = ['hero', 'features', 'pricing', 'testimonials', 'cta', 'footer', 'custom'];

export interface CustomBlock {
  id: string;
  name: string;
  category: CustomCategory;
  sourceUrl: string;
  domain: string;
  previewImage: string;
  html: string;
  designPrompt: string;
  fields: Record<Lang, Record<string, string>>;
  translated: boolean;
  translationError?: string;
  createdAt: string;
  /** Library group of a block that ships with the studio (see presets.ts); absent for imported blocks. */
  preset?: string;
  names?: Record<Lang, string>;
}

export interface MediaFile {
  name: string;
  url: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: string;
}
