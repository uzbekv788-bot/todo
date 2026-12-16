import { SOFT_HINTS, TECH_TERMS, synonymsOf } from './lexicon';
import { sectionHasContent } from './defaults';
import type { MatchResult, Requirement, ResumeDoc } from './types';

/* ---------- нормализация ---------- */

const STOP = new Set(
  'и в во на с со по для от до из к ко о об а но или не что как это мы вы вас нас наш ваш при за под над без через также опыт работы знание знания умение умения навыки навык года лет год будет плюсом плюс требования обязанности условия with and the for of in to on a an or be is are will you we our your as at by from experience knowledge years year skills skill plus required preferred strong good understanding'.split(
    ' ',
  ),
);

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\p{L}\p{N}+#./-]+/gu, ' ')
    .replace(/(^|\s)[./-]+|[./-]+(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const RU_END = /(иями|ями|ами|иях|ого|его|ому|ему|ыми|ими|ией|ия|ие|ий|ый|ой|ая|яя|ое|ее|ые|ие|ых|их|ым|им|ом|ем|ам|ям|ах|ях|ов|ев|ей|а|я|ы|и|е|у|ю|о|ь)$/;
const EN_END = /(ing|ed|es|s)$/;

export function stem(w: string): string {
  if (/^[а-я]+$/.test(w) && w.length > 4) return w.replace(RU_END, '');
  if (/^[a-z]+$/.test(w) && w.length > 4) return w.replace(EN_END, '');
  return w;
}

function stems(s: string): string[] {
  return normalize(s)
    .split(' ')
    .filter(Boolean)
    .map(stem);
}

/* ---------- корпус резюме ---------- */

export interface Corpus {
  text: string; // нормализованный+стеммированный, с пробелами по краям
  raw: string;
  surface: Map<string, Set<string>>; // stem -> формы слов, как в резюме (для подсветки)
}

export function resumeText(doc: ResumeDoc): string {
  const d = doc.data;
  const parts: string[] = [d.basics.title, d.basics.summary];
  const vis = (t: string) => doc.sections.some((s) => s.type === t && s.visible && sectionHasContent(doc, s));
  if (vis('experience'))
    d.experience.forEach((e) => parts.push(e.position, e.company, e.description, ...e.achievements));
  if (vis('skills')) d.skills.forEach((s) => parts.push(s.name));
  if (vis('projects')) d.projects.forEach((p) => parts.push(p.name, p.role, p.description, p.tags.join(', ')));
  if (vis('education')) d.education.forEach((e) => parts.push(e.institution, e.degree, e.field, e.description));
  if (vis('courses')) d.courses.forEach((c) => parts.push(c.name, c.provider));
  if (vis('certificates')) d.certificates.forEach((c) => parts.push(c.name, c.issuer));
  if (vis('languages')) d.languages.forEach((l) => parts.push(`${l.name} ${l.level}`));
  Object.values(d.custom).forEach((items) => items.forEach((i) => parts.push(i.title, i.subtitle, i.description)));
  return parts.filter(Boolean).join('\n');
}

export function buildCorpus(raw: string): Corpus {
  const surface = new Map<string, Set<string>>();
  for (const m of raw.matchAll(/[\p{L}\p{N}+#.]+(?:[-/][\p{L}\p{N}+#.]+)*/gu)) {
    const word = m[0].replace(/\.+$/, '');
    const st = stem(normalize(word));
    if (!st) continue;
    if (!surface.has(st)) surface.set(st, new Set());
    surface.get(st)!.add(word);
  }
  return { text: ` ${stems(raw).join(' ')} `, raw, surface };
}

/** Возвращает формы слов из резюме, если фраза найдена. */
export function findPhrase(corpus: Corpus, phrase: string): string[] | null {
  for (const variant of synonymsOf(phrase)) {
    const st = stems(variant);
    if (!st.length) continue;
    if (corpus.text.includes(` ${st.join(' ')} `)) {
      const forms = st.flatMap((s) => Array.from(corpus.surface.get(s) ?? []));
      return forms.length ? forms : [variant];
    }
  }
  return null;
}

function evidenceFor(raw: string, forms: string[]): string {
  const lines = raw.split(/\n|(?<=[.!?])\s+/);
  const low = forms.map((f) => f.toLowerCase());
  const hit = lines.find((l) => low.some((f) => l.toLowerCase().includes(f)));
  if (!hit) return '';
  return hit.length > 140 ? hit.slice(0, 137) + '…' : hit;
}

/* ---------- эвристическое извлечение требований (без AI) ---------- */

export function heuristicRequirements(vacancy: string): { title: string; company: string; requirements: Requirement[] } {
  const lines = vacancy.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const title = (lines[0] ?? '').replace(/^(вакансия|position|job)[:\s-]*/i, '').slice(0, 80);
  const reqs: Requirement[] = [];
  const seen = new Set<string>();
  let mode: 'must' | 'nice' | 'other' = 'other';
  const norm = normalize(vacancy);
  for (const line of lines.slice(1)) {
    const l = line.toLowerCase();
    if (/(будет плюсом|преимуществ|nice to have|плюсом будет|желательно)/.test(l) && line.length < 60) {
      mode = 'nice';
      continue;
    }
    if (/(требовани|ожидаем|мы ждем|мы ждём|requirements|what you|you have|нам важно|кого мы ищем)/.test(l) && line.length < 60) {
      mode = 'must';
      continue;
    }
    if (/(обязанност|задачи|чем предстоит|условия|мы предлагаем|responsibilit|we offer|о компании)/.test(l) && line.length < 60) {
      mode = 'other';
      continue;
    }
    const bullet = /^([-–—•*·]|\d+[.)])\s*/.test(line);
    if (!bullet && mode === 'other') continue;
    const text = line.replace(/^([-–—•*·]|\d+[.)])\s*/, '');
    const nl = ` ${normalize(text)} `;
    const kws = TECH_TERMS.filter((t) => synonymsOf(t).some((v) => nl.includes(` ${normalize(v)} `)));
    const isSoft = SOFT_HINTS.some((h) => nl.includes(h));
    let keywords = kws;
    if (!keywords.length) {
      keywords = normalize(text)
        .split(' ')
        .filter((w) => w.length >= 5 && !STOP.has(w))
        .slice(0, 3);
    }
    if (!keywords.length) continue;
    const key = keywords.join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    reqs.push({
      id: `r${reqs.length + 1}`,
      text: text.slice(0, 160),
      keywords,
      kind: isSoft ? 'soft' : mode === 'nice' ? 'nice' : bullet && mode === 'other' ? 'nice' : 'must',
    });
  }
  // технологии, упомянутые вне списков
  for (const t of TECH_TERMS) {
    if (synonymsOf(t).some((v) => ` ${norm} `.includes(` ${normalize(v)} `)) && !reqs.some((r) => r.keywords.includes(t))) {
      reqs.push({ id: `r${reqs.length + 1}`, text: t, keywords: [t], kind: 'must' });
    }
  }
  return { title, company: '', requirements: reqs.slice(0, 24) };
}

/* ---------- расчёт совпадения ---------- */

const WEIGHT = { must: 3, nice: 1, soft: 1 } as const;

export function computeMatch(
  doc: ResumeDoc,
  extracted: { title: string; company: string; requirements: Requirement[] },
  aiEvidence: Record<string, string> = {},
): Omit<MatchResult, 'recommendations' | 'analyzedAt'> {
  const raw = resumeText(doc);
  const corpus = buildCorpus(raw);
  const matched: MatchResult['matched'] = [];
  const missing: Requirement[] = [];
  const found = new Set<string>();
  let total = 0;
  let got = 0;
  const lowRaw = raw.toLowerCase();
  for (const r of extracted.requirements) {
    const w = WEIGHT[r.kind] ?? 1;
    total += w;
    let forms: string[] = [];
    for (const k of r.keywords) {
      const f = findPhrase(corpus, k);
      if (f) forms.push(...f);
    }
    // доказательство от AI принимается только если цитата реально есть в резюме
    const ev = aiEvidence[r.id];
    const aiOk = !!ev && ev.length >= 4 && lowRaw.includes(ev.toLowerCase());
    if (forms.length || aiOk) {
      got += w;
      forms = Array.from(new Set(forms));
      forms.forEach((f) => found.add(f));
      matched.push({ ...r, evidence: forms.length ? evidenceFor(raw, forms) : ev });
    } else missing.push(r);
  }
  return {
    title: extracted.title,
    company: extracted.company,
    score: total ? Math.round((100 * got) / total) : 0,
    matched,
    missing,
    keywordsFound: Array.from(found).filter((f) => f.length >= 2),
  };
}

export function atsRecommendations(doc: ResumeDoc, m: Omit<MatchResult, 'recommendations' | 'analyzedAt'>, pages = 1): string[] {
  const out: string[] = [];
  const b = doc.data.basics;
  const mustMissing = m.missing.filter((r) => r.kind === 'must');
  if (mustMissing.length)
    out.push(
      `Ключевые требования без подтверждения в резюме: ${mustMissing
        .slice(0, 6)
        .map((r) => r.keywords[0])
        .join(', ')}. Если этот опыт у вас есть — опишите его в опыте или навыках теми же словами, что в вакансии.`,
    );
  if (m.title && b.title && !normalize(b.title).split(' ').some((w) => w.length > 3 && normalize(m.title).includes(stem(w))))
    out.push(`Заголовок резюме «${b.title}» не пересекается с названием вакансии «${m.title}» — ATS часто ищет по должности.`);
  if (!b.summary.trim()) out.push('Добавьте раздел «Профиль» на 2–3 предложения с ключевыми навыками из вакансии.');
  const ach = doc.data.experience.flatMap((e) => e.achievements);
  if (ach.length && !ach.some((a) => /\d/.test(a)))
    out.push('В достижениях нет цифр. Добавьте измеримые результаты (сроки, проценты, объёмы) — только реальные.');
  if (!b.email || !b.phone) out.push('Укажите и e-mail, и телефон — без них ATS может отбросить отклик.');
  if (pages > 2) out.push(`Резюме занимает ${pages} стр. Для большинства вакансий оптимально 1–2 страницы.`);
  if (doc.design.template === 'creative' || doc.design.template === 'tech')
    out.push('Для отправки через ATS надёжнее одноколоночные шаблоны («Классический», «Минималистичный»): их текст извлекается в правильном порядке.');
  if (!doc.data.skills.length) out.push('Добавьте раздел «Навыки» — это первое, что сканирует ATS.');
  return out;
}
