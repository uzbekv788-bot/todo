import { readMedia, safeName } from '@/lib/server/media';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml' };

/** Serves uploads dynamically so files added after `next build` work under `next start` too. */
export async function GET(_req: Request, { params }: { params: Promise<{ filename: string }> }) {
  const name = safeName((await params).filename);
  if (!name) return new Response('Bad request', { status: 400 });
  const data = await readMedia(name);
  if (!data) return new Response('Not found', { status: 404 });
  const ext = name.split('.').pop()!.toLowerCase();
  return new Response(data, {
    headers: { 'Content-Type': TYPES[ext] ?? 'application/octet-stream', 'Cache-Control': 'private, max-age=31536000, immutable', 'Content-Length': String(data.length) },
  });
}
