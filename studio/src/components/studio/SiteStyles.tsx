'use client';
import { useEffect, useMemo } from 'react';
import { api } from '@/lib/api';
import { BLOCK_DEFS, createBlock, createCustomBlockInstance } from '@/lib/blocks';
import { blocksCSS, tailwindToContainer, themeCSS } from '@/lib/css';
import { siteBaseCSS } from '@/lib/siteCss';
import { useStudio } from '@/lib/store';
import type { Block, BlockType, CustomBlock } from '@/lib/types';

const previewCache = new Map<string, Block>();

/** Stable preview instances for the block library (live mini renders). */
export function previewBlock(type: Exclude<BlockType, 'custom'>): Block {
  const key = `pv-${type}`;
  if (!previewCache.has(key)) previewCache.set(key, { ...createBlock(type), id: key });
  return previewCache.get(key)!;
}

export function previewCustom(cb: CustomBlock): Block {
  const key = `pv-${cb.id}`;
  if (!previewCache.has(key)) previewCache.set(key, { ...createCustomBlockInstance(cb), id: key });
  return previewCache.get(key)!;
}

/** Injects the site stylesheet for the canvas and previews (container queries instead of media queries). */
export function SiteStyles() {
  const project = useStudio((s) => s.project);
  const customBlocks = useStudio((s) => s.customBlocks);
  const twCss = useStudio((s) => s.twCss);
  const set = useStudio((s) => s.set);

  const twSource = useMemo(() => customBlocks.map((c) => c.html).join('\n'), [customBlocks]);
  useEffect(() => {
    if (!twSource) {
      set({ twCss: '' });
      return;
    }
    let alive = true;
    api
      .tailwind(twSource)
      .then((css) => alive && set({ twCss: css }))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [twSource, set]);

  const css = useMemo(() => {
    if (!project) return '';
    const previews = [
      ...(Object.keys(BLOCK_DEFS) as Exclude<BlockType, 'custom'>[]).map(previewBlock),
      ...customBlocks.map(previewCustom),
    ];
    const blocks = [...project.pages.flatMap((p) => p.blocks), ...previews];
    return [siteBaseCSS('container'), themeCSS(project.theme), blocksCSS(blocks, project.theme, 'container'), tailwindToContainer(twCss)].join('\n');
  }, [project, customBlocks, twCss]);

  return <style data-site-css dangerouslySetInnerHTML={{ __html: css }} />;
}
