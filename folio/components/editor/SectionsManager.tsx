'use client';

import { SECTION_CATALOG, uid } from '@/lib/defaults';
import { arrayMove } from '@/lib/path';
import { useStore } from '@/lib/store';
import { columnOf, TEMPLATES } from '@/lib/templates';
import { SortableList } from './Sortable';

export function SectionsManager() {
  const doc = useStore((s) => s.current?.doc);
  const updateDoc = useStore((s) => s.updateDoc);
  const setField = useStore((s) => s.setField);
  if (!doc) return null;
  const tpl = TEMPLATES[doc.design.template];
  const present = new Set(doc.sections.map((s) => s.type));
  const catalog = SECTION_CATALOG.filter((c) => c.type === 'custom' || !present.has(c.type));
  const customs = doc.sections.filter((s) => s.type === 'custom');

  return (
    <>
      <p className="muted" style={{ marginTop: 0, fontSize: 12.5 }}>
        Перетаскивайте разделы за «⋮⋮», чтобы изменить порядок на листе. Глаз — скрыть без удаления данных.
        {tpl.sidePosition !== 'none' && ' В шаблоне «' + tpl.name + '» часть разделов уходит в боковую колонку.'}
      </p>
      <div data-testid="sections-list">
        <SortableList
          items={doc.sections}
          onMove={(from, to) => updateDoc((d) => void (d.sections = arrayMove(d.sections, from, to)))}
          render={(s, i, handle) => (
            <div className={`sec-row${s.visible ? '' : ' hidden-sec'}`} data-testid="section-row" data-type={s.type}>
              {handle}
              <div className="name">
                <input value={s.title} onChange={(e) => setField(`sections.${i}.title`, e.target.value)} aria-label="Название раздела" />
              </div>
              {tpl.sidePosition !== 'none' && <span className="col-tag">{columnOf(doc.design.template, s.type) === 'side' ? 'бок' : 'осн'}</span>}
              <button
                className="btn ghost sm icon"
                aria-label={s.visible ? 'Скрыть раздел' : 'Показать раздел'}
                aria-pressed={!s.visible}
                data-testid="section-toggle"
                onClick={() => setField(`sections.${i}.visible`, !s.visible)}
              >
                {s.visible ? <EyeIcon /> : <EyeOffIcon />}
              </button>
              <button
                className="btn ghost sm icon danger"
                aria-label="Удалить раздел"
                data-testid="section-remove"
                onClick={() =>
                  updateDoc((d) => {
                    d.sections.splice(i, 1);
                    if (s.type === 'custom') delete d.data.custom[s.id];
                  })
                }
              >
                ✕
              </button>
            </div>
          )}
        />
      </div>

      <div className="eyebrow" style={{ margin: '18px 0 8px' }}>
        Добавить раздел
      </div>
      <div className="catalog">
        {catalog.map((c) => (
          <button
            key={c.type}
            data-testid={`add-section-${c.type}`}
            onClick={() =>
              updateDoc((d) => {
                const id = c.type === 'custom' ? uid('cus') : c.type;
                d.sections.push({ id, type: c.type, title: c.type === 'custom' ? 'Свой раздел' : c.title, visible: true });
                if (c.type === 'custom') d.data.custom[id] = [{ id: uid('ci'), title: 'Заголовок', subtitle: '', description: '' }];
              })
            }
          >
            + {c.title}
            <small>{c.hint}</small>
          </button>
        ))}
      </div>

      {customs.length > 0 && (
        <>
          <div className="hr" />
          {customs.map((s) => (
            <div key={s.id} style={{ marginBottom: 16 }}>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                {s.title}
              </div>
              {(doc.data.custom[s.id] ?? []).map((it, j) => (
                <div className="item-card" key={it.id} style={{ padding: 10 }}>
                  <div className="grid2">
                    <input className="input" value={it.title} placeholder="Заголовок" onChange={(e) => setField(`data.custom.${s.id}.${j}.title`, e.target.value)} style={{ marginBottom: 6 }} />
                    <input className="input" value={it.subtitle} placeholder="Подзаголовок / дата" onChange={(e) => setField(`data.custom.${s.id}.${j}.subtitle`, e.target.value)} style={{ marginBottom: 6 }} />
                  </div>
                  <textarea className="textarea" rows={2} value={it.description} placeholder="Описание" onChange={(e) => setField(`data.custom.${s.id}.${j}.description`, e.target.value)} />
                  <button className="btn ghost xs danger" style={{ marginTop: 6 }} onClick={() => updateDoc((d) => void d.data.custom[s.id].splice(j, 1))}>
                    Удалить пункт
                  </button>
                </div>
              ))}
              <button className="btn sm" onClick={() => updateDoc((d) => void (d.data.custom[s.id] ??= []).push({ id: uid('ci'), title: '', subtitle: '', description: '' }))}>
                + Пункт
              </button>
            </div>
          ))}
        </>
      )}
    </>
  );
}

const EyeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" />
    <circle cx="8" cy="8" r="2" />
  </svg>
);
const EyeOffIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M2 2l12 12M6.5 3.3A7 7 0 0 1 8 3c4.5 0 7 5 7 5a12 12 0 0 1-2 2.6M10 12.6A7 7 0 0 1 8 13c-4.5 0-7-5-7-5a12 12 0 0 1 3-3.5" />
  </svg>
);
