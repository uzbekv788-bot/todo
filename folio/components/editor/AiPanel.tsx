'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ai } from '@/lib/client';
import { useStore } from '@/lib/store';
import { timeAgo } from '../ui/primitives';
import { toast } from '../ui/Toast';
import { CoverLetterDialog } from './CoverLetter';
import { useReview, type Change } from './Review';

const LANGS = [
  { id: 'en', label: 'Английский' },
  { id: 'ru', label: 'Русский' },
  { id: 'de', label: 'Немецкий' },
  { id: 'fr', label: 'Французский' },
  { id: 'es', label: 'Испанский' },
];

async function pool<T, R>(items: T[], n: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

export function AiPanel() {
  const show = useReview((s) => s.show);
  const [busy, setBusy] = useState<string | null>(null);
  const [lang, setLang] = useState('en');
  const [tone, setTone] = useState('confident');
  const [cover, setCover] = useState(false);

  const doc = () => useStore.getState().current!.doc;

  async function wrap(key: string, fn: () => Promise<void>) {
    setBusy(key);
    try {
      await fn();
    } catch (e) {
      toast(`AI: ${(e as Error).message}`, true);
    } finally {
      setBusy(null);
    }
  }

  const textFields = () => {
    const d = doc().data;
    const f: { path: string; text: string }[] = [];
    if (d.basics.summary.trim()) f.push({ path: 'data.basics.summary', text: d.basics.summary });
    d.experience.forEach((e, i) => {
      if (e.description.trim()) f.push({ path: `data.experience.${i}.description`, text: e.description });
      e.achievements.forEach((a, j) => a.trim() && f.push({ path: `data.experience.${i}.achievements.${j}`, text: a }));
    });
    d.projects.forEach((p, i) => p.description.trim() && f.push({ path: `data.projects.${i}.description`, text: p.description }));
    return f.slice(0, 24);
  };

  async function batch(task: 'fix' | 'tone', title: string, extra: Record<string, unknown> = {}) {
    const fields = textFields();
    if (!fields.length) return toast('Нет текста для обработки', true);
    let meta: { provider?: string; model?: string; fallbackFrom?: string } = {};
    const warnings: string[] = [];
    const res = await pool(fields, 4, async (f) => {
      const r = await ai<{ text: string }>(task, { text: f.text, ...extra });
      meta = r;
      warnings.push(...r.warnings);
      return { path: f.path, before: f.text, after: r.result.text } as Change;
    });
    show(title, res.filter((c) => c.after.trim() !== c.before.trim()), Array.from(new Set(warnings)), meta);
  }

  return (
    <div className="pane-scroll" data-testid="ai-panel">
      <p className="muted" style={{ marginTop: 0, fontSize: 12.5 }}>
        AI работает только с вашими фактами: не добавляет опыт, навыки и цифры. Каждая правка показывается «до/после» и применяется после подтверждения.
      </p>

      <div className="ai-card">
        <h3>Исправить ошибки во всём резюме</h3>
        <p>Орфография, пунктуация и опечатки в профиле, опыте и проектах.</p>
        <button className="btn sm" disabled={!!busy} onClick={() => wrap('fix', () => batch('fix', 'Исправление ошибок'))} data-testid="ai-fix-all">
          {busy === 'fix' ? 'Проверяем…' : 'Проверить'}
        </button>
      </div>

      <div className="ai-card">
        <h3>Сменить тональность</h3>
        <p>Перепишет формулировки в выбранном тоне, сохранив факты.</p>
        <div className="row">
          <select className="select" value={tone} onChange={(e) => setTone(e.target.value)}>
            <option value="formal">Деловой</option>
            <option value="confident">Уверенный</option>
            <option value="friendly">Дружелюбный</option>
            <option value="concise">Лаконичный</option>
          </select>
          <button className="btn sm" style={{ flex: 'none', height: 34 }} disabled={!!busy} onClick={() => wrap('tone', () => batch('tone', 'Смена тональности', { tone }))}>
            {busy === 'tone' ? '…' : 'Применить'}
          </button>
        </div>
      </div>

      <div className="ai-card">
        <h3>Перевод резюме</h3>
        <p>Все тексты и названия разделов. Компании и технологии не переводятся.</p>
        <div className="row">
          <select className="select" value={lang} onChange={(e) => setLang(e.target.value)} data-testid="translate-lang">
            {LANGS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
          <button
            className="btn sm"
            style={{ flex: 'none', height: 34 }}
            disabled={!!busy}
            data-testid="ai-translate"
            onClick={() =>
              wrap('translate', async () => {
                const d = doc();
                const r = await ai<{ items: Record<string, string>; target: string }>('translate', { doc: d, target: lang });
                const changes: Change[] = Object.entries(r.result.items).map(([path, after]) => ({
                  path,
                  before: String(path.split('.').reduce<any>((o, k) => o?.[k], d) ?? ''),
                  after,
                }));
                if (d.locale !== lang) changes.push({ path: 'locale', before: d.locale, after: lang, label: 'Язык форматирования дат' });
                show(`Перевод: ${LANGS.find((l) => l.id === lang)?.label}`, changes, r.warnings, r);
              })
            }
          >
            {busy === 'translate' ? 'Переводим…' : 'Перевести'}
          </button>
        </div>
        <p className="muted" style={{ fontSize: 11.5, margin: '8px 0 0' }}>
          Совет: сначала создайте копию проекта на дашборде, чтобы хранить обе языковые версии.
        </p>
      </div>

      <div className="ai-card">
        <h3>Сопроводительное письмо</h3>
        <p>По резюме и тексту вакансии (вкладка «Вакансия»).</p>
        <button className="btn sm" onClick={() => setCover(true)}>
          Открыть
        </button>
      </div>
      {cover && <CoverLetterDialog onClose={() => setCover(false)} />}
    </div>
  );
}

export function VersionsPanel() {
  const current = useStore((s) => s.current);
  const index = useStore((s) => s.index);
  const snapshot = useStore((s) => s.snapshot);
  const restore = useStore((s) => s.restoreVersion);
  const remove = useStore((s) => s.deleteVersion);
  const [label, setLabel] = useState('');
  if (!current) return null;
  const root = current.parentId ?? current.id;
  const family = index.filter((m) => m.id !== current.id && (m.id === root || m.parentId === root));
  return (
    <div className="pane-scroll" data-testid="versions-panel">
      <div className="panel-sec">
        <span className="eyebrow">Сохранить версию</span>
        <div className="row">
          <input className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Например: перед отправкой в Яндекс" data-testid="version-label" />
          <button
            className="btn"
            style={{ flex: 'none' }}
            data-testid="version-save"
            onClick={() => {
              snapshot(label.trim() || `Версия от ${new Date().toLocaleString('ru-RU')}`);
              setLabel('');
              toast('Версия сохранена');
            }}
          >
            Сохранить
          </button>
        </div>
      </div>
      <div className="panel-sec">
        <span className="eyebrow">История · {current.versions.length}</span>
        {current.versions.length === 0 && <div className="empty">Версии появятся здесь. Перед каждым применением AI-правок версия сохраняется автоматически.</div>}
        {current.versions.map((v) => (
          <div className="ver" key={v.id} data-testid="version-row">
            <div className="lbl">
              <div>{v.label}</div>
              <div className="when">{timeAgo(v.createdAt)} · {v.doc.data.basics.title || '—'}</div>
            </div>
            <button className="btn xs" onClick={() => (restore(v.id), toast('Версия восстановлена'))} data-testid="version-restore">
              Восстановить
            </button>
            <button className="btn ghost xs danger" aria-label="Удалить версию" onClick={() => remove(v.id)}>
              ✕
            </button>
          </div>
        ))}
      </div>
      <div className="panel-sec">
        <span className="eyebrow">Связанные резюме</span>
        {family.length === 0 && <div className="muted" style={{ fontSize: 12.5 }}>Создайте вариант под вакансию на вкладке «Вакансия» или на дашборде.</div>}
        {family.map((m) => (
          <Link key={m.id} href={`/editor/${m.id}`} className="ver" style={{ textDecoration: 'none' }}>
            <div className="lbl">
              {m.parentId ? '↳ ' : ''}
              {m.name}
              <div className="when">{m.vacancyLabel ?? 'исходное резюме'}</div>
            </div>
            {typeof m.score === 'number' && <span className="pill">{m.score}%</span>}
          </Link>
        ))}
      </div>
    </div>
  );
}
