import type { FontKey, HeadingFont, SiteTheme } from './types';

const LATIN =
  'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const LATIN_EXT =
  'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF';
const CYRILLIC = 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116, U+0492-0493, U+049A-049B, U+04B2-04B3, U+040E, U+045E';

export const FONT_FILES = [
  'manrope-latin.woff2', 'manrope-latin-ext.woff2', 'manrope-cyrillic.woff2',
  'lora-latin.woff2', 'lora-latin-ext.woff2', 'lora-cyrillic.woff2',
  'unbounded-latin.woff2', 'unbounded-latin-ext.woff2', 'unbounded-cyrillic.woff2',
  'plexmono-latin-400.woff2', 'plexmono-cyrillic-400.woff2', 'plexmono-latin-600.woff2', 'plexmono-cyrillic-600.woff2',
];

function face(family: string, file: string, range: string, weight: string, base: string) {
  return `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${weight};src:url('${base}${file}') format('woff2');unicode-range:${range};}`;
}

/** @font-face rules for every bundled font. `base` is the URL prefix of the font folder. */
export function fontFaceCSS(base: string): string {
  const out: string[] = [];
  for (const [fam, file] of [
    ['Manrope', 'manrope'],
    ['Lora', 'lora'],
    ['Unbounded', 'unbounded'],
  ] as const) {
    const w = fam === 'Lora' ? '400 700' : '200 800';
    out.push(face(fam, `${file}-latin.woff2`, LATIN, w, base));
    out.push(face(fam, `${file}-latin-ext.woff2`, LATIN_EXT, w, base));
    out.push(face(fam, `${file}-cyrillic.woff2`, CYRILLIC, w, base));
  }
  for (const w of ['400', '600']) {
    out.push(face('IBM Plex Mono', `plexmono-latin-${w}.woff2`, LATIN, w, base));
    out.push(face('IBM Plex Mono', `plexmono-cyrillic-${w}.woff2`, CYRILLIC, w, base));
  }
  return out.join('\n');
}

export const FONT_STACK: Record<FontKey, string> = {
  sans: "'Manrope', 'Segoe UI', system-ui, sans-serif",
  serif: "'Lora', Georgia, 'Times New Roman', serif",
  mono: "'IBM Plex Mono', ui-monospace, Menlo, monospace",
  display: "'Unbounded', 'Manrope', system-ui, sans-serif",
};

export function headingStack(choice: HeadingFont, theme: SiteTheme): string {
  if (choice === 'auto') return FONT_STACK[theme.headingFont];
  return FONT_STACK[choice];
}
