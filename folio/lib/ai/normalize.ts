import { emptyData, uid } from '../defaults';
import type { ResumeData } from '../types';

const s = (v: unknown): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const strs = (v: unknown): string[] => arr(v).map(s).filter(Boolean);

function ym(v: unknown): string {
  const t = s(v);
  const m = /^(\d{4})[-./](\d{1,2})/.exec(t) || /^(\d{1,2})[-./](\d{4})$/.exec(t);
  if (m) {
    const [y, mo] = m[1].length === 4 ? [m[1], m[2]] : [m[2], m[1]];
    return `${y}-${mo.padStart(2, '0')}`;
  }
  return t;
}

/** Приводит произвольный (AI) объект к валидному ResumeData. */
export function normalizeResume(input: any): ResumeData {
  const d = emptyData();
  const b = input?.basics ?? {};
  d.basics = {
    fullName: s(b.fullName ?? b.name),
    title: s(b.title ?? b.position),
    city: s(b.city ?? b.location),
    email: s(b.email),
    phone: s(b.phone),
    website: s(b.website ?? b.site),
    summary: s(b.summary ?? input?.summary),
    socials: arr(b.socials).map((x) => ({ id: uid('s'), label: s(x?.label ?? x?.network) || 'Ссылка', url: s(x?.url ?? x) })).filter((x) => x.url),
  };
  d.experience = arr(input?.experience).map((e) => ({
    id: uid('e'),
    position: s(e?.position ?? e?.title),
    company: s(e?.company),
    city: s(e?.city ?? e?.location),
    start: ym(e?.start),
    end: ym(e?.end),
    current: !!e?.current || /н\.?\s?в|настоящ|present|current/i.test(s(e?.end)),
    description: s(e?.description),
    achievements: strs(e?.achievements),
  }));
  d.education = arr(input?.education).map((e) => ({
    id: uid('ed'),
    institution: s(e?.institution ?? e?.school),
    degree: s(e?.degree),
    field: s(e?.field),
    start: ym(e?.start),
    end: ym(e?.end),
    description: s(e?.description),
  }));
  d.courses = arr(input?.courses).map((c) => ({ id: uid('c'), name: s(c?.name), provider: s(c?.provider), year: s(c?.year) }));
  d.certificates = arr(input?.certificates).map((c) => ({ id: uid('ce'), name: s(c?.name), issuer: s(c?.issuer), year: s(c?.year), url: s(c?.url) }));
  d.skills = arr(input?.skills).map((k) =>
    typeof k === 'string'
      ? { id: uid('sk'), name: k.trim(), level: 0, group: '' }
      : { id: uid('sk'), name: s(k?.name), level: Math.max(0, Math.min(5, Number(k?.level) || 0)), group: s(k?.group) },
  ).filter((k) => k.name);
  d.languages = arr(input?.languages).map((l) =>
    typeof l === 'string' ? { id: uid('l'), name: l, level: '' } : { id: uid('l'), name: s(l?.name), level: s(l?.level) },
  ).filter((l) => l.name);
  d.projects = arr(input?.projects).map((p) => ({
    id: uid('p'),
    name: s(p?.name),
    role: s(p?.role),
    description: s(p?.description),
    url: s(p?.url),
    tags: strs(p?.tags),
  }));
  d.references = arr(input?.references).map((r) => ({ id: uid('r'), name: s(r?.name), position: s(r?.position), company: s(r?.company), contact: s(r?.contact) }));
  return d;
}
