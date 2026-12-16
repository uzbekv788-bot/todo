'use client';

import { create } from 'zustand';
import { del, get, set } from 'idb-keyval';
import { newProject, uid } from './defaults';
import { setIn } from './path';
import type { AiMode, MatchResult, Project, ProjectMeta, ResumeDoc, SiteSettings } from './types';

const INDEX_KEY = 'folio:index';
const projKey = (id: string) => `folio:project:${id}`;
const HISTORY_LIMIT = 100;
const COALESCE_MS = 600;

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

interface State {
  index: ProjectMeta[];
  indexLoaded: boolean;
  current: Project | null;
  past: ResumeDoc[];
  future: ResumeDoc[];
  coalesceKey: string | null;
  coalesceAt: number;
  saveState: SaveState;
  savedAt: number | null;
  highlight: boolean;
  aiMode: AiMode;

  loadIndex: () => Promise<void>;
  createProject: (name: string, doc: ResumeDoc) => Promise<string>;
  openProject: (id: string) => Promise<boolean>;
  closeProject: () => void;
  renameProject: (id: string, name: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<string | null>;
  deleteProject: (id: string) => Promise<void>;
  createVariant: (id: string, vacancyLabel: string) => Promise<string | null>;

  updateDoc: (fn: (doc: ResumeDoc) => void, coalesce?: string) => void;
  setField: (path: string, value: unknown) => void;
  replaceDoc: (doc: ResumeDoc, label?: string) => void;
  undo: () => void;
  redo: () => void;

  snapshot: (label: string) => void;
  restoreVersion: (versionId: string) => void;
  deleteVersion: (versionId: string) => void;

  setSite: (patch: Partial<SiteSettings>) => void;
  setVacancy: (text: string, analysis?: MatchResult) => void;
  setHighlight: (v: boolean) => void;
  setAiMode: (m: AiMode) => void;
  flush: () => Promise<void>;
}

function metaOf(p: Project): ProjectMeta {
  return {
    id: p.id,
    name: p.name,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    parentId: p.parentId,
    vacancyLabel: p.vacancyLabel,
    template: p.doc.design.template,
    title: p.doc.data.basics.title,
    fullName: p.doc.data.basics.fullName,
    published: p.site.publishedSlug,
    score: p.vacancy?.analysis?.score,
  };
}

const clone = <T,>(v: T): T => structuredClone(v);

let saveTimer: ReturnType<typeof setTimeout> | null = null;

async function writeProject(p: Project, index: ProjectMeta[]) {
  const meta = metaOf(p);
  const next = index.some((m) => m.id === p.id) ? index.map((m) => (m.id === p.id ? meta : m)) : [meta, ...index];
  await set(projKey(p.id), p);
  await set(INDEX_KEY, next);
  return next;
}

export const useStore = create<State>((setState, getState) => {
  const scheduleSave = () => {
    setState({ saveState: 'saving' });
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void getState().flush(), 450);
  };

  const touch = (p: Project): Project => ({ ...p, updatedAt: Date.now() });

  return {
    index: [],
    indexLoaded: false,
    current: null,
    past: [],
    future: [],
    coalesceKey: null,
    coalesceAt: 0,
    saveState: 'idle',
    savedAt: null,
    highlight: true,
    aiMode: 'auto',

    async loadIndex() {
      const index = ((await get(INDEX_KEY)) as ProjectMeta[] | undefined) ?? [];
      const mode = (typeof localStorage !== 'undefined' && (localStorage.getItem('folio:aiMode') as AiMode)) || 'auto';
      setState({ index: index.sort((a, b) => b.updatedAt - a.updatedAt), indexLoaded: true, aiMode: mode });
    },

    async createProject(name, doc) {
      const p = newProject(name, doc);
      const index = await writeProject(p, getState().index);
      setState({ index });
      return p.id;
    },

    async openProject(id) {
      if (getState().current?.id === id) return true;
      await getState().flush();
      const p = (await get(projKey(id))) as Project | undefined;
      if (!p) return false;
      if (!getState().indexLoaded) await getState().loadIndex();
      setState({ current: p, past: [], future: [], coalesceKey: null, saveState: 'saved', savedAt: p.updatedAt });
      return true;
    },

    closeProject() {
      void getState().flush();
      setState({ current: null, past: [], future: [] });
    },

    async renameProject(id, name) {
      const cur = getState().current;
      if (cur?.id === id) {
        const p = touch({ ...cur, name });
        setState({ current: p });
        setState({ index: await writeProject(p, getState().index) });
        return;
      }
      const p = (await get(projKey(id))) as Project | undefined;
      if (!p) return;
      setState({ index: await writeProject(touch({ ...p, name }), getState().index) });
    },

    async duplicateProject(id) {
      await getState().flush();
      const p = (await get(projKey(id))) as Project | undefined;
      if (!p) return null;
      const now = Date.now();
      const copy: Project = {
        ...clone(p),
        id: uid('prj'),
        name: `${p.name} (копия)`,
        createdAt: now,
        updatedAt: now,
        site: { ...clone(p.site), publishedSlug: undefined, publishedAt: undefined, editKey: undefined },
      };
      setState({ index: await writeProject(copy, getState().index) });
      return copy.id;
    },

    async deleteProject(id) {
      await del(projKey(id));
      const index = getState().index.filter((m) => m.id !== id);
      await set(INDEX_KEY, index);
      setState({ index, current: getState().current?.id === id ? null : getState().current });
    },

    async createVariant(id, vacancyLabel) {
      await getState().flush();
      const p = (await get(projKey(id))) as Project | undefined;
      if (!p) return null;
      const now = Date.now();
      const v: Project = {
        ...clone(p),
        id: uid('prj'),
        name: `${p.name} → ${vacancyLabel}`,
        parentId: p.parentId ?? p.id,
        vacancyLabel,
        createdAt: now,
        updatedAt: now,
        versions: [],
        site: { ...clone(p.site), publishedSlug: undefined, publishedAt: undefined, editKey: undefined },
      };
      setState({ index: await writeProject(v, getState().index) });
      return v.id;
    },

    updateDoc(fn, coalesce) {
      const s = getState();
      if (!s.current) return;
      const before = s.current.doc;
      const next = clone(before);
      fn(next);
      const now = Date.now();
      const merge = coalesce && s.coalesceKey === coalesce && now - s.coalesceAt < COALESCE_MS;
      const past = merge ? s.past : [...s.past, before].slice(-HISTORY_LIMIT);
      setState({
        current: touch({ ...s.current, doc: next }),
        past,
        future: [],
        coalesceKey: coalesce ?? null,
        coalesceAt: now,
      });
      scheduleSave();
    },

    setField(path, value) {
      getState().updateDoc((d) => setIn(d, path, value), `field:${path}`);
    },

    replaceDoc(doc, label) {
      const s = getState();
      if (!s.current) return;
      if (label) s.snapshot(label);
      getState().updateDoc((d) => {
        Object.assign(d, clone(doc));
      });
    },

    undo() {
      const s = getState();
      if (!s.current || s.past.length === 0) return;
      const prev = s.past[s.past.length - 1];
      setState({
        current: touch({ ...s.current, doc: prev }),
        past: s.past.slice(0, -1),
        future: [s.current.doc, ...s.future],
        coalesceKey: null,
      });
      scheduleSave();
    },

    redo() {
      const s = getState();
      if (!s.current || s.future.length === 0) return;
      const [next, ...rest] = s.future;
      setState({
        current: touch({ ...s.current, doc: next }),
        past: [...s.past, s.current.doc],
        future: rest,
        coalesceKey: null,
      });
      scheduleSave();
    },

    snapshot(label) {
      const s = getState();
      if (!s.current) return;
      const v = { id: uid('v'), label, createdAt: Date.now(), doc: clone(s.current.doc) };
      setState({ current: { ...s.current, versions: [v, ...s.current.versions].slice(0, 50) } });
      scheduleSave();
    },

    restoreVersion(versionId) {
      const s = getState();
      const v = s.current?.versions.find((x) => x.id === versionId);
      if (!v) return;
      s.snapshot('Перед восстановлением');
      getState().updateDoc((d) => Object.assign(d, clone(v.doc)));
    },

    deleteVersion(versionId) {
      const s = getState();
      if (!s.current) return;
      setState({ current: { ...s.current, versions: s.current.versions.filter((v) => v.id !== versionId) } });
      scheduleSave();
    },

    setSite(patch) {
      const s = getState();
      if (!s.current) return;
      setState({ current: touch({ ...s.current, site: { ...s.current.site, ...patch } }) });
      scheduleSave();
    },

    setVacancy(text, analysis) {
      const s = getState();
      if (!s.current) return;
      setState({ current: touch({ ...s.current, vacancy: { text, analysis } }) });
      scheduleSave();
    },

    setHighlight(v) {
      setState({ highlight: v });
    },

    setAiMode(m) {
      localStorage.setItem('folio:aiMode', m);
      setState({ aiMode: m });
    },

    async flush() {
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      const p = getState().current;
      if (!p) return;
      try {
        const index = await writeProject(p, getState().index);
        setState({ index, saveState: 'saved', savedAt: Date.now() });
      } catch {
        setState({ saveState: 'error' });
      }
    },
  };
});

export function useDoc(): ResumeDoc | null {
  return useStore((s) => s.current?.doc ?? null);
}
