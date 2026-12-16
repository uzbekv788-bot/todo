import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

const MAX = 8 * 1024 * 1024;

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return NextResponse.json({ ok: false, error: 'Файл не передан' }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ ok: false, error: 'Файл больше 8 МБ' }, { status: 413 });
  const name = file.name.toLowerCase();
  const buf = Buffer.from(await file.arrayBuffer());
  try {
    let text = '';
    if (name.endsWith('.pdf') || file.type === 'application/pdf') {
      const { extractText, getDocumentProxy } = await import('unpdf');
      const pdf = await getDocumentProxy(new Uint8Array(buf));
      const r = await extractText(pdf, { mergePages: false });
      text = (Array.isArray(r.text) ? r.text : [r.text]).join('\n\n');
    } else if (name.endsWith('.docx')) {
      const mammoth = await import('mammoth');
      text = (await mammoth.extractRawText({ buffer: buf })).value;
    } else if (name.endsWith('.txt') || name.endsWith('.md') || file.type.startsWith('text/')) {
      text = buf.toString('utf8');
    } else {
      return NextResponse.json({ ok: false, error: 'Поддерживаются PDF, DOCX и TXT' }, { status: 415 });
    }
    text = text.replace(/\u0000/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (!text) return NextResponse.json({ ok: false, error: 'В файле нет текстового слоя (возможно, это скан)' }, { status: 422 });
    return NextResponse.json({ ok: true, text, chars: text.length });
  } catch (e) {
    return NextResponse.json({ ok: false, error: `Не удалось прочитать файл: ${(e as Error).message}` }, { status: 422 });
  }
}
