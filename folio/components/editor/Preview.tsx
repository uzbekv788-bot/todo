'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { ResumeView, type LayoutInfo } from '../resume/Resume';
import { toast } from '../ui/Toast';
import { useLayout } from './layoutStore';

const PAGE_W = 794; // 210мм при 96dpi

export function Preview() {
  const doc = useStore((s) => s.current?.doc);
  const analysis = useStore((s) => s.current?.vacancy?.analysis);
  const highlight = useStore((s) => s.highlight);
  const setHighlight = useStore((s) => s.setHighlight);
  const setField = useStore((s) => s.setField);
  const updateDoc = useStore((s) => s.updateDoc);
  const layout = useLayout();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');
  const [fitZoom, setFitZoom] = useState(0.7);
  const fitting = useRef<{ target: number; steps: number } | null>(null);
  const [isFitting, setIsFitting] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFitZoom(Math.max(0.3, Math.min(1.25, (el.clientWidth - 48) / PAGE_W))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onLayout = useCallback(
    (info: LayoutInfo) => {
      useLayout.getState().set(info);
      const f = fitting.current;
      if (!f) return;
      const d = useStore.getState().current?.doc.design;
      if (!d) return;
      if (info.pages <= f.target) {
        fitting.current = null;
        setIsFitting(false);
        toast(`Уместилось: ${info.pages} стр.`);
        return;
      }
      if (d.fontSize <= 8.5 && d.sectionGap <= 4 && d.lineHeight <= 1.2 && d.pageMargin <= 10) {
        fitting.current = null;
        setIsFitting(false);
        toast('Не удалось уместить без потери читаемости — сократите текст или скройте раздел', true);
        return;
      }
      f.steps++;
      queueMicrotask(() =>
        updateDoc((doc) => {
          const g = doc.design;
          if (g.sectionGap > 6) g.sectionGap = Math.max(4, g.sectionGap - 2);
          else if (g.lineHeight > 1.25) g.lineHeight = Math.round((g.lineHeight - 0.05) * 100) / 100;
          else if (g.fontSize > 8.5) g.fontSize = Math.max(8.5, g.fontSize - 0.25);
          else if (g.pageMargin > 10) g.pageMargin = Math.max(10, g.pageMargin - 2);
          else g.sectionGap = 4;
        }, 'fit'),
      );
    },
    [updateDoc],
  );

  if (!doc) return null;
  const zoom = zoomMode === 'fit' ? fitZoom : zoomMode;
  const terms = highlight && analysis ? analysis.keywordsFound : [];
  const almostEmpty = layout.pages > 1 && layout.lastFill < 0.18;

  return (
    <div className="stage" data-testid="stage">
      <div className="stage-bar">
        <span className="pill" data-testid="page-count">
          {layout.pages} стр. A4
        </span>
        {layout.overflow && (
          <span className="warn-bar bad" data-testid="overflow-warning">
            Блок длиннее страницы — сократите его
          </span>
        )}
        {almostEmpty && (
          <span className="warn-bar" data-testid="fit-warning">
            Последняя страница заполнена на {Math.round(layout.lastFill * 100)}%
            <button
              className="btn xs"
              disabled={isFitting}
              onClick={() => {
                fitting.current = { target: layout.pages - 1, steps: 0 };
                setIsFitting(true);
                onLayout(layout);
              }}
              data-testid="fit-button"
            >
              {isFitting ? '…' : 'Уместить'}
            </button>
          </span>
        )}
        {analysis && (
          <label className="check" style={{ fontSize: 12.5 }}>
            <input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} />
            Подсветка вакансии · {analysis.score}%
          </label>
        )}
        <span style={{ flex: 1 }} />
        <span className="muted hide-sm" style={{ fontSize: 11.5 }}>
          Кликните по тексту на листе, чтобы править
        </span>
        <button className="btn sm icon" aria-label="Уменьшить" onClick={() => setZoomMode(Math.max(0.3, Math.round((zoom - 0.1) * 10) / 10))}>
          −
        </button>
        <button className="btn sm" onClick={() => setZoomMode('fit')} aria-label="По ширине" title="По ширине">
          <span className="zoom-val">{Math.round(zoom * 100)}%</span>
        </button>
        <button className="btn sm icon" aria-label="Увеличить" onClick={() => setZoomMode(Math.min(2, Math.round((zoom + 0.1) * 10) / 10))}>
          +
        </button>
      </div>
      <div className="stage-scroll" ref={scrollRef}>
        <ResumeView doc={doc} editable terms={terms} zoom={zoom} onEdit={setField} onLayout={onLayout} />
      </div>
    </div>
  );
}
