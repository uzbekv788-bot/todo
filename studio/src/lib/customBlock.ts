import { parse, type HTMLElement } from 'node-html-parser';
import type { Lang } from './types';
import { escapeHtml } from './utils';

export function isImageEl(el: HTMLElement) {
  return el.tagName?.toLowerCase() === 'img';
}

/** Read default field values (text or image src) straight from data-field elements. */
export function extractFields(html: string): Record<string, string> {
  const root = parse(html);
  const out: Record<string, string> = {};
  for (const el of root.querySelectorAll('[data-field]')) {
    const key = el.getAttribute('data-field');
    if (!key || key in out) continue;
    out[key] = isImageEl(el) ? el.getAttribute('src') || '' : el.text.trim().replace(/\s+/g, ' ');
  }
  return out;
}

export function fieldKeys(html: string): { key: string; image: boolean }[] {
  const root = parse(html);
  const seen = new Set<string>();
  const out: { key: string; image: boolean }[] = [];
  for (const el of root.querySelectorAll('[data-field]')) {
    const key = el.getAttribute('data-field');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({ key, image: isImageEl(el) });
  }
  return out;
}

/**
 * Substitute data-field values into the block HTML for one language.
 * `i18nPrefix` adds data-i18n attributes so the exported app.js can switch languages.
 */
export function renderCustomHtml(
  html: string,
  values: Record<string, string>,
  fallback: Record<string, string>,
  opts: { resolveAsset?: (u: string) => string; i18nPrefix?: string } = {},
): string {
  const root = parse(html);
  for (const el of root.querySelectorAll('[data-field]')) {
    const key = el.getAttribute('data-field')!;
    const v = values[key] || fallback[key];
    if (isImageEl(el)) {
      if (v) el.setAttribute('src', opts.resolveAsset ? opts.resolveAsset(v) : v);
      continue;
    }
    if (v !== undefined) el.set_content(escapeHtml(v));
    if (opts.i18nPrefix) el.setAttribute('data-i18n', `${opts.i18nPrefix}.${key}`);
  }
  return root.toString();
}

export function imageFieldUrls(html: string, content: Record<Lang, Record<string, unknown>>): string[] {
  const keys = fieldKeys(html).filter((k) => k.image).map((k) => k.key);
  const urls: string[] = [];
  for (const k of keys) for (const l of ['ru', 'uz'] as Lang[]) if (typeof content[l]?.[k] === 'string') urls.push(content[l][k] as string);
  const root = parse(html);
  for (const img of root.querySelectorAll('img')) if (img.getAttribute('src')) urls.push(img.getAttribute('src')!);
  return urls;
}
