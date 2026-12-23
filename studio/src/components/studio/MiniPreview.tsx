'use client';
import { memo } from 'react';
import { RenderContext, type RenderCtx } from '@/components/site/context';
import { SiteBlock } from '@/components/site/SiteBlocks';
import type { Block, CustomBlock, Lang, Project } from '@/lib/types';

/** Live miniature render of a block at 1280px, scaled to the given width. */
export const MiniPreview = memo(function MiniPreview({
  block,
  project,
  customBlocks,
  lang,
  width = 236,
  height = 120,
}: {
  block: Block;
  project: Project;
  customBlocks: Record<string, CustomBlock>;
  lang: Lang;
  width?: number;
  height?: number;
}) {
  const scale = width / 1280;
  const ctx: RenderCtx = { mode: 'static', lang, project, customBlocks, resolveAsset: (u) => u, itemHref: () => '#' };
  return (
    <div className="relative overflow-hidden rounded-[5px] border border-line bg-paper-2" style={{ width, height }} aria-hidden="true">
      <div className="site site-frame pointer-events-none absolute left-0 top-0 origin-top-left" style={{ width: 1280, transform: `scale(${scale})`, ['--vh' as string]: `${height / scale / 100}px` }} inert>
        <RenderContext.Provider value={ctx}>
          <SiteBlock b={block} />
        </RenderContext.Provider>
      </div>
    </div>
  );
});
