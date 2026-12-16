import { originOf, renderPdf } from '@/lib/pdf';
import { loadPublished } from '@/lib/published';
import { slugify } from '@/lib/ids';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const rec = await loadPublished(slug);
  if (!rec) return new Response('Not found', { status: 404 });
  try {
    const pdf = await renderPdf(rec.doc, originOf(req));
    const name = slugify(rec.doc.data.basics.fullName || 'resume') || 'resume';
    return new Response(new Uint8Array(pdf), {
      headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${name}.pdf"`, 'Cache-Control': 'public, s-maxage=300' },
    });
  } catch (e) {
    return new Response(`PDF error: ${(e as Error).message}`, { status: 500 });
  }
}
