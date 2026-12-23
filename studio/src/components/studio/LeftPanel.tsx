'use client';
import { useMemo, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Btn, ColorField, Field, Segmented, TextInput, cx } from '@/components/ui/controls';
import { BLOCK_DEFS, blockLabel } from '@/lib/blocks';
import { blockMissing, pageMissing } from '@/lib/completeness';
import { customName } from '@/lib/customBlock';
import { PRESET_BLOCKS } from '@/lib/presets';
import { useStudio, useT, type Panel } from '@/lib/store';
import { TEMPLATES } from '@/lib/templates';
import type { BlockType, FontKey, SiteTheme } from '@/lib/types';
import { dropIndexFromY, getDrag, isOurDrag, setDrag } from './dnd';
import { ImageLibrary } from './ImageUploader';
import { MiniPreview } from './MiniPreview';
import { previewBlock, previewCustom } from './SiteStyles';

const RAIL: { id: Panel; icon: IconName; key: Parameters<ReturnType<typeof useT>>[0] }[] = [
  { id: 'blocks', icon: 'blocks', key: 'rail.blocks' },
  { id: 'layers', icon: 'layers', key: 'rail.layers' },
  { id: 'pages', icon: 'pages', key: 'rail.pages' },
  { id: 'chrome', icon: 'chrome', key: 'rail.chrome' },
  { id: 'media', icon: 'media', key: 'rail.media' },
  { id: 'templates', icon: 'templates', key: 'rail.templates' },
  { id: 'theme', icon: 'theme', key: 'rail.theme' },
];

function PanelHead({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-10 border-b border-line bg-paper-2/95 px-3 py-2.5 backdrop-blur">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 text-xs font-bold uppercase tracking-[0.06em] text-ink-2">{title}</h2>
        {children}
      </div>
      {hint ? <p className="mt-0.5 text-2xs text-muted">{hint}</p> : null}
    </div>
  );
}

function BlocksPanel() {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const lang = useStudio((s) => s.lang);
  const uiLang = useStudio((s) => s.uiLang);
  const { addBlock, notify } = useStudio.getState();
  const types = Object.keys(BLOCK_DEFS) as Exclude<BlockType, 'custom'>[];
  return (
    <>
      <PanelHead title={t('blocks.title')} hint={t('blocks.hint')} />
      <div className="grid gap-2 p-3" data-testid="block-library">
        {types.map((type) => (
          <div
            key={type}
            draggable
            onDragStart={(e) => setDrag(e, { kind: 'new', type })}
            className="group cursor-grab rounded-lg border border-line bg-paper-2 p-1.5 transition-colors hover:border-ink active:cursor-grabbing"
            data-testid={`lib-${type}`}
          >
            <MiniPreview block={previewBlock(type)} project={project} customBlocks={{}} lang={lang} width={234} height={92} />
            <div className="flex items-center gap-2 px-1 pt-1.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{BLOCK_DEFS[type].label[uiLang]}</div>
                <div className="truncate text-2xs text-muted">{BLOCK_DEFS[type].hint[uiLang]}</div>
              </div>
              <Btn
                icon="plus"
                variant="line"
                title={t('chrome.add')}
                data-testid={`add-${type}`}
                onClick={() => {
                  addBlock(type);
                  notify(t('status.blockAdded'), 'ok');
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <PresetList />
    </>
  );
}

const PRESET_GROUPS = [...new Set(PRESET_BLOCKS.map((c) => c.preset!))];

/** Ready-made animated sections (Usta, 21st.dev) under the standard blocks. */
function PresetList() {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const lang = useStudio((s) => s.lang);
  const uiLang = useStudio((s) => s.uiLang);
  const { addCustomBlock, notify } = useStudio.getState();
  return (
    <div data-testid="preset-library">
      {PRESET_GROUPS.map((group) => (
        <section key={group} className="border-t border-line p-3">
          <h3 className="mb-2 text-sm font-bold">
            {group} <span className="font-normal text-muted">· {t('blocks.animated')}</span>
          </h3>
          <div className="grid gap-2">
            {PRESET_BLOCKS.filter((c) => c.preset === group).map((cb) => (
              <div
                key={cb.id}
                draggable
                onDragStart={(e) => setDrag(e, { kind: 'custom', id: cb.id })}
                className="cursor-grab rounded-lg border border-line bg-paper-2 p-1.5 transition-colors hover:border-ink active:cursor-grabbing"
                data-testid={`lib-${cb.id}`}
              >
                <MiniPreview block={previewCustom(cb)} project={project} customBlocks={{ [cb.id]: cb }} lang={lang} width={234} height={92} />
                <div className="flex items-center gap-2 px-1 pt-1.5">
                  <div className="min-w-0 flex-1 truncate text-sm font-bold">{customName(cb, uiLang)}</div>
                  <Btn
                    icon="plus"
                    variant="line"
                    title={t('chrome.add')}
                    data-testid={`add-${cb.id}`}
                    onClick={() => {
                      addCustomBlock(cb);
                      notify(t('status.blockAdded'), 'ok');
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function LayersPanel() {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const pageId = useStudio((s) => s.pageId);
  const selectedId = useStudio((s) => s.selectedId);
  const uiLang = useStudio((s) => s.uiLang);
  const customBlocks = useStudio((s) => s.customBlocks);
  const customNames = useMemo(() => Object.fromEntries(customBlocks.map((c) => [c.id, customName(c, uiLang)])), [customBlocks, uiLang]);
  const { selectBlock, moveBlock, toggleHidden } = useStudio.getState();
  const page = project.pages.find((p) => p.id === pageId)!;
  const listRef = useRef<HTMLDivElement>(null);
  const [drop, setDrop] = useState<{ index: number; top: number } | null>(null);
  return (
    <>
      <PanelHead title={t('layers.title')} />
      <div
        ref={listRef}
        className="relative grid gap-px p-2"
        data-testid="layers"
        onDragOver={(e) => {
          if (!isOurDrag(e) || !listRef.current) return;
          e.preventDefault();
          setDrop(dropIndexFromY(listRef.current, '[data-layer]', e.clientY));
        }}
        onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDrop(null)}
        onDrop={(e) => {
          e.preventDefault();
          const p = getDrag(e);
          if (p?.kind === 'move' && drop) moveBlock(p.id, drop.index);
          setDrop(null);
        }}
      >
        {page.blocks.length === 0 ? <p className="p-3 text-sm text-muted">{t('layers.empty')}</p> : null}
        {page.blocks.map((b, i) => {
          const missing = blockMissing(b, 'uz');
          const name = customNames[b.customBlockId ?? ''] ?? blockLabel(b.type, uiLang);
          return (
            <div
              key={b.id}
              data-layer=""
              data-testid="layer-row"
              data-block-id={b.id}
              draggable
              onDragStart={(e) => setDrag(e, { kind: 'move', id: b.id })}
              onClick={() => selectBlock(b.id)}
              className={cx(
                'group flex h-7 cursor-pointer items-center gap-2 rounded px-1.5 text-sm',
                b.id === selectedId ? 'bg-accent-soft text-ink' : 'hover:bg-paper-3',
                b.hidden && 'text-muted-2',
              )}
            >
              <Icon name="grip" size={14} className="shrink-0 cursor-grab text-muted-2" />
              <span className="w-5 font-mono text-2xs text-muted">{String(i + 1).padStart(2, '0')}</span>
              <span className={cx('min-w-0 flex-1 truncate font-semibold', b.hidden && 'line-through')}>{name}</span>
              {missing ? <span className="font-mono text-2xs font-semibold text-warn" title="UZ">UZ!</span> : null}
              <button
                type="button"
                className="opacity-0 group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleHidden(b.id);
                }}
                title={t('tb.hide')}
              >
                <Icon name={b.hidden ? 'eyeOff' : 'eye'} size={14} />
              </button>
            </div>
          );
        })}
        {drop ? <div className="pointer-events-none absolute left-2 right-2 h-[2px] bg-accent" style={{ top: drop.top + 6 }} /> : null}
      </div>
    </>
  );
}

function PagesPanel() {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const pageId = useStudio((s) => s.pageId);
  const lang = useStudio((s) => s.lang);
  const { set, addPage, removePage, updatePage } = useStudio.getState();
  return (
    <>
      <PanelHead title={t('pages.title')}>
        <Btn icon="plus" variant="line" title={t('pages.add')} onClick={addPage} data-testid="add-page" />
      </PanelHead>
      <div className="grid gap-2 p-3">
        {project.pages.map((p, i) => {
          const active = p.id === pageId;
          const missing = pageMissing(p);
          return (
            <div key={p.id} className={cx('rounded-lg border p-2.5', active ? 'border-ink bg-paper-2' : 'border-line bg-paper-2/60')}>
              <button type="button" className="flex w-full items-center gap-2 text-left" onClick={() => set({ pageId: p.id, selectedId: null })}>
                <Icon name="pages" size={14} />
                <span className="flex-1 truncate text-sm font-bold">{p.title[lang] || p.title.ru}</span>
                <span className="font-mono text-2xs text-muted">{p.slug}.html</span>
                {missing ? <span className="font-mono text-2xs font-semibold text-warn">UZ!</span> : null}
              </button>
              {active ? (
                <div className="mt-2.5 grid gap-2">
                  <Field label="RU">
                    <TextInput value={p.title.ru} onChange={(v) => updatePage(p.id, { title: { ru: v } })} />
                  </Field>
                  <Field label="UZ">
                    <TextInput value={p.title.uz} onChange={(v) => updatePage(p.id, { title: { uz: v } })} />
                  </Field>
                  {i > 0 ? (
                    <>
                      <Field label="slug">
                        <TextInput mono value={p.slug} onBlurCommit onChange={(v) => updatePage(p.id, { slug: v })} />
                      </Field>
                      <Btn variant="danger" icon="trash" onClick={() => removePage(p.id)}>
                        {t('pages.delete')}
                      </Btn>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}

function ChromePanel() {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const lang = useStudio((s) => s.lang);
  const all = useStudio((s) => s.customBlocks);
  const customBlocks = useMemo(() => all.filter((c) => !c.preset), [all]);
  const { addCustomBlock, set, notify } = useStudio.getState();
  const map = useMemo(() => Object.fromEntries(customBlocks.map((c) => [c.id, c])), [customBlocks]);
  return (
    <>
      <PanelHead title={t('chrome.title')} hint={t('chrome.hint')}>
        <span className="rounded bg-paper-3 px-1.5 font-mono text-2xs text-muted">{customBlocks.length}</span>
      </PanelHead>
      <div className="grid gap-2 p-3" data-testid="chrome-list">
        {customBlocks.length === 0 ? <p className="rounded-lg border border-dashed border-line-2 p-4 text-sm text-muted">{t('chrome.empty')}</p> : null}
        {customBlocks.map((cb) => (
          <div
            key={cb.id}
            draggable
            onDragStart={(e) => setDrag(e, { kind: 'custom', id: cb.id })}
            className="cursor-grab rounded-lg border border-line bg-paper-2 p-1.5 hover:border-ink"
            data-testid="chrome-item"
            data-custom-id={cb.id}
          >
            {cb.previewImage && !cb.html ? (
              <img src={cb.previewImage} alt="" className="h-[92px] w-full rounded object-cover" />
            ) : (
              <MiniPreview block={previewCustom(cb)} project={project} customBlocks={map} lang={lang} width={234} height={92} />
            )}
            <div className="flex items-start gap-1.5 px-1 pt-1.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{cb.name}</div>
                <div className="flex items-center gap-1.5 text-2xs text-muted">
                  <span className="rounded bg-paper-3 px-1 font-mono uppercase">{cb.category}</span>
                  <span className="truncate font-mono">{cb.domain || '—'}</span>
                  {!cb.translated ? <span className="font-mono font-semibold text-warn">UZ!</span> : null}
                </div>
              </div>
              <Btn icon="text" title={t('chrome.prompt')} onClick={() => set({ promptBlockId: cb.id })} data-testid="chrome-prompt" />
              <Btn
                icon="plus"
                variant="line"
                title={t('chrome.add')}
                data-testid="chrome-add"
                onClick={() => {
                  addCustomBlock(cb);
                  notify(t('status.blockAdded'), 'ok');
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function TemplatesPanel() {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const uiLang = useStudio((s) => s.uiLang);
  const { applyTemplate } = useStudio.getState();
  return (
    <>
      <PanelHead title={t('templates.title')} />
      <div className="grid gap-2 p-3" data-testid="templates">
        {TEMPLATES.map((tpl) => {
          const current = project.templateId === tpl.id;
          return (
            <div key={tpl.id} className={cx('rounded-lg border p-3', current ? 'border-ink bg-paper-2' : 'border-line bg-paper-2/60')} data-testid={`tpl-${tpl.id}`}>
              <div className="mb-2 flex h-14 overflow-hidden rounded border border-line">
                {tpl.swatch.map((c, i) => (
                  <span key={c} className="flex items-end p-1.5" style={{ background: c, flex: i === 0 ? 3 : 1 }}>
                    {i === 0 ? <span className="text-xs font-extrabold" style={{ color: tpl.swatch[1] }}>{tpl.name}</span> : null}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">{tpl.label[uiLang]}</div>
                  <div className="text-2xs text-muted">{tpl.description[uiLang]}</div>
                </div>
                {current ? (
                  <span className="font-mono text-2xs text-muted">{t('templates.current')}</span>
                ) : (
                  <Btn
                    variant="line"
                    data-testid={`apply-${tpl.id}`}
                    onClick={() => {
                      if (window.confirm(t('templates.confirm'))) applyTemplate(tpl.id);
                    }}
                  >
                    {t('templates.apply')}
                  </Btn>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

const FONT_OPTS: { value: FontKey; label: string }[] = [
  { value: 'sans', label: 'Sans' },
  { value: 'serif', label: 'Serif' },
  { value: 'display', label: 'Display' },
  { value: 'mono', label: 'Mono' },
];

function ThemePanel() {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const { updateTheme, renameProject } = useStudio.getState();
  const colors: [keyof SiteTheme, Parameters<typeof t>[0]][] = [
    ['paper', 'theme.paper'],
    ['ink', 'theme.ink'],
    ['surface', 'theme.surface'],
    ['accent', 'theme.accent'],
    ['accentInk', 'theme.accentInk'],
    ['dark', 'theme.dark'],
    ['darkInk', 'theme.darkInk'],
  ];
  return (
    <>
      <PanelHead title={t('theme.title')} />
      <div className="grid gap-3 p-3">
        <Field label={t('theme.name')}>
          <TextInput value={project.name} onChange={renameProject} />
        </Field>
        <Field label={t('theme.headingFont')}>
          <Segmented size="sm" value={project.theme.headingFont} options={FONT_OPTS} onChange={(v) => updateTheme({ headingFont: v })} />
        </Field>
        <Field label={t('theme.bodyFont')}>
          <Segmented size="sm" value={project.theme.bodyFont} options={FONT_OPTS.filter((f) => f.value !== 'display')} onChange={(v) => updateTheme({ bodyFont: v })} />
        </Field>
        {colors.map(([k, label]) => (
          <Field key={k} label={t(label)}>
            <ColorField allowEmpty={false} value={project.theme[k] as string} onChange={(v) => v && updateTheme({ [k]: v } as Partial<SiteTheme>)} />
          </Field>
        ))}
      </div>
    </>
  );
}

function MediaPanel() {
  const t = useT();
  return (
    <>
      <PanelHead title={t('media.title')} />
      <div className="p-3">
        <ImageLibrary />
      </div>
    </>
  );
}

export function LeftPanel() {
  const t = useT();
  const panel = useStudio((s) => s.panel);
  const customCount = useStudio((s) => s.customBlocks.filter((c) => !c.preset).length);
  const set = useStudio((s) => s.set);
  return (
    <div className="flex h-full min-h-0">
      <nav className="flex w-11 shrink-0 flex-col items-center gap-1 border-r border-line bg-paper py-2" aria-label="panels">
        {RAIL.map((r) => (
          <button
            key={r.id}
            type="button"
            title={t(r.key)}
            aria-label={t(r.key)}
            aria-pressed={panel === r.id}
            data-testid={`rail-${r.id}`}
            onClick={() => set({ panel: r.id })}
            className={cx(
              'relative flex h-8 w-8 items-center justify-center rounded transition-colors',
              panel === r.id ? 'bg-ink text-paper-2' : 'text-muted hover:bg-paper-3 hover:text-ink',
            )}
          >
            <Icon name={r.icon} size={17} />
            {r.id === 'chrome' && customCount ? <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-accent" /> : null}
          </button>
        ))}
      </nav>
      <div className="u-scroll min-h-0 w-[272px] overflow-y-auto border-r border-line bg-paper-2" data-testid="left-scroll">
        {panel === 'blocks' && <BlocksPanel />}
        {panel === 'layers' && <LayersPanel />}
        {panel === 'pages' && <PagesPanel />}
        {panel === 'chrome' && <ChromePanel />}
        {panel === 'media' && <MediaPanel />}
        {panel === 'templates' && <TemplatesPanel />}
        {panel === 'theme' && <ThemePanel />}
      </div>
    </div>
  );
}

