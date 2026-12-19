import { listCustomBlocks } from '@/lib/server/db';
import { json, preflight } from '@/lib/server/cors';

export const dynamic = 'force-dynamic';

export function OPTIONS(req: Request) {
  return preflight(req);
}

export async function GET(req: Request) {
  return json(req, { blocks: await listCustomBlocks() });
}
