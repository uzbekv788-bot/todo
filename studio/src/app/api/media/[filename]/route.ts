import { NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR, safeName } from '@/lib/server/media';

export async function DELETE(_req: Request, { params }: { params: Promise<{ filename: string }> }) {
  const name = safeName((await params).filename);
  if (!name) return NextResponse.json({ error: 'Invalid file name' }, { status: 400 });
  try {
    await fs.unlink(path.join(UPLOAD_DIR, name));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
}
