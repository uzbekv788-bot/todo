'use client';

import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  type ParagraphChild,
} from 'docx';
import { formatRange, sectionHasContent } from '../defaults';
import { TEMPLATES, columnOf } from '../templates';
import type { ResumeDoc, SectionConfig } from '../types';

const hex = (c: string) => c.replace('#', '').toUpperCase().slice(0, 6);
const mmToTwip = (mm: number) => Math.round(mm * 56.7);

interface Ctx {
  doc: ResumeDoc;
  size: number; // half-points
  accent: string;
  ink: string;
  muted: string;
  hFont: string;
  bFont: string;
  inverse?: boolean; // белый текст на акцентном фоне
}

function run(ctx: Ctx, text: string, o: { bold?: boolean; italics?: boolean; color?: string; size?: number; font?: string } = {}) {
  return new TextRun({
    text,
    bold: o.bold,
    italics: o.italics,
    color: o.color ?? (ctx.inverse ? 'FFFFFF' : ctx.ink),
    size: o.size ?? ctx.size,
    font: o.font ?? ctx.bFont,
  });
}

function heading(ctx: Ctx, title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 220, after: 80 },
    keepNext: true,
    border: ctx.inverse ? undefined : { bottom: { style: BorderStyle.SINGLE, size: 4, color: ctx.accent, space: 2 } },
    children: [run(ctx, title.toUpperCase(), { bold: true, color: ctx.inverse ? 'FFFFFF' : ctx.accent, size: Math.round(ctx.size * 1.05), font: ctx.hFont })],
  });
}

function line(ctx: Ctx, children: ParagraphChild[], o: { after?: number; keepNext?: boolean; bullet?: boolean } = {}) {
  return new Paragraph({
    children,
    spacing: { after: o.after ?? 40 },
    keepNext: o.keepNext,
    ...(o.bullet ? { bullet: { level: 0 } } : {}),
  });
}

function titleRow(ctx: Ctx, title: string, right: string): Paragraph {
  const parts: ParagraphChild[] = [run(ctx, title, { bold: true, size: Math.round(ctx.size * 1.05) })];
  if (right) parts.push(run(ctx, `   ${right}`, { color: ctx.inverse ? 'FFFFFF' : ctx.muted, size: Math.round(ctx.size * 0.9) }));
  return line(ctx, parts, { keepNext: true, after: 20 });
}

function sectionParas(ctx: Ctx, s: SectionConfig): Paragraph[] {
  const d = ctx.doc.data;
  const out: Paragraph[] = [heading(ctx, s.title)];
  const muted = ctx.inverse ? 'FFFFFF' : ctx.muted;
  const loc = ctx.doc.locale;
  switch (s.type) {
    case 'summary':
      d.basics.summary.split(/\n+/).forEach((p) => out.push(line(ctx, [run(ctx, p)], { after: 80 })));
      break;
    case 'experience':
      d.experience.forEach((e) => {
        out.push(titleRow(ctx, e.position, formatRange(e.start, e.end, e.current, loc)));
        out.push(line(ctx, [run(ctx, [e.company, e.city].filter(Boolean).join(' · '), { color: muted, italics: true })], { keepNext: true }));
        if (e.description) out.push(line(ctx, [run(ctx, e.description)]));
        e.achievements.filter((a) => a.trim()).forEach((a) => out.push(line(ctx, [run(ctx, a)], { bullet: true, after: 20 })));
        out.push(line(ctx, [], { after: 60 }));
      });
      break;
    case 'education':
      d.education.forEach((e) => {
        out.push(titleRow(ctx, e.institution, formatRange(e.start, e.end, false, loc)));
        const sub = [e.degree, e.field].filter(Boolean).join(', ');
        if (sub) out.push(line(ctx, [run(ctx, sub, { color: muted, italics: true })]));
        if (e.description) out.push(line(ctx, [run(ctx, e.description)]));
      });
      break;
    case 'courses':
      d.courses.forEach((c) => out.push(line(ctx, [run(ctx, c.name, { bold: true }), run(ctx, [c.provider, c.year].filter(Boolean).length ? ` — ${[c.provider, c.year].filter(Boolean).join(', ')}` : '', { color: muted })])));
      break;
    case 'certificates':
      d.certificates.forEach((c) => out.push(line(ctx, [run(ctx, c.name, { bold: true }), run(ctx, [c.issuer, c.year].filter(Boolean).length ? ` — ${[c.issuer, c.year].filter(Boolean).join(', ')}` : '', { color: muted })])));
      break;
    case 'skills': {
      const groups = new Map<string, string[]>();
      d.skills.forEach((k) => groups.set(k.group, [...(groups.get(k.group) ?? []), k.name]));
      groups.forEach((list, g) => out.push(line(ctx, [...(g ? [run(ctx, `${g}: `, { bold: true })] : []), run(ctx, list.join(', '))])));
      break;
    }
    case 'languages':
      d.languages.forEach((l) => out.push(line(ctx, [run(ctx, l.name, { bold: true }), run(ctx, l.level ? ` — ${l.level}` : '', { color: muted })])));
      break;
    case 'projects':
      d.projects.forEach((p) => {
        out.push(titleRow(ctx, p.name, p.role));
        if (p.description) out.push(line(ctx, [run(ctx, p.description)]));
        const meta = [p.tags.join(', '), p.url].filter(Boolean).join(' · ');
        if (meta) out.push(line(ctx, [run(ctx, meta, { color: muted, size: Math.round(ctx.size * 0.9) })], { after: 80 }));
      });
      break;
    case 'references':
      d.references.forEach((r) => {
        out.push(line(ctx, [run(ctx, r.name, { bold: true })], { keepNext: true, after: 0 }));
        out.push(line(ctx, [run(ctx, [r.position, r.company, r.contact].filter(Boolean).join(' · '), { color: muted })]));
      });
      break;
    case 'custom':
      (d.custom[s.id] ?? []).forEach((c) => {
        out.push(titleRow(ctx, c.title, c.subtitle));
        if (c.description) out.push(line(ctx, [run(ctx, c.description)]));
      });
      break;
  }
  return out;
}

function photoRun(src: string | undefined, sizePx: number): ImageRun | null {
  if (!src) return null;
  const m = /^data:image\/(png|jpe?g);base64,(.+)$/.exec(src);
  if (!m) return null;
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new ImageRun({ type: m[1] === 'png' ? 'png' : 'jpg', data: bytes, transformation: { width: sizePx, height: sizePx } });
}

function headerParas(ctx: Ctx, center: boolean): Paragraph[] {
  const b = ctx.doc.data.basics;
  const align = center ? AlignmentType.CENTER : AlignmentType.LEFT;
  const out: Paragraph[] = [];
  const photo = ctx.doc.design.showPhoto ? photoRun(b.photo, 96) : null;
  if (photo) out.push(new Paragraph({ alignment: align, children: [photo], spacing: { after: 80 } }));
  out.push(new Paragraph({ alignment: align, children: [run(ctx, b.fullName, { bold: true, size: Math.round(ctx.size * 2.4), font: ctx.hFont })] }));
  if (b.title) out.push(new Paragraph({ alignment: align, children: [run(ctx, b.title, { color: ctx.inverse ? 'FFFFFF' : ctx.accent, size: Math.round(ctx.size * 1.2) })] }));
  const contacts = [b.email, b.phone, b.city, b.website, ...b.socials.map((s) => s.url)].filter(Boolean);
  if (contacts.length)
    out.push(new Paragraph({ alignment: align, spacing: { before: 60, after: 160 }, children: [run(ctx, contacts.join('  ·  '), { color: ctx.inverse ? 'FFFFFF' : ctx.muted, size: Math.round(ctx.size * 0.92) })] }));
  return out;
}

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const NO_BORDERS = { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER };

export async function buildDocx(doc: ResumeDoc): Promise<Blob> {
  const dz = doc.design;
  const tpl = TEMPLATES[dz.template];
  const ctx: Ctx = {
    doc,
    size: Math.round(dz.fontSize * 2),
    accent: hex(dz.accent),
    ink: hex(dz.text),
    muted: '6B6B6B',
    hFont: dz.headingFont,
    bFont: dz.bodyFont,
  };
  const visible = doc.sections.filter((s) => s.visible && sectionHasContent(doc, s));
  const children: (Paragraph | Table)[] = [];

  if (tpl.sidePosition === 'none') {
    children.push(...headerParas(ctx, dz.template === 'classic'));
    visible.forEach((s) => children.push(...sectionParas(ctx, s)));
  } else {
    const inverseSide = dz.template === 'creative';
    const sideCtx: Ctx = { ...ctx, inverse: inverseSide };
    const main = visible.filter((s) => columnOf(dz.template, s.type) === 'main').flatMap((s) => sectionParas(ctx, s));
    const side = visible.filter((s) => columnOf(dz.template, s.type) === 'side').flatMap((s) => sectionParas(sideCtx, s));
    if (dz.template === 'creative') side.unshift(...headerParas(sideCtx, false));
    else children.push(...headerParas(ctx, false));
    const sideFill = dz.template === 'creative' ? ctx.accent : dz.template === 'corporate' ? 'EEF1F7' : 'FFFFFF';
    const mainCell = new TableCell({ children: main.length ? main : [new Paragraph('')], width: { size: 64, type: WidthType.PERCENTAGE }, margins: { left: 120, right: 200, top: 80 } });
    const sideCell = new TableCell({
      children: side.length ? side : [new Paragraph('')],
      width: { size: 36, type: WidthType.PERCENTAGE },
      shading: { type: ShadingType.CLEAR, color: 'auto', fill: sideFill },
      margins: { left: 200, right: 160, top: 120, bottom: 120 },
    });
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: NO_BORDERS,
        rows: [new TableRow({ children: tpl.sidePosition === 'left' ? [sideCell, mainCell] : [mainCell, sideCell] })],
      }),
    );
  }

  const m = mmToTwip(dz.pageMargin);
  const file = new Document({
    creator: 'Folio',
    title: `${doc.data.basics.fullName} — резюме`,
    styles: { default: { document: { run: { font: dz.bodyFont, size: ctx.size } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: m, bottom: m, left: m, right: m } } }, children }],
  });
  return Packer.toBlob(file);
}
