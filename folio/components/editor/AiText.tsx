'use client';

import { useState } from 'react';
import { ai } from '@/lib/client';
import { resumeText } from '@/lib/match';
import { useStore } from '@/lib/store';
import { toast } from '../ui/Toast';
import { useReview } from './Review';

const TONES = [
  { id: 'formal', label: 'Деловой' },
  { id: 'confident', label: 'Уверенный' },
  { id: 'friendly', label: 'Дружелюбный' },
  { id: 'concise', label: 'Лаконичный' },
];

/** Кнопки AI под текстовым полем: улучшить / исправить / тон. Всегда через «до/после». */
export function AiText({ path, value, kind, context }: { path: string; value: string; kind: string; context?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [toneOpen, setToneOpen] = useState(false);
  const show = useReview((s) => s.show);

  async function run(task: 'improve' | 'fix' | 'tone', extra: Record<string, unknown> = {}, title = 'Улучшение формулировки') {
    if (!value.trim()) return toast('Сначала напишите текст', true);
    setBusy(task);
    try {
      const doc = useStore.getState().current!.doc;
      const r = await ai<{ text: string }>(task, { text: value, kind, context, source: resumeText(doc), ...extra });
      show(title, [{ path, before: value, after: r.result.text }], r.warnings, r);
    } catch (e) {
      toast(`AI: ${(e as Error).message}`, true);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="ai-inline">
      <button type="button" className="btn xs" disabled={!!busy} onClick={() => run('improve')} data-testid="ai-improve">
        {busy === 'improve' ? '…' : '✦ Улучшить'}
      </button>
      <button type="button" className="btn xs" disabled={!!busy} onClick={() => run('fix', {}, 'Исправление ошибок')} data-testid="ai-fix">
        {busy === 'fix' ? '…' : 'Исправить ошибки'}
      </button>
      <div className="menu-wrap" onMouseLeave={() => setToneOpen(false)}>
        <button type="button" className="btn xs" disabled={!!busy} onClick={() => setToneOpen((v) => !v)}>
          {busy === 'tone' ? '…' : 'Тон ▾'}
        </button>
        {toneOpen && (
          <div className="menu" style={{ left: 0, right: 'auto', minWidth: 160 }}>
            {TONES.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setToneOpen(false);
                  void run('tone', { tone: t.id }, `Тон: ${t.label.toLowerCase()}`);
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
