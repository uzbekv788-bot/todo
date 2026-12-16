'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { useStore } from '@/lib/store';

/** Загружает проект из IndexedDB перед рендером редактора. */
export function ProjectGate({ id, children }: { id: string; children: ReactNode }) {
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading');
  const currentId = useStore((s) => s.current?.id);
  useEffect(() => {
    let alive = true;
    setState('loading');
    void useStore
      .getState()
      .loadIndex()
      .then(() => useStore.getState().openProject(id))
      .then((ok) => alive && setState(ok ? 'ok' : 'missing'));
    return () => {
      alive = false;
    };
  }, [id]);
  if (state === 'missing')
    return (
      <div className="dash">
        <h1 style={{ fontFamily: 'var(--display)' }}>Проект не найден</h1>
        <p className="muted">Проекты хранятся в браузере, в котором были созданы.</p>
        <Link className="btn primary" href="/">
          К проектам
        </Link>
      </div>
    );
  if (state === 'loading' || currentId !== id)
    return (
      <div className="dash muted" aria-busy="true">
        Загрузка проекта…
      </div>
    );
  return <>{children}</>;
}
