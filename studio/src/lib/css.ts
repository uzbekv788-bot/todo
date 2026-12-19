import { effectiveStyle } from './blocks';
import { readableOn, isHex } from './color';
import { FONT_STACK, headingStack } from './fonts';
import type { Block, Project, SiteTheme, StyleSettings } from './types';

export type CssMode = 'media' | 'container';

export const SHADOWS: Record<StyleSettings['shadow'], string> = {
  none: 'none',
  s: '0 1px 2px rgba(0,0,0,.06), 0 1px 3px rgba(0,0,0,.08)',
  m: '0 4px 12px -2px rgba(0,0,0,.10), 0 2px 4px rgba(0,0,0,.06)',
  l: '0 12px 28px -6px rgba(0,0,0,.16), 0 4px 8px rgba(0,0,0,.06)',
  xl: '0 28px 56px -12px rgba(0,0,0,.25), 0 8px 16px rgba(0,0,0,.08)',
};

export function bpQuery(bp: 'tablet' | 'mobile', mode: CssMode): string {
  if (mode === 'media') return bp === 'tablet' ? '@media (max-width: 1024px)' : '@media (max-width: 768px)';
  return bp === 'tablet' ? '@container site (max-width: 1024px)' : '@container site (max-width: 767px)';
}

function sectionColors(s: StyleSettings, t: SiteTheme) {
  const themeBg = { light: t.paper, muted: t.surface, dark: t.dark, accent: t.accent }[s.theme];
  const themeFg = { light: t.ink, muted: t.ink, dark: t.darkInk, accent: t.accentInk }[s.theme];
  const bgSolid = s.bgColor || themeBg;
  const fg = s.textColor || (s.bgColor && isHex(s.bgColor) ? readableOn(s.bgColor, t.ink, '#FFFFFF') : themeFg);
  const ac = s.accentColor || (s.theme === 'accent' ? t.ink : t.accent);
  const aci = s.accentColor ? readableOn(s.accentColor, t.ink, '#FFFFFF') : s.theme === 'accent' ? t.paper : t.accentInk;
  return { bg: s.bgGradient || bgSolid, fg, ac, aci };
}

/** CSS custom properties describing one block at one breakpoint. */
export function blockVars(s: StyleSettings, theme: SiteTheme, resolveAsset: (u: string) => string = (u) => u): Record<string, string> {
  const c = sectionColors(s, theme);
  const ta = s.alignX;
  const jx = { left: 'flex-start', center: 'center', right: 'flex-end' }[s.alignX];
  const ai = { top: 'start', center: 'center', bottom: 'end' }[s.alignY];
  const jy = { top: 'flex-start', center: 'center', bottom: 'flex-end' }[s.alignY];
  return {
    '--w': `${s.width}%`,
    '--cw': `${s.containerWidth}px`,
    '--minh': s.minHeight ? `${s.minHeight}px` : 'auto',
    '--pt': `${s.paddingTop}px`,
    '--pb': `${s.paddingBottom}px`,
    '--px': `${s.paddingX}px`,
    '--mt': `${s.marginTop}px`,
    '--mb': `${s.marginBottom}px`,
    '--cols': String(Math.min(4, Math.max(1, s.columns))),
    '--gap': `${s.gap}px`,
    '--r': `${s.radius}px`,
    '--rc': `${s.cardRadius}px`,
    '--rb': `${s.buttonRadius}px`,
    '--bw': `${s.borderWidth}px`,
    '--bc': s.borderColor || 'transparent',
    '--sh': SHADOWS[s.shadow] ?? 'none',
    '--op': String(s.opacity / 100),
    '--bg': c.bg,
    '--fg': c.fg,
    '--ac': c.ac,
    '--aci': c.aci,
    '--bgimg': s.bgImage ? `url("${resolveAsset(s.bgImage)}")` : 'none',
    '--ov': String(s.bgImage ? s.overlay / 100 : 0),
    '--hf': headingStack(s.headingFont, theme),
    '--hs': `${s.headingSize}px`,
    '--bs': `${s.bodySize}px`,
    '--hw': String(s.headingWeight),
    '--lh': String(s.lineHeight),
    '--ls': `${s.letterSpacing / 100}em`,
    '--ta': ta,
    '--jx': jx,
    '--ai': ai,
    '--jy': jy,
    '--hml': s.alignX === 'left' ? '0' : 'auto',
    '--hmr': s.alignX === 'right' ? '0' : 'auto',
    '--split': s.layout === 'column' ? 'minmax(0,1fr)' : 'minmax(0,1fr) minmax(0,1fr)',
    '--mo': s.layout === 'media-left' ? '-1' : '0',
  };
}

function decl(vars: Record<string, string>): string {
  return Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';');
}

function diff(a: Record<string, string>, b: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(b)) if (a[k] !== b[k]) out[k] = b[k];
  return out;
}

/** Per-block variables with responsive overrides. */
export function blocksCSS(blocks: Block[], theme: SiteTheme, mode: CssMode, resolveAsset?: (u: string) => string): string {
  const base: string[] = [];
  const tablet: string[] = [];
  const mobile: string[] = [];
  for (const b of blocks) {
    const sel = `#b-${b.id}`;
    const d = blockVars(effectiveStyle(b, 'desktop'), theme, resolveAsset);
    const t = blockVars(effectiveStyle(b, 'tablet'), theme, resolveAsset);
    const m = blockVars(effectiveStyle(b, 'mobile'), theme, resolveAsset);
    base.push(`${sel}{${decl(d)}}`);
    const dt = diff(d, t);
    const tm = diff(t, m);
    if (Object.keys(dt).length) tablet.push(`${sel}{${decl(dt)}}`);
    if (Object.keys(tm).length) mobile.push(`${sel}{${decl(tm)}}`);
  }
  let css = base.join('\n');
  if (tablet.length) css += `\n${bpQuery('tablet', mode)}{\n${tablet.join('\n')}\n}`;
  if (mobile.length) css += `\n${bpQuery('mobile', mode)}{\n${mobile.join('\n')}\n}`;
  return css;
}

export function themeCSS(theme: SiteTheme): string {
  return `.site{--t-ink:${theme.ink};--t-paper:${theme.paper};--t-surface:${theme.surface};--t-accent:${theme.accent};--t-accent-ink:${theme.accentInk};--t-dark:${theme.dark};--t-dark-ink:${theme.darkInk};--bf:${FONT_STACK[theme.bodyFont]};--thf:${FONT_STACK[theme.headingFont]};background:${theme.paper};color:${theme.ink}}`;
}

/** Turn Tailwind's viewport media queries into container queries for the canvas. */
export function tailwindToContainer(css: string): string {
  return css.replace(/@media\s*\(min-width:\s*([\d.]+px)\)/g, '@container site (min-width: $1)');
}

export function allBlocks(project: Project): Block[] {
  return project.pages.flatMap((p) => p.blocks);
}
