'use client';

import { slugify } from './ids';
import { useStore } from './store';
import type { ResumeDoc } from './types';

export interface AiResponse<T = any> {
  ok: boolean;
  result: T;
  provider: string;
  model: string;
  fallbackFrom?: string;
  warnings: string[];
  error?: string;
}

export async function ai<T = any>(task: string, payload: unknown): Promise<AiResponse<T>> {
  const mode = useStore.getState().aiMode;
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, mode, payload }),
  });
  const j = (await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }))) as AiResponse<T>;
  if (!j.ok) throw new Error(j.error || 'AI недоступен');
  return j;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 4000);
}

export function fileBase(doc: ResumeDoc): string {
  // транслитерация: кириллица в имени файла теряется в части браузеров и почтовых клиентов
  return slugify(doc.data.basics.fullName) || 'resume';
}

export async function fetchPdf(doc: ResumeDoc): Promise<Blob> {
  const res = await fetch('/api/export/pdf', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ doc, filename: fileBase(doc) }),
  });
  if (!res.ok) {
    const j = await res.json().catch(() => null);
    throw new Error(j?.error || `HTTP ${res.status}`);
  }
  return res.blob();
}

export function printInBrowser(doc: ResumeDoc) {
  localStorage.setItem('folio:print', JSON.stringify(doc));
  window.open('/print?auto=1', '_blank');
}

export async function extractText(file: File): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/extract', { method: 'POST', body: fd });
  const j = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!j.ok) throw new Error(j.error);
  return j.text as string;
}

/** Сжимает изображение до maxSide px и возвращает data URL (JPEG). */
export function compressImage(file: File, maxSide = 640): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => reject(new Error('Не удалось прочитать изображение'));
    img.src = url;
  });
}
