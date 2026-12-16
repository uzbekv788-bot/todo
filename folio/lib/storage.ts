import 'server-only';
import { promises as fs } from 'fs';
import path from 'path';

/* Хранилище опубликованных портфолио и сессий тренажёра.
   Vercel Blob при наличии BLOB_READ_WRITE_TOKEN, иначе — локальная папка .data/ (dev). */

const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;
const DIR = path.join(process.cwd(), '.data');
const safe = (key: string) => key.replace(/[^a-zA-Z0-9/_-]/g, '');

export async function putJSON(key: string, value: unknown): Promise<void> {
  const k = `${safe(key)}.json`;
  const body = JSON.stringify(value);
  if (useBlob()) {
    const { put } = await import('@vercel/blob');
    await put(`folio/${k}`, body, { access: 'public', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
    return;
  }
  if (process.env.VERCEL) throw new Error('Хранилище не настроено: подключите Vercel Blob (BLOB_READ_WRITE_TOKEN)');
  const file = path.join(DIR, k);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, body, 'utf8');
}

export async function getJSON<T>(key: string): Promise<T | null> {
  const k = `${safe(key)}.json`;
  try {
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
