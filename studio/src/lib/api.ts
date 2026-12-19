'use client';
import type { CustomBlock, Lang, MediaFile, Project } from './types';

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  return data as T;
}

export const api = {
  project: () => req<Project>('/api/project', { cache: 'no-store' }),
  saveProject: (p: Project) => req<Project>('/api/project', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p) }),
  customBlocks: () => req<{ blocks: CustomBlock[] }>('/api/blocks/custom', { cache: 'no-store' }).then((r) => r.blocks),
  deleteCustom: (id: string) => req<{ ok: true }>(`/api/blocks/custom/${id}`, { method: 'DELETE' }),
  media: () => req<{ files: MediaFile[] }>('/api/media', { cache: 'no-store' }).then((r) => r.files),
  upload: (file: File) => {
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
