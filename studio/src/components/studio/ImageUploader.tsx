'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Btn, Segmented, cx } from '@/components/ui/controls';
import { BUILTIN_IMAGES, api } from '@/lib/api';
import { useStudio, useT } from '@/lib/store';
import type { MediaFile } from '@/lib/types';

let mediaCache: MediaFile[] | null = null;
const listeners = new Set<(f: MediaFile[]) => void>();

function publish(files: MediaFile[]) {
  mediaCache = files;
  listeners.forEach((l) => l(files));
}

function useMedia() {
  const [files, setFiles] = useState<MediaFile[]>(mediaCache ?? []);
  useEffect(() => {
    listeners.add(setFiles);
    if (!mediaCache) api.media().then(publish).catch(() => undefined);
    return () => {
      listeners.delete(setFiles);
    };
  }, []);
  const refresh = useCallback(() => api.media().then(publish), []);
  return { files, refresh };
}

function kb(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

function DropZone({ onUploaded, testId }: { onUploaded: (url: string) => void; testId?: string }) {
  const t = useT();
  const notify = useStudio((s) => s.notify);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const { refresh } = useMedia();

  const upload = async (file?: File | null) => {
    if (!file) return;
    setBusy(true);
    try {
      const res = await api.upload(file);
      await refresh();
      onUploaded(res.url);
      notify(`${t('up.done')}: ${kb(res.originalSize)} → ${kb(res.size)}`, 'ok');
    } catch (e) {
      notify((e as Error).message, 'error');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.types).includes('Files')) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        upload(e.dataTransfer.files?.[0]);
      }}
      className={cx(
        'flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed px-3 py-4 text-center transition-colors',
        over ? 'border-accent bg-accent-soft' : 'border-line-2 bg-paper hover:border-ink',
      )}
      data-testid={testId}
    >
      <Icon name={busy ? 'sparkle' : 'upload'} size={18} className={cx('text-muted', busy && 'animate-spin')} />
      <span className="text-sm font-semibold">{busy ? t('up.uploading') : t('up.drop')}</span>
      <span className="font-mono text-2xs text-muted">{t('up.limits')}</span>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} data-testid={testId ? `${testId}-input` : undefined} />
    </div>
  );
}

function Grid({ urls, selected, onPick, onDelete }: { urls: { url: string; name: string; meta?: string }[]; selected?: string; onPick?: (u: string) => void; onDelete?: (name: string) => void }) {
  const t = useT();
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {urls.map((u) => (
        <div key={u.url} className="group relative">
          <button
            type="button"
            onClick={() => onPick?.(u.url)}
            className={cx('block aspect-square w-full overflow-hidden rounded border bg-paper-3', selected === u.url ? 'border-accent ring-2 ring-accent/30' : 'border-line hover:border-ink')}
            title={u.name}
            data-testid="media-thumb"
            data-url={u.url}
          >
            <img src={u.url} alt={u.name} className="h-full w-full object-cover" loading="lazy" />
          </button>
          {u.meta ? <span className="pointer-events-none absolute bottom-0.5 left-0.5 rounded bg-ink/70 px-1 font-mono text-[9px] text-white">{u.meta}</span> : null}
          {onDelete ? (
            <button
              type="button"
              onClick={() => window.confirm(t('common.confirmDelete')) && onDelete(u.name)}
              className="absolute right-0.5 top-0.5 hidden h-5 w-5 items-center justify-center rounded bg-ink/80 text-white group-hover:flex"
              title={t('up.delete')}
              data-testid="media-delete"
            >
              <Icon name="trash" size={12} />
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/** Drag-and-drop photo picker: upload (auto WebP), media library, built-in graphics, direct URL. */
export function ImageUploader({ value, onChange, testId = 'uploader' }: { value: string; onChange: (url: string) => void; testId?: string }) {
  const t = useT();
  const [tab, setTab] = useState<'uploaded' | 'builtin'>('uploaded');
  const [url, setUrl] = useState('');
  const { files, refresh } = useMedia();
  return (
    <div className="grid gap-2" data-testid={testId}>
      {value ? (
        <div className="relative overflow-hidden rounded-lg border border-line bg-paper-3">
          <img src={value} alt="" className="h-28 w-full object-cover" data-testid={`${testId}-current`} />
          <div className="absolute bottom-1 left-1 max-w-[80%] truncate rounded bg-ink/75 px-1.5 font-mono text-[10px] text-white">{value.split('/').pop()}</div>
          <button type="button" onClick={() => onChange('')} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded bg-ink/80 text-white" title={t('up.remove')}>
            <Icon name="close" size={13} />
          </button>
        </div>
      ) : null}
      <DropZone onUploaded={onChange} testId={`${testId}-drop`} />
      <Segmented
        size="sm"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'uploaded', label: `${t('up.uploaded')} · ${files.length}` },
          { value: 'builtin', label: t('up.builtin') },
        ]}
      />
      <div className="max-h-56 overflow-y-auto u-scroll pr-0.5">
        {tab === 'uploaded' ? (
          files.length ? (
            <Grid
              urls={files.map((f) => ({ url: f.url, name: f.name, meta: kb(f.size) }))}
              selected={value}
              onPick={onChange}
              onDelete={async (name) => {
                await api.deleteMedia(name);
                await refresh();
              }}
            />
          ) : (
            <p className="py-3 text-center text-2xs text-muted">{t('up.empty')}</p>
          )
        ) : (
          <Grid urls={BUILTIN_IMAGES.map((u) => ({ url: u, name: u.split('/').pop()! }))} selected={value} onPick={onChange} />
        )}
      </div>
      <div className="flex gap-1.5">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={`${t('up.url')} https://…`}
          className="h-7 min-w-0 flex-1 rounded border border-line bg-paper-2 px-2 font-mono text-xs outline-none focus:border-ink"
          data-testid={`${testId}-url`}
        />
        <Btn
          variant="line"
          disabled={!/^(https?:\/\/|\/)/.test(url)}
          onClick={() => {
            onChange(url.trim());
            setUrl('');
          }}
        >
          {t('up.apply')}
        </Btn>
      </div>
    </div>
  );
}

/** Media library browser for the left panel (upload + delete). */
export function ImageLibrary() {
  const { files, refresh } = useMedia();
  return (
    <div className="grid gap-3">
      <DropZone onUploaded={() => undefined} testId="library-drop" />
      <Grid
        urls={files.map((f) => ({ url: f.url, name: f.name, meta: kb(f.size) }))}
        onDelete={async (name) => {
          await api.deleteMedia(name);
          await refresh();
        }}
      />
      <Grid urls={BUILTIN_IMAGES.map((u) => ({ url: u, name: u.split('/').pop()! }))} />
    </div>
  );
}
