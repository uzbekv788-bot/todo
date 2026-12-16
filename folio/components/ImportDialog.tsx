'use client';

import { useState } from 'react';
import { ai, extractText } from '@/lib/client';
import type { ResumeData } from '@/lib/types';
import { ProviderBadge } from './AiStatus';
import { Modal } from './ui/primitives';

export function ImportDialog({
  onClose,
  onApply,
  applyLabel = 'Создать проект',
}: {
  onClose: () => void;
  onApply: (data: ResumeData) => void;
  applyLabel?: string;
}) {
  const [stage, setStage] = useState<'pick' | 'busy' | 'review'>('pick');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [data, setData] = useState<ResumeData | null>(null);
  const [meta, setMeta] = useState<{ provider?: string; model?: string; fallbackFrom?: string }>({});
  const [text, setText] = useState('');

  async function parse(src: string) {
    setStage('busy');
    setStatus('AI раскладывает резюме по разделам…');
    try {
      const r = await ai<{ data: ResumeData }>('parseResume', { text: src });
      setData(r.result.data);
      setMeta(r);
      setStage('review');
    } catch (e) {
      setError((e as Error).message);
      setStage('pick');
    }
  }

  async function onFile(f: File | undefined) {
    if (!f) return;
    setError('');
    setStage('busy');
    setStatus(`Извлекаем текст из «${f.name}»…`);
    try {
      const t = await extractText(f);
      setText(t);
      await parse(t);
    } catch (e) {
      setError((e as Error).message);
      setStage('pick');
    }
  }

  const count = (n: number, w: string) => `${n} ${w}`;

  return (
    <Modal
      title="Импорт резюме"
      onClose={onClose}
      testId="import-dialog"
      footer={
        stage === 'review' && data ? (
          <>
            <ProviderBadge {...meta} />
            <span style={{ flex: 1 }} />
            <button className="btn" onClick={() => setStage('pick')}>
              Назад
            </button>
            <button className="btn primary" data-testid="import-apply" onClick={() => onApply(data)}>
              {applyLabel}
            </button>
          </>
        ) : undefined
      }
    >
      {stage === 'pick' && (
        <>
          <p style={{ marginTop: 0 }} className="muted">
            Загрузите PDF или DOCX — мы извлечём текст и AI разложит его по полям формы. Ничего не добавляется от себя: только то, что есть в файле.
          </p>
          <label className="drop" style={{ padding: 28 }}>
            <input type="file" accept=".pdf,.docx,.txt" hidden data-testid="import-file" onChange={(e) => onFile(e.target.files?.[0])} />
            <b>Выберите файл</b> или перетащите сюда
            <br />
            <small>PDF с текстовым слоем, DOCX, TXT · до 8 МБ</small>
          </label>
          <div className="hr" />
          <label className="label">…или вставьте текст резюме</label>
          <textarea className="textarea" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Иван Петров&#10;Менеджер проектов&#10;…" />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <button className="btn" disabled={text.trim().length < 20} onClick={() => parse(text)}>
              Распознать текст
            </button>
          </div>
          {error && (
            <div className="warnings" style={{ marginTop: 12 }}>
              {error}
            </div>
          )}
        </>
      )}
      {stage === 'busy' && (
        <div className="empty" style={{ padding: 40 }}>
          {status}
        </div>
      )}
      {stage === 'review' && data && (
        <div data-testid="import-review">
          <div className="eyebrow">Распознано</div>
          <h3 style={{ fontFamily: 'var(--display)', fontSize: 22, margin: '6px 0 2px' }}>{data.basics.fullName || 'Без имени'}</h3>
          <div className="muted">{[data.basics.title, data.basics.city, data.basics.email, data.basics.phone].filter(Boolean).join(' · ')}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '14px 0' }}>
            <span className="pill">{count(data.experience.length, 'мест работы')}</span>
            <span className="pill">{count(data.education.length, 'образование')}</span>
            <span className="pill">{count(data.skills.length, 'навыков')}</span>
            <span className="pill">{count(data.languages.length, 'языков')}</span>
            <span className="pill">{count(data.projects.length, 'проектов')}</span>
          </div>
          {data.experience.slice(0, 3).map((e) => (
            <div key={e.id} style={{ fontSize: 13, marginBottom: 6 }}>
              <b>{e.position}</b> — {e.company} <span className="muted">{[e.start, e.current ? 'н.в.' : e.end].filter(Boolean).join(' — ')}</span>
            </div>
          ))}
          {data.skills.length > 0 && (
            <p className="muted" style={{ fontSize: 12.5 }}>
              Навыки: {data.skills.map((s) => s.name).join(', ')}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
