import { createContext, useContext } from 'react';
import type { CustomBlock, Item, Lang, Project } from '@/lib/types';

export interface RenderCtx {
  mode: 'edit' | 'static';
  lang: Lang;
  project: Project;
  customBlocks: Record<string, CustomBlock>;
  selectedId?: string | null;
  /** Map stored asset URLs (/builtin/x.svg, /api/media/file/x.webp) to their final location. */
  resolveAsset: (url: string) => string;
  itemHref: (item: Item) => string;
  onText?: (blockId: string, path: string, value: string) => void;
}

export const RenderContext = createContext<RenderCtx | null>(null);

export function useRender(): RenderCtx {
  const ctx = useContext(RenderContext);
  if (!ctx) throw new Error('RenderContext missing');
  return ctx;
}
