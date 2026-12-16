import { NextResponse } from 'next/server';
import { slugId, slugify, token } from '@/lib/ids';
import { originOf } from '@/lib/pdf';
import { loadPublished, type PublishedRecord } from '@/lib/published';
import { deleteJSON, putJSON } from '@/lib/storage';
import type { ResumeDoc, SiteSettings } from '@/lib/types';

export const runtime = 'nodejs';

const MAX = 6 * 1024 * 1024;

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > MAX) return NextResponse.json({ ok: false, error: 'Слишком большой проект (фото > 6 МБ)' }, { status: 413 });
  let body: { slug?: string; editKey?: string; doc?: ResumeDoc; site?: SiteSettings };
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false, error: 'Некорректный JSON' }, { status: 400 });
  }
  if (!body.doc?.data || !body.site) return NextResponse.json({ ok: false, error: 'doc и site обязательны' }, { status: 400 });

  let slug = '';
  let editKey = '';
  if (body.slug) {
    const existing = await loadPublished(body.slug);
    if (existing && existing.editKey !== body.editKey)
      return NextResponse.json({ ok: false, error: 'Нет прав на обновление этой публикации' }, { status: 403 });
    slug = body.slug;
    editKey = existing?.editKey ?? body.editKey ?? token();
  } else {
    const base = slugify(body.doc.data.basics.fullName || 'portfolio') || 'portfolio';
    slug = `${base}-${slugId()}`;
    editKey = token();
  }
  const site: SiteSettings = { ...body.site, publishedSlug: slug, publishedAt: Date.now() };
  const rec: PublishedRecord = { slug, editKey, doc: body.doc, site, publishedAt: Date.now() };
  try {
    await putJSON(`sites/${slug}`, rec);
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 503 });
  }
  return NextResponse.json({ ok: true, slug, editKey, url: `${originOf(req)}/p/${slug}`, publishedAt: rec.publishedAt });
}

export async function DELETE(req: Request) {
  const { slug, editKey } = (await req.json().catch(() => ({}))) as { slug?: string; editKey?: string };
  if (!slug) return NextResponse.json({ ok: false, error: 'slug обязателен' }, { status: 400 });
  const existing = await loadPublished(slug);
  if (existing && existing.editKey !== editKey) return NextResponse.json({ ok: false, error: 'Нет прав' }, { status: 403 });
  await deleteJSON(`sites/${slug}`);
  return NextResponse.json({ ok: true });
}
