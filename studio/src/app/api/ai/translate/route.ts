import { NextResponse } from 'next/server';
import { TranslateUnavailableError, aiConfigured, translateStructure } from '@/lib/server/translate';
import type { Lang } from '@/lib/types';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({ configured: aiConfigured(), providers: { gemini: Boolean(process.env.GEMINI_API_KEY), groq: Boolean(process.env.GROQ_API_KEY) } });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { data?: unknown; from?: Lang; to?: Lang } | null;
  if (!body || body.data === undefined) return NextResponse.json({ error: 'Field "data" is required' }, { status: 422 });
  const from: Lang = body.from === 'uz' ? 'uz' : 'ru';
  const to: Lang = body.to === 'ru' ? 'ru' : body.to === 'uz' ? 'uz' : from === 'ru' ? 'uz' : 'ru';
  if (from === to) return NextResponse.json({ result: body.data, provider: 'none' });
  try {
    const { result, provider } = await translateStructure(body.data, from, to);
    return NextResponse.json({ result, provider });
  } catch (e) {
    if (e instanceof TranslateUnavailableError) return NextResponse.json({ error: e.message }, { status: 503 });
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
