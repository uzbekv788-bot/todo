import { NextResponse } from 'next/server';
import { listMedia } from '@/lib/server/media';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ files: await listMedia() });
}
