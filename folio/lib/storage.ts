import 'server-only';
import { promises as fs } from 'fs';
import path from 'path';

/* Хранилище опубликованных портфолио и сессий тренажёра.
   Netlify Blobs (FOLIO_STORAGE=netlify), Vercel Blob (BLOB_READ_WRITE_TOKEN), иначе — локальная папка .data/ (dev). */

const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const useNetlify = () => process.env.FOLIO_STORAGE === 'netlify';

async function netlifyStore() {
  const { getStore } = await import('@netlify/blobs');
  return getStore({ name: 'folio', consistency: 'strong' });
}
const DIR = path.join(process.cwd(), '.data');
const safe = (key: string) => key.replace(/[^a-zA-Z0-9/_-]/g, '');

export async function putJSON(key: string, value: unknown): Promise<void> {
  const k = `${safe(key)}.json`;
  const body = JSON.stringify(value);
  if (useNetlify()) {
    await (await netlifyStore()).set(k, body);
    return;
  }
  if (useBlob()) {
    const { put } = await import('@vercel/blob');
    await put(`folio/${k}`, body, { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
    return;
  }
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) throw new Error('Хранилище не настроено: подключите Vercel Blob (BLOB_READ_WRITE_TOKEN)');
  const file = path.join(DIR, k);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, body, 'utf8');
}

export async function getJSON<T>(key: string): Promise<T | null> {
  const k = `${safe(key)}.json`;
  try {
    if (useNetlify()) {
      const v = await (await netlifyStore()).get(k, { type: 'text' });
      return v ? (JSON.parse(v) as T) : null;
    }
    if (useBlob()) {
      const { head } = await import('@vercel/blob');
      const meta = await head(`folio/${k}`);
      const res = await fetch(`${meta.url}?v=${meta.uploadedAt.getTime()}`, { cache: 'no-store' });
      return res.ok ? ((await res.json()) as T) : null;
    }
    return JSON.parse(await fs.readFile(path.join(DIR, k), 'utf8')) as T;
  } catch {
    return null;
  }
}

export async function deleteJSON(key: string): Promise<void> {
  const k = `${safe(key)}.json`;
  try {
    if (useNetlify()) {
      await (await netlifyStore()).delete(k);
      return;
    }
    if (useBlob()) {
      const { del, head } = await import('@vercel/blob');
      const meta = await head(`folio/${k}`);
      await del(meta.url);
      return;
    }
    await fs.unlink(path.join(DIR, k));
  } catch {
    /* уже удалено */
  }
}
