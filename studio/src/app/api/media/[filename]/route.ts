import { NextResponse } from 'next/server';
import { deleteMedia, safeName } from '@/lib/server/media';

export async function DELETE(_req: Request, { params }: { params: Promise<{ filename: string }> }) {
  const name = safeName((await params).filename);
  if (!name) return NextResponse.json({ error: 'Invalid file name' }, { status: 400 });
  return (await deleteMedia(name)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Not found' }, { status: 404 });
}
