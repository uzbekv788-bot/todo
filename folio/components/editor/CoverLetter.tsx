'use client';

import { useEffect, useState } from 'react';
import { ai, downloadBlob, fileBase } from '@/lib/client';
import { useStore } from '@/lib/store';
import { ProviderBadge } from '../AiStatus';
import { Modal } from '../ui/primitives';
import { toast } from '../ui/Toast';

export function CoverLetterDialog({ onClose }: { onClose: () => void }) {
  const vacancy = useStore((s) => s.current?.vacancy?.text ?? '');
  const [vac, setVac] = useState(vacancy);
  const [tone, setTone] = useState('formal');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [meta, setMeta] = useState<{ provider?: string; model?: string; fallbackFrom?: string }>({});
  const [warnings, setWarnings] = useState<string[]>([]);

  async function gen() {
    setBusy(true);
    try {
      const r = await ai<{ text: string }>('coverLetter', { doc: useStore.getState().current!.doc, vacancy: vac, tone });
      setText(r.result.text);
      setMeta(r);
      setWarnings(r.warnings);
    } catch (e) {
      toast(`AI: ${(e as Error).message}`, true);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (vacancy) void gen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Modal
      title="Сопроводительное письмо"
      onClose={onClose}
      testId="cover-dialog"
      footer={
        <>
          <ProviderBadge {...meta} />
          <span style={{ flex: 1 }} />
          <button className="btn" disabled={!text} onClick={() => navigator.clipboard.writeText(text).then(() => toast('Скопировано'))}>
            Копировать
          </button>
          <button className="btn" disabled={!text} onClick={() => downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), `${fileBase(useStore.getState().current!.doc)}_cover.txt`)}>
            Скачать .txt
          </button>
          <button className="btn primary" disabled={busy || !vac.trim()} onClick={gen} data-testid="cover-generate">
            {busy ? 'Пишем…' : text ? 'Ещё вариант' : 'Сгенерировать'}
          </button>
        </>
      }
    >
      <div className="row" style={{ alignItems: 'flex-end', marginBottom: 10 }}>
        <div className="field" style={{ margin: 0 }}>
          <label className="label">Тон</label>
          <select className="select" value={tone} onChange={(e) => setTone(e.target.value)}>
            <option value="formal">Деловой</option>
            <option value="confident">Уверенный</option>
            <option value="friendly">Дружелюбный</option>
            <option value="concise">Лаконичный</option>
          </select>
        </div>
      </div>
      {!vacancy && (
        <div className="field">
          <label className="label">Текст вакансии</label>
          <textarea className="textarea" rows={5} value={vac} onChange={(e) => setVac(e.target.value)} />
        </div>
      )}
      {warnings.length > 0 && (
        <div className="warnings">
          <ul style={{ margin: 0 }}>
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      <label className="label">Письмо (можно править)</label>
      <textarea className="textarea" rows={14} value={text} onChange={(e) => setText(e.target.value)} data-testid="cover-text" placeholder={busy ? 'Генерация…' : ''} />
    </Modal>
  );
}
