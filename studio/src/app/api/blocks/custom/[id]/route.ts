import { deleteCustomBlock } from '@/lib/server/db';
import { checkToken, json, preflight } from '@/lib/server/cors';

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sameOrigin = !req.headers.get('origin') || req.headers.get('origin') === new URL(req.url).origin;
  if (!sameOrigin && !checkToken(req)) return json(req, { error: 'Unauthorized' }, 401);
  const ok = await deleteCustomBlock(id);
  return ok ? json(req, { ok: true }) : json(req, { error: 'Not found' }, 404);
}
