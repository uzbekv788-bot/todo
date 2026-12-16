'use client';

import { useEffect, useState } from 'react';

type T = { id: number; text: string; err?: boolean };
let push: ((t: T) => void) | null = null;
let n = 0;

export function toast(text: string, err = false) {
  push?.({ id: ++n, text, err });
}

export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    push = (t) => {
      setItems((x) => [...x, t]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== t.id)), t.err ? 6000 : 3200);
    };
    return () => {
      push = null;
    };
  }, []);
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast${t.err ? ' err' : ''}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}
