import { NextResponse } from 'next/server';
import { getProject, saveProject } from '@/lib/server/db';
import type { Project } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(await getProject());
}

export async function PUT(req: Request) {
  let body: Project;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!body || !Array.isArray(body.pages) || !body.theme) return NextResponse.json({ error: 'Invalid project' }, { status: 422 });
  return NextResponse.json(await saveProject(body));
}

/** navigator.sendBeacon() flush on page unload. */
export const POST = PUT;
