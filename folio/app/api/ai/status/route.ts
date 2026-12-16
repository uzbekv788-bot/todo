import { NextResponse } from 'next/server';
import { providerStatus } from '@/lib/ai/providers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json(providerStatus());
}
