'use client';

import JSZip from 'jszip';
import { renderSite } from '../portfolio/render';
import type { ResumeDoc, SiteSettings } from '../types';
import { fetchPdf } from '../client';

function dataUrlToBytes(src: string): { bytes: Uint8Array; ext: string } | null {
  const m = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/.exec(src);
  if (!m) return null;
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, ext: m[1] === 'jpeg' ? 'jpg' : m[1] };
}

/** ZIP со статическим сайтом: index.html, styles.css, script.js, resume.pdf, assets/* */
export async function buildSiteZip(doc: ResumeDoc, site: SiteSettings): Promise<{ blob: Blob; withPdf: boolean }> {
  const zip = new JSZip();
  const assets = new Map<string, string>();
  const add = (src: string | undefined, name: string) => {
    if (!src || assets.has(src)) return;
    const f = dataUrlToBytes(src);
    if (!f) return;
    const path = `assets/${name}.${f.ext}`;
    zip.file(path, f.bytes);
    assets.set(src, path);
  };
  add(doc.data.basics.photo, 'photo');
  doc.data.projects.forEach((p, i) => add(p.image, `project-${i + 1}`));

  let withPdf = false;
  try {
    zip.file('resume.pdf', await fetchPdf(doc));
    withPdf = true;
  } catch {
    /* сайт без PDF всё равно рабочий */
  }
  const out = renderSite(doc, site, { pdfHref: withPdf ? 'resume.pdf' : null, assetMap: assets });
  zip.file('index.html', out.linked);
  zip.file('styles.css', out.css);
  zip.file('script.js', out.js);
  zip.file('README.txt', 'Статический сайт-портфолио, созданный в Folio.\nОткройте index.html или загрузите папку на любой хостинг (Netlify, Vercel, GitHub Pages).\n');
  return { blob: await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }), withPdf };
}
