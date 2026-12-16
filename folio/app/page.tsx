'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { AiModeMenu } from '@/components/AiStatus';
import { ImportDialog } from '@/components/ImportDialog';
import { toast } from '@/components/ui/Toast';
import { MiniSheet, Modal, timeAgo } from '@/components/ui/primitives';
import { emptyDoc, sampleDoc } from '@/lib/defaults';
import { useStore } from '@/lib/store';
import { TEMPLATES } from '@/lib/templates';
import type { ProjectMeta } from '@/lib/types';

const ACCENT: Record<string, string> = { classic: '#2B2B2B', minimal: '#555', corporate: '#2E4A8B', creative: '#C2412B', tech: '#137C80' };

export default function Dashboard() {
  const router = useRouter();
  const { index, indexLoaded, loadIndex, createProject, renameProject, duplicateProject, deleteProject, createVariant } = useStore();
  const [importOpen, setImportOpen] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<ProjectMeta | null>(null);
  const [variantFor, setVariantFor] = useState<ProjectMeta | null>(null);
  const [variantLabel, setVariantLabel] = useState('');

  useEffect(() => {
    void loadIndex();
  }, [loadIndex]);

  const ordered = useMemo(() => {
    const roots = index.filter((m) => !m.parentId || !index.some((x) => x.id === m.parentId));
    const out: ProjectMeta[] = [];
    roots.sort((a, b) => b.updatedAt - a.updatedAt).forEach((r) => {
      out.push(r);
      index.filter((x) => x.parentId === r.id).sort((a, b) => b.updatedAt - a.updatedAt).forEach((v) => out.push(v));
    });
    return out;
  }, [index]);

  async function create(kind: 'empty' | 'sample') {
    const doc = kind === 'sample' ? sampleDoc() : emptyDoc();
    const id = await createProject(kind === 'sample' ? 'Пример — Frontend' : 'Новое резюме', doc);
    router.push(`/editor/${id}`);
  }

  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand">
          Folio<i>.</i> <small className="hide-sm">РЕЗЮМЕ · ПОРТФОЛИО</small>
        </Link>
        <span className="spacer" />
        <AiModeMenu />
      </header>
      <main className="dash">
        <section className="dash-hero">
          <div>
            <div className="eyebrow">Конструктор резюме A4 · AI · портфолио</div>
            <h1>
              Резюме, которое подстраивается под вакансию — <em>и не выдумывает</em>.
            </h1>
          </div>
          <div>
            <p>
              Заполните данные один раз: получите лист A4 в пяти шаблонах, анализ совпадения с вакансией, адаптацию со сравнением «до/после»
              и сайт-портфолио по ссылке.
            </p>
            <div className="dash-actions">
              <button className="btn primary" onClick={() => create('empty')} data-testid="new-empty">
                Новое резюме
              </button>
              <button className="btn" onClick={() => create('sample')} data-testid="new-sample">
                Начать с примера
              </button>
              <button className="btn" onClick={() => setImportOpen(true)} data-testid="new-import">
                Импорт PDF / DOCX
              </button>
            </div>
          </div>
        </section>
        <div className="feature-strip">
          <div>
            <b>01 · Лист A4</b>Живой предпросмотр, правка прямо на листе, авто-разбивка на страницы.
          </div>
          <div>
            <b>02 · Вакансия</b>Процент совпадения, недостающие навыки и подсветка на листе.
          </div>
          <div>
            <b>03 · AI без выдумок</b>Gemini и Groq с fallback. Каждая правка — через «до/после».
          </div>
          <div>
            <b>04 · Экспорт</b>Векторный PDF, редактируемый DOCX, сайт по ссылке и ZIP.
          </div>
        </div>

        <div className="dash-head">
          <h2>Проекты</h2>
          <span className="muted mono" style={{ fontSize: 12 }}>
            {index.length} · хранятся в этом браузере
          </span>
        </div>

        {indexLoaded && index.length === 0 && (
          <div className="empty" style={{ padding: 40 }}>
            Пока пусто. Создайте резюме с нуля, из примера или импортируйте готовое.
          </div>
        )}

        <div className="proj-grid" data-testid="projects">
          {ordered.map((m) => (
            <article key={m.id} className={`proj${m.parentId ? ' variant' : ''}`} data-testid="project-card" data-id={m.id}>
              <Link className="proj-thumb" href={`/editor/${m.id}`} aria-label={`Открыть ${m.name}`}>
                <MiniSheet template={m.template} accent={ACCENT[m.template]} />
              </Link>
              <div className="proj-body">
                {renaming === m.id ? (
                  <input
                    className="input rename-input"
                    autoFocus
                    defaultValue={m.name}
                    data-testid="rename-input"
                    onBlur={async (e) => {
                      const v = e.currentTarget.value.trim();
                      if (v && v !== m.name) await renameProject(m.id, v);
                      setRenaming(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur();
                      if (e.key === 'Escape') setRenaming(null);
                    }}
                  />
                ) : (
                  <Link className="proj-name" href={`/editor/${m.id}`} data-testid="project-name">
                    {m.parentId && <span className="muted">↳ </span>}
                    {m.name}
                  </Link>
                )}
                <div className="proj-meta">
                  <span>{TEMPLATES[m.template]?.name}</span>·<span>{timeAgo(m.updatedAt)}</span>
                  {m.vacancyLabel && <span className="pill">{m.vacancyLabel}</span>}
                  {typeof m.score === 'number' && <span className={`pill ${m.score >= 70 ? 'green' : m.score >= 45 ? 'amber' : 'red'}`}>{m.score}%</span>}
                  {m.published && <span className="pill green">опубликован</span>}
                </div>
                <div className="proj-actions">
                  <Link className="btn sm" href={`/editor/${m.id}`}>
                    Открыть
                  </Link>
                  <Link className="btn sm" href={`/site/${m.id}`}>
                    Сайт
                  </Link>
                  <ProjectMenu
                    onRename={() => setRenaming(m.id)}
                    onDuplicate={async () => {
                      await duplicateProject(m.id);
                      toast('Копия создана');
                    }}
                    onVariant={() => {
                      setVariantFor(m);
                      setVariantLabel('');
                    }}
                    onDelete={() => setConfirmDel(m)}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>

      {importOpen && (
        <ImportDialog
          onClose={() => setImportOpen(false)}
          onApply={async (data) => {
            const doc = emptyDoc();
            doc.data = data;
            const id = await createProject(data.basics.fullName ? `Резюме — ${data.basics.fullName}` : 'Импортированное резюме', doc);
            router.push(`/editor/${id}`);
          }}
        />
      )}
      {confirmDel && (
        <Modal
          title="Удалить проект?"
          size="narrow"
          onClose={() => setConfirmDel(null)}
          footer={
            <>
              <button className="btn" onClick={() => setConfirmDel(null)}>
                Отмена
              </button>
              <button
                className="btn accent"
                data-testid="confirm-delete"
                onClick={async () => {
                  await deleteProject(confirmDel.id);
                  setConfirmDel(null);
                  toast('Проект удалён');
                }}
              >
                Удалить
              </button>
            </>
          }
        >
          «{confirmDel.name}» и вся история версий будут удалены из этого браузера. Опубликованный сайт останется доступен по ссылке.
        </Modal>
      )}
      {variantFor && (
        <Modal
          title="Вариант под вакансию"
          size="narrow"
          onClose={() => setVariantFor(null)}
          footer={
            <>
              <button className="btn" onClick={() => setVariantFor(null)}>
                Отмена
              </button>
              <button
                className="btn primary"
                data-testid="variant-create"
                disabled={!variantLabel.trim()}
                onClick={async () => {
                  const id = await createVariant(variantFor.id, variantLabel.trim());
                  setVariantFor(null);
                  if (id) router.push(`/editor/${id}?tab=vacancy`);
                }}
              >
                Создать вариант
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0 }} className="muted">
            Копия «{variantFor.name}», связанная с исходником. Адаптируйте её под конкретную вакансию, не трогая основное резюме.
          </p>
          <label className="label">Вакансия / компания</label>
          <input className="input" autoFocus value={variantLabel} onChange={(e) => setVariantLabel(e.target.value)} placeholder="Например: Яндекс, Senior Frontend" data-testid="variant-label" />
        </Modal>
      )}
    </>
  );
}

function ProjectMenu(p: { onRename: () => void; onDuplicate: () => void; onVariant: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="menu-wrap" onMouseLeave={() => setOpen(false)}>
      <button className="btn sm icon" aria-label="Действия" data-testid="project-menu" onClick={() => setOpen((v) => !v)}>
        ⋯
      </button>
      {open && (
        <div className="menu" style={{ bottom: 'calc(100% + 4px)', top: 'auto' }}>
          <button onClick={() => (setOpen(false), p.onRename())}>Переименовать</button>
          <button onClick={() => (setOpen(false), p.onDuplicate())}>Дублировать</button>
          <button onClick={() => (setOpen(false), p.onVariant())}>Вариант под вакансию</button>
          <div className="sep" />
          <button className="danger" style={{ color: 'var(--red-ink)' }} onClick={() => (setOpen(false), p.onDelete())}>
            Удалить
          </button>
        </div>
      )}
    </div>
  );
}
