'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { downloadBlob, fetchPdf, fileBase, printInBrowser } from '@/lib/client';
import { buildDocx } from '@/lib/export/docx';
import { useStore } from '@/lib/store';
import { AiModeMenu } from '../AiStatus';
import { ImportDialog } from '../ImportDialog';
import { Menu } from '../ui/primitives';
import { toast } from '../ui/Toast';
import { AiPanel, VersionsPanel } from './AiPanel';
import { DesignPanel } from './DesignPanel';
import { StepForm, type StepId } from './Form';
import { Preview } from './Preview';
import { ReviewDialog } from './Review';
import { VacancyPanel } from './VacancyPanel';

type Tab = 'design' | 'ai' | 'vacancy' | 'versions';
const TABS: { id: Tab; label: string }[] = [
  { id: 'design', label: 'Дизайн' },
  { id: 'vacancy', label: 'Вакансия' },
  { id: 'ai', label: 'AI' },
  { id: 'versions', label: 'Версии' },
];

function SaveState() {
  const st = useStore((s) => s.saveState);
  const at = useStore((s) => s.savedAt);
  const label =
    st === 'saving' ? 'Сохраняем…' : st === 'error' ? 'Ошибка сохранения' : at ? `Сохранено · ${new Date(at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : '';
  return (
    <span className="save-state hide-sm" data-state={st} data-testid="save-state">
      <span className="dot" />
      {label}
    </span>
  );
}

export function Editor() {
  const params = useSearchParams();
  const current = useStore((s) => s.current)!;
  const { undo, redo, renameProject, replaceDoc } = useStore();
  const canUndo = useStore((s) => s.past.length > 0);
  const canRedo = useStore((s) => s.future.length > 0);
  const [step, setStep] = useState<StepId>('personal');
  const [tab, setTab] = useState<Tab>((params.get('tab') as Tab) || 'design');
  const [rightOpen, setRightOpen] = useState(true);
  const [mobile, setMobile] = useState<'form' | 'sheet' | 'tools'>('form');
  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      if (k === 'z' || k === 'y' || k === 'я' || k === 'н') {
        e.preventDefault();
        const el = document.activeElement as HTMLElement | null;
        if (el?.isContentEditable) el.blur();
        if ((k === 'z' || k === 'я') && !e.shiftKey) useStore.getState().undo();
        else useStore.getState().redo();
      }
      if (k === 's' || k === 'ы') {
        e.preventDefault();
        void useStore.getState().flush().then(() => toast('Сохранено'));
      }
    };
    const flush = () => void useStore.getState().flush();
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', flush);
    };
  }, []);

  async function exportAs(kind: 'pdf' | 'docx' | 'print') {
    const doc = useStore.getState().current!.doc;
    setExporting(kind);
    try {
      if (kind === 'pdf') {
        downloadBlob(await fetchPdf(doc), `${fileBase(doc)}.pdf`);
        toast('PDF готов');
      } else if (kind === 'docx') {
        downloadBlob(await buildDocx(doc), `${fileBase(doc)}.docx`);
        toast('DOCX готов');
      } else printInBrowser(doc);
    } catch (e) {
      if (kind === 'pdf') {
        // запасной путь: тот же лист печатается браузером в PDF (тоже векторный)
        toast('Серверный PDF недоступен — открываем печать: выберите «Сохранить как PDF»', true);
        printInBrowser(doc);
      } else toast(`Экспорт: ${(e as Error).message}`, true);
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="ed">
      <header className="topbar">
        <Link href="/" className="brand" aria-label="К проектам">
          Folio<i>.</i>
        </Link>
        <div className="divider-v hide-sm" />
        <input
          className="title-input"
          key={current.id}
          defaultValue={current.name}
          aria-label="Название проекта"
          data-testid="project-title"
          onBlur={(e) => e.currentTarget.value.trim() && e.currentTarget.value !== current.name && renameProject(current.id, e.currentTarget.value.trim())}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <SaveState />
        <span className="spacer" />
        <button className="btn sm icon" onClick={undo} disabled={!canUndo} aria-label="Отменить (Ctrl+Z)" title="Отменить · Ctrl+Z" data-testid="undo">
          ↶
        </button>
        <button className="btn sm icon" onClick={redo} disabled={!canRedo} aria-label="Повторить (Ctrl+Shift+Z)" title="Повторить · Ctrl+Shift+Z" data-testid="redo">
          ↷
        </button>
        <span className="hide-sm">
          <AiModeMenu />
        </span>
        <button className="btn sm hide-sm" onClick={() => setImportOpen(true)}>
          Импорт
        </button>
        <Link className="btn sm hide-sm" href={`/site/${current.id}`} data-testid="open-site">
          Сайт-портфолио
        </Link>
        <Menu label={exporting ? 'Готовим…' : 'Скачать ▾'} className="btn sm primary" testId="export-menu">
          {(close) => (
            <>
              <button onClick={() => (close(), exportAs('pdf'))} data-testid="export-pdf">
                PDF · векторный <span className="hint">.pdf</span>
              </button>
              <button onClick={() => (close(), exportAs('docx'))} data-testid="export-docx">
                Word · редактируемый <span className="hint">.docx</span>
              </button>
              <div className="sep" />
              <button onClick={() => (close(), exportAs('print'))}>Печать из браузера</button>
            </>
          )}
        </Menu>
        <button className="btn sm icon hide-sm" aria-label="Панель инструментов" aria-pressed={rightOpen} onClick={() => setRightOpen((v) => !v)} title="Панель инструментов">
          ◧
        </button>
      </header>

      <div className={`ed-body${rightOpen ? '' : ' no-right'}`} data-mobile={mobile}>
        <aside className="pane left" aria-label="Форма">
          <StepForm step={step} onStep={setStep} />
        </aside>
        <Preview />
        {(rightOpen || mobile === 'tools') && (
          <aside className="pane right" aria-label="Инструменты">
            <div className="tabs" role="tablist">
              {TABS.map((t) => (
                <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} data-testid={`tab-${t.id}`}>
                  {t.label}
                </button>
              ))}
            </div>
            {tab === 'design' && <DesignPanel />}
            {tab === 'ai' && <AiPanel />}
            {tab === 'vacancy' && <VacancyPanel />}
            {tab === 'versions' && <VersionsPanel />}
          </aside>
        )}
      </div>

      <nav className="mobile-tabs" role="tablist" aria-label="Режим">
        {(
          [
            ['form', 'Форма'],
            ['sheet', 'Лист A4'],
            ['tools', 'Инструменты'],
          ] as const
        ).map(([id, l]) => (
          <button key={id} role="tab" aria-selected={mobile === id} onClick={() => setMobile(id)} data-testid={`m-${id}`}>
            {l}
          </button>
        ))}
      </nav>

      <ReviewDialog />
      {importOpen && (
        <ImportDialog
          applyLabel="Заменить данные"
          onClose={() => setImportOpen(false)}
          onApply={(data) => {
            replaceDoc({ ...current.doc, data }, 'Перед импортом');
            setImportOpen(false);
            toast('Данные импортированы. Предыдущая версия сохранена в «Версиях».');
          }}
        />
      )}
    </div>
  );
}
