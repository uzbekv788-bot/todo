import Link from 'next/link';
import { notFound } from 'next/navigation';
import { runTask } from '@/lib/ai/tasks';
import { getJSON, putJSON } from '@/lib/storage';
import type { TrainerSession } from '@/app/api/trainer/route';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export default async function TrainerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) notFound();
  const s = await getJSON<TrainerSession>(`trainer/${token}`);
  if (!s) notFound();
  let planError = '';
  if (!s.plan && s.missing.length) {
    try {
      const r = await runTask('trainerPlan', { title: s.title, missing: s.missing, vacancy: s.vacancy }, 'auto');
      s.plan = r.result;
      await putJSON(`trainer/${token}`, s);
    } catch (e) {
      planError = (e as Error).message;
    }
  }
  return (
    <div className="dash" style={{ maxWidth: 860 }}>
      <Link href="/" className="brand" style={{ marginBottom: 28, display: 'inline-flex' }}>
        Folio<i>.</i> <small>ТРЕНАЖЁР</small>
      </Link>
      <div className="eyebrow">Персональная сессия · совпадение {s.score}%</div>
      <h1 style={{ fontFamily: 'var(--display)', fontSize: 40, letterSpacing: '-.02em', margin: '8px 0 6px' }} data-testid="trainer-title">
        {s.title}
      </h1>
      {s.company && <p className="muted">{s.company}</p>}
      <p style={{ maxWidth: '60ch', color: 'var(--ink-2)' }}>
        Ниже — план тренировки по навыкам, которых не хватило до требований вакансии. Отвечайте на вопросы вслух или письменно,
        выполните практику и обновите резюме только реальным опытом.
      </p>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '16px 0 28px' }}>
        {s.missing.map((m) => (
          <span key={m} className="pill red">
            {m}
          </span>
        ))}
      </div>
      {planError && <div className="warnings">План не сгенерирован: {planError}</div>}
      {s.plan?.topics.map((t, i) => (
        <section key={i} className="card" style={{ padding: 20, marginBottom: 14 }}>
          <div className="eyebrow">Тема {i + 1}</div>
          <h2 style={{ fontFamily: 'var(--display)', margin: '4px 0 6px', fontSize: 22 }}>{t.skill}</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            {t.why}
          </p>
          <ol style={{ paddingLeft: 20 }}>
            {t.questions.map((q, j) => (
              <li key={j} style={{ marginBottom: 6 }}>
                {q}
              </li>
            ))}
          </ol>
          {t.practice && (
            <p style={{ margin: 0, padding: '10px 12px', background: 'var(--paper)', borderRadius: 6, fontSize: 13.5 }}>
              <b>Практика:</b> {t.practice}
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
