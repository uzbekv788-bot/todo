import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { MediaFile } from '../types';
import { USE_BLOBS, mediaStore } from './blobs';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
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
  const files = USE_BLOBS ? await listBlobs() : await listFiles();
  return files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function listBlobs(): Promise<MediaFile[]> {
  const store = mediaStore();
  const { blobs } = await store.list();
  return Promise.all(
    blobs.map(async ({ key }) => {
      const meta = (await store.getMetadata(key))?.metadata;
      return { name: key, url: mediaUrl(key), size: Number(meta?.size ?? 0), createdAt: String(meta?.createdAt ?? '') };
    }),
  );
}

async function listFiles(): Promise<MediaFile[]> {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const names = (await fs.readdir(UPLOAD_DIR)).filter((n) => safeName(n));
  return Promise.all(
    names.map(async (name) => {
      const st = await fs.stat(path.join(UPLOAD_DIR, name));
      return { name, url: mediaUrl(name), size: st.size, createdAt: st.mtime.toISOString() };
    }),
  );
}

export async function saveMedia(name: string, data: Buffer): Promise<void> {
  if (USE_BLOBS) {
    await mediaStore().set(name, new Uint8Array(data).buffer, { metadata: { size: data.length, createdAt: new Date().toISOString() } });
    return;
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), data);
}

export async function readMedia(name: string): Promise<Uint8Array<ArrayBuffer> | null> {
  if (USE_BLOBS) {
    const data = await mediaStore().get(name, { type: 'arrayBuffer' });
    return data && new Uint8Array(data);
  }
  return fs.readFile(path.join(UPLOAD_DIR, name)).then((b) => new Uint8Array(b), () => null);
}

export async function deleteMedia(name: string): Promise<boolean> {
  if (USE_BLOBS) {
    const store = mediaStore();
    if (!(await store.getMetadata(name))) return false;
    await store.delete(name);
    return true;
  }
  return fs.unlink(path.join(UPLOAD_DIR, name)).then(() => true, () => false);
}
