/* Детерминированные ответы для e2e-тестов и офлайн-демо (AI_MOCK=1). Никогда не добавляют фактов. */
import { heuristicRequirements } from '../match';
import type { ResumeDoc } from '../types';
import { translatableMap } from './tasks';

const w = (x: string) => new RegExp(`(?<![\\p{L}])${x}(?![\\p{L}])`, 'giu');
const REPL: [RegExp, string][] = [
  [w('занимался'), 'отвечал за'],
  [w('занималась'), 'отвечала за'],
  [w('делал'), 'разрабатывал'],
  [w('делала'), 'разрабатывала'],
  [w('помогал'), 'обеспечивал'],
  [w('версткой'), 'вёрсткой'],
  [w('верстку'), 'вёрстку'],
  [w('сайтов'), 'веб-сайтов'],
];

function polish(t: string): string {
  let s = t.trim().replace(/\s+/g, ' ');
  for (const [re, v] of REPL) s = s.replace(re, v);
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (!/[.!?…]$/.test(s)) s += '.';
  return s;
}

function fixTypos(t: string): string {
  return t
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/([,.!?])(?=\S)/g, '$1 ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\bастрономией\b/g, 'астрономией')
    .replace(/\bпрограмист/gi, 'программист')
    .replace(/\bразроботк/gi, 'разработк')
    .replace(/\bкоманде\b/g, 'команде')
    .trim();
}

export function mockTask(task: string, p: any): unknown {
  switch (task) {
    case 'improve':
      return { text: polish(p.text) };
    case 'fix':
      return { text: fixTypos(p.text) };
    case 'tone':
      return { text: p.tone === 'concise' ? polish(p.text.split(/[.;]/)[0]) : polish(p.text) };
    case 'summary': {
      const d = (p.doc as ResumeDoc).data;
      const skills = d.skills.slice(0, 4).map((s) => s.name).join(', ');
      const years = d.experience.length;
      return {
        text: `${d.basics.title || 'Специалист'} с опытом в ${years} ${years === 1 ? 'компании' : 'компаниях'}. Ключевые навыки: ${skills || '[уточните]'}. Ищу задачи, где могу принести измеримый результат [уточните].`,
      };
    }
    case 'bullets':
      return {
        achievements: [
          `Отвечал(а) за направление «${p.position}» в ${p.company || '[компания]'}, обеспечив [результат]`,
          'Оптимизировал(а) процессы команды и сократил(а) сроки на [X%]',
          'Внедрил(а) улучшения, которые повлияли на [метрика]',
        ],
      };
    case 'translate': {
      const items: Record<string, string> = {};
      for (const [k, v] of Object.entries(translatableMap(p.doc))) items[k] = `[${String(p.target).toUpperCase()}] ${v}`;
      return { items };
    }
    case 'coverLetter': {
      const d = (p.doc as ResumeDoc).data;
      const first = d.experience[0];
      return {
        text: `Здравствуйте!\n\nМеня заинтересовала ваша вакансия. ${first ? `Сейчас я работаю в компании «${first.company}» на позиции «${first.position}». ` : ''}Мои ключевые навыки: ${d.skills
          .slice(0, 5)
          .map((s) => s.name)
          .join(', ')}.\n\nБуду рад(а) обсудить, чем могу быть полезен(на) вашей команде.\n\nС уважением,\n${d.basics.fullName}`,
      };
    }
    case 'matchVacancy': {
      const h = heuristicRequirements(p.vacancy);
      return {
        title: h.title,
        company: h.company,
        requirements: h.requirements.map((r) => ({ text: r.text, keywords: r.keywords, kind: r.kind, evidence: '' })),
        recommendations: ['Перенесите самые релевантные вакансии достижения в начало списка.'],
      };
    }
    case 'tailor': {
      const d = (p.doc as ResumeDoc).data;
      const missing: string[] = p.missing ?? [];
      const vac = String(p.vacancy).toLowerCase();
      const rel = d.skills.filter((s) => vac.includes(s.name.toLowerCase().split(' ')[0])).map((s) => s.name);
      const changes: any[] = [];
      if (d.basics.summary)
        changes.push({
          path: 'basics.summary',
          after: `${d.basics.summary.trim()}${rel.length ? ` Релевантный стек: ${rel.join(', ')}.` : ''}`,
          reason: 'Ключевые слова вакансии, подтверждённые опытом, вынесены в профиль',
        });
      if (missing.length)
        changes.push({ path: 'basics.title', after: `${d.basics.title}, ${missing[0]}`, reason: 'Добавить недостающий навык в заголовок' });
      return { changes, skillsOrder: [...rel, ...d.skills.map((s) => s.name).filter((n) => !rel.includes(n))] };
    }
    case 'parseResume': {
      const text: string = p.text;
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const email = /[\w.+-]+@[\w-]+\.[\w.]+/.exec(text)?.[0] ?? '';
      const phone = /\+?\d[\d\s()-]{8,}\d/.exec(text)?.[0] ?? '';
      const skillsLine = lines.find((l) => /^(навыки|skills)\s*[:—-]/i.test(l));
      return {
        basics: { fullName: lines[0] ?? '', title: lines[1] ?? '', email, phone, summary: '' },
        experience: [],
        skills: skillsLine ? skillsLine.replace(/^[^:—-]+[:—-]\s*/, '').split(/[,;]/).map((s) => s.trim()).filter(Boolean) : [],
      };
    }
    case 'trainerPlan':
      return {
        topics: (p.missing as string[]).map((s) => ({
          skill: s,
          why: `Навык «${s}» указан в требованиях вакансии «${p.title}».`,
          questions: [`Расскажите о своём опыте с ${s}.`, `Какие типичные ошибки при работе с ${s} вы знаете?`, `Как бы вы применили ${s} в задачах этой команды?`],
          practice: `Сделайте небольшой проект с использованием ${s} и опишите результат.`,
        })),
      };
  }
  throw new Error('unknown task');
}
