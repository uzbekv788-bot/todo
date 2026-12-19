'use client';
import Link from 'next/link';
import { Icon } from '@/components/ui/Icon';
import { Btn, Segmented, cx } from '@/components/ui/controls';
import { api } from '@/lib/api';
import { pageMissing } from '@/lib/completeness';
import { translate } from '@/lib/i18n';
import { useStudio, useT } from '@/lib/store';
import type { Breakpoint, Lang } from '@/lib/types';

export function Logo() {
  return (
    <div className="flex items-center gap-2 pr-1">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="1" y="1" width="22" height="22" rx="5" fill="#1C1B19" />
        <path d="M7 6v7a5 5 0 0010 0V6" stroke="#E2572B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M5 19h14" stroke="#F4F1EA" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span className="text-sm font-extrabold tracking-tight">Usta</span>
    </div>
  );
}

export function UiLangSwitch() {
  const uiLang = useStudio((s) => s.uiLang);
  const set = useStudio((s) => s.set);
  return (
    <div className="flex items-center gap-1" title={translate(uiLang, 'top.uiLang')}>
      <Icon name="text" size={13} className="text-muted" />
      <Segmented<Lang>
        size="sm"
        value={uiLang}
        testId="ui-lang"
        onChange={(v) => {
          set({ uiLang: v });
          try {
            localStorage.setItem('usta-ui-lang', v);
          } catch {}
        }}
        options={[
          { value: 'ru', label: 'RU' },
          { value: 'uz', label: 'UZ' },
        ]}
      />
    </div>
  );
}

export async function translatePage() {
  const s = useStudio.getState();
  const page = s.page();
  if (!page) return;
  const to: Lang = s.lang === 'ru' ? 'uz' : s.lang;
  const from: Lang = to === 'uz' ? 'ru' : 'uz';
  s.set({ aiBusy: true });
  s.notify(translate(s.uiLang, 'ai.working'));
  try {
    const payload = { title: page.title[from], blocks: Object.fromEntries(page.blocks.map((b) => [b.id, b.content[from]])) };
    const { result } = await api.translate(payload, from, to);
    s.commit((d) => {
      const pg = d.pages.find((p) => p.id === page.id);
      if (!pg) return;
      pg.title[to] = result.title || pg.title[to];
      for (const b of pg.blocks) {
        const tr = (result.blocks as Record<string, Record<string, unknown>>)[b.id];
        if (tr) b.content[to] = { ...(b.content[to] ?? {}), ...tr };
      }
    });
    s.notify(translate(s.uiLang, 'ai.done'), 'ok');
  } catch (e) {
    const msg = (e as Error).message;
    s.notify(/not configured|not set/i.test(msg) ? translate(s.uiLang, 'ai.noKeys') : `${translate(s.uiLang, 'ai.fail')}: ${msg}`, 'error');
  } finally {
    s.set({ aiBusy: false });
  }
}

export function TopBar() {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const pageId = useStudio((s) => s.pageId);
  const bp = useStudio((s) => s.bp);
  const lang = useStudio((s) => s.lang);
  const canUndo = useStudio((s) => s.past.length > 0);
  const canRedo = useStudio((s) => s.future.length > 0);
  const saveState = useStudio((s) => s.saveState);
  const aiBusy = useStudio((s) => s.aiBusy);
  const { set, undo, redo } = useStudio.getState();
  const page = project.pages.find((p) => p.id === pageId);
  const missing = page ? pageMissing(page, 'uz') : 0;

  return (
    <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-paper-2 px-2.5" data-testid="topbar">
      <Logo />
      <span className="h-5 w-px bg-line" />
      <span className="max-w-[140px] truncate text-sm font-semibold" title={project.name}>
        {project.name}
      </span>
      <span className="text-muted-2">/</span>
      <select
        value={pageId}
        onChange={(e) => set({ pageId: e.target.value, selectedId: null })}
        className="h-7 max-w-[160px] rounded border border-line bg-paper-2 px-1.5 text-sm font-semibold outline-none focus:border-ink"
        aria-label={t('top.page')}
        data-testid="page-select"
      >
        {project.pages.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title[lang] || p.title.ru} · {p.slug}
          </option>
        ))}
      </select>
      <span className={cx('ml-1 font-mono text-2xs', saveState === 'error' ? 'text-accent' : 'text-muted')} data-testid="save-state">
        {saveState === 'saving' || saveState === 'dirty' ? t('top.saving') : saveState === 'error' ? '⚠ save' : t('top.saved')}
      </span>

      <div className="mx-auto flex items-center gap-2">
        <div className="w-[300px]">
          <Segmented<Breakpoint>
            value={bp}
            onChange={(v) => set({ bp: v })}
            testId="bp-switch"
            options={[
              { value: 'desktop', icon: 'desktop', label: '1280', title: t('top.desktop') },
              { value: 'tablet', icon: 'tablet', label: '768', title: t('top.tablet') },
              { value: 'mobile', icon: 'mobile', label: '390', title: t('top.mobile') },
            ]}
          />
        </div>
        <div className="flex">
          <Btn icon="undo" title={t('top.undo')} disabled={!canUndo} onClick={undo} data-testid="undo" />
          <Btn icon="redo" title={t('top.redo')} disabled={!canRedo} onClick={redo} data-testid="redo" />
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <div className="flex items-center gap-1" title={t('top.contentLang')}>
          <div className="w-[104px]">
            <Segmented<Lang>
              value={lang}
              onChange={(v) => set({ lang: v })}
              testId="content-lang-switch"
              options={[
                { value: 'ru', label: 'RU' },
                { value: 'uz', label: missing ? `UZ ${missing}` : 'UZ ✓' },
              ]}
            />
          </div>
        </div>
        <Btn variant="line" icon="sparkle" disabled={aiBusy} onClick={translatePage} title={t('top.translatePage')} data-testid="translate-page">
          <span className="hidden xl:inline">RU ↔ UZ</span>
        </Btn>
        <span className="h-5 w-px bg-line" />
        <Link href="/cms" className="inline-flex h-7 items-center gap-1.5 rounded px-2 text-sm font-semibold text-ink-2 hover:bg-paper-3" data-testid="nav-cms">
          <Icon name="cms" />
          {t('top.cms')}
        </Link>
        <Btn variant="solid" icon="download" onClick={() => set({ exportOpen: true })} data-testid="open-export">
          {t('top.export')}
        </Btn>
        <UiLangSwitch />
      </div>
    </header>
  );
}
