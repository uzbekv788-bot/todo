const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const reEsc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function escapeHtml(s: string): string {
  return esc(s);
}

const cache = new Map<string, RegExp | null>();

/** Регулярка, находящая термины как отдельные слова (с допуском окончаний для кириллицы). */
export function termsRegex(terms: string[]): RegExp | null {
  const key = terms.join('|');
  if (cache.has(key)) return cache.get(key)!;
  const parts = terms
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .sort((a, b) => b.length - a.length)
    .map((t) => {
      const base = reEsc(t);
      const cyr = /[а-яё]/i.test(t) && t.length >= 5;
      return cyr ? `${base}[\\p{L}]{0,3}` : base;
    });
  const re = parts.length ? new RegExp(`(?<![\\p{L}\\p{N}])(${parts.join('|')})(?![\\p{L}\\p{N}])`, 'giu') : null;
  cache.set(key, re);
  return re;
}

export function highlightHtml(text: string, terms: string[]): string {
  const re = terms.length ? termsRegex(terms) : null;
  if (!re) return esc(text);
  let out = '';
  let last = 0;
  re.lastIndex = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    out += esc(text.slice(last, i)) + `<mark class="hl">${esc(m[0])}</mark>`;
    last = i + m[0].length;
  }
  return out + esc(text.slice(last));
}
