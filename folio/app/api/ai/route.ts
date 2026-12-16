import { NextResponse } from 'next/server';
import { runTask, TASK_NAMES, type TaskName } from '@/lib/ai/tasks';
import type { AiMode } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  let body: { task?: string; mode?: string; payload?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Некорректный JSON' }, { status: 400 });
  }
  const task = body.task as TaskName;
  if (!TASK_NAMES.includes(task)) return NextResponse.json({ ok: false, error: `Неизвестная задача: ${body.task}` }, { status: 400 });
  const mode: AiMode = body.mode === 'gemini' || body.mode === 'groq' ? body.mode : 'auto';
  if (!body.payload || typeof body.payload !== 'object') return NextResponse.json({ ok: false, error: 'payload обязателен' }, { status: 400 });
  try {
    const out = await runTask(task, body.payload, mode);
    return NextResponse.json({ ok: true, ...out });
  } catch (e) {
    const err = e as Error & { attempts?: unknown };
    return NextResponse.json({ ok: false, error: err.message, attempts: err.attempts ?? [] }, { status: 502 });
  }
}
