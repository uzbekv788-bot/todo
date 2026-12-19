import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { MediaFile } from '../types';

export const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
export const MAX_UPLOAD = 10 * 1024 * 1024;
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif', 'image/tiff'];

export function mediaUrl(name: string) {
  return `/api/media/file/${encodeURIComponent(name)}`;
}

/** Only plain file names produced by the uploader are accepted (no path traversal). */
export function safeName(name: string): string | null {
  const n = decodeURIComponent(name);
  return /^[a-z0-9][a-z0-9._-]{0,120}\.(webp|png|jpe?g|gif|avif|svg)$/i.test(n) && !n.includes('..') ? n : null;
}

export async function listMedia(): Promise<MediaFile[]> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const names = (await fs.readdir(UPLOAD_DIR)).filter((n) => safeName(n));
  const files = await Promise.all(
    names.map(async (name) => {
      const st = await fs.stat(path.join(UPLOAD_DIR, name));
      return { name, url: mediaUrl(name), size: st.size, createdAt: st.mtime.toISOString() } satisfies MediaFile;
    }),
  );
  return files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
