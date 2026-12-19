import { NextResponse } from 'next/server';
import { saveProject } from '@/lib/server/db';
import { TEMPLATES, createFromTemplate } from '@/lib/templates';

export async function POST(req: Request) {
  const { id } = (await req.json().catch(() => ({}))) as { id?: string };
  if (!id || !TEMPLATES.some((t) => t.id === id)) return NextResponse.json({ error: 'Unknown template' }, { status: 404 });
  return NextResponse.json(await saveProject(createFromTemplate(id)));
}
