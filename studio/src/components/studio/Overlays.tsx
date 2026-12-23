'use client';
import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Btn, SlideOver, cx } from '@/components/ui/controls';
import { buildSiteZip, plannedFiles } from '@/lib/exporter';
import { projectMissing } from '@/lib/completeness';
import { customName } from '@/lib/customBlock';
import { useStudio, useT } from '@/lib/store';
import { slugify } from '@/lib/utils';
import { api } from '@/lib/api';

export function StatusLine() {
  const toast = useStudio((s) => s.toast);
  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role="status"
      data-testid="status-line"
      className={cx(
        'u-pop fixed bottom-3 left-14 z-[60] flex max-w-[560px] items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold shadow-pop',
        toast.kind === 'error' ? 'border-accent bg-accent text-white' : toast.kind === 'ok' ? 'border-ink bg-ink text-paper-2' : 'border-line bg-paper-2 text-ink',
      )}
    >
      <Icon name={toast.kind === 'error' ? 'warn' : toast.kind === 'ok' ? 'check' : 'sparkle'} size={14} />
      <span className="truncate">{toast.text}</span>
    </div>
  );
}

export function PromptDrawer() {
  const t = useT();
  const id = useStudio((s) => s.promptBlockId);
  const uiLang = useStudio((s) => s.uiLang);
  const customBlocks = useStudio((s) => s.customBlocks);
  const set = useStudio((s) => s.set);
  const [copied, setCopied] = useState(false);
  const cb = customBlocks.find((c) => c.id === id);
  const close = () => set({ promptBlockId: null });
  return (
    <SlideOver
      open={Boolean(cb)}
      onClose={close}
      testId="prompt-drawer"
      width={480}
      title={
        <span className="flex items-center gap-2">
          <Icon name="text" />
          {t('chrome.prompt')} · <span className="font-normal text-muted">{cb ? customName(cb, uiLang) : ''}</span>
        </span>
      }
      footer={
        cb ? (
          <>
            {cb.preset ? null : (
            <Btn
              variant="danger"
              icon="trash"
              data-testid="delete-custom"
              onClick={async () => {
                if (!window.confirm(t('common.confirmDelete'))) return;
                await api.deleteCustom(cb.id);
                set({ customBlocks: customBlocks.filter((c) => c.id !== cb.id), promptBlockId: null });
              }}
            >
              {t('chrome.delete')}
            </Btn>
            )}
            <span className="flex-1" />
            <Btn
              variant="line"
              icon={copied ? 'check' : 'copy'}
              onClick={() => {
                navigator.clipboard?.writeText(cb.designPrompt).catch(() => undefined);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              {copied ? t('chrome.copied') : t('chrome.copy')}
            </Btn>
          </>
        ) : null
      }
    >
      {cb ? (
        <div className="grid gap-4 p-4">
          <dl className="grid grid-cols-[96px_1fr] gap-x-3 gap-y-1.5 text-sm">
            <dt className="text-muted">{t('chrome.source')}</dt>
            <dd className="truncate font-mono text-xs">
              {cb.sourceUrl ? (
                <a href={cb.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-line-2 underline-offset-2 hover:text-accent">
                  {cb.sourceUrl}
                </a>
              ) : (
                '—'
              )}
            </dd>
            <dt className="text-muted">category</dt>
            <dd className="font-mono text-xs uppercase">{cb.category}</dd>
            <dt className="text-muted">{t('chrome.fields')}</dt>
            <dd className="flex flex-wrap gap-1">
              {Object.keys(cb.fields.ru).map((k) => (
                <span key={k} className={cx('rounded px-1 font-mono text-2xs', cb.fields.uz[k] ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn')}>
                  {k}
                </span>
              ))}
            </dd>
          </dl>
          {cb.translationError ? <p className="rounded border border-warn/30 bg-warn-soft px-2.5 py-1.5 text-2xs text-warn">{t('chrome.untranslated')}: {cb.translationError}</p> : null}
          {cb.previewImage ? <img src={cb.previewImage} alt="" className="w-full rounded-lg border border-line" /> : null}
          <pre className="whitespace-pre-wrap rounded-lg border border-line bg-paper p-3 font-mono text-xs leading-5 text-ink-2" data-testid="design-prompt">
            {cb.designPrompt || t('chrome.noPrompt')}
          </pre>
        </div>
      ) : null}
    </SlideOver>
  );
}

export function ExportModal() {
  const t = useT();
  const open = useStudio((s) => s.exportOpen);
  const project = useStudio((s) => s.project);
  const customBlocks = useStudio((s) => s.customBlocks);
  const { set, notify } = useStudio.getState();
  const [busy, setBusy] = useState(false);
  const [built, setBuilt] = useState<string[] | null>(null);
  const customs = useMemo(() => Object.fromEntries(customBlocks.map((c) => [c.id, c])), [customBlocks]);
  if (!open || !project) return null;
  const uz = projectMissing(project, 'uz');
  const ru = projectMissing(project, 'ru');
  const files = built ?? plannedFiles(project, customs);
  const download = async () => {
    setBusy(true);
    try {
      const { blob, files: out } = await buildSiteZip(project, customBlocks);
      setBuilt(out);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${slugify(project.name)}-site.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      notify(t('export.done'), 'ok');
    } catch (e) {
      notify((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };
  const groups = [
    ['HTML', files.filter((f) => f.endsWith('.html'))],
    ['CSS / JS', files.filter((f) => f === 'styles.css' || f === 'app.js')],
    ['assets/', files.filter((f) => f.startsWith('assets/'))],
  ] as const;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6" data-testid="export-modal">
      <CloseOnEscape onClose={() => set({ exportOpen: false })} />
      <div className="u-fade absolute inset-0 bg-ink/30" onClick={() => set({ exportOpen: false })} />
      <div className="u-pop relative flex max-h-[86vh] w-[640px] flex-col overflow-hidden rounded-lg border border-line bg-paper-2 shadow-pop" role="dialog" aria-modal="true">
        <header className="flex h-11 items-center gap-2 border-b border-line px-4">
          <Icon name="download" />
          <h2 className="flex-1 text-sm font-bold">{t('export.title')}</h2>
          <Btn icon="close" title={t('common.close')} onClick={() => set({ exportOpen: false })} />
        </header>
        <div className="u-scroll grid min-h-0 gap-4 overflow-y-auto p-4">
          <section>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.06em] text-ink-2">{t('export.check')}</h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['RU', ru.total, t('export.missingRu')],
                ['UZ', uz.total, t('export.missing')],
              ].map(([l, n, label]) => (
                <div key={l as string} className={cx('rounded-lg border p-3', n ? 'border-warn/40 bg-warn-soft/50' : 'border-ok/30 bg-ok-soft/50')} data-testid={`loc-${(l as string).toLowerCase()}`}>
                  <div className="flex items-center gap-2 font-mono text-sm font-semibold">
                    {l} {n ? <span className="text-warn">! {n as number}</span> : <span className="text-ok">✓</span>}
                  </div>
                  <div className="mt-0.5 text-2xs text-muted">{n ? `${label}: ${n}` : t('export.ready')}</div>
                </div>
              ))}
            </div>
          </section>
          <section>
            <h3 className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.06em] text-ink-2">
              {t('export.files')} <span className="font-mono font-normal text-muted">{files.length}</span>
            </h3>
            <div className="grid gap-2 rounded-lg border border-line bg-paper p-3 font-mono text-xs" data-testid="export-files">
              {groups.map(([label, list]) => (
                <div key={label}>
                  <div className="mb-0.5 text-2xs text-muted">
                    {label} · {list.length}
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                    {list.slice(0, label === 'assets/' ? 14 : 60).map((f) => (
                      <span key={f}>{f}</span>
                    ))}
                    {label === 'assets/' && list.length > 14 ? <span className="text-muted">+{list.length - 14}</span> : null}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-2xs text-muted">{t('export.note')}</p>
          </section>
        </div>
        <footer className="flex items-center gap-2 border-t border-line px-4 py-2.5">
          <span className="flex-1 font-mono text-2xs text-muted">{slugify(project.name)}-site.zip</span>
          <Btn variant="line" onClick={() => set({ exportOpen: false })}>
            {t('export.cancel')}
          </Btn>
          <Btn variant="accent" icon="download" disabled={busy} onClick={download} data-testid="download-zip">
            {busy ? t('export.building') : t('export.download')}
          </Btn>
        </footer>
      </div>
    </div>
  );
}

function CloseOnEscape({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return null;
}
