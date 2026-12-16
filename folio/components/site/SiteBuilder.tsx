'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { downloadBlob, fileBase } from '@/lib/client';
import { buildSiteZip } from '@/lib/export/zip';
import { arrayMove } from '@/lib/path';
import { renderSite } from '@/lib/portfolio/render';
import { useStore } from '@/lib/store';
import type { SiteSectionId, SiteSettings, SiteTemplate } from '@/lib/types';
import { SortableList } from '../editor/Sortable';
import { Seg } from '../ui/primitives';
import { toast } from '../ui/Toast';

const TPLS: { id: SiteTemplate; name: string; desc: string; bg: string; fg: string }[] = [
  { id: 'atelier', name: 'Ателье', desc: 'Редакционный, крупная типографика', bg: '#f7f4ee', fg: '#1c1a17' },
  { id: 'grid', name: 'Сетка', desc: 'Карточки-бенто, мягкие углы', bg: '#efefec', fg: '#151515' },
  { id: 'mono', name: 'Терминал', desc: 'Тёмный, моноширинные акценты', bg: '#0e100f', fg: '#e8eae6' },
];
const SITE_FONTS = ['Inter', 'Montserrat', 'IBM Plex Sans', 'Roboto', 'Manrope', 'Lora', 'PT Serif', 'Playfair Display', 'JetBrains Mono'];
const ACCENTS = ['#C2412B', '#2E4A8B', '#2F6B4F', '#6D3B6B', '#B07A1E', '#137C80', '#111111', '#3DDC97'];
const SEC_LABEL: Record<SiteSectionId, string> = { about: 'О себе', experience: 'Опыт', projects: 'Проекты (галерея)', skills: 'Навыки и языки', education: 'Образование', contacts: 'Контакты + скачать резюме' };
const DEVICES = { desktop: { w: 1280, h: 800 }, tablet: { w: 820, h: 1100 }, mobile: { w: 390, h: 820 } } as const;
type Device = keyof typeof DEVICES;

export function SiteBuilder() {
  const current = useStore((s) => s.current)!;
  const setSite = useStore((s) => s.setSite);
  const site = current.site;
  const [device, setDevice] = useState<Device>('desktop');
  const [busy, setBusy] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 1000, h: 700 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth - 48, h: el.clientHeight - 48 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const html = useMemo(
    () => renderSite(current.doc, site, { pdfHref: site.publishedSlug ? `/api/p/${site.publishedSlug}/pdf` : '#' }).inline,
    [current.doc, site],
  );
  const dev = DEVICES[device];
  const frame = device === 'desktop' ? 2 : 20;
  const scale = Math.min(1, box.w / (dev.w + frame), device === 'desktop' ? 1 : box.h / (dev.h + frame));
  const url = site.publishedSlug ? `${typeof location !== 'undefined' ? location.origin : ''}/p/${site.publishedSlug}` : '';

  async function publish() {
    setBusy('publish');
    try {
      const res = await fetch('/api/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: site.publishedSlug, editKey: site.editKey, doc: current.doc, site }),
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error);
      setSite({ publishedSlug: j.slug, publishedAt: j.publishedAt, editKey: j.editKey });
      await useStore.getState().flush();
      toast(site.publishedSlug ? 'Сайт обновлён' : 'Сайт опубликован');
    } catch (e) {
      toast(`Публикация: ${(e as Error).message}`, true);
    } finally {
      setBusy(null);
    }
  }

  async function unpublish() {
    setBusy('unpublish');
    try {
      await fetch('/api/publish', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: site.publishedSlug, editKey: site.editKey }) });
      setSite({ publishedSlug: undefined, publishedAt: undefined });
      toast('Сайт снят с публикации');
    } finally {
      setBusy(null);
    }
  }

  async function zip() {
    setBusy('zip');
    try {
      const { blob, withPdf } = await buildSiteZip(current.doc, site);
      downloadBlob(blob, `${fileBase(current.doc)}_site.zip`);
      toast(withPdf ? 'ZIP готов: HTML, CSS, JS и resume.pdf' : 'ZIP готов (без PDF — сервер PDF недоступен)');
    } catch (e) {
      toast(`ZIP: ${(e as Error).message}`, true);
    } finally {
      setBusy(null);
    }
  }

  const set = (p: Partial<SiteSettings>) => setSite(p);

  return (
    <div className="ed">
      <header className="topbar">
        <Link href="/" className="brand">
          Folio<i>.</i>
        </Link>
        <div className="divider-v hide-sm" />
        <span style={{ fontWeight: 600 }} className="hide-sm">
          {current.name}
        </span>
        <span className="pill hide-sm">портфолио</span>
        <span className="spacer" />
        <Link className="btn sm" href={`/editor/${current.id}`}>
          ← Резюме
        </Link>
        <button className="btn sm" onClick={zip} disabled={!!busy} data-testid="export-zip">
          {busy === 'zip' ? 'Собираем…' : 'ZIP'}
        </button>
        <button className="btn sm primary" onClick={publish} disabled={!!busy} data-testid="publish">
          {busy === 'publish' ? 'Публикуем…' : site.publishedSlug ? 'Обновить сайт' : 'Опубликовать'}
        </button>
      </header>
      <div className="site-body">
        <aside className="pane left" aria-label="Настройки сайта">
          <div className="pane-scroll">
            {site.publishedSlug && (
              <div className="pub-box panel-sec" data-testid="publish-box">
                <span className="eyebrow">Опубликовано</span>
                <div className="link-out">
                  <input className="input" readOnly value={url} data-testid="publish-url" onFocus={(e) => e.currentTarget.select()} />
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <a className="btn sm" href={url} target="_blank" rel="noopener" data-testid="publish-open">
                    Открыть
                  </a>
                  <button className="btn sm" onClick={() => navigator.clipboard.writeText(url).then(() => toast('Ссылка скопирована'))}>
                    Копировать
                  </button>
                  <button className="btn sm ghost danger" onClick={unpublish} disabled={!!busy}>
                    Снять
                  </button>
                </div>
                <p className="muted" style={{ fontSize: 11.5, margin: '8px 0 0' }}>
                  Изменения в резюме и дизайне попадут на сайт после «Обновить сайт».
                </p>
              </div>
            )}
            <div className="panel-sec">
              <span className="eyebrow">Шаблон сайта</span>
              <div style={{ display: 'grid', gap: 8 }}>
                {TPLS.map((t) => (
                  <button key={t.id} className="tpl-card" aria-pressed={site.template === t.id} onClick={() => set({ template: t.id })} data-testid={`site-tpl-${t.id}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 54, height: 38, borderRadius: 5, background: t.bg, border: '1px solid var(--line)', display: 'grid', placeItems: 'center', color: t.fg, fontWeight: 700, fontSize: 13, flex: 'none' }}>
                      Aa<span style={{ color: site.accent }}>.</span>
                    </span>
                    <span>
                      <b>{t.name}</b>
                      <br />
                      <small className="muted">{t.desc}</small>
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="panel-sec">
              <span className="eyebrow">Цвет и шрифт</span>
              <div className="swatches" style={{ marginBottom: 10 }}>
                {ACCENTS.map((c) => (
                  <button key={c} className="swatch" style={{ background: c }} aria-label={c} aria-pressed={site.accent.toLowerCase() === c.toLowerCase()} onClick={() => set({ accent: c })} />
                ))}
                <input type="color" value={site.accent} onChange={(e) => set({ accent: e.target.value })} aria-label="Свой цвет" style={{ width: 28, height: 28, padding: 0, border: 0, background: 'none' }} data-testid="site-accent" />
              </div>
              <select className="select" value={site.font} onChange={(e) => set({ font: e.target.value })} aria-label="Шрифт сайта" data-testid="site-font">
                {SITE_FONTS.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </div>
            <div className="panel-sec">
              <span className="eyebrow">Анимации</span>
              <Seg
                label="Анимации"
                value={site.animation}
                onChange={(v) => set({ animation: v })}
                options={[
                  { value: 'none', label: 'Нет' },
                  { value: 'soft', label: 'Мягкие' },
                  { value: 'bold', label: 'Выразительные' },
                ]}
              />
            </div>
            <div className="panel-sec">
              <span className="eyebrow">Секции · порядок и видимость</span>
              <SortableList
                items={site.sections}
                onMove={(a, b) => set({ sections: arrayMove(site.sections, a, b) })}
                render={(s, i, handle) => (
                  <div className={`sec-row${s.visible ? '' : ' hidden-sec'}`} data-testid="site-section">
                    {handle}
                    <span className="name" style={{ fontSize: 13, fontWeight: 500 }}>
                      {SEC_LABEL[s.id]}
                    </span>
                    <label className="check">
                      <input type="checkbox" checked={s.visible} onChange={(e) => set({ sections: site.sections.map((x, k) => (k === i ? { ...x, visible: e.target.checked } : x)) })} aria-label={`Показывать ${SEC_LABEL[s.id]}`} />
                    </label>
                  </div>
                )}
              />
              <p className="muted" style={{ fontSize: 11.5 }}>
                Hero-экран всегда первый. Пустые секции скрываются автоматически. Обложки проектов загружаются в редакторе, шаг «Проекты».
              </p>
            </div>
          </div>
        </aside>
        <section className="device-stage">
          <div className="stage-bar">
            <Seg
              label="Устройство"
              value={device}
              onChange={setDevice}
              options={[
                { value: 'desktop', label: 'Компьютер' },
                { value: 'tablet', label: 'Планшет' },
                { value: 'mobile', label: 'Смартфон' },
              ]}
            />
            <span className="mono" style={{ fontSize: 11, opacity: 0.6 }}>
              {dev.w}px · {Math.round(scale * 100)}%
            </span>
          </div>
          <div className="device-wrap" ref={wrapRef}>
            <div style={{ width: (dev.w + frame) * scale, height: (dev.h + frame) * scale, flex: 'none' }}>
              <div className={`device ${device}`} style={{ width: dev.w + frame, height: dev.h + frame, transform: `scale(${scale})`, transformOrigin: 'top left' }} data-testid={`device-${device}`}>
                <iframe title="Предпросмотр сайта" srcDoc={html} sandbox="allow-scripts allow-same-origin" data-testid="site-frame" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
