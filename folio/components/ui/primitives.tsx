'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

export function Modal({
  title,
  onClose,
  children,
  footer,
  size,
  testId,
}: {
  title: ReactNode;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'wide' | 'narrow';
  testId?: string;
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size ?? ''}`} role="dialog" aria-modal="true" data-testid={testId}>
        <div className="modal-h">
          <h2>{title}</h2>
          <button className="btn ghost icon sm" onClick={onClose} aria-label="Закрыть">
            ✕
          </button>
        </div>
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </div>
    </div>
  );
}

export function Menu({
  label,
  children,
  className = 'btn',
  testId,
}: {
  label: ReactNode;
  children: (close: () => void) => ReactNode;
  className?: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);
  return (
    <div className="menu-wrap" ref={ref}>
      <button className={className} onClick={() => setOpen((v) => !v)} aria-expanded={open} data-testid={testId}>
        {label}
      </button>
      {open && (
        <div className="menu" role="menu">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function Seg<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const GripIcon = () => (
  <svg width="10" height="14" viewBox="0 0 10 14" aria-hidden="true">
    {[2, 7, 12].map((y) => (
      <g key={y}>
        <circle cx="3" cy={y} r="1.2" fill="currentColor" />
        <circle cx="7" cy={y} r="1.2" fill="currentColor" />
      </g>
    ))}
  </svg>
);

export function timeAgo(ts: number): string {
  const d = (Date.now() - ts) / 1000;
  if (d < 60) return 'только что';
  if (d < 3600) return `${Math.floor(d / 60)} мин назад`;
  if (d < 86400) return `${Math.floor(d / 3600)} ч назад`;
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

export function MiniSheet({ template, accent }: { template: string; accent: string }) {
  const style = { '--a': accent } as React.CSSProperties;
  if (template === 'corporate')
    return (
      <div className={`mini ${template}`} style={style}>
        <div className="band" />
        <div className="two">
          <div style={{ display: 'grid', gap: 5, alignContent: 'start' }}>
            <i className="s" />
            <i className="w" />
            <i />
            <i className="w" />
            <i className="s" />
            <i />
          </div>
          <div className="col-b" />
        </div>
      </div>
    );
  if (template === 'creative')
    return (
      <div className={`mini ${template}`} style={{ ...style, padding: 0 }}>
        <div className="two l" style={{ height: '100%' }}>
          <div className="col-a" />
          <div style={{ display: 'grid', gap: 5, alignContent: 'start', padding: '9px 9px 0 0' }}>
            <i className="h" />
            <i className="s" />
            <i className="w" />
            <i />
            <i className="w" />
          </div>
        </div>
      </div>
    );
  if (template === 'tech')
    return (
      <div className={`mini ${template}`} style={style}>
        <i className="s" style={{ width: '25%' }} />
        <i className="h" style={{ width: '45%' }} />
        <div className="two">
          <div style={{ display: 'grid', gap: 5, alignContent: 'start' }}>
            <i className="s" />
            <i className="w" />
            <i />
            <i className="w" />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignContent: 'start', borderLeft: '1px solid #e2ddd2', paddingLeft: 5 }}>
            {[1, 2, 3, 4, 5].map((k) => (
              <i key={k} style={{ width: 14, height: 6, border: `1px solid ${accent}`, background: 'transparent' }} />
            ))}
          </div>
        </div>
      </div>
    );
  if (template === 'minimal')
    return (
      <div className={`mini ${template}`} style={style}>
        <i className="h" style={{ height: 10, width: '60%', background: '#bbb' }} />
        <i className="s" style={{ width: '30%' }} />
        {[0, 1, 2].map((k) => (
          <div key={k} style={{ display: 'grid', gridTemplateColumns: '25% 1fr', gap: 6, marginTop: 4 }}>
            <i className="s" style={{ width: '80%' }} />
            <div style={{ display: 'grid', gap: 4 }}>
              <i className="w" />
              <i />
            </div>
          </div>
        ))}
      </div>
    );
  return (
    <div className={`mini classic`} style={style}>
      <i className="h" />
      <i className="s" />
      <i style={{ width: '100%', height: 1.5, background: accent }} />
      <i className="s" style={{ justifySelf: 'start' }} />
      <i className="w" style={{ justifySelf: 'start' }} />
      <i style={{ justifySelf: 'stretch' }} />
      <i className="s" style={{ justifySelf: 'start' }} />
      <i className="w" style={{ justifySelf: 'start' }} />
    </div>
  );
}
