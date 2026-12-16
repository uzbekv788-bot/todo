import { NextResponse } from 'next/server';
import { token } from '@/lib/ids';
import { originOf } from '@/lib/pdf';
import { putJSON } from '@/lib/storage';

export const runtime = 'nodejs';

export interface TrainerSession {
  token: string;
  title: string;
  company: string;
  vacancy: string;
  missing: string[];
  score: number;
  createdAt: number;
  plan?: { topics: { skill: string; why: string; questions: string[]; practice: string }[] };
}

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Partial<TrainerSession> | null;
  if (!b || !Array.isArray(b.missing) || !b.title) return NextResponse.json({ ok: false, error: 'title и missing обязательны' }, { status: 400 });
  const t = token();
  const session: TrainerSession = {
    token: t,
    title: String(b.title).slice(0, 200),
    company: String(b.company ?? '').slice(0, 200),
    vacancy: String(b.vacancy ?? '').slice(0, 12000),
    missing: b.missing.map(String).slice(0, 30),
    score: Number(b.score) || 0,
    createdAt: Date.now(),
  };
  try {
    await putJSON(`trainer/${t}`, session);
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 503 });
  }

  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') || originOf(req);
  const webLink = `${origin}/trainer/${t}`;
  const bot = process.env.TRAINER_BOT_USERNAME?.replace(/^@/, '');
  const link = bot ? `https://t.me/${bot}?start=${t}` : webLink;

  let delivered: boolean | null = null;
  if (process.env.TRAINER_WEBHOOK_URL) {
    try {
      const ctl = AbortSignal.timeout(5000);
      const r = await fetch(process.env.TRAINER_WEBHOOK_URL, {
        method: 'POST',
        signal: ctl,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...session, link, webLink, source: 'folio' }),
      });
      delivered = r.ok;
    } catch {
      delivered = false;
    }
  }
  return NextResponse.json({ ok: true, token: t, link, webLink, channel: bot ? 'telegram' : 'web', delivered });
}
