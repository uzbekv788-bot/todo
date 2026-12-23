'use client';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { RenderContext, type RenderCtx } from '@/components/site/context';
import { SiteBlock } from '@/components/site/SiteBlocks';
import { Icon } from '@/components/ui/Icon';
import { cx } from '@/components/ui/controls';
import { blockLabel } from '@/lib/blocks';
import { useStudio, useT } from '@/lib/store';
import type { Block } from '@/lib/types';
import { dropIndexFromY, getDrag, isOurDrag, setDrag } from './dnd';

export const BP_WIDTH = { desktop: 1280, tablet: 768, mobile: 390 } as const;

function Toolbar({ b, index, count }: { b: Block; index: number; count: number }) {
  const t = useT();
  const { moveBlock, duplicateBlock, toggleHidden, removeBlock, notify } = useStudio.getState();
  const tool = 'flex h-6 w-6 items-center justify-center rounded-[4px] text-paper-2/90 hover:bg-white/15 hover:text-white disabled:opacity-30';
  return (
    <div className="u-pop pointer-events-auto absolute -top-[26px] right-0 z-20 flex h-[26px] items-center gap-0.5 rounded-t-[6px] bg-ink px-1" data-testid="block-toolbar" onClick={(e) => e.stopPropagation()}>
      <span draggable onDragStart={(e) => setDrag(e, { kind: 'move', id: b.id })} className={cx(tool, 'cursor-grab')} title={t('tb.drag')} data-testid="tb-drag">
        <Icon name="grip" size={14} />
      </span>
      <button type="button" className={tool} title={t('tb.up')} disabled={index === 0} onClick={() => moveBlock(b.id, index - 1)} data-testid="tb-up">
        <Icon name="up" size={14} />
      </button>
      <button type="button" className={tool} title={t('tb.down')} disabled={index === count - 1} onClick={() => moveBlock(b.id, index + 2)} data-testid="tb-down">
        <Icon name="down" size={14} />
      </button>
      <button type="button" className={tool} title={t('tb.duplicate')} onClick={() => duplicateBlock(b.id)} data-testid="tb-duplicate">
        <Icon name="copy" size={14} />
      </button>
      <button type="button" className={tool} title={t('tb.hide')} onClick={() => toggleHidden(b.id)} data-testid="tb-hide">
        <Icon name={b.hidden ? 'eye' : 'eyeOff'} size={14} />
      </button>
      <button
        type="button"
        className={cx(tool, 'hover:!bg-accent')}
        title={t('tb.delete')}
        onClick={() => {
          removeBlock(b.id);
          notify(t('status.blockDeleted'));
        }}
        data-testid="tb-delete"
      >
        <Icon name="trash" size={14} />
      </button>
    </div>
  );
}

interface MotionHandle {
  scan: () => void;
  replay: (id: string) => void;
  destroy: () => void;
}
declare global {
  interface Window {
    UstaMotion?: { mount: (root: HTMLElement, opts: { scroller?: HTMLElement; edit?: boolean }) => MotionHandle };
  }
}

/** Runs the same motion engine on the canvas that ships inside the exported app.js. */
function useMotion(root: RefObject<HTMLElement | null>, scroller: RefObject<HTMLElement | null>, ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    let handle: MotionHandle | undefined;
    let alive = true;
    const mount = () => {
      if (alive && root.current && scroller.current) handle = window.UstaMotion?.mount(root.current, { scroller: scroller.current, edit: true });
    };
    const script = document.createElement('script');
    if (window.UstaMotion) mount();
    else {
      script.src = '/motion.js';
      script.onload = mount;
      document.head.append(script);
    }
    const onReplay = (e: Event) => {
      handle?.scan();
      handle?.replay((e as CustomEvent<string>).detail);
    };
    window.addEventListener('usta-replay', onReplay);
    return () => {
      alive = false;
      handle?.destroy();
      window.removeEventListener('usta-replay', onReplay);
    };
  }, [root, scroller, ready]);
}

export function Canvas() {
  const t = useT();
  const project = useStudio((s) => s.project);
  const pageId = useStudio((s) => s.pageId);
  const selectedId = useStudio((s) => s.selectedId);
  const bp = useStudio((s) => s.bp);
  const lang = useStudio((s) => s.lang);
  const uiLang = useStudio((s) => s.uiLang);
  const customBlocks = useStudio((s) => s.customBlocks);
  const { selectBlock, updateContent, addBlock, addCustomBlock, moveBlock, notify } = useStudio.getState();
  const siteRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [drop, setDrop] = useState<{ index: number; top: number } | null>(null);
  const [avail, setAvail] = useState(0);
  const [viewH, setViewH] = useState(800);
  const hasProject = Boolean(project);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setAvail(el.clientWidth);
      setViewH(el.clientHeight);
    });
    ro.observe(el);
    setAvail(el.clientWidth);
    return () => ro.disconnect();
  }, [hasProject]);

  useMotion(siteRef, scrollRef, hasProject);

  const page = project?.pages.find((p) => p.id === pageId);
  const customMap = useMemo(() => Object.fromEntries(customBlocks.map((c) => [c.id, c])), [customBlocks]);

  const width = BP_WIDTH[bp];
  const zoom = avail ? Math.min(1, Math.max(0.4, (avail - 80) / width)) : 1;

  if (!project || !page) return null;

  const ctx: RenderCtx = {
    mode: 'edit',
    lang,
    project,
    customBlocks: customMap,
    selectedId,
    resolveAsset: (u) => u,
    itemHref: () => '#',
    onText: (id, path, value) => updateContent(id, path, value),
  };

  const onDragOver = (e: React.DragEvent) => {
    if (!isOurDrag(e) || !siteRef.current) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = e.dataTransfer.effectAllowed === 'move' ? 'move' : 'copy';
    const d = dropIndexFromY(siteRef.current, ':scope > [data-bf]', e.clientY);
    setDrop({ index: d.index, top: d.top / zoom });
  };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const p = getDrag(e);
    const index = drop?.index ?? page.blocks.length;
    setDrop(null);
    if (!p) return;
    if (p.kind === 'new') {
      addBlock(p.type as never, index);
      notify(t('status.blockAdded'), 'ok');
    } else if (p.kind === 'custom') {
      const cb = customMap[p.id];
      if (cb) {
        addCustomBlock(cb, index);
        notify(t('status.blockAdded'), 'ok');
      }
    } else moveBlock(p.id, index);
  };

  return (
    <div
      ref={scrollRef}
      className="canvas-bg u-scroll relative h-full overflow-auto"
      data-testid="canvas-scroll"
      onClick={() => selectBlock(null)}
    >
      <div className="mx-auto flex min-h-full flex-col items-center px-10 pb-24 pt-6">
        <div className="mb-2 flex w-full items-center gap-2 font-mono text-2xs text-muted" style={{ maxWidth: width * zoom }}>
          <span className="h-px flex-1 bg-line-2" />
          <span data-testid="canvas-width">
            {page.slug}.html · {width}px{zoom < 1 ? ` · ${Math.round(zoom * 100)}%` : ''}
          </span>
          <span className="h-px flex-1 bg-line-2" />
        </div>
        <div
          className="site-frame relative bg-white shadow-[0_0_0_1px_#C9C3B4,0_18px_40px_-24px_rgba(28,27,25,.35)] transition-[width] duration-150"
          style={{ width, zoom, ['--vh' as string]: `${viewH / zoom / 100}px` }}
          data-testid="canvas-frame"
          data-bp={bp}
          onDragOver={onDragOver}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrop(null);
          }}
          onDrop={onDrop}
          onClickCapture={(e) => {
            const a = (e.target as HTMLElement).closest('a');
            if (a) e.preventDefault();
          }}
        >
          <div ref={siteRef} className="site relative min-h-[420px]" data-testid="site-root">
            <RenderContext.Provider value={ctx}>
              {page.blocks.map((b, i) => {
                const selected = b.id === selectedId;
                return (
                  <div
                    key={b.id}
                    data-bf=""
                    data-block-id={b.id}
                    data-block-type={b.type}
                    data-testid="canvas-block"
                    className={cx('bf group relative', b.hidden && 'opacity-35 [filter:grayscale(1)]')}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectBlock(b.id);
                    }}
                  >
                    <SiteBlock b={b} />
                    <div
                      className={cx(
                        'pointer-events-none absolute inset-0 z-10 transition-shadow',
                        selected ? 'shadow-[inset_0_0_0_1.5px_#E2572B]' : 'group-hover:shadow-[inset_0_0_0_1px_rgba(226,87,43,.5)]',
                      )}
                    />
                    {selected || b.hidden ? (
                      <div
                        className={cx(
                          'pointer-events-none absolute left-0 top-0 z-20 flex h-[22px] items-center gap-1.5 rounded-br-[6px] px-2 font-mono text-2xs font-semibold uppercase tracking-wider',
                          selected ? 'bg-accent text-white' : 'bg-ink/80 text-paper-2',
                        )}
                        data-testid={selected ? 'block-label' : undefined}
                      >
                        {String(i + 1).padStart(2, '0')} · {blockLabel(b.type, uiLang)}
                        {b.hidden ? <span className="opacity-80">· {t('canvas.hidden')}</span> : null}
                      </div>
                    ) : null}
                    {selected ? <Toolbar b={b} index={i} count={page.blocks.length} /> : null}
                  </div>
                );
              })}
            </RenderContext.Provider>
            {page.blocks.length === 0 ? (
              <div className="flex h-[420px] items-center justify-center p-10 text-center font-sans text-sm text-muted">
                <div className="rounded-lg border border-dashed border-line-2 px-8 py-10">{t('canvas.empty')}</div>
              </div>
            ) : null}
            {drop ? (
              <div className="pointer-events-none absolute left-0 right-0 z-30 flex items-center" style={{ top: drop.top - 1 }} data-testid="drop-line">
                <span className="h-2.5 w-2.5 -translate-x-1 rounded-full border-2 border-accent bg-white" />
                <span className="h-[2px] flex-1 bg-accent" />
                <span className="h-2.5 w-2.5 translate-x-1 rounded-full border-2 border-accent bg-white" />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
