import { insertCustomBlock } from '@/lib/server/db';
import { checkToken, json, preflight } from '@/lib/server/cors';
import { sanitizeBlockHtml, sanitizeText } from '@/lib/server/sanitize';
import { translateStructure } from '@/lib/server/translate';
import { extractFields } from '@/lib/customBlock';
import { CUSTOM_CATEGORIES, type CustomBlock, type CustomCategory } from '@/lib/types';
import { domainOf, uid } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export function OPTIONS(req: Request) {
  return preflight(req);
}

function cleanFields(v: unknown): Record<string, string> {
  if (!v || typeof v !== 'object') return {};
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (/^[\w.-]{1,64}$/.test(k) && typeof val === 'string') out[k] = /^(https?:|data:image\/|\/)/.test(val) ? val.slice(0, 2_000_000) : sanitizeText(val);
  }
  return out;
}

export async function POST(req: Request) {
  if (!checkToken(req)) return json(req, { error: 'Unauthorized: invalid x-cms-token / Bearer token' }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(req, { error: 'Body must be JSON' }, 400);
  }

  const rawHtml = typeof body.html === 'string' ? body.html : '';
  if (!rawHtml.trim()) return json(req, { error: 'Field "html" is required' }, 422);
  if (rawHtml.length > 500_000) return json(req, { error: 'HTML is too large (max 500 KB)' }, 413);

  const html = sanitizeBlockHtml(rawHtml);
  if (!html) return json(req, { error: 'HTML is empty after sanitization' }, 422);

  const category = (CUSTOM_CATEGORIES as string[]).includes(String(body.category)) ? (body.category as CustomCategory) : 'custom';
  const sourceUrl = typeof body.sourceUrl === 'string' && /^https?:\/\//.test(body.sourceUrl) ? body.sourceUrl.slice(0, 2000) : '';
  const previewImage = typeof body.previewImage === 'string' && /^(https:\/\/|http:\/\/|data:image\/)/.test(body.previewImage) ? body.previewImage.slice(0, 2_000_000) : '';
  const rawFields = (body.fields ?? {}) as Record<string, unknown>;
  const extracted = extractFields(html);
  const ru = { ...extracted, ...cleanFields(rawFields.ru) };
  let uz = cleanFields(rawFields.uz);

  const block: CustomBlock = {
    id: uid('cb'),
    name: sanitizeText(body.name, 120) || 'Блок без названия',
    category,
    sourceUrl,
    domain: domainOf(sourceUrl),
    previewImage,
    html,
    designPrompt: sanitizeText(body.designPrompt, 20000),
    fields: { ru, uz },
    translated: Object.keys(ru).every((k) => Boolean(uz[k])),
    createdAt: new Date().toISOString(),
  };

  // Optional AI translation RU → UZ. Never blocks saving the block.
  if (body.autoTranslate === true) {
    const missing = Object.fromEntries(Object.entries(ru).filter(([k, v]) => !uz[k] && !/^(https?:|data:|\/)/.test(v)));
    if (Object.keys(missing).length) {
      try {
        const { result } = await translateStructure(missing, 'ru', 'uz');
        uz = { ...uz, ...result };
        block.fields.uz = uz;
        block.translated = true;
      } catch (e) {
        block.translated = false;
        block.translationError = (e as Error).message.slice(0, 300);
      }
    }
  }

  await insertCustomBlock(block);
  return json(req, { ok: true, block }, 201);
}
