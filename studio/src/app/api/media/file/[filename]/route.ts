import { promises as fs } from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR, safeName } from '@/lib/server/media';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml' };

/** Serves uploads dynamically so files added after `next build` work under `next start` too. */
export async function GET(_req: Request, { params }: { params: Promise<{ filename: string }> }) {
  const name = safeName((await params).filename);
  if (!name) return new Response('Bad request', { status: 400 });
  try {
    const data = await fs.readFile(path.join(UPLOAD_DIR, name));
    const ext = name.split('.').pop()!.toLowerCase();
    return new Response(new Uint8Array(data), {
      headers: { 'Content-Type': TYPES[ext] ?? 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Length': String(data.length) },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
