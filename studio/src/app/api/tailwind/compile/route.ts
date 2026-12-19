import { NextResponse } from 'next/server';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';

export const runtime = 'nodejs';

const cache = new Map<string, string>();

function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `${h}:${s.length}`;
}

/** Runtime Tailwind compiler: returns only the utilities used by the given HTML. */
export async function POST(req: Request) {
  const { html } = (await req.json().catch(() => ({}))) as { html?: string };
  if (typeof html !== 'string') return NextResponse.json({ error: 'Field "html" is required' }, { status: 422 });
  const key = hash(html);
  const hit = cache.get(key);
  if (hit !== undefined) return NextResponse.json({ css: hit, cached: true });
  try {
    const result = await postcss([
      tailwindcss({ content: [{ raw: html, extension: 'html' }], corePlugins: { preflight: false }, theme: { extend: {} } }),
    ]).process('@tailwind base;\n@tailwind components;\n@tailwind utilities;', { from: undefined });
    const css = result.css;
    if (cache.size > 200) cache.clear();
    cache.set(key, css);
    return NextResponse.json({ css });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
