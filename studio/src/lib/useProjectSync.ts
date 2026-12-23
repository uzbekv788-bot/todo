'use client';
import { useEffect, useRef } from 'react';
import { api } from './api';
import { translate } from './i18n';
import { PRESET_BLOCKS } from './presets';
import { useStudio } from './store';
import type { Lang } from './types';

/** Loads the project, keeps it autosaved, polls Chrome blocks and wires Undo/Redo shortcuts. */
export function useProjectSync() {
  const project = useStudio((s) => s.project);
  const saveState = useStudio((s) => s.saveState);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const s = useStudio.getState();
    try {
      const ui = localStorage.getItem('usta-ui-lang') as Lang | null;
      if (ui === 'ru' || ui === 'uz') s.set({ uiLang: ui });
    } catch {}
    if (!s.project) api.project().then((p) => useStudio.getState().load(p)).catch((e) => s.notify(e.message, 'error'));
    let known: Set<string> | null = null;
    const poll = () =>
      api
        .customBlocks()
        .then((imported) => {
          const blocks = [...PRESET_BLOCKS, ...imported];
          const st = useStudio.getState();
          if (known && blocks.some((b) => !known!.has(b.id))) st.notify(translate(st.uiLang, 'status.imported'), 'ok');
          known = new Set(blocks.map((b) => b.id));
          const same = blocks.length === st.customBlocks.length && blocks.every((b, i) => b.id === st.customBlocks[i]?.id);
          if (!same) st.set({ customBlocks: blocks });
        })
        .catch(() => undefined);
    poll();
    const id = setInterval(poll, 2500);
    const onFocus = () => poll();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Autosave (debounced)
  useEffect(() => {
    if (!project || saveState !== 'dirty') return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const st = useStudio.getState();
      st.set({ saveState: 'saving' });
      try {
        await api.saveProject(st.project!);
        if (useStudio.getState().project === st.project) useStudio.getState().set({ saveState: 'saved' });
        else useStudio.getState().set({ saveState: 'dirty' });
      } catch {
        useStudio.getState().set({ saveState: 'error' });
      }
    }, 600);
  }, [project, saveState]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, Esc, Delete
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const editing = !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
      const mod = e.ctrlKey || e.metaKey;
      const st = useStudio.getState();
      if (mod && !editing && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
      } else if (mod && !editing && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        st.redo();
      } else if (e.key === 'Escape' && !editing && !document.querySelector('[role="dialog"]')) {
        st.selectBlock(null);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && !editing && st.selectedId && !document.querySelector('[role="dialog"]')) {
        e.preventDefault();
        st.removeBlock(st.selectedId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Flush pending changes before leaving
  useEffect(() => {
    const onUnload = () => {
      const st = useStudio.getState();
      if (st.project && st.saveState !== 'saved') navigator.sendBeacon?.('/api/project', new Blob([JSON.stringify(st.project)], { type: 'application/json' }));
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);
}
