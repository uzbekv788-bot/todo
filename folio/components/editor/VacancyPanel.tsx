'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ai, extractText } from '@/lib/client';
import { useStore } from '@/lib/store';
import type { MatchResult } from '@/lib/types';
import { ProviderBadge } from '../AiStatus';
import { toast } from '../ui/Toast';
import { CoverLetterDialog } from './CoverLetter';
import { useLayout } from './layoutStore';
import { useReview, type Change } from './Review';

const KIND: Record<string, string> = { must: 'обязательно', nice: 'плюсом', soft: 'soft skill' };

export function VacancyPanel() {
  const router = useRouter();
  const current = useStore((s) => s.current);
  const setVacancy = useStore((s) => s.setVacancy);
  const highlight = useStore((s) => s.highlight);
  const setHighlight = useStore((s) => s.setHighlight);
  const createVariant = useStore((s) => s.createVariant);
  const show = useReview((s) => s.show);
  const [text, setText] = useState(current?.vacancy?.text ?? '');
  const [busy, setBusy] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [meta, setMeta] = useState<{ provider?: string; model?: string; fallbackFrom?: string }>({});
  const [cover, setCover] = useState(false);
  const [trainer, setTrainer] = useState<{ link: string; channel: string } | null>(null);
  const [over, setOver] = useState(false);
  const m = current?.vacancy?.analysis;

  async function analyze() {
    if (text.trim().length < 30) return toast('Вставьте текст вакансии (хотя бы пару строк требований)', true);
    setBusy('analyze');
    try {
      const r = await ai<MatchResult>('matchVacancy', { doc: current!.doc, vacancy: text, pages: useLayout.getState().pages });
      setVacancy(text, { ...r.result, provider: r.provider });
      setWarnings(r.warnings);
      setMeta(r);
      setTrainer(null);
      setHighlight(true);
    } catch (e) {
      toast(`Анализ: ${(e as Error).message}`, true);
    } finally {
      setBusy(null);
    }
  }

  async function onFile(f?: File) {
    if (!f) return;
    setBusy('file');
    try {
      const t = await extractText(f);
      setText(t);
      toast(`Текст вакансии извлечён: ${t.length} символов`);
    } catch (e) {
      toast((e as Error).message, true);
    } finally {
      setBusy(null);
    }
  }

  async function tailor() {
    if (!m) return;
    setBusy('tailor');
    try {
      const r = await ai<{ changes: Change[] }>('tailor', { doc: current!.doc, vacancy: text, missing: m.missing.map((x) => x.keywords[0]) });
      show(`Адаптация под «${m.title || 'вакансию'}»`, r.result.changes, r.warnings, r);
    } catch (e) {
      toast(`AI: ${(e as Error).message}`, true);
    } finally {
      setBusy(null);
    }
  }

  async function toTrainer() {
    if (!m) return;
    setBusy('trainer');
    try {
      const res = await fetch('/api/trainer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: m.title || current!.doc.data.basics.title,
          company: m.company,
          vacancy: text,
          missing: m.missing.map((x) => x.keywords[0] || x.text),
          score: m.score,
        }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error);
      setTrainer({ link: j.link, channel: j.channel });
    } catch (e) {
      toast(`Тренажёр: ${(e as Error).message}`, true);
    } finally {
      setBusy(null);
    }
  }

  const scoreColor = !m ? 'var(--ink-3)' : m.score >= 70 ? 'var(--green)' : m.score >= 45 ? 'var(--amber)' : 'var(--red)';
  const needTraining = !!m && (m.score < 85 || m.missing.length > 0);

  return (
    <div className="pane-scroll" data-testid="vacancy-panel">
      <div className="panel-sec">
        <span className="eyebrow">Вакансия</span>
        <textarea
          className="textarea"
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Вставьте текст вакансии: название, обязанности, требования…"
          data-testid="vacancy-text"
        />
        <label
          className={`drop${over ? ' over' : ''}`}
          style={{ marginTop: 8 }}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void onFile(e.dataTransfer.files[0]);
          }}
        >
          <input type="file" accept=".pdf,.docx,.txt" hidden onChange={(e) => onFile(e.target.files?.[0])} data-testid="vacancy-file" />
          {busy === 'file' ? 'Читаем файл…' : 'или загрузите PDF / DOCX / TXT'}
        </label>
        <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
          <button className="btn primary" style={{ flex: 1 }} onClick={analyze} disabled={!!busy} data-testid="analyze">
            {busy === 'analyze' ? 'Анализируем…' : m ? 'Пересчитать совпадение' : 'Проанализировать совпадение'}
          </button>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="warnings">
          {warnings.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </div>
      )}

      {m && (
        <>
          <div className="score" data-testid="match-score" data-score={m.score}>
            <div className="score-ring" style={{ '--v': m.score, '--c': scoreColor } as React.CSSProperties}>
              <span>{m.score}%</span>
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="eyebrow">Совпадение</div>
              <div style={{ fontWeight: 600, fontSize: 14.5 }}>{m.title || 'Вакансия'}</div>
              {m.company && <div className="muted">{m.company}</div>}
              <div className="muted" style={{ fontSize: 12 }}>
                {m.matched.length} из {m.matched.length + m.missing.length} требований
              </div>
              <ProviderBadge provider={m.provider ?? meta.provider} model={meta.model} fallbackFrom={meta.fallbackFrom} />
            </div>
          </div>

          <label className="check" style={{ marginBottom: 14 }}>
            <input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} data-testid="highlight-toggle" />
            Подсветить совпадения на листе <span className="muted">({m.keywordsFound.length})</span>
          </label>

          <div style={{ display: 'grid', gap: 6, marginBottom: 16 }}>
            <button className="btn" onClick={tailor} disabled={!!busy} data-testid="tailor">
              {busy === 'tailor' ? 'Готовим правки…' : '✦ Адаптировать резюме под вакансию'}
            </button>
            <button className="btn" onClick={() => setCover(true)} data-testid="cover-open">
              ✦ Сопроводительное письмо
            </button>
            <button
              className="btn ghost sm"
              onClick={async () => {
                const id = await createVariant(current!.id, m.title || 'вакансия');
                if (id) router.push(`/editor/${id}?tab=vacancy`);
              }}
            >
              Сохранить как отдельный вариант резюме →
            </button>
          </div>

          {needTraining && (
            <div className="trainer-box" data-testid="trainer-box">
              <h3>Подтянуть недостающее</h3>
              <p>
                Передадим в AI-тренажёр должность, текст вакансии и {m.missing.length} недостающих навыков — получите персональную ссылку для практики
                перед собеседованием.
              </p>
              <button className="btn accent" onClick={toTrainer} disabled={!!busy} data-testid="to-trainer">
                {busy === 'trainer' ? 'Создаём сессию…' : 'Тренироваться'}
              </button>
              {trainer && (
                <div className="link-out">
                  <input className="input" readOnly value={trainer.link} data-testid="trainer-link" onFocus={(e) => e.currentTarget.select()} />
                  <button className="btn sm" style={{ height: 34 }} onClick={() => navigator.clipboard.writeText(trainer.link).then(() => toast('Ссылка скопирована'))}>
                    Копировать
                  </button>
                  <a className="btn sm primary" style={{ height: 34 }} href={trainer.link} target="_blank" rel="noopener">
                    {trainer.channel === 'telegram' ? 'Telegram' : 'Открыть'}
                  </a>
                </div>
              )}
            </div>
          )}

          {m.missing.length > 0 && (
            <>
              <span className="eyebrow">Не хватает · {m.missing.length}</span>
              <ul className="req-list" data-testid="missing-list">
                {m.missing.map((r) => (
                  <li key={r.id} className="no">
                    <span className="mk">✕</span>
                    <span>
                      {r.text} <span className="kind">{KIND[r.kind]}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <span className="eyebrow">Совпало · {m.matched.length}</span>
          <ul className="req-list" data-testid="matched-list">
            {m.matched.map((r) => (
              <li key={r.id} className="ok">
                <span className="mk">✓</span>
                <span>
                  {r.text} <span className="kind">{KIND[r.kind]}</span>
                  {r.evidence && <span className="ev">«{r.evidence}»</span>}
                </span>
              </li>
            ))}
          </ul>
          {m.recommendations.length > 0 && (
            <>
              <span className="eyebrow">ATS-рекомендации</span>
              <ol className="recs" data-testid="ats-recs">
                {m.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ol>
            </>
          )}
        </>
      )}
      {cover && <CoverLetterDialog onClose={() => setCover(false)} />}
    </div>
  );
}
