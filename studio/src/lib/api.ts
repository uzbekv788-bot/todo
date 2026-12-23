'use client';
import type { CustomBlock, Lang, MediaFile, Project } from './types';

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  return data as T;
}

/** Serverless hosts cap request bodies (Netlify: 6 MB with base64), so big photos are reduced before sending. */
async function shrink(file: File): Promise<File> {
  if (file.size < 4 * 1024 * 1024 || file.size > 10 * 1024 * 1024 || !/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const k = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * k);
    canvas.height = Math.round(bitmap.height * k);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.92));
    return blob && blob.size < file.size ? new File([blob], file.name, { type: blob.type }) : file;
  } catch {
    return file;
  }
}

export const api = {
  project: () => req<Project>('/api/project', { cache: 'no-store' }),
  saveProject: (p: Project) => req<Project>('/api/project', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) }),
  customBlocks: () => req<{ blocks: CustomBlock[] }>('/api/blocks/custom', { cache: 'no-store' }).then((r) => r.blocks),
  deleteCustom: (id: string) => req<{ ok: true }>(`/api/blocks/custom/${id}`, { method: 'DELETE' }),
  media: () => req<{ files: MediaFile[] }>('/api/media', { cache: 'no-store' }).then((r) => r.files),
  upload: async (original: File) => {
    const file = await shrink(original);
    const fd = new FormData();
    fd.append('file', file);
    return req<MediaFile & { originalSize: number }>('/api/media/upload', { method: 'POST', body: fd });
  },
  deleteMedia: (name: string) => req<{ ok: true }>(`/api/media/${encodeURIComponent(name)}`, { method: 'DELETE' }),
  translate: <T>(data: T, from: Lang, to: Lang) =>
    req<{ result: T; provider: string }>('/api/ai/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data, from, to }) }),
  tailwind: (html: string) => req<{ css: string }>('/api/tailwind/compile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ html }) }).then((r) => r.css),
};

export const BUILTIN_IMAGES = [
  'lagan', 'kosa', 'choynak', 'kuza', 'piyola', 'suzani', 'city', 'bazaar', 'tech', 'sport', 'wheat', 'truck', 'warehouse', 'route', 'office', 'team', 'audit', 'building', 'meeting',
].map((n) => `/builtin/${n}.svg`);
