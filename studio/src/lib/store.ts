'use client';
import { create } from 'zustand';
import { BLOCK_DEFS, DEFAULT_STYLE, createBlock, createCustomBlockInstance, customStyle } from './blocks';
import { PRESET_BLOCKS } from './presets';
import { createFromTemplate } from './templates';
import { translate, type UiKey } from './i18n';
import type { Block, BlockType, Breakpoint, Category, CustomBlock, Item, Lang, Page, Project, SiteTheme, StyleKey, StyleSettings } from './types';
import { clone, setPath, slugify, uid } from './utils';

export type Panel = 'blocks' | 'layers' | 'pages' | 'chrome' | 'media' | 'templates' | 'theme';

interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'ok' | 'error';
}

interface State {
  project: Project | null;
  past: Project[];
  future: Project[];
  lastKey: string;
  lastAt: number;
  pageId: string;
  selectedId: string | null;
  bp: Breakpoint;
  lang: Lang;
  uiLang: Lang;
  panel: Panel;
  inspectorTab: 'content' | 'design';
  customBlocks: CustomBlock[];
  saveState: 'saved' | 'saving' | 'dirty' | 'error';
  toast: Toast | null;
  promptBlockId: string | null;
  exportOpen: boolean;
  twCss: string;
  aiBusy: boolean;

  load: (p: Project) => void;
  commit: (fn: (draft: Project) => void, key?: string) => void;
  undo: () => void;
  redo: () => void;
  set: (patch: Partial<State>) => void;
  notify: (text: string, kind?: Toast['kind']) => void;

  page: () => Page | undefined;
  selectBlock: (id: string | null) => void;
  addBlock: (type: Exclude<BlockType, 'custom'>, index?: number) => void;
  addCustomBlock: (custom: CustomBlock, index?: number) => void;
  moveBlock: (id: string, toIndex: number) => void;
  duplicateBlock: (id: string) => void;
  removeBlock: (id: string) => void;
  toggleHidden: (id: string) => void;
  updateContent: (id: string, path: string, value: unknown, lang?: Lang) => void;
  replaceContent: (id: string, lang: Lang, content: Record<string, unknown>) => void;
  updateStyle: <K extends StyleKey>(id: string, key: K, value: StyleSettings[K]) => void;
  patchStyle: (id: string, patch: Partial<StyleSettings>) => void;
  resetStyleKey: (id: string, key: StyleKey) => void;
  resetBreakpoint: (id: string) => void;
  resetStyles: (id: string) => void;
  updateMedia: (id: string, key: string, url: string) => void;
  updateProps: (id: string, key: string, value: string | number | boolean) => void;
  setAdapt: (id: string, v: boolean) => void;

  updateTheme: (patch: Partial<SiteTheme>) => void;
  renameProject: (name: string) => void;
  addPage: () => void;
  removePage: (id: string) => void;
  updatePage: (id: string, patch: Partial<Pick<Page, 'slug'>> & { title?: Partial<Record<Lang, string>> }) => void;
  applyTemplate: (id: string) => void;

  upsertItem: (item: Item) => void;
  removeItem: (id: string) => void;
  upsertCategory: (cat: Category) => void;
  removeCategory: (id: string) => void;
}

function findBlock(p: Project, id: string): { page: Page; block: Block; index: number } | null {
  for (const page of p.pages) {
    const index = page.blocks.findIndex((b) => b.id === id);
    if (index >= 0) return { page, block: page.blocks[index], index };
  }
  return null;
}

let toastSeq = 0;

/** Where a block goes when no position is given: at the end of the page, but above its footer. */
function defaultIndex(blocks: Block[], type: BlockType): number {
  return type !== 'footer' && blocks.at(-1)?.type === 'footer' ? blocks.length - 1 : blocks.length;
}

export const useStudio = create<State>((set, get) => ({
  project: null,
  past: [],
  future: [],
  lastKey: '',
  lastAt: 0,
  pageId: '',
  selectedId: null,
  bp: 'desktop',
  lang: 'ru',
  uiLang: 'ru',
  panel: 'blocks',
  inspectorTab: 'content',
  customBlocks: PRESET_BLOCKS,
  saveState: 'saved',
  toast: null,
  promptBlockId: null,
  exportOpen: false,
  twCss: '',
  aiBusy: false,

  load: (p) => set({ project: p, pageId: p.pages[0]?.id ?? '', past: [], future: [], selectedId: null }),

  commit: (fn, key) => {
    const { project, past, lastKey, lastAt } = get();
    if (!project) return;
    const draft = clone(project);
    fn(draft);
    const now = Date.now();
    const coalesce = Boolean(key) && key === lastKey && now - lastAt < 800;
    set({
      project: draft,
      past: coalesce ? past : [...past.slice(-99), project],
      future: [],
      lastKey: key ?? '',
      lastAt: now,
      saveState: 'dirty',
    });
  },

  undo: () => {
    const { past, project, future, pageId } = get();
    if (!past.length || !project) return;
    const prev = past[past.length - 1];
    set({
      project: prev,
      past: past.slice(0, -1),
      future: [project, ...future].slice(0, 100),
      lastKey: '',
      saveState: 'dirty',
      pageId: prev.pages.some((p) => p.id === pageId) ? pageId : prev.pages[0]?.id ?? '',
    });
  },

  redo: () => {
    const { past, project, future, pageId } = get();
    if (!future.length || !project) return;
    const next = future[0];
    set({
      project: next,
      past: [...past, project],
      future: future.slice(1),
      lastKey: '',
      saveState: 'dirty',
      pageId: next.pages.some((p) => p.id === pageId) ? pageId : next.pages[0]?.id ?? '',
    });
  },

  set: (patch) => set(patch),

  notify: (text, kind = 'info') => {
    const id = ++toastSeq;
    set({ toast: { id, text, kind } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 3200);
  },

  page: () => get().project?.pages.find((p) => p.id === get().pageId),

  selectBlock: (id) => set({ selectedId: id }),

  addBlock: (type, index) => {
    const block = createBlock(type);
    get().commit((d) => {
      const page = d.pages.find((p) => p.id === get().pageId);
      if (!page) return;
      page.blocks.splice(index ?? defaultIndex(page.blocks, block.type), 0, block);
    });
    set({ selectedId: block.id });
  },

  addCustomBlock: (custom, index) => {
    const block = createCustomBlockInstance(custom);
    get().commit((d) => {
      const page = d.pages.find((p) => p.id === get().pageId);
      if (!page) return;
      page.blocks.splice(index ?? defaultIndex(page.blocks, block.type), 0, block);
    });
    set({ selectedId: block.id });
  },

  moveBlock: (id, toIndex) =>
    get().commit((d) => {
      const f = findBlock(d, id);
      if (!f) return;
      const [b] = f.page.blocks.splice(f.index, 1);
      const target = toIndex > f.index ? toIndex - 1 : toIndex;
      f.page.blocks.splice(Math.max(0, Math.min(target, f.page.blocks.length)), 0, b);
    }),

  duplicateBlock: (id) => {
    let newId = '';
    get().commit((d) => {
      const f = findBlock(d, id);
      if (!f) return;
      const copy = { ...clone(f.block), id: uid('b') };
      newId = copy.id;
      f.page.blocks.splice(f.index + 1, 0, copy);
    });
    if (newId) set({ selectedId: newId });
  },

  removeBlock: (id) => {
    get().commit((d) => {
      const f = findBlock(d, id);
      if (f) f.page.blocks.splice(f.index, 1);
    });
    if (get().selectedId === id) set({ selectedId: null });
  },

  toggleHidden: (id) =>
    get().commit((d) => {
      const f = findBlock(d, id);
      if (f) f.block.hidden = !f.block.hidden;
    }),

  updateContent: (id, path, value, lang) => {
    const l = lang ?? get().lang;
    get().commit((d) => {
      const f = findBlock(d, id);
      if (f) f.block.content[l] = setPath(f.block.content[l] ?? {}, path, value);
    }, `c:${id}:${l}:${path}`);
  },

  replaceContent: (id, lang, content) =>
    get().commit((d) => {
      const f = findBlock(d, id);
      if (f) f.block.content[lang] = content;
    }),

  updateStyle: (id, key, value) => {
    const bp = get().bp;
    get().commit((d) => {
      const f = findBlock(d, id);
      if (!f) return;
      if (bp === 'desktop') (f.block.style as unknown as Record<string, unknown>)[key] = value;
      else f.block.responsive[bp] = { ...(f.block.responsive[bp] ?? {}), [key]: value };
    }, `s:${id}:${bp}:${key}`);
  },

  patchStyle: (id, patch) => {
    const bp = get().bp;
    get().commit((d) => {
      const f = findBlock(d, id);
      if (!f) return;
      if (bp === 'desktop') f.block.style = { ...f.block.style, ...patch };
      else f.block.responsive[bp] = { ...(f.block.responsive[bp] ?? {}), ...patch };
    });
  },

  resetStyleKey: (id, key) => {
    const bp = get().bp;
    if (bp === 'desktop') return;
    get().commit((d) => {
      const f = findBlock(d, id);
      const r = f?.block.responsive[bp];
      if (r) delete r[key];
    });
  },

  resetBreakpoint: (id) => {
    const bp = get().bp;
    if (bp === 'desktop') return;
    get().commit((d) => {
      const f = findBlock(d, id);
      if (f) f.block.responsive[bp] = {};
    });
  },

  resetStyles: (id) =>
    get().commit((d) => {
      const f = findBlock(d, id);
      if (!f) return;
      if (f.block.type === 'custom') {
        f.block.style = customStyle(get().customBlocks.find((c) => c.id === f.block.customBlockId)?.preset);
        f.block.responsive = { tablet: {}, mobile: {} };
        return;
      }
      const def = BLOCK_DEFS[f.block.type];
      f.block.style = { ...DEFAULT_STYLE, ...def.style };
      f.block.responsive = { tablet: { ...(def.tablet ?? {}) }, mobile: { ...(def.mobile ?? {}) } };
    }),

  updateMedia: (id, key, url) =>
    get().commit((d) => {
      const f = findBlock(d, id);
      if (f) f.block.media = { ...f.block.media, [key]: url };
    }),

  updateProps: (id, key, value) =>
    get().commit((d) => {
      const f = findBlock(d, id);
      if (f) f.block.props = { ...f.block.props, [key]: value };
    }, `p:${id}:${key}`),

  setAdapt: (id, v) =>
    get().commit((d) => {
      const f = findBlock(d, id);
      if (f) f.block.adaptPalette = v;
    }),

  updateTheme: (patch) =>
    get().commit((d) => {
      d.theme = { ...d.theme, ...patch };
    }, `t:${Object.keys(patch).join(',')}`),

  renameProject: (name) =>
    get().commit((d) => {
      d.name = name;
    }, 'name'),

  addPage: () => {
    const id = uid('pg');
    get().commit((d) => {
      const n = d.pages.length + 1;
      const home = d.pages[0];
      const nav = home?.blocks.find((b) => b.type === 'navbar');
      const foot = home?.blocks.find((b) => b.type === 'footer');
      d.pages.push({
        id,
        slug: `page-${n}`,
        title: { ru: `Страница ${n}`, uz: `Sahifa ${n}` },
        blocks: [
          ...(nav ? [{ ...clone(nav), id: uid('b') }] : []),
          createBlock('about'),
          ...(foot ? [{ ...clone(foot), id: uid('b') }] : []),
        ],
      });
    });
    set({ pageId: id, selectedId: null });
  },

  removePage: (id) => {
    const p = get().project;
    if (!p || p.pages.length <= 1 || p.pages[0].id === id) return;
    get().commit((d) => {
      d.pages = d.pages.filter((x) => x.id !== id);
    });
    if (get().pageId === id) set({ pageId: get().project!.pages[0].id, selectedId: null });
  },

  updatePage: (id, patch) =>
    get().commit((d) => {
      const page = d.pages.find((x) => x.id === id);
      if (!page) return;
      if (patch.slug !== undefined && page.slug !== 'index') page.slug = slugify(patch.slug) || page.slug;
      if (patch.title) page.title = { ...page.title, ...patch.title };
    }, `pg:${id}`),

  applyTemplate: (id) => {
    const next = createFromTemplate(id);
    const current = get().project;
    if (current) next.id = current.id;
    get().commit((d) => {
      Object.assign(d, next);
    });
    set({ pageId: next.pages[0].id, selectedId: null });
  },

  upsertItem: (item) =>
    get().commit((d) => {
      const i = d.items.findIndex((x) => x.id === item.id);
      if (i >= 0) d.items[i] = item;
      else d.items.unshift(item);
    }, `item:${item.id}`),

  removeItem: (id) =>
    get().commit((d) => {
      d.items = d.items.filter((x) => x.id !== id);
    }),

  upsertCategory: (cat) =>
    get().commit((d) => {
      const i = d.categories.findIndex((x) => x.id === cat.id);
      if (i >= 0) d.categories[i] = cat;
      else d.categories.push(cat);
    }, `cat:${cat.id}`),

  removeCategory: (id) =>
    get().commit((d) => {
      d.categories = d.categories.filter((x) => x.id !== id);
      d.items = d.items.map((it) => (it.categoryId === id ? { ...it, categoryId: '' } : it));
    }),
}));

export function useT() {
  const uiLang = useStudio((s) => s.uiLang);
  return (key: UiKey) => translate(uiLang, key);
}
