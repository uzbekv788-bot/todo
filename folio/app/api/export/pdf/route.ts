import { originOf, renderPdf } from '@/lib/pdf';
import type { ResumeDoc } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { doc?: ResumeDoc; filename?: string } | null;
  if (!body?.doc?.data || !body.doc.design) return Response.json({ ok: false, error: 'doc обязателен' }, { status: 400 });
  try {
    const pdf = await renderPdf(body.doc, originOf(req));
    const name = encodeURIComponent((body.filename || 'resume').replace(/[\\/:*?"<>|]+/g, '_') + '.pdf');
    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="resume.pdf"; filename*=UTF-8''${name}`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    return Response.json({ ok: false, error: `PDF не сформирован: ${(e as Error).message}` }, { status: 500 });
  }
}
