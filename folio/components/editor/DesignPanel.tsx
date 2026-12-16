'use client';

import { FONTS, PALETTES } from '@/lib/defaults';
import { useStore } from '@/lib/store';
import { TEMPLATE_LIST, TEMPLATES } from '@/lib/templates';
import type { Design } from '@/lib/types';
import { MiniSheet } from '../ui/primitives';

export function DesignPanel() {
  const design = useStore((s) => s.current?.doc.design);
  const updateDoc = useStore((s) => s.updateDoc);
  if (!design) return null;
  const set = <K extends keyof Design>(k: K, v: Design[K]) => updateDoc((d) => void (d.design[k] = v), `design:${k}`);

  const range = ({ k, label, min, max, step, unit }: { k: 'fontSize' | 'lineHeight' | 'pageMargin' | 'sectionGap'; label: string; min: number; max: number; step: number; unit: string }) => (
    <div className="range-row">
      <label className="label" htmlFor={`r-${k}`} style={{ margin: 0 }}>
        {label}
      </label>
      <output>
        {design[k]}
        {unit}
      </output>
      <input id={`r-${k}`} type="range" min={min} max={max} step={step} value={design[k]} onChange={(e) => set(k, Number(e.target.value))} data-testid={`range-${k}`} />
    </div>
  );

  return (
    <div className="pane-scroll" data-testid="design-panel">
      <div className="panel-sec">
        <span className="eyebrow">Шаблон</span>
        <div className="tpl-grid">
          {TEMPLATE_LIST.map((t) => (
            <button
              key={t.id}
              className="tpl-card"
              aria-pressed={design.template === t.id}
              data-testid={`tpl-${t.id}`}
              title={t.description}
              onClick={() =>
                updateDoc((d) => {
                  d.design = { ...d.design, ...TEMPLATES[t.id].defaults, template: t.id };
                })
              }
            >
              <MiniSheet template={t.id} accent={design.template === t.id ? design.accent : (t.defaults.accent as string)} />
              <b>{t.name}</b>
            </button>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 11.5, margin: '8px 0 0' }}>
          {TEMPLATES[design.template].description}
        </p>
      </div>

      <div className="panel-sec">
        <span className="eyebrow">Палитра</span>
        <div className="swatches">
          {PALETTES.map((p) => (
            <button
              key={p.name}
              className="swatch"
              title={p.name}
              aria-label={`Палитра ${p.name}`}
              aria-pressed={design.accent.toLowerCase() === p.accent.toLowerCase()}
              style={{ background: `linear-gradient(135deg, ${p.accent} 50%, ${p.background} 50%)` }}
              onClick={() => updateDoc((d) => void Object.assign(d.design, { accent: p.accent, background: p.background, text: p.text }))}
            />
          ))}
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          {(
            [
              ['accent', 'Акцент'],
              ['background', 'Фон листа'],
              ['text', 'Текст'],
            ] as const
          ).map(([k, l]) => (
            <label key={k} className="color-row" style={{ fontSize: 12 }}>
              <input type="color" value={design[k]} onChange={(e) => set(k, e.target.value)} data-testid={`color-${k}`} />
              {l}
            </label>
          ))}
        </div>
      </div>

      <div className="panel-sec">
        <span className="eyebrow">Типографика</span>
        <div className="grid2">
          <div className="field">
            <label className="label">Заголовки</label>
            <select className="select" value={design.headingFont} onChange={(e) => set('headingFont', e.target.value)} data-testid="font-heading">
              {FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label">Основной текст</label>
            <select className="select" value={design.bodyFont} onChange={(e) => set('bodyFont', e.target.value)} data-testid="font-body">
              {FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {range({ k: "fontSize", label: "Размер текста", min: 8, max: 12.5, step: 0.25, unit: " pt" })}
        {range({ k: "lineHeight", label: "Межстрочный интервал", min: 1.1, max: 1.8, step: 0.05, unit: "" })}
      </div>

      <div className="panel-sec">
        <span className="eyebrow">Отступы</span>
        {range({ k: "pageMargin", label: "Поля страницы", min: 8, max: 25, step: 1, unit: " мм" })}
        {range({ k: "sectionGap", label: "Между разделами", min: 4, max: 32, step: 1, unit: " px" })}
        <label className="check">
          <input type="checkbox" checked={design.showPhoto} onChange={(e) => set('showPhoto', e.target.checked)} data-testid="show-photo" /> Показывать фото
        </label>
      </div>
    </div>
  );
}
