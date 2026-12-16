'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { fontStack } from '@/lib/defaults';
import { TEMPLATES } from '@/lib/templates';
import type { ResumeDoc } from '@/lib/types';
import { Block, BlockView, buildBlocks } from './Blocks';
import { Field } from './Field';
import { ResumeCtx, useResumeCtx } from './context';

export interface LayoutInfo {
  pages: number;
  overflow: boolean;
  lastFill: number; // 0..1 — заполненность последней страницы
}

interface PageData {
  main: Block[];
  side: Block[];
}

function vars(doc: ResumeDoc): CSSProperties {
  const d = doc.design;
  return {
    '--accent': d.accent,
    '--bg': d.background,
    '--ink': d.text,
    '--hfont': fontStack(d.headingFont),
    '--bfont': fontStack(d.bodyFont),
    '--fs': `${d.fontSize}pt`,
    '--lh': String(d.lineHeight),
    '--margin': `${d.pageMargin}mm`,
    '--gap': `${d.sectionGap}px`,
  } as CSSProperties;
}

/* ---------- шапки ---------- */

const ICONS: Record<string, ReactNode> = {
  email: <path d="M2 4h12v8H2zM2 4l6 5 6-5" />,
  phone: <path d="M4 2h3l1 3-2 1a8 8 0 0 0 4 4l1-2 3 1v3a1 1 0 0 1-1 1A12 12 0 0 1 3 3a1 1 0 0 1 1-1z" />,
  city: <path d="M8 15s5-4.5 5-8.5A5 5 0 0 0 3 6.5C3 10.5 8 15 8 15zM8 8.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />,
  website: <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM1.5 8h13M8 1.5c2 2 2.6 4 2.6 6.5S10 12.5 8 14.5C6 12.5 5.4 10.5 5.4 8S6 3.5 8 1.5z" />,
  link: <path d="M6.5 9.5l3-3M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1" />,
};

function Icon({ k }: { k: string }) {
  return (
    <svg className="ico" viewBox="0 0 16 16" aria-hidden="true">
      {ICONS[k] ?? ICONS.link}
    </svg>
  );
}

function Contacts({ variant }: { variant: 'line' | 'list' | 'kv' }) {
  const { doc } = useResumeCtx();
  const b = doc.data.basics;
  const items: { k: string; label: string; path: string }[] = [];
  // label используется и как подпись поля для редактирования
  if (b.email) items.push({ k: 'email', label: 'email', path: 'basics.email' });
  if (b.phone) items.push({ k: 'phone', label: 'phone', path: 'basics.phone' });
  if (b.city) items.push({ k: 'city', label: 'city', path: 'basics.city' });
  if (b.website) items.push({ k: 'website', label: 'web', path: 'basics.website' });
  b.socials.forEach((s, i) => {
    if (s.url) items.push({ k: 'link', label: s.label || 'link', path: `basics.socials.${i}.url` });
  });
  if (!items.length) return null;
  if (variant === 'kv')
    return (
      <dl className="contacts kv">
        {items.map((it) => (
          <div key={it.path}>
            <dt>{it.label}</dt>
            <dd>
              <Field path={it.path} placeholder={it.label} />
            </dd>
          </div>
        ))}
      </dl>
    );
  return (
    <ul className={`contacts ${variant}`}>
      {items.map((it) => (
        <li key={it.path}>
          <Icon k={it.k} />
          <Field path={it.path} placeholder={it.label} />
        </li>
      ))}
    </ul>
  );
}

function Photo({ className = '' }: { className?: string }) {
  const { doc } = useResumeCtx();
  const p = doc.data.basics.photo;
  if (!p || !doc.design.showPhoto) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`photo ${className}`} src={p} alt="Фото" />;
}

function Name({ as = 'h1' }: { as?: string }) {
  return <Field as={as} path="basics.fullName" className="name" always placeholder="Имя Фамилия" />;
}
function Title() {
  return <Field as="div" path="basics.title" className="role" always placeholder="Желаемая должность" />;
}

function Header() {
  const { doc } = useResumeCtx();
  switch (doc.design.template) {
    case 'classic':
      return (
        <header className="hdr">
          <Photo />
          <Name />
          <Title />
          <Contacts variant="line" />
        </header>
      );
    case 'minimal':
      return (
        <header className="hdr">
          <div className="hdr-main">
            <Name />
            <Title />
          </div>
          <div className="hdr-aside">
            <Photo />
            <Contacts variant="list" />
          </div>
        </header>
      );
    case 'corporate':
      return (
        <header className="hdr">
          <Photo />
          <div className="hdr-main">
            <Name />
            <Title />
            <Contacts variant="line" />
          </div>
        </header>
      );
    case 'tech':
      return (
        <header className="hdr">
          <div className="hdr-main">
            <div className="prompt">~/resume $ whoami</div>
            <Name />
            <div className="role-line">
              <span className="cmt">{'// '}</span>
              <Title />
            </div>
          </div>
          <div className="hdr-aside">
            <Photo />
            <Contacts variant="kv" />
          </div>
        </header>
      );
    default:
      return null;
  }
}

/* ---------- страница ---------- */

function Page({
  doc,
  first,
  main,
  side,
  tall,
  index,
}: {
  doc: ResumeDoc;
  first: boolean;
  main: Block[];
  side: Block[];
  tall?: boolean;
  index?: number;
}) {
  const tpl = TEMPLATES[doc.design.template];
  const two = tpl.sidePosition !== 'none';
  const sideFixed =
    first && doc.design.template === 'creative' ? (
      <div className="side-fixed">
        <Photo />
        <Contacts variant="list" />
      </div>
    ) : null;
  const mainFixed =
    first && doc.design.template === 'creative' ? (
      <div className="main-fixed">
        <Name />
        <Title />
      </div>
    ) : null;
  const sideCol = two ? (
    <div className="col side">
      {sideFixed}
      <div className="flow" data-flow="side">
        {side.map((b) => (
          <BlockView key={b.key} block={b} />
        ))}
      </div>
    </div>
  ) : null;
  return (
    <section
      className={`rs-page rs-${doc.design.template}${first ? ' is-first' : ''}${tall ? ' is-tall' : ''}`}
      style={vars(doc)}
      data-page={index}
    >
      {first && doc.design.template !== 'creative' && <Header />}
      <div className={`cols${two ? ' two' : ''}`}>
        {tpl.sidePosition === 'left' && sideCol}
        <div className="col main">
          {mainFixed}
          <div className="flow" data-flow="main">
            {main.map((b) => (
              <BlockView key={b.key} block={b} />
            ))}
          </div>
        </div>
        {tpl.sidePosition === 'right' && sideCol}
      </div>
      {!tall && index !== undefined && <div className="pg-num">{index + 1}</div>}
    </section>
  );
}

/* ---------- пагинатор ---------- */

function flowHeights(root: Element): Record<string, number> {
  const out: Record<string, number> = {};
  root.querySelectorAll<HTMLElement>('[data-flow]').forEach((f) => {
    out[f.dataset.flow!] = f.getBoundingClientRect().height;
  });
  return out;
}

function pack(blocks: Block[], heights: Map<string, number>, cap1: number, capN: number) {
  const pages: Block[][] = [[]];
  let used = 0;
  let overflow = false;
  for (const b of blocks) {
    const h = heights.get(b.key) ?? 0;
    let cap = pages.length === 1 ? cap1 : capN;
    if (used + h > cap + 0.5 && pages[pages.length - 1].length > 0) {
      pages.push([]);
      used = 0;
      cap = capN;
    }
    if (h > cap + 0.5) overflow = true;
    pages[pages.length - 1].push(b);
    used += h;
  }
  const lastCap = pages.length === 1 ? cap1 : capN;
  return { pages, overflow, lastFill: lastCap > 0 ? Math.min(1, used / lastCap) : 0 };
}

export interface ResumeViewProps {
  doc: ResumeDoc;
  editable?: boolean;
  terms?: string[];
  onEdit?: (path: string, value: string) => void;
  onLayout?: (info: LayoutInfo) => void;
  onReady?: () => void;
  zoom?: number;
}

export function ResumeView({ doc, editable = false, terms = [], onEdit, onLayout, onReady, zoom = 1 }: ResumeViewProps) {
  const blocks = useMemo(() => buildBlocks(doc), [doc]);
  const measureRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<PageData[] | null>(null);
  const [fontTick, setFontTick] = useState(0);
  const sigRef = useRef('');

  useEffect(() => {
    let alive = true;
    document.fonts?.ready.then(() => alive && setFontTick((t) => t + 1));
    const on = () => alive && setFontTick((t) => t + 1);
    document.fonts?.addEventListener?.('loadingdone', on);
    return () => {
      alive = false;
      document.fonts?.removeEventListener?.('loadingdone', on);
    };
  }, []);

  useLayoutEffect(() => {
    const root = measureRef.current;
    if (!root) return;
    const [sk1, skN, tall] = Array.from(root.children);
    const a1 = flowHeights(sk1);
    const aN = flowHeights(skN);
    const heights = new Map<string, number>();
    tall.querySelectorAll<HTMLElement>('[data-blk]').forEach((el) => heights.set(el.dataset.blk!, el.getBoundingClientRect().height));
    const m = pack(blocks.main, heights, a1.main ?? 0, aN.main ?? 0);
    const s = pack(blocks.side, heights, a1.side ?? 0, aN.side ?? 0);
    const n = Math.max(m.pages.length, s.pages.length);
    const result: PageData[] = Array.from({ length: n }, (_, i) => ({ main: m.pages[i] ?? [], side: s.pages[i] ?? [] }));
    const lastFill = Math.max(m.pages.length === n ? m.lastFill : 0, s.pages.length === n ? s.lastFill : 0);
    const sig = result.map((p) => p.main.map((b) => b.key).join(',') + '|' + p.side.map((b) => b.key).join(',')).join('/');
    if (sig !== sigRef.current || !pages) {
      sigRef.current = sig;
      setPages(result);
    }
    onLayout?.({ pages: n, overflow: m.overflow || s.overflow, lastFill });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, blocks, fontTick]);

  useEffect(() => {
    if (pages) onReady?.();
  }, [pages, onReady]);

  // Блоки, удалённые из документа, но ещё не перепакованные — отфильтровываем
  const keys = useMemo(() => new Set([...blocks.main, ...blocks.side].map((b) => b.key)), [blocks]);
  const byKey = useMemo(() => new Map([...blocks.main, ...blocks.side].map((b) => [b.key, b])), [blocks]);
  const fresh = (list: Block[]) => list.filter((b) => keys.has(b.key)).map((b) => byKey.get(b.key)!);

  const ctx = { doc, editable, terms, onEdit };
  const measureCtx = { doc, editable, terms: [], onEdit: undefined };

  return (
    <>
      <ResumeCtx.Provider value={measureCtx}>
        <div className="rs-measure" ref={measureRef} aria-hidden="true" inert>
          <Page doc={doc} first main={[]} side={[]} />
          <Page doc={doc} first={false} main={[]} side={[]} />
          <Page doc={doc} first={false} main={blocks.main} side={blocks.side} tall />
        </div>
      </ResumeCtx.Provider>
      <ResumeCtx.Provider value={ctx}>
        <div className="rs-pages" style={{ zoom }} data-pages={pages?.length ?? 0} data-ready={pages ? '1' : '0'}>
          {(pages ?? [{ main: blocks.main, side: blocks.side }]).map((p, i) => (
            <Page key={i} index={i} doc={doc} first={i === 0} main={fresh(p.main)} side={fresh(p.side)} />
          ))}
        </div>
      </ResumeCtx.Provider>
    </>
  );
}
