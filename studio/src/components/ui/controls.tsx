'use client';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function Btn({
  children,
  onClick,
  variant = 'ghost',
  icon,
  title,
  disabled,
  className,
  type = 'button',
  ...rest
}: {
  children?: ReactNode;
  onClick?: () => void;
  variant?: 'ghost' | 'line' | 'solid' | 'accent' | 'danger';
  icon?: IconName;
  title?: string;
  disabled?: boolean;
  className?: string;
  type?: 'button' | 'submit';
  [k: `data-${string}`]: string | undefined;
}) {
  return (
    <button
      type={type}
      title={title}
      aria-label={!children ? title : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded px-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        variant === 'ghost' && 'text-ink-2 hover:bg-paper-3',
        variant === 'line' && 'border border-line bg-paper-2 text-ink hover:border-line-2',
        variant === 'solid' && 'bg-ink text-paper-2 hover:bg-ink-2',
        variant === 'accent' && 'bg-accent text-white hover:bg-accent-2',
        variant === 'danger' && 'text-accent-2 hover:bg-accent-soft',
        !children && 'w-7 px-0',
        className,
      )}
      {...rest}
    >
      {icon ? <Icon name={icon} /> : null}
      {children}
    </button>
  );
}

export function Field({ label, children, hint, overridden, onReset }: { label: string; children: ReactNode; hint?: string; overridden?: boolean; onReset?: () => void }) {
  return (
    <div className="grid gap-1">
      <div className="flex h-4 items-center gap-1.5 text-xs font-semibold text-muted">
        {overridden ? <span className="h-1.5 w-1.5 rounded-full bg-accent" title="override" /> : null}
        <span className="truncate">{label}</span>
        {overridden && onReset ? (
          <button type="button" onClick={onReset} className="ml-auto text-2xs font-mono text-accent hover:underline" title="reset">
            ↺
          </button>
        ) : null}
      </div>
      {children}
      {hint ? <p className="text-2xs text-muted-2">{hint}</p> : null}
    </div>
  );
}

/** Slider + numeric input pair (28px row). */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = 'px',
  onChange,
  overridden,
  onReset,
  testId,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  overridden?: boolean;
  onReset?: () => void;
  testId?: string;
  format?: (v: number) => string;
}) {
  const id = useId();
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const pct = ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100;
  const commit = (raw: string) => {
    const n = Number(raw.replace(',', '.'));
    if (!Number.isNaN(n)) onChange(Math.min(max, Math.max(min, n)));
    else setDraft(String(value));
  };
  return (
    <div className="grid gap-1" data-testid={testId}>
      <div className="flex h-4 items-center gap-1.5 text-xs font-semibold text-muted">
        {overridden ? <span className="h-1.5 w-1.5 rounded-full bg-accent" title="override" /> : null}
        <label htmlFor={id} className="truncate">
          {label}
        </label>
        {overridden && onReset ? (
          <button type="button" onClick={onReset} className="ml-auto font-mono text-2xs text-accent hover:underline" title="reset">
            ↺
          </button>
        ) : null}
      </div>
      <div className="flex h-7 items-center gap-2">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="u-range flex-1"
          style={{ ['--pct' as string]: `${pct}%` }}
          data-testid={testId ? `${testId}-range` : undefined}
        />
        <div className="flex h-7 w-[74px] items-center rounded border border-line bg-paper-2 pr-1.5 focus-within:border-ink">
          <input
            value={format && draft === String(value) ? format(value) : draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit((e.target as HTMLInputElement).value);
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                const d = (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1);
                onChange(Math.min(max, Math.max(min, +(value + d).toFixed(3))));
              }
            }}
            className="w-full min-w-0 bg-transparent px-1.5 text-right font-mono text-xs text-ink outline-none"
            data-testid={testId ? `${testId}-input` : undefined}
            aria-label={label}
          />
          <span className="font-mono text-2xs text-muted-2">{unit}</span>
        </div>
      </div>
    </div>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  testId,
  size = 'md',
}: {
  value: T;
  options: { value: T; label?: string; icon?: IconName; title?: string }[];
  onChange: (v: T) => void;
  testId?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div className="flex h-7 rounded border border-line bg-paper-3/60 p-0.5" role="radiogroup" data-testid={testId}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          title={o.title ?? o.label}
          onClick={() => onChange(o.value)}
          data-value={String(o.value)}
          className={cx(
            'flex flex-1 items-center justify-center gap-1 rounded-[4px] px-1.5 font-semibold transition-colors',
            size === 'sm' ? 'text-2xs' : 'text-xs',
            o.value === value ? 'bg-paper-2 text-ink shadow-[0_0_0_1px_#C9C3B4]' : 'text-muted hover:text-ink',
          )}
        >
          {o.icon ? <Icon name={o.icon} size={14} /> : null}
          {o.label}
        </button>
      ))}
    </div>
  );
}

const SWATCHES = ['#FFFFFF', '#F4F1EA', '#1C1B19', '#14213D', '#1E3A6B', '#2E6FB8', '#1F8A8A', '#2F7D4F', '#C6F432', '#E8B04A', '#E2572B', '#B8322F'];

export function ColorField({ value, onChange, allowEmpty = true, emptyLabel = 'Авто', testId }: { value: string; onChange: (v: string) => void; allowEmpty?: boolean; emptyLabel?: string; testId?: string }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <div className="grid gap-1.5" data-testid={testId}>
      <div className="flex h-7 items-center gap-1.5">
        <label className="relative h-7 w-7 shrink-0 overflow-hidden rounded border border-line" style={{ background: value || 'repeating-conic-gradient(#DDD8CC 0 25%, #FBFAF6 0 50%) 0 0/8px 8px' }}>
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff'} onChange={(e) => onChange(e.target.value.toUpperCase())} className="absolute inset-0 cursor-pointer opacity-0" aria-label="color" />
        </label>
        <input
          value={draft}
          placeholder={emptyLabel}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => onChange(draft.trim())}
          onKeyDown={(e) => e.key === 'Enter' && onChange(draft.trim())}
          className="h-7 min-w-0 flex-1 rounded border border-line bg-paper-2 px-2 font-mono text-xs uppercase outline-none focus:border-ink"
        />
        {allowEmpty && value ? <Btn icon="close" title={emptyLabel} onClick={() => onChange('')} /> : null}
      </div>
      <div className="flex flex-wrap gap-1">
        {SWATCHES.map((c) => (
          <button key={c} type="button" title={c} onClick={() => onChange(c)} className={cx('h-4 w-4 rounded-[3px] border border-line', value === c && 'ring-2 ring-accent ring-offset-1')} style={{ background: c }} />
        ))}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint, testId }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; testId?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 py-1" data-testid={testId}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cx('relative mt-0.5 h-4 w-7 shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-line-2')}
      >
        <span className={cx('absolute top-0.5 h-3 w-3 rounded-full bg-white transition-transform', checked ? 'translate-x-3.5' : 'translate-x-0.5')} />
      </button>
      <span className="grid">
        <span className="text-sm font-semibold text-ink">{label}</span>
        {hint ? <span className="text-2xs text-muted">{hint}</span> : null}
      </span>
    </label>
  );
}

export function Accordion({ title, children, defaultOpen = false, badge, testId }: { title: string; children: ReactNode; defaultOpen?: boolean; badge?: ReactNode; testId?: string }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-line" data-testid={testId}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex h-9 w-full items-center gap-2 px-3 text-left text-xs font-bold uppercase tracking-[0.06em] text-ink-2 hover:bg-paper-3/50">
        <Icon name="chevron" size={12} className={cx('transition-transform', open && 'rotate-90')} />
        <span className="flex-1">{title}</span>
        {badge}
      </button>
      {open ? <div className="grid gap-3 px-3 pb-4 pt-1">{children}</div> : null}
    </section>
  );
}

export function TextInput({ value, onChange, placeholder, multiline, testId, mono, rows = 3, onBlurCommit }: { value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; testId?: string; mono?: boolean; rows?: number; onBlurCommit?: boolean }) {
  const cls = cx('w-full rounded border border-line bg-paper-2 px-2 text-sm text-ink outline-none placeholder:text-muted-2 focus:border-ink', mono && 'font-mono text-xs');
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  if (multiline)
    return <textarea value={onBlurCommit ? draft : value} rows={rows} placeholder={placeholder} data-testid={testId} onChange={(e) => (onBlurCommit ? setDraft(e.target.value) : onChange(e.target.value))} onBlur={() => onBlurCommit && draft !== value && onChange(draft)} className={cx(cls, 'resize-y py-1.5 leading-[18px]')} />;
  return <input value={onBlurCommit ? draft : value} placeholder={placeholder} data-testid={testId} onChange={(e) => (onBlurCommit ? setDraft(e.target.value) : onChange(e.target.value))} onBlur={() => onBlurCommit && draft !== value && onChange(draft)} className={cx(cls, 'h-7')} />;
}

export function SlideOver({ open, onClose, title, children, width = 520, footer, testId }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: number; footer?: ReactNode; testId?: string }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" data-testid={testId}>
      <div className="u-fade absolute inset-0 bg-ink/25" onClick={onClose} />
      <aside className="u-slide absolute bottom-0 right-0 top-0 flex max-w-full flex-col border-l border-line bg-paper-2 shadow-pop" style={{ width }} role="dialog" aria-modal="true">
        <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-4">
          <div className="min-w-0 flex-1 truncate text-sm font-bold">{title}</div>
          <Btn icon="close" title="Close" onClick={onClose} />
        </header>
        <div className="u-scroll min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer ? <footer className="flex shrink-0 items-center gap-2 border-t border-line px-4 py-2.5">{footer}</footer> : null}
      </aside>
    </div>
  );
}

export function Chip({ ok, children, title }: { ok: boolean; children: ReactNode; title?: string }) {
  return (
    <span title={title} className={cx('inline-flex h-[18px] items-center gap-0.5 rounded px-1 font-mono text-2xs font-semibold', ok ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn')}>
      {children}
      {ok ? '✓' : '!'}
    </span>
  );
}
