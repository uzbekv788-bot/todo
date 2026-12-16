import 'server-only';
import { z } from 'zod';
import { TECH_TERMS, synonymsOf } from '../lexicon';
import { atsRecommendations, computeMatch, heuristicRequirements, normalize, resumeText } from '../match';
import { getIn } from '../path';
import type { AiMode, MatchResult, Requirement, ResumeDoc } from '../types';
import { mockTask } from './mock';
import { normalizeResume } from './normalize';
import { complete, config, parseJson, type LlmCall } from './providers';

export const TASK_NAMES = [
  'improve',
  'fix',
  'tone',
  'summary',
  'bullets',
  'translate',
  'coverLetter',
  'matchVacancy',
  'tailor',
  'parseResume',
  'trainerPlan',
] as const;
export type TaskName = (typeof TASK_NAMES)[number];

export interface TaskOutput {
  result: any;
  provider: string;
  model: string;
  fallbackFrom?: string;
  warnings: string[];
  attempts?: { provider: string; error: string }[];
}

const RULES = `Ты — внимательный редактор резюме и карьерный консультант.
ЖЁСТКИЕ ПРАВИЛА:
1. Используй ТОЛЬКО факты из входных данных. Запрещено добавлять компании, должности, даты, цифры, проценты, навыки, технологии, сертификаты, обязанности или достижения, которых нет во входе.
2. Если для сильной формулировки не хватает факта — поставь плейсхолдер в квадратных скобках, например [X%] или [уточните], а не выдумывай.
3. Пиши на языке исходного текста, если явно не попросили другой.
4. Стиль резюме: глаголы действия, без «я», без воды и канцелярита, без эмодзи.
5. Ответ — строго один JSON-объект по указанной схеме, без пояснений и markdown.`;

const TONES: Record<string, string> = {
  formal: 'деловой, сдержанный, официальный',
  confident: 'уверенный, результативный, акцент на влиянии',
  friendly: 'тёплый, человечный, но профессиональный',
  concise: 'максимально лаконичный: короче на 30–40% без потери фактов',
};

const textSchema = z.object({ text: z.string().min(1) });

/* ---------- проверка фактов ---------- */

function numbersIn(s: string): string[] {
  const noPh = s.replace(/\[[^\]]*\]/g, ' ');
  return Array.from(new Set((noPh.match(/\d+(?:[.,]\d+)?\s?%?/g) ?? []).map((x) => x.replace(/\s/g, ''))));
}

function termsIn(s: string): string[] {
  const n = ` ${normalize(s)} `;
  return TECH_TERMS.filter((t) => synonymsOf(t).some((v) => n.includes(` ${normalize(v)} `)));
}

export function lostNumbers(output: string, original: string): string[] {
  const out = new Set(numbersIn(output).map((x) => x.replace('%', '')));
  return numbersIn(original).filter((x) => !out.has(x.replace('%', '')));
}

export function factCheck(output: string, source: string, original?: string): string[] {
  const w: string[] = [];
  if (original) {
    const lost = lostNumbers(output, original);
    if (lost.length) w.push(`Из текста пропали факты (числа): ${lost.join(', ')}. Верните их, если они важны.`);
  }
  const srcNums = new Set(numbersIn(source).map((x) => x.replace('%', '')));
  const newNums = numbersIn(output).filter((x) => !srcNums.has(x.replace('%', '')));
  if (newNums.length) w.push(`Появились числа, которых нет в исходных данных: ${newNums.join(', ')}. Проверьте или замените на реальные.`);
  const srcTerms = new Set(termsIn(source));
  const newTerms = termsIn(output).filter((t) => !srcTerms.has(t));
  if (newTerms.length) w.push(`Упомянуты навыки, которых нет в исходных данных: ${newTerms.join(', ')}. Не приписывайте себе опыт, которого нет.`);
  return w;
}

/* ---------- подготовка резюме для промпта ---------- */

function compact(doc: ResumeDoc) {
  const d = doc.data;
  return {
    basics: { fullName: d.basics.fullName, title: d.basics.title, city: d.basics.city, summary: d.basics.summary },
    experience: d.experience.map((e) => ({
      position: e.position,
      company: e.company,
      period: `${e.start}–${e.current ? 'н.в.' : e.end}`,
      description: e.description,
      achievements: e.achievements,
    })),
    education: d.education.map((e) => ({ institution: e.institution, degree: e.degree, field: e.field, period: `${e.start}–${e.end}` })),
    skills: d.skills.map((s) => s.name),
    languages: d.languages.map((l) => `${l.name} (${l.level})`),
    projects: d.projects.map((p) => ({ name: p.name, role: p.role, description: p.description, tags: p.tags })),
    courses: d.courses.map((c) => `${c.name} — ${c.provider} ${c.year}`),
    certificates: d.certificates.map((c) => `${c.name} — ${c.issuer} ${c.year}`),
  };
}

/** Все переводимые строки документа: путь (от корня doc) → текст */
export function translatableMap(doc: ResumeDoc): Record<string, string> {
  const out: Record<string, string> = {};
  const add = (p: string) => {
    const v = getIn(doc, p);
    if (typeof v === 'string' && v.trim()) out[p] = v;
  };
  ['title', 'summary', 'city'].forEach((k) => add(`data.basics.${k}`));
  doc.data.experience.forEach((e, i) => {
    ['position', 'city', 'description'].forEach((k) => add(`data.experience.${i}.${k}`));
    e.achievements.forEach((_, j) => add(`data.experience.${i}.achievements.${j}`));
  });
  doc.data.education.forEach((_, i) => ['institution', 'degree', 'field', 'description'].forEach((k) => add(`data.education.${i}.${k}`)));
  doc.data.courses.forEach((_, i) => add(`data.courses.${i}.name`));
  doc.data.certificates.forEach((_, i) => add(`data.certificates.${i}.name`));
  doc.data.skills.forEach((_, i) => ['name', 'group'].forEach((k) => add(`data.skills.${i}.${k}`)));
  doc.data.languages.forEach((_, i) => ['name', 'level'].forEach((k) => add(`data.languages.${i}.${k}`)));
  doc.data.projects.forEach((_, i) => ['role', 'description'].forEach((k) => add(`data.projects.${i}.${k}`)));
  doc.data.references.forEach((_, i) => add(`data.references.${i}.position`));
  Object.entries(doc.data.custom).forEach(([id, items]) =>
    items.forEach((_, i) => ['title', 'subtitle', 'description'].forEach((k) => add(`data.custom.${id}.${i}.${k}`))),
  );
  doc.sections.forEach((_, i) => add(`sections.${i}.title`));
  return out;
}

const LANGS: Record<string, string> = { en: 'английский', ru: 'русский', de: 'немецкий', fr: 'французский', es: 'испанский', uz: 'узбекский', kk: 'казахский' };

/* ---------- определения задач ---------- */

interface TaskDef {
  prompt: (p: any) => LlmCall;
  validate: (raw: unknown, p: any) => any;
  post?: (r: any, p: any) => { result: any; warnings: string[] };
}

const TAILOR_PATH = /^(basics\.(title|summary)|experience\.\d+\.(description|achievements\.\d+))$/;

const DEFS: Record<TaskName, TaskDef> = {
  improve: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      user: `Улучши формулировку фрагмента резюме (тип: ${p.kind ?? 'текст'}${p.context ? `, контекст: ${p.context}` : ''}). Сделай её конкретной, с глаголами действия, сохрани все факты и не добавляй новых.${p.tone ? ` Тон: ${TONES[p.tone] ?? p.tone}.` : ''}
Схема: {"text": "улучшенный текст"}
Текст:
"""${p.text}"""`,
    }),
    validate: (r) => textSchema.parse(r),
    post: (r, p) => ({ result: r, warnings: factCheck(r.text, `${p.text}\n${p.source ?? ''}`, p.text) }),
  },
  fix: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      user: `Исправь орфографию, пунктуацию, грамматику и опечатки. Не меняй смысл и стиль, не переписывай фразы без необходимости.
Схема: {"text": "исправленный текст"}
Текст:
"""${p.text}"""`,
    }),
    validate: (r) => textSchema.parse(r),
    post: (r, p) => ({ result: r, warnings: factCheck(r.text, p.text, p.text) }),
  },
  tone: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      user: `Перепиши текст в тоне: ${TONES[p.tone] ?? p.tone}. Сохрани все факты, не добавляй новых.
Схема: {"text": "..."}
Текст:
"""${p.text}"""`,
    }),
    validate: (r) => textSchema.parse(r),
    post: (r, p) => ({ result: r, warnings: factCheck(r.text, p.text, p.text) }),
  },
  summary: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      effort: 'medium',
      user: `Напиши раздел «Профиль» (2–4 предложения, до 60 слов) для резюме на основе данных ниже. Укажи роль, опыт, ключевые навыки и 1 сильный результат — только из данных.${p.vacancy ? `\nАкцентируй то, что релевантно вакансии:\n"""${String(p.vacancy).slice(0, 3000)}"""` : ''}
Схема: {"text": "..."}
Резюме: ${JSON.stringify(compact(p.doc))}`,
    }),
    validate: (r) => textSchema.parse(r),
    post: (r, p) => ({ result: r, warnings: factCheck(r.text, resumeText(p.doc)) }),
  },
  bullets: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      effort: 'medium',
      user: `Сформулируй 3–5 пунктов достижений для места работы на основе описания и существующих пунктов. Формула: глагол действия + что сделано + результат. Если результата/цифры нет во входе — используй плейсхолдер [X%] или [результат].
Должность: ${p.position}; Компания: ${p.company}
Описание: """${p.description ?? ''}"""
Существующие пункты: ${JSON.stringify(p.existing ?? [])}
Схема: {"achievements": ["...", "..."]}`,
    }),
    validate: (r) => z.object({ achievements: z.array(z.string().min(2)).min(1).max(8) }).parse(r),
    post: (r, p) => ({
      result: r,
      warnings: factCheck(r.achievements.join('\n'), `${p.position} ${p.company} ${p.description ?? ''} ${(p.existing ?? []).join(' ')}`),
    }),
  },
  translate: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      effort: 'low',
      maxTokens: 8000,
      user: `Переведи значения JSON-объекта на ${LANGS[p.target] ?? p.target} язык для резюме. Ключи не меняй. Названия компаний, продуктов и технологий не переводи. Даты и числа сохраняй.
Схема: {"items": {"<тот же ключ>": "перевод", ...}}
Объект: ${JSON.stringify(translatableMap(p.doc))}`,
    }),
    validate: (r) => z.object({ items: z.record(z.string(), z.string()) }).parse(r),
    post: (r, p) => {
      const src = translatableMap(p.doc);
      const items: Record<string, string> = {};
      for (const [k, v] of Object.entries(r.items as Record<string, string>)) if (k in src && v.trim()) items[k] = v;
      const missing = Object.keys(src).filter((k) => !(k in items));
      return { result: { items, target: p.target }, warnings: missing.length ? [`Не переведено полей: ${missing.length}`] : [] };
    },
  },
  coverLetter: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      effort: 'medium',
      user: `Напиши сопроводительное письмо (150–220 слов) на языке вакансии от лица кандидата. Структура: обращение, почему интересна позиция, 2–3 релевантных факта из резюме, призыв к диалогу, подпись именем. Тон: ${TONES[p.tone] ?? 'деловой'}. Не приписывай кандидату навыки из вакансии, которых нет в резюме.
Схема: {"text": "..."}
Вакансия: """${String(p.vacancy ?? '').slice(0, 5000)}"""
Резюме: ${JSON.stringify(compact(p.doc))}`,
    }),
    validate: (r) => textSchema.parse(r),
    post: (r, p) => ({ result: r, warnings: factCheck(r.text, `${resumeText(p.doc)}\n${p.doc.data.basics.fullName}`) }),
  },
  matchVacancy: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      effort: 'medium',
      maxTokens: 6000,
      user: `Проанализируй вакансию и сопоставь с резюме.
1) Извлеки 6–18 конкретных требований. Для каждого: text (кратко), keywords (1–4 слова/фразы, как они могут встретиться в резюме, с синонимами: например ["PostgreSQL","Postgres"]), kind: "must" (обязательное) | "nice" (плюсом) | "soft" (личные качества).
2) evidence: ДОСЛОВНАЯ цитата (5–80 символов) из резюме, подтверждающая требование, или "" если подтверждения нет. Не перефразируй цитату.
3) recommendations: до 5 конкретных ATS-советов по доработке резюме под вакансию, без выдумывания опыта.
Схема: {"title":"должность","company":"компания или ''","requirements":[{"text":"","keywords":[""],"kind":"must","evidence":""}],"recommendations":[""]}
Вакансия: """${String(p.vacancy).slice(0, 8000)}"""
Резюме: ${JSON.stringify(compact(p.doc))}`,
    }),
    validate: (r) =>
      z
        .object({
          title: z.string().default(''),
          company: z.string().default(''),
          requirements: z
            .array(
              z.object({
                text: z.string(),
                keywords: z.array(z.string()).min(1),
                kind: z.enum(['must', 'nice', 'soft']).catch('must'),
                evidence: z.string().optional().default(''),
              }),
            )
            .min(1),
          recommendations: z.array(z.string()).default([]),
        })
        .parse(r),
    post: (r, p) => {
      const reqs: Requirement[] = r.requirements.map((x: any, i: number) => ({ id: `r${i + 1}`, text: x.text, keywords: x.keywords, kind: x.kind }));
      const ev: Record<string, string> = {};
      r.requirements.forEach((x: any, i: number) => (ev[`r${i + 1}`] = x.evidence ?? ''));
      const m = computeMatch(p.doc, { title: r.title, company: r.company, requirements: reqs }, ev);
      const recs = [...atsRecommendations(p.doc, m, p.pages ?? 1), ...r.recommendations.slice(0, 5)];
      const result: MatchResult = { ...m, recommendations: Array.from(new Set(recs)), analyzedAt: Date.now() };
      return { result, warnings: [] };
    },
  },
  tailor: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      effort: 'medium',
      maxTokens: 6000,
      user: `Адаптируй резюме под вакансию, НЕ выдумывая опыт. Разрешено: переформулировать заголовок (basics.title), профиль (basics.summary), описания (experience.N.description) и пункты достижений (experience.N.achievements.M), используя терминологию вакансии для того опыта, который УЖЕ есть в резюме; предложить порядок навыков (skillsOrder — только существующие названия, самые релевантные первыми).
Запрещено: удалять или менять цифры и факты из исходных формулировок; объединять факты из разных мест в новые утверждения; добавлять навыки и технологии, которых нет в резюме (даже если они есть в вакансии — их кандидату не хватает: ${JSON.stringify(p.missing ?? [])}), добавлять цифры.
Пути указывай от корня объекта резюме ниже (индексы с 0). Не более 8 правок, каждая с коротким reason.
Схема: {"changes":[{"path":"basics.summary","after":"...","reason":"..."}],"skillsOrder":["..."]}
Вакансия: """${String(p.vacancy).slice(0, 6000)}"""
Резюме: ${JSON.stringify(compact(p.doc))}`,
    }),
    validate: (r) =>
      z
        .object({
          changes: z.array(z.object({ path: z.string(), after: z.string(), reason: z.string().default('') })).default([]),
          skillsOrder: z.array(z.string()).optional(),
        })
        .parse(r),
    post: (r, p) => {
      const doc: ResumeDoc = p.doc;
      const corpus = resumeText(doc);
      const corpusTerms = new Set(termsIn(corpus));
      const corpusNums = new Set(numbersIn(corpus).map((x) => x.replace('%', '')));
      const warnings: string[] = [];
      const changes: any[] = [];
      for (const c of r.changes) {
        c.path = c.path
          .trim()
          .replace(/\[(\d+)\]/g, '.$1')
          .replace(/^(resume|data|doc)\./, '')
          .replace(/^\./, '');
        if (!TAILOR_PATH.test(c.path)) {
          warnings.push(`Отклонена правка недопустимого поля «${c.path}».`);
          continue;
        }
        const before = getIn(doc.data, c.path);
        if (typeof before !== 'string') {
          warnings.push(`Отклонена правка несуществующего поля «${c.path}».`);
          continue;
        }
        if (before.trim() === c.after.trim()) continue;
        const invented = termsIn(c.after).filter((t) => !corpusTerms.has(t));
        if (invented.length) {
          warnings.push(`Отклонена правка «${c.path}»: добавляет навыки, которых нет в резюме (${invented.join(', ')}).`);
          continue;
        }
        const newNums = numbersIn(c.after).filter((x) => !corpusNums.has(x.replace('%', '')));
        const lost = lostNumbers(c.after, before);
        const flags = [newNums.length ? `новые числа: ${newNums.join(', ')}` : '', lost.length ? `пропали факты: ${lost.join(', ')}` : ''].filter(Boolean);
        changes.push({
          path: `data.${c.path}`,
          before,
          after: c.after,
          reason: c.reason,
          suspicious: flags.length ? flags.join('; ') : undefined,
        });
      }
      if (r.skillsOrder?.length) {
        const names = doc.data.skills.map((s) => s.name);
        const lower = new Map(names.map((n) => [n.toLowerCase(), n]));
        const order = Array.from(new Set(r.skillsOrder.map((n: string) => lower.get(n.toLowerCase())).filter(Boolean))) as string[];
        const full = [...order, ...names.filter((n) => !order.includes(n))];
        if (full.join('|') !== names.join('|'))
          changes.push({ path: 'data.skills', before: names.join(', '), after: full.join(', '), reason: 'Релевантные вакансии навыки — первыми', order: full });
      }
      return { result: { changes }, warnings };
    },
  },
  parseResume: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      effort: 'low',
      maxTokens: 8000,
      user: `Разбери текст резюме в структуру. Переноси текст дословно, ничего не добавляй. Даты — в формате YYYY-MM или YYYY. Если поле отсутствует — пустая строка/пустой массив.
Схема: {"basics":{"fullName":"","title":"","city":"","email":"","phone":"","website":"","summary":"","socials":[{"label":"","url":""}]},"experience":[{"position":"","company":"","city":"","start":"","end":"","current":false,"description":"","achievements":[""]}],"education":[{"institution":"","degree":"","field":"","start":"","end":"","description":""}],"courses":[{"name":"","provider":"","year":""}],"certificates":[{"name":"","issuer":"","year":""}],"skills":[{"name":"","group":""}],"languages":[{"name":"","level":""}],"projects":[{"name":"","role":"","description":"","url":"","tags":[""]}]}
Текст:
"""${String(p.text).slice(0, 14000)}"""`,
    }),
    validate: (r) => {
      const d = normalizeResume(r);
      if (!d.basics.fullName && !d.experience.length && !d.skills.length) throw new Error('пустой разбор');
      return d;
    },
    post: (r) => ({ result: { data: r }, warnings: [] }),
  },
  trainerPlan: {
    prompt: (p) => ({
      system: RULES,
      json: true,
      user: `Составь план подготовки к собеседованию на позицию «${p.title}» по недостающим навыкам: ${JSON.stringify(p.missing)}. Для каждого навыка: why (почему важен для этой вакансии, 1 предложение), questions (3 вопроса, которые могут задать на интервью), practice (1 практическое задание на 1–2 часа).
Схема: {"topics":[{"skill":"","why":"","questions":["","",""],"practice":""}]}
Вакансия: """${String(p.vacancy ?? '').slice(0, 4000)}"""`,
    }),
    validate: (r) =>
      z
        .object({
          topics: z.array(z.object({ skill: z.string(), why: z.string(), questions: z.array(z.string()), practice: z.string().default('') })),
        })
        .parse(r),
  },
};

export async function runTask(task: TaskName, payload: any, mode: AiMode): Promise<TaskOutput> {
  const def = DEFS[task];
  const finish = (raw: any, meta: Omit<TaskOutput, 'result' | 'warnings'>, extra: string[] = []): TaskOutput => {
    const post = def.post ? def.post(raw, payload) : { result: raw, warnings: [] };
    return { ...meta, result: post.result, warnings: [...extra, ...post.warnings] };
  };

  if (config().mock) {
    const raw = def.validate(mockTask(task, payload), payload);
    return finish(raw, { provider: 'mock', model: 'deterministic' });
  }

  try {
    const call = def.prompt(payload);
    const r = await complete(call, mode, (text) => def.validate(parseJson(text), payload));
    return finish(r.value, { provider: r.provider, model: r.model, fallbackFrom: r.fallbackFrom, attempts: r.attempts });
  } catch (e) {
    // Анализ вакансии работает и без AI — эвристикой
    if (task === 'matchVacancy') {
      const h = heuristicRequirements(payload.vacancy);
      const raw = { ...h, requirements: h.requirements.map((x) => ({ ...x, evidence: '' })), recommendations: [] };
      return finish(raw, { provider: 'heuristic', model: 'local', attempts: (e as any).attempts }, [
        `AI недоступен (${(e as Error).message.slice(0, 160)}). Требования извлечены локальным алгоритмом.`,
      ]);
    }
    throw e;
  }
}
