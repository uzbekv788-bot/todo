import 'server-only';
import type { AiMode } from '../types';

export type ProviderId = 'gemini' | 'groq' | 'mock';

export interface LlmCall {
  system: string;
  user: string;
  json: boolean;
  temperature?: number;
  maxTokens?: number;
  effort?: 'low' | 'medium' | 'high';
}

export interface LlmResult {
  text: string;
  provider: ProviderId;
  model: string;
  fallbackFrom?: ProviderId;
  attempts: { provider: ProviderId; error: string }[];
}

const env = (k: string, d = '') => (process.env[k] ?? d).trim();

export function config() {
  return {
    mock: env('AI_MOCK') === '1',
    primary: (env('AI_PRIMARY', 'gemini') === 'groq' ? 'groq' : 'gemini') as 'gemini' | 'groq',
    timeout: Number(env('AI_TIMEOUT_MS', '45000')) || 45000,
    gemini: {
      key: env('GEMINI_API_KEY'),
      model: env('GEMINI_MODEL', 'gemini-4-hydrogen'),
      // GOOGLE_GEMINI_BASE_URL is injected by Netlify AI Gateway (without the API version suffix).
      base: (
        env('GEMINI_BASE_URL') ||
        (env('GOOGLE_GEMINI_BASE_URL') ? `${env('GOOGLE_GEMINI_BASE_URL').replace(/\/$/, '')}/v1beta` : '') ||
        'https://generativelanguage.googleapis.com/v1beta'
      ).replace(/\/$/, ''),
    },
    groq: {
      key: env('GROQ_API_KEY'),
      model: env('GROQ_MODEL', 'openai/gpt-oss-120b'),
      base: env('GROQ_BASE_URL', 'https://api.groq.com/openai/v1').replace(/\/$/, ''),
    },
  };
}

export function providerStatus() {
  const c = config();
  return {
    mock: c.mock,
    primary: c.primary,
    providers: [
      { id: 'gemini' as const, label: 'Gemini Hydrogen', model: c.gemini.model, configured: !!c.gemini.key },
      { id: 'groq' as const, label: 'Groq', model: c.groq.model, configured: !!c.groq.key },
    ],
  };
}

class ProviderError extends Error {}

/* Исходящие запросы к LLM: при заданном HTTPS_PROXY (корпоративная сеть) — через прокси. */
let proxied: Promise<typeof fetch> | null = null;
async function llmFetch(url: string, init: RequestInit): Promise<Response> {
  if (!(process.env.HTTPS_PROXY || process.env.https_proxy)) return fetch(url, init);
  proxied ??= import('undici').then(({ fetch: f, EnvHttpProxyAgent }) => {
    const dispatcher = new EnvHttpProxyAgent();
    return ((u: string, i: RequestInit) => f(u, { ...(i as object), dispatcher } as never)) as unknown as typeof fetch;
  });
  return (await proxied)(url, init);
}

async function withTimeout<T>(ms: number, fn: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fn(ctl.signal);
  } catch (e) {
    if (ctl.signal.aborted) throw new ProviderError(`таймаут ${Math.round(ms / 1000)} с`);
    throw e;
  } finally {
    clearTimeout(t);
  }
}

async function callGroq(c: LlmCall, signal: AbortSignal): Promise<string> {
  const cfg = config().groq;
  if (!cfg.key) throw new ProviderError('GROQ_API_KEY не задан');
  const res = await llmFetch(`${cfg.base}/chat/completions`, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cfg.key}` },
    body: JSON.stringify({
      model: cfg.model,
      messages: [
        { role: 'system', content: c.system },
        { role: 'user', content: c.user },
      ],
      temperature: c.temperature ?? 0.3,
      max_completion_tokens: c.maxTokens ?? 4096,
      ...(c.json ? { response_format: { type: 'json_object' } } : {}),
      ...(cfg.model.includes('gpt-oss') ? { reasoning_effort: c.effort ?? 'low' } : {}),
    }),
  });
  if (!res.ok) throw new ProviderError(`Groq HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  const text = j?.choices?.[0]?.message?.content;
  if (!text) throw new ProviderError('Groq: пустой ответ');
  return text;
}

async function callGemini(c: LlmCall, signal: AbortSignal): Promise<string> {
  const cfg = config().gemini;
  if (!cfg.key) throw new ProviderError('GEMINI_API_KEY не задан');
  const res = await llmFetch(`${cfg.base}/models/${encodeURIComponent(cfg.model)}:generateContent`, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': cfg.key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: c.system }] },
      contents: [{ role: 'user', parts: [{ text: c.user }] }],
      generationConfig: {
        temperature: c.temperature ?? 0.3,
        maxOutputTokens: c.maxTokens ?? 4096,
        ...(c.json ? { responseMimeType: 'application/json' } : {}),
      },
    }),
  });
  if (!res.ok) throw new ProviderError(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  const text = (j?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('');
  if (!text) throw new ProviderError(`Gemini: пустой ответ${j?.promptFeedback?.blockReason ? ` (${j.promptFeedback.blockReason})` : ''}`);
  return text;
}

const CALLERS = { gemini: callGemini, groq: callGroq } as const;

/** Вызов LLM с автоматическим fallback. validate бросает исключение, если ответ непригоден — тогда пробуем следующий провайдер. */
export async function complete<T>(
  call: LlmCall,
  mode: AiMode,
  validate: (text: string) => T,
): Promise<{ value: T } & LlmResult> {
  const cfg = config();
  const order: ('gemini' | 'groq')[] =
    mode === 'gemini' ? ['gemini'] : mode === 'groq' ? ['groq'] : cfg.primary === 'groq' ? ['groq', 'gemini'] : ['gemini', 'groq'];
  const attempts: LlmResult['attempts'] = [];
  for (const p of order) {
    try {
      const text = await withTimeout(cfg.timeout, (signal) => CALLERS[p](call, signal));
      let value: T;
      try {
        value = validate(text);
      } catch (e) {
        // одна попытка «ремонта» формата у того же провайдера
        const repaired = await withTimeout(cfg.timeout, (signal) =>
          CALLERS[p](
            { ...call, user: `${call.user}\n\nПредыдущий ответ был невалиден (${(e as Error).message}). Верни ТОЛЬКО корректный JSON по схеме.` },
            signal,
          ),
        );
        value = validate(repaired);
      }
      return {
        value,
        text: '',
        provider: p,
        model: cfg[p].model,
        fallbackFrom: attempts.length ? attempts[0].provider : undefined,
        attempts,
      };
    } catch (e) {
      attempts.push({ provider: p, error: (e as Error).message });
    }
  }
  const err = new Error(attempts.map((a) => `${a.provider}: ${a.error}`).join(' · ') || 'Нет доступных провайдеров');
  (err as Error & { attempts?: unknown }).attempts = attempts;
  throw err;
}

export function parseJson(text: string): unknown {
  let t = text.trim();
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(t);
  if (fence) t = fence[1].trim();
  const start = t.search(/[[{]/);
  const end = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (start < 0 || end < start) throw new Error('JSON не найден');
  return JSON.parse(t.slice(start, end + 1));
}
