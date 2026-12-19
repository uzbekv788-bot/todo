import type { Block, Item, Lang, Page, Project } from './types';

const SKIP = new Set(['href', 'url', 'src', 'image', 'email', 'phone']);

function leaves(node: unknown, path: string[] = [], out: [string, string][] = []): [string, string][] {
  if (typeof node === 'string') {
    if (!SKIP.has(path[path.length - 1]) && node.trim() && /\p{L}/u.test(node)) out.push([path.join('.'), node]);
  } else if (Array.isArray(node)) node.forEach((v, i) => leaves(v, [...path, String(i)], out));
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) leaves(v, [...path, k], out);
  return out;
}

function get(obj: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((a, k) => (a && typeof a === 'object' ? (a as Record<string, unknown>)[k] : undefined), obj);
}

/** Number of text fields present in `from` but empty in `to`. */
export function blockMissing(b: Block, to: Lang = 'uz'): number {
  const from: Lang = to === 'uz' ? 'ru' : 'uz';
  return leaves(b.content[from]).filter(([p]) => {
    const v = get(b.content[to], p);
    return typeof v !== 'string' || !v.trim();
  }).length;
}

export function itemMissing(it: Item, to: Lang = 'uz'): number {
  const from: Lang = to === 'uz' ? 'ru' : 'uz';
  return (['title', 'excerpt', 'body', 'badge'] as const).filter((k) => it[k][from]?.trim() && !it[k][to]?.trim()).length;
}

export function pageMissing(p: Page, to: Lang = 'uz'): number {
  return p.blocks.reduce((n, b) => n + blockMissing(b, to), 0) + (p.title.ru && !p.title[to] ? 1 : 0);
}

export function projectMissing(p: Project, to: Lang = 'uz') {
  const pages = p.pages.reduce((n, pg) => n + pageMissing(pg, to), 0);
  const items = p.items.reduce((n, it) => n + itemMissing(it, to), 0);
  const cats = p.categories.filter((c) => (to === 'uz' ? c.name.ru && !c.name.uz : c.name.uz && !c.name.ru)).length;
  return { pages, items, cats, total: pages + items + cats };
}
