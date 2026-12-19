'use client';
import { useProjectSync } from '@/lib/useProjectSync';
import { useStudio } from '@/lib/store';
import { Canvas } from './Canvas';
import { Inspector } from './Inspector';
import { LeftPanel } from './LeftPanel';
import { ExportModal, PromptDrawer, StatusLine } from './Overlays';
import { SiteStyles } from './SiteStyles';
import { TopBar } from './TopBar';

export function Studio() {
  useProjectSync();
  const ready = useStudio((s) => Boolean(s.project));
  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center font-mono text-xs text-muted" data-testid="loading">
        Usta Studio…
      </div>
    );
  }
  return (
    <div className="flex h-screen flex-col" data-testid="studio">
      <SiteStyles />
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <LeftPanel />
        <main className="min-w-0 flex-1">
          <Canvas />
        </main>
        <aside className="w-[300px] shrink-0 border-l border-line bg-paper-2">
          <Inspector />
        </aside>
      </div>
      <PromptDrawer />
      <ExportModal />
      <StatusLine />
    </div>
  );
}
