import 'server-only';
import type { Lang } from '../types';

const SKIP_KEYS = new Set(['href', 'url', 'src', 'image', 'email', 'phone', 'slug', 'id']);
const LANG_NAME: Record<Lang, string> = { ru: 'Russian', uz: 'Uzbek (Latin script)' };

export class TranslateUnavailableError extends Error {}

function collect(node: unknown, path: string[], out: Map<string, string>) {
  if (typeof node === 'string') {
    const key = path[path.length - 1];
    if (SKIP_KEYS.has(key) || !/\p{L}/u.test(node) || /^https?:\/\//.test(node) || /^[\w.+-]+@[\w-]+\.[\w.]+$/.test(node)) return;
    out.set(path.join('\u0001'), node);
  } else if (Array.isArray(node)) {
    node.forEach((v, i) => collect(v, [...path, String(i)], out));
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) collect(v, [...path, k], out);
  }
}

function apply(node: unknown, path: string[], map: Map<string, string>): unknown {
  if (typeof node === 'string') return map.get(path.join('\u0001')) ?? node;
  if (Array.isArray(node)) return node.map((v, i) => apply(v, [...path, String(i)], map));
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, apply(v, [...path, k], map)]));
  return node;
}

function prompt(from: Lang, to: Lang, payload: Record<string, string>): string {
  return [
    `Translate every value of the JSON object below from ${LANG_NAME[from]} to ${LANG_NAME[to]}.`,
    'Context: texts of a business website (headlines, buttons, product cards, news). Keep a concise, professional business tone.',
    to === 'uz'
      ? 'Use the official Uzbek Latin alphabet: write oʻ and gʻ with the ‘ sign (o‘, g‘) and ’ for the tutuq belgisi. Keep currency as "so‘m".'
      : 'Use natural modern Russian. Keep currency as "сум".',
    'Keep the same keys. Do not translate brand names, numbers, phone numbers, e-mails or URLs. Preserve line breaks (\\n) and any HTML tags.',
    'Return ONLY a JSON object with exactly the same keys.',
    JSON.stringify(payload),
  ].join('\n');
}

function parseJson(text: string): Record<string, string> {
  const cleaned = text.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function viaGemini(text: string): Promise<Record<string, string>> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new TranslateUnavailableError('GEMINI_API_KEY is not set');
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const res = await fetch(`${process.env.GOOGLE_GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com'}/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
    }),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const out = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  return parseJson(out);
}

const GROQ_FALLBACK_MODELS = ['openai/gpt-oss-120b', 'llama-3.3-70b-versatile', 'qwen/qwen3-32b'];

async function viaGroq(text: string): Promise<Record<string, string>> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new TranslateUnavailableError('GROQ_API_KEY is not set');
  const models = [...new Set([process.env.GROQ_MODEL, ...GROQ_FALLBACK_MODELS].filter(Boolean) as string[])];
  let lastError = '';
  for (const model of models) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: 'You are a professional Russian–Uzbek translator. You answer with JSON only.' },
          { role: 'user', content: text },
        ],
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (res.ok) {
      const data = await res.json();
      return parseJson(data?.choices?.[0]?.message?.content ?? '');
    }
    lastError = `Groq ${res.status} (${model}): ${(await res.text()).slice(0, 200)}`;
    // try the next model only when this one is unavailable for the key
    if (res.status !== 404 && res.status !== 400) break;
  }
  throw new Error(lastError);
}

export function aiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY);
}

/**
 * Translate every human-readable string inside an arbitrary JSON structure, keeping its shape.
 * Gemini first, Groq as a fallback.
 */
export async function translateStructure<T>(data: T, from: Lang, to: Lang): Promise<{ result: T; provider: string }> {
  const strings = new Map<string, string>();
  collect(data, [], strings);
  if (strings.size === 0) return { result: data, provider: 'none' };
  if (!aiConfigured()) throw new TranslateUnavailableError('AI keys are not configured (GEMINI_API_KEY / GROQ_API_KEY)');

  const keys = [...strings.keys()];
  const payload = Object.fromEntries(keys.map((k, i) => [String(i), strings.get(k)!]));
  const text = prompt(from, to, payload);

  const errors: string[] = [];
  for (const [name, fn] of [['gemini', viaGemini], ['groq', viaGroq]] as const) {
    try {
      const out = await fn(text);
      const map = new Map<string, string>();
      keys.forEach((k, i) => {
        const v = out[String(i)];
        map.set(k, typeof v === 'string' && v.trim() ? v : strings.get(k)!);
      });
      return { result: apply(data, [], map) as T, provider: name };
    } catch (e) {
      if (!(e instanceof TranslateUnavailableError)) errors.push(`${name}: ${(e as Error).message}`);
    }
  }
  throw new Error(errors.join(' | ') || 'Translation failed');
}
