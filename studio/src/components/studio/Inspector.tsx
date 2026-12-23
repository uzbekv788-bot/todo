'use client';
import { useMemo } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Accordion, Btn, Chip, ColorField, Field, Segmented, Slider, TextInput, Toggle, cx } from '@/components/ui/controls';
import { api } from '@/lib/api';
import { BLOCK_DEFS, blockLabel, effectiveStyle, motionOf, type FieldDef, type Motion, type MotionSpeed } from '@/lib/blocks';
import { blockMissing } from '@/lib/completeness';
import { customName, fieldKeys } from '@/lib/customBlock';
import { useStudio, useT } from '@/lib/store';
import type { Block, Breakpoint, Lang, StyleKey, StyleSettings } from '@/lib/types';
import { getPath } from '@/lib/utils';
import { ImageUploader } from './ImageUploader';

function useSelected(): Block | null {
  const project = useStudio((s) => s.project);
  const id = useStudio((s) => s.selectedId);
  return useMemo(() => {
    if (!project || !id) return null;
    for (const p of project.pages) {
      const b = p.blocks.find((x) => x.id === id);
      if (b) return b;
    }
    return null;
  }, [project, id]);
}

export async function translateBlock(b: Block) {
  const { lang, replaceContent, notify, uiLang, set } = useStudio.getState();
  const { translate } = await import('@/lib/i18n');
  const to: Lang = lang === 'ru' ? 'uz' : lang;
  const from: Lang = to === 'uz' ? 'ru' : 'uz';
  set({ aiBusy: true });
  notify(translate(uiLang, 'ai.working'));
  try {
    const { result } = await api.translate(b.content[from], from, to);
    // keep already-filled values only where the source is empty
    replaceContent(b.id, to, { ...(b.content[to] ?? {}), ...(result as Record<string, unknown>) });
    notify(translate(uiLang, 'ai.done'), 'ok');
  } catch (e) {
    const msg = (e as Error).message;
    notify(/not configured|not set/i.test(msg) ? translate(uiLang, 'ai.noKeys') : `${translate(uiLang, 'ai.fail')}: ${msg}`, 'error');
  } finally {
    set({ aiBusy: false });
  }
}

/* ---------------- Content tab ---------------- */

function LangHint() {
  const lang = useStudio((s) => s.lang);
  return (
    <span className={cx('rounded px-1 font-mono text-2xs font-semibold', lang === 'uz' ? 'bg-accent-soft text-accent-2' : 'bg-paper-3 text-muted')} data-testid="content-lang">
      {lang.toUpperCase()}
    </span>
  );
}

function FieldEditor({ b, def, base = '' }: { b: Block; def: FieldDef; base?: string }) {
  const t = useT();
  const lang = useStudio((s) => s.lang);
  const uiLang = useStudio((s) => s.uiLang);
  const updateContent = useStudio((s) => s.updateContent);
  const path = base ? `${base}.${def.key}` : def.key;
  const raw = getPath(b.content[lang], path);
  const ru = getPath(b.content.ru, path);

  if (def.kind === 'list') {
    const items = (Array.isArray(raw) && raw.length ? raw : Array.isArray(ru) ? ru : []) as Record<string, string>[];
    const ensure = () => (Array.isArray(raw) ? (raw as Record<string, string>[]) : items.map(() => ({})));
    return (
      <div className="grid gap-1.5">
        <div className="flex items-center text-xs font-semibold text-muted">
          <span className="flex-1">{def.label[uiLang]}</span>
          <Btn
            icon="plus"
            title={t('insp.addItem')}
            onClick={() => {
              const blank = Object.fromEntries((def.itemFields ?? []).map((f) => [f.key, '']));
              updateContent(b.id, path, [...ensure(), blank]);
            }}
          />
        </div>
        {items.map((_, i) => (
          <div key={i} className="grid gap-2 rounded-lg border border-line bg-paper p-2">
            <div className="flex items-center font-mono text-2xs text-muted">
              <span className="flex-1">#{String(i + 1).padStart(2, '0')}</span>
              <button
                type="button"
                className="text-muted hover:text-accent"
                title={t('insp.removeItem')}
                onClick={() => {
                  const next = [...ensure()];
                  next.splice(i, 1);
                  updateContent(b.id, path, next);
                }}
              >
                <Icon name="trash" size={13} />
              </button>
            </div>
            {(def.itemFields ?? []).map((f) => (
              <FieldEditor key={f.key} b={b} def={f} base={`${path}.${i}`} />
            ))}
          </div>
        ))}
      </div>
    );
  }

  const value = typeof raw === 'string' ? raw : '';
  const placeholder = lang !== 'ru' && typeof ru === 'string' ? ru : '';
  return (
    <Field label={def.label[uiLang]}>
      <TextInput value={value} placeholder={placeholder} multiline={def.kind === 'textarea'} onChange={(v) => updateContent(b.id, path, v)} testId={`field-${path}`} />
    </Field>
  );
}

function CustomContent({ b }: { b: Block }) {
  const t = useT();
  const uiLang = useStudio((s) => s.uiLang);
  const lang = useStudio((s) => s.lang);
  const customBlocks = useStudio((s) => s.customBlocks);
  const { updateContent, setAdapt, set } = useStudio.getState();
  const cb = customBlocks.find((c) => c.id === b.customBlockId);
  if (!cb) return <p className="p-3 text-sm text-muted">{t('insp.missingCustom')}</p>;
  const keys = fieldKeys(cb.html);
  return (
    <div className="grid gap-3 p-3">
      <div className="rounded-lg border border-line bg-paper p-2.5">
        <div className="text-sm font-bold">{customName(cb, uiLang)}</div>
        <div className="mt-0.5 flex items-center gap-1.5 font-mono text-2xs text-muted">
          <span className="rounded bg-paper-3 px-1 uppercase">{cb.category}</span>
          {cb.sourceUrl ? (
            <a href={cb.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 truncate hover:text-ink">
              {cb.domain} <Icon name="external" size={11} />
            </a>
          ) : null}
        </div>
        <Btn variant="line" icon="text" className="mt-2 w-full" onClick={() => set({ promptBlockId: cb.id })} data-testid="open-prompt">
          {t('insp.showPrompt')}
        </Btn>
      </div>
      <Toggle label={t('insp.adapt')} hint={t('insp.adaptHint')} checked={Boolean(b.adaptPalette)} onChange={(v) => setAdapt(b.id, v)} testId="adapt-toggle" />
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.06em] text-ink-2">
        {t('insp.customFields')} <LangHint />
      </div>
      {keys.map(({ key, image }) => {
        const v = (b.content[lang]?.[key] as string) ?? '';
        const ru = (b.content.ru?.[key] as string) ?? '';
        return image ? (
          <Field key={key} label={`data-field="${key}"`}>
            <ImageUploader value={v || ru} onChange={(url) => updateContent(b.id, key, url)} testId={`custom-img-${key}`} />
          </Field>
        ) : (
          <Field key={key} label={`data-field="${key}"`}>
            <TextInput value={v} placeholder={lang !== 'ru' ? ru : ''} multiline={(ru || v).length > 60} onChange={(val) => updateContent(b.id, key, val)} testId={`cfield-${key}`} />
          </Field>
        );
      })}
    </div>
  );
}

function ContentTab({ b }: { b: Block }) {
  const t = useT();
  const uiLang = useStudio((s) => s.uiLang);
  const { updateMedia, updateProps } = useStudio.getState();
  if (b.type === 'custom') return <CustomContent b={b} />;
  const def = BLOCK_DEFS[b.type];
  return (
    <div className="grid gap-3 p-3">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.06em] text-ink-2">
        {def.label[uiLang]} <LangHint />
      </div>
      {def.fields.map((f) => (
        <FieldEditor key={f.key} b={b} def={f} />
      ))}
      {def.media.length ? <div className="mt-1 text-xs font-bold uppercase tracking-[0.06em] text-ink-2">{t('insp.media')}</div> : null}
      {def.media.map((m) => (
        <Field key={m.key} label={m.label[uiLang]}>
          <ImageUploader value={b.media[m.key] ?? ''} onChange={(url) => updateMedia(b.id, m.key, url)} testId={`media-${m.key}`} />
        </Field>
      ))}
      {b.type === 'feed' ? (
        <>
          <div className="mt-1 text-xs font-bold uppercase tracking-[0.06em] text-ink-2">{t('insp.feedSettings')}</div>
          <Slider label={t('insp.limit')} value={Number(b.props.limit ?? 6)} min={1} max={24} unit="" onChange={(v) => updateProps(b.id, 'limit', v)} />
          <Toggle label={t('insp.showFilter')} checked={b.props.showFilter !== false} onChange={(v) => updateProps(b.id, 'showFilter', v)} />
        </>
      ) : null}
      {b.type === 'pricing' ? (
        <Field label={t('insp.highlight')}>
          <Segmented value={Number(b.props.highlight ?? -1)} onChange={(v) => updateProps(b.id, 'highlight', v)} options={[{ value: -1, label: '—' }, { value: 0, label: '1' }, { value: 1, label: '2' }, { value: 2, label: '3' }, { value: 3, label: '4' }]} />
        </Field>
      ) : null}
    </div>
  );
}

/* ---------------- Design tab ---------------- */

const GRADIENTS = [
  { label: '—', value: '' },
  { label: 'Ink', value: 'linear-gradient(135deg,#1C1B19 0%,#3A3733 100%)' },
  { label: 'Hurmo', value: 'linear-gradient(135deg,#E2572B 0%,#8F2D12 100%)' },
  { label: 'Lazur', value: 'linear-gradient(160deg,#0E7C86 0%,#1E3A6B 100%)' },
  { label: 'Qum', value: 'linear-gradient(180deg,#FBF6EE 0%,#EAD9BE 100%)' },
];

const SPACING_PRESETS: Record<string, Partial<StyleSettings>> = {
  none: { paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0 },
  compact: { paddingTop: 40, paddingBottom: 40 },
  normal: { paddingTop: 80, paddingBottom: 80 },
  airy: { paddingTop: 140, paddingBottom: 140 },
};

function BpSwitch() {
  const t = useT();
  const bp = useStudio((s) => s.bp);
  const set = useStudio((s) => s.set);
  return (
    <div className="grid gap-1.5 border-b border-line bg-paper px-3 py-2.5">
      <div className="text-2xs font-semibold uppercase tracking-[0.06em] text-muted">{t('insp.editingFor')}</div>
      <Segmented<Breakpoint>
        value={bp}
        onChange={(v) => set({ bp: v })}
        testId="insp-bp"
        options={[
          { value: 'desktop', icon: 'desktop', label: t('top.desktop') },
          { value: 'tablet', icon: 'tablet', label: t('top.tablet') },
          { value: 'mobile', icon: 'mobile', label: t('top.mobile') },
        ]}
      />
    </div>
  );
}

function MotionSection({ b }: { b: Block }) {
  const t = useT();
  const { updateProps } = useStudio.getState();
  const m = motionOf(b);
  const play = () => requestAnimationFrame(() => window.dispatchEvent(new CustomEvent('usta-replay', { detail: b.id })));
  const change = (key: string, v: string | boolean) => {
    updateProps(b.id, key, v);
    play();
  };
  return (
    <Accordion title={t('acc.motion')} testId="acc-motion">
      <Field label={t('m.entrance')}>
        <div className="grid grid-cols-3 gap-1" data-testid="m-entrance">
          {(['none', 'fade', 'up', 'zoom', 'slide', 'mask'] as Motion[]).map((v) => (
            <button
              key={v}
              type="button"
              data-value={v}
              aria-pressed={m.motion === v}
              onClick={() => change('motion', v)}
              className={cx('h-7 rounded border text-xs font-semibold', m.motion === v ? 'border-ink bg-ink text-paper-2' : 'border-line bg-paper-2 hover:border-line-2')}
            >
              {t(`m.${v}`)}
            </button>
          ))}
        </div>
      </Field>
      <Field label={t('m.speed')}>
        <Segmented<MotionSpeed>
          value={m.speed}
          onChange={(v) => change('motionSpeed', v)}
          testId="m-speed"
          options={[
            { value: 'slow', label: t('m.slow') },
            { value: 'normal', label: t('m.normal') },
            { value: 'fast', label: t('m.fast') },
          ]}
        />
      </Field>
      <Btn variant="line" className="w-full" onClick={play} disabled={m.motion === 'none'} data-testid="m-replay">
        {t('m.replay')}
      </Btn>
      <Toggle label={t('m.hover')} checked={m.hover} onChange={(v) => updateProps(b.id, 'hover', v)} testId="m-hover" />
      {b.style.bgImage ? <Toggle label={t('m.parallax')} checked={m.parallax} onChange={(v) => change('parallax', v)} testId="m-parallax" /> : null}
    </Accordion>
  );
}

function DesignTab({ b }: { b: Block }) {
  const t = useT();
  const bp = useStudio((s) => s.bp);
  const { updateStyle, patchStyle, resetStyleKey, resetBreakpoint, resetStyles } = useStudio.getState();
  const s = effectiveStyle(b, bp);
  const own = bp === 'desktop' ? {} : b.responsive[bp] ?? {};
  const ov = (k: StyleKey) => bp !== 'desktop' && k in own;
  const num = (k: StyleKey, label: string, min: number, max: number, step = 1, unit = 'px') => (
    <Slider
      key={k}
      label={label}
      value={s[k] as number}
      min={min}
      max={max}
      step={step}
      unit={unit}
      onChange={(v) => updateStyle(b.id, k, v as never)}
      overridden={ov(k)}
      onReset={() => resetStyleKey(b.id, k)}
      testId={`d-${k}`}
    />
  );
  const seg = <K extends StyleKey>(k: K, label: string, options: { value: StyleSettings[K]; label?: string; icon?: Parameters<typeof Icon>[0]['name']; title?: string }[]) => (
    <Field key={k} label={label} overridden={ov(k)} onReset={() => resetStyleKey(b.id, k)}>
      <Segmented value={s[k] as never} onChange={(v) => updateStyle(b.id, k, v as never)} options={options as never} testId={`d-${k}`} />
    </Field>
  );
  const def = b.type === 'custom' ? null : BLOCK_DEFS[b.type];
  const overrides = Object.keys(own).length;

  return (
    <div data-testid="design-tab">
      <BpSwitch />
      {bp !== 'desktop' ? (
        <div className="flex items-center gap-2 border-b border-line bg-accent-soft/50 px-3 py-1.5 text-2xs text-ink-2">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          <span className="flex-1">
            {overrides} · {t('insp.overridden')}
          </span>
          {overrides ? (
            <button type="button" className="font-semibold text-accent-2 hover:underline" onClick={() => resetBreakpoint(b.id)}>
              {t('insp.resetBp')}
            </button>
          ) : null}
        </div>
      ) : null}
      <Accordion title={t('acc.layout')} defaultOpen testId="acc-layout">
        {num('width', t('d.width'), 40, 100, 1, '%')}
        {num('containerWidth', t('d.container'), 480, 2560, 10)}
        {num('minHeight', t('d.minHeight'), 0, 1000, 10)}
        {seg('alignX', t('d.alignX'), [
          { value: 'left', icon: 'alignL', title: 'left' },
          { value: 'center', icon: 'alignC', title: 'center' },
          { value: 'right', icon: 'alignR', title: 'right' },
        ])}
        {seg('alignY', t('d.alignY'), [
          { value: 'top', icon: 'vTop', title: 'top' },
          { value: 'center', icon: 'vMid', title: 'center' },
          { value: 'bottom', icon: 'vBot', title: 'bottom' },
        ])}
        {!def || def.hasLayout
          ? seg('layout', t('d.layout'), [
              { value: 'text-left', icon: 'layoutL', title: t('d.layout.text-left') },
              { value: 'media-left', icon: 'layoutR', title: t('d.layout.media-left') },
              { value: 'column', icon: 'layoutC', title: t('d.layout.column') },
            ])
          : null}
        {!def || def.hasColumns ? seg('columns', t('d.columns'), [1, 2, 3, 4].map((n) => ({ value: n, label: String(n) }))) : null}
        {num('gap', t('d.gap'), 0, 120)}
      </Accordion>
      <Accordion title={t('acc.spacing')} defaultOpen testId="acc-spacing">
        <Field label={t('d.presets')}>
          <div className="grid grid-cols-4 gap-1">
            {Object.entries(SPACING_PRESETS).map(([k, v]) => (
              <Btn key={k} variant="line" className="px-1 text-2xs" onClick={() => patchStyle(b.id, v)} data-testid={`preset-${k}`}>
                {t(`d.preset.${k}` as never)}
              </Btn>
            ))}
          </div>
        </Field>
        {num('paddingTop', t('d.paddingTop'), 0, 240)}
        {num('paddingBottom', t('d.paddingBottom'), 0, 240)}
        {num('paddingX', t('d.paddingX'), 0, 160)}
        {num('marginTop', t('d.marginTop'), 0, 160)}
        {num('marginBottom', t('d.marginBottom'), 0, 160)}
      </Accordion>
      <Accordion title={t('acc.shape')} testId="acc-shape">
        {num('radius', t('d.radius'), 0, 64)}
        {num('cardRadius', t('d.cardRadius'), 0, 48)}
        <Field label={t('d.buttonRadius')} overridden={ov('buttonRadius')} onReset={() => resetStyleKey(b.id, 'buttonRadius')}>
          <Segmented
            value={s.buttonRadius}
            onChange={(v) => updateStyle(b.id, 'buttonRadius', v)}
            testId="d-buttonRadius"
            options={[
              { value: 0, label: '0' },
              { value: 4, label: '4' },
              { value: 8, label: '8' },
              { value: 16, label: '16' },
              { value: 999, label: 'Pill' },
            ]}
          />
        </Field>
        {num('borderWidth', t('d.borderWidth'), 0, 8)}
        <Field label={t('d.borderColor')} overridden={ov('borderColor')} onReset={() => resetStyleKey(b.id, 'borderColor')}>
          <ColorField value={s.borderColor} onChange={(v) => updateStyle(b.id, 'borderColor', v)} emptyLabel={t('d.none')} />
        </Field>
        {seg('shadow', t('d.shadow'), [
          { value: 'none', label: t('d.none') },
          { value: 's', label: 'S' },
          { value: 'm', label: 'M' },
          { value: 'l', label: 'L' },
          { value: 'xl', label: 'XL' },
        ])}
        {num('opacity', t('d.opacity'), 10, 100, 1, '%')}
      </Accordion>
      <Accordion title={t('acc.colors')} testId="acc-colors">
        {seg('theme', t('d.theme'), [
          { value: 'light', label: t('d.theme.light') },
          { value: 'muted', label: t('d.theme.muted') },
          { value: 'dark', label: t('d.theme.dark') },
          { value: 'accent', label: t('d.theme.accent') },
        ])}
        <Field label={t('d.bgColor')} overridden={ov('bgColor')} onReset={() => resetStyleKey(b.id, 'bgColor')}>
          <ColorField value={s.bgColor} onChange={(v) => updateStyle(b.id, 'bgColor', v)} emptyLabel={t('d.auto')} testId="d-bgColor" />
        </Field>
        <Field label={t('d.gradient')} overridden={ov('bgGradient')} onReset={() => resetStyleKey(b.id, 'bgGradient')}>
          <div className="grid grid-cols-5 gap-1">
            {GRADIENTS.map((g) => (
              <button
                key={g.label}
                type="button"
                title={g.label}
                onClick={() => updateStyle(b.id, 'bgGradient', g.value)}
                className={cx('h-7 rounded border text-2xs font-semibold', s.bgGradient === g.value ? 'border-accent ring-2 ring-accent/30' : 'border-line')}
                style={{ background: g.value || '#FBFAF6' }}
              >
                {g.value ? '' : '—'}
              </button>
            ))}
          </div>
        </Field>
        <Field label={t('d.bgImage')} overridden={ov('bgImage')} onReset={() => resetStyleKey(b.id, 'bgImage')}>
          <ImageUploader value={s.bgImage} onChange={(url) => updateStyle(b.id, 'bgImage', url)} testId="bg-uploader" />
        </Field>
        {s.bgImage ? num('overlay', t('d.overlay'), 0, 90, 1, '%') : null}
        <Field label={t('d.textColor')} overridden={ov('textColor')} onReset={() => resetStyleKey(b.id, 'textColor')}>
          <ColorField value={s.textColor} onChange={(v) => updateStyle(b.id, 'textColor', v)} emptyLabel={t('d.auto')} />
        </Field>
        <Field label={t('d.accentColor')} overridden={ov('accentColor')} onReset={() => resetStyleKey(b.id, 'accentColor')}>
          <ColorField value={s.accentColor} onChange={(v) => updateStyle(b.id, 'accentColor', v)} emptyLabel={t('d.auto')} />
        </Field>
      </Accordion>
      <Accordion title={t('acc.type')} testId="acc-type">
        {seg('headingFont', t('d.headingFont'), [
          { value: 'auto', label: t('d.font.auto') },
          { value: 'sans', label: 'Sans' },
          { value: 'serif', label: 'Serif' },
          { value: 'mono', label: 'Mono' },
        ])}
        {num('headingSize', t('d.headingSize'), 14, 120)}
        {num('bodySize', t('d.bodySize'), 12, 24)}
        {seg('headingWeight', t('d.headingWeight'), [400, 500, 600, 700, 800].map((w) => ({ value: w, label: String(w) })))}
        {num('lineHeight', t('d.lineHeight'), 1, 2.2, 0.05, '×')}
        {num('letterSpacing', t('d.letterSpacing'), -10, 30, 1, '%')}
      </Accordion>
      <MotionSection b={b} />
      <div className="p-3">
        <Btn variant="line" icon="reset" className="w-full" onClick={() => resetStyles(b.id)} data-testid="reset-styles">
          {t('insp.resetStyles')}
        </Btn>
      </div>
    </div>
  );
}

export function Inspector() {
  const t = useT();
  const b = useSelected();
  const tab = useStudio((s) => s.inspectorTab);
  const uiLang = useStudio((s) => s.uiLang);
  const aiBusy = useStudio((s) => s.aiBusy);
  const customBlocks = useStudio((s) => s.customBlocks);
  const set = useStudio((s) => s.set);
  if (!b) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-sm text-muted" data-testid="inspector-empty">
        <div>
          <Icon name="edit" size={22} className="mx-auto mb-2 text-muted-2" />
          {t('insp.empty')}
        </div>
      </div>
    );
  }
  const missingUz = blockMissing(b, 'uz');
  const missingRu = blockMissing(b, 'ru');
  const custom = customBlocks.find((c) => c.id === b.customBlockId);
  const name = custom ? customName(custom, uiLang) : blockLabel(b.type, uiLang);
  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="inspector">
      <div className="shrink-0 border-b border-line px-3 pb-2 pt-2.5">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-bold">{name}</span>
          <span className="ml-auto flex gap-1">
            <Chip ok={missingRu === 0}>RU</Chip>
            <Chip ok={missingUz === 0}>UZ</Chip>
          </span>
        </div>
        <div className="mt-2 flex gap-1.5">
          <div className="flex-1">
            <Segmented
              value={tab}
              onChange={(v) => set({ inspectorTab: v })}
              testId="insp-tabs"
              options={[
                { value: 'content', label: t('insp.content') },
                { value: 'design', label: t('insp.design') },
              ]}
            />
          </div>
          <Btn variant="line" icon="sparkle" title={t('insp.translateBlock')} disabled={aiBusy} onClick={() => translateBlock(b)} data-testid="translate-block" />
        </div>
      </div>
      <div className="u-scroll min-h-0 flex-1 overflow-y-auto" data-testid="inspector-scroll">
        {tab === 'content' ? <ContentTab b={b} /> : <DesignTab b={b} />}
      </div>
    </div>
  );
}
