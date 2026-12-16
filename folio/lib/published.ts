import 'server-only';
import { getJSON } from './storage';
import type { ResumeDoc, SiteSettings } from './types';

export interface PublishedRecord {
  slug: string;
  editKey: string;
  doc: ResumeDoc;
  site: SiteSettings;
  publishedAt: number;
}

export const SLUG_RE = /^[a-z0-9-]{3,48}$/;

export async function loadPublished(slug: string): Promise<PublishedRecord | null> {
  if (!SLUG_RE.test(slug)) return null;
  return getJSON<PublishedRecord>(`sites/${slug}`);
}
