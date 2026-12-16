import { loadPublished } from '@/lib/published';
import { renderSite } from '@/lib/portfolio/render';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const rec = await loadPublished(slug);
  if (!rec)
    return new Response('<!doctype html><meta charset="utf-8"><title>Не найдено</title><p style="font:16px system-ui;padding:40px">Портфолио не найдено или снято с публикации.</p>', {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  const { inline } = renderSite(rec.doc, rec.site, { pdfHref: `/api/p/${slug}/pdf` });
  return new Response(inline, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600',
      'Content-Security-Policy': "default-src 'self'; img-src * data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'unsafe-inline'",
    },
  });
}
