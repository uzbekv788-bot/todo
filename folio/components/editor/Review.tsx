'use client';

import { diffArrays } from 'diff';
import { useState } from 'react';
import { create } from 'zustand';
import { setIn } from '@/lib/path';
import { useStore } from '@/lib/store';
import type { ResumeDoc } from '@/lib/types';
import { ProviderBadge } from '../AiStatus';
import { Modal } from '../ui/primitives';
import { toast } from '../ui/Toast';

export interface Change {
  path: string; // от корня doc
  before: string;
  after: string;
  reason?: string;
  suspicious?: string;
  order?: string[]; // для path === 'data.skills'
  label?: string;
}

interface ReviewState {
  open: boolean;
  title: string;
  changes: Change[];
  warnings: string[];
  meta: { provider?: string; model?: string; fallbackFrom?: string };
  show: (title: string, changes: Change[], warnings: string[], meta: ReviewState['meta']) => void;
  close: () => void;
}

export const useReview = create<ReviewState>((set) => ({
  open: false,
  title: '',
  changes: [],
  warnings: [],
  meta: {},
  show: (title, changes, warnings, meta) => set({ open: true, title, changes, warnings, meta }),
  close: () => set({ open: false }),
}));

export function applyChanges(doc: ResumeDoc, changes: Change[]) {
  for (const c of changes) {
    if (c.path === 'data.skills' && c.order) {
      const byName = new Map(doc.data.skills.map((s) => [s.name, s]));
      const next = c.order.map((n) => byName.get(n)).filter(Boolean) as typeof doc.data.skills;
      doc.data.skills = [...next, ...doc.data.skills.filter((s) => !c.order!.includes(s.name))];
    } else if (/\.achievements$/.test(c.path)) {
      setIn(doc, c.path, c.after.split('\n').map((x) => x.trim()).filter(Boolean));
    } else setIn(doc, c.path, c.after);
  }
}

export function Diff({ a, b }: { a: string; b: string }) {
  // пословный diff с поддержкой кириллицы (встроенный diffWords режет её посимвольно)
  const tok = (s: string) => s.split(/(\s+|[.,;:!?()«»"“”—–])/u).filter(Boolean);
  const parts = diffArrays(tok(a), tok(b));
  return (
    <div className="diff">
      {parts.map((p, i) => {
        const v = p.value.join('');
        return p.added ? <ins key={i}>{v}</ins> : p.removed ? <del key={i}>{v}</del> : <span key={i}>{v}</span>;
      })}
    </div>
  );
}

const PATH_LABEL: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^data\.basics\.summary$/, () => 'Профиль'],
  [/^data\.basics\.title$/, () => 'Желаемая должность'],
  [/^data\.experience\.(\d+)\.description$/, (m) => `Опыт #${+m[1] + 1} · описание`],
  [/^data\.experience\.(\d+)\.achievements\.(\d+)$/, (m) => `Опыт #${+m[1] + 1} · достижение ${+m[2] + 1}`],
  [/^data\.experience\.(\d+)\.achievements$/, (m) => `Опыт #${+m[1] + 1} · достижения`],
  [/^data\.skills$/, () => 'Порядок навыков'],
  [/^sections\.(\d+)\.title$/, () => 'Название раздела'],
];

export function labelOf(c: Change): string {
  if (c.label) return c.label;
  for (const [re, f] of PATH_LABEL) {
    const m = c.path.match(re);
    if (m) return f(m);
  }
  return c.path.replace(/^data\./, '');
}

export function ReviewDialog() {
  const r = useReview();
  const updateDoc = useStore((s) => s.updateDoc);
  const snapshot = useStore((s) => s.snapshot);
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [lastKey, setLastKey] = useState('');
  const key = r.changes.map((c) => c.path).join('|') + r.title;
  if (r.open && key !== lastKey) {
    setLastKey(key);
    setSelected(Object.fromEntries(r.changes.map((c, i) => [i, !c.suspicious])));
  }
  if (!r.open) return null;
  const chosen = r.changes.filter((_, i) => selected[i]);
  return (
    <Modal
      title={r.title}
      size="wide"
      onClose={r.close}
      testId="review-dialog"
      footer={
        <>
          <ProviderBadge {...r.meta} />
          <span style={{ flex: 1 }} />
          <button className="btn" onClick={r.close} data-testid="review-cancel">
            Отклонить
          </button>
          <button
            className="btn primary"
            data-testid="review-apply"
            disabled={!chosen.length}
            onClick={() => {
              snapshot(`Перед AI: ${r.title}`);
              updateDoc((d) => applyChanges(d, chosen));
              toast(`Применено правок: ${chosen.length}`);
              r.close();
            }}
          >
            Применить выбранное ({chosen.length})
          </button>
        </>
      }
    >
      {r.warnings.length > 0 && (
        <div className="warnings" data-testid="review-warnings">
          <b>Проверка фактов</b>
          <ul>
            {r.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      {r.changes.length === 0 && <div className="empty">AI не предложил изменений, которые можно безопасно применить.</div>}
      {r.changes.map((c, i) => (
        <div key={i} className={`change${c.suspicious ? ' suspicious' : ''}`} data-testid="change">
          <div className="change-h">
            <label className="check">
              <input type="checkbox" checked={!!selected[i]} onChange={(e) => setSelected((s) => ({ ...s, [i]: e.target.checked }))} />
              <b>{labelOf(c)}</b>
            </label>
            <span className="path">{c.path}</span>
            {c.suspicious && <span className="pill amber">{c.suspicious}</span>}
          </div>
          <div className="change-cols">
            <div>
              <div className="lbl">До</div>
              {c.before || <span className="muted">пусто</span>}
            </div>
            <div>
              <div className="lbl">После · изменения подсвечены</div>
              <Diff a={c.before} b={c.after} />
            </div>
          </div>
          {c.reason && <div className="change-reason">{c.reason}</div>}
        </div>
      ))}
    </Modal>
  );
}
