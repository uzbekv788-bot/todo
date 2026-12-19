'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ImageUploader } from '@/components/studio/ImageUploader';
import { StatusLine } from '@/components/studio/Overlays';
import { Logo, UiLangSwitch } from '@/components/studio/TopBar';
import { Icon } from '@/components/ui/Icon';
import { Btn, Chip, Field, Segmented, SlideOver, TextInput, Toggle, cx } from '@/components/ui/controls';
import { api } from '@/lib/api';
import { itemMissing } from '@/lib/completeness';
import { translate } from '@/lib/i18n';
import { useStudio, useT } from '@/lib/store';
import type { Category, Item, Lang } from '@/lib/types';
import { formatUZS, slugify, uid } from '@/lib/utils';
import { useProjectSync } from '@/lib/useProjectSync';

type Tab = 'article' | 'product' | 'categories';

function newItem(kind: Item['kind'], categoryId: string): Item {
  return {
    id: uid('i'),
    slug: `${kind === 'product' ? 'tovar' : 'statya'}-${Date.now().toString(36).slice(-4)}`,
    kind,
    categoryId,
    image: '',
    price: kind === 'product' ? 100000 : undefined,
    title: { ru: '', uz: '' },
    excerpt: { ru: '', uz: '' },
    body: { ru: '', uz: '' },
    badge: { ru: '', uz: '' },
    date: new Date().toISOString().slice(0, 10),
    published: true,
  };
}

function ItemEditor({ item, onClose }: { item: Item; onClose: () => void }) {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const uiLang = useStudio((s) => s.uiLang);
  const { upsertItem, removeItem, notify, set } = useStudio.getState();
  const aiBusy = useStudio((s) => s.aiBusy);
  const it = project.items.find((x) => x.id === item.id) ?? item;
  const patch = (p: Partial<Item>) => upsertItem({ ...it, ...p });
  const loc = (k: 'title' | 'excerpt' | 'body' | 'badge', l: Lang, v: string) => {
    const next = { ...it, [k]: { ...it[k], [l]: v } };
    if (k === 'title' && l === 'ru' && (!it.title.ru || it.slug === slugify(it.title.ru) || /^(tovar|statya)-/.test(it.slug))) next.slug = slugify(v);
    upsertItem(next);
  };
  const aiTranslate = async () => {
    set({ aiBusy: true });
    notify(translate(uiLang, 'ai.working'));
    try {
      const src = { title: it.title.ru, excerpt: it.excerpt.ru, body: it.body.ru, badge: it.badge.ru };
      const { result } = await api.translate(src, 'ru', 'uz');
      upsertItem({ ...it, title: { ...it.title, uz: result.title }, excerpt: { ...it.excerpt, uz: result.excerpt }, body: { ...it.body, uz: result.body }, badge: { ...it.badge, uz: result.badge } });
      notify(translate(uiLang, 'ai.done'), 'ok');
    } catch (e) {
      const msg = (e as Error).message;
      notify(/not configured|not set/i.test(msg) ? translate(uiLang, 'ai.noKeys') : `${translate(uiLang, 'ai.fail')}: ${msg}`, 'error');
    } finally {
      set({ aiBusy: false });
    }
  };
  const rows: { k: 'title' | 'excerpt' | 'body' | 'badge'; label: string; multi?: boolean; rows?: number }[] = [
    { k: 'title', label: t('cms.fTitle') },
    { k: 'excerpt', label: t('cms.fExcerpt'), multi: true, rows: 2 },
    { k: 'body', label: t('cms.fBody'), multi: true, rows: 8 },
    { k: 'badge', label: t('cms.fBadge') },
  ];
  return (
    <SlideOver
      open
      onClose={onClose}
      width={680}
      testId="item-editor"
      title={
        <span className="flex items-center gap-2">
          {t('cms.edit')} · <span className="font-mono text-xs font-normal text-muted">{it.slug}</span>
          <Chip ok={itemMissing(it, 'ru') === 0}>RU</Chip>
          <Chip ok={itemMissing(it, 'uz') === 0}>UZ</Chip>
        </span>
      }
      footer={
        <>
          <Btn
            variant="danger"
            icon="trash"
            onClick={() => {
              if (window.confirm(t('common.confirmDelete'))) {
                removeItem(it.id);
                onClose();
              }
            }}
          >
            {t('cms.delete')}
          </Btn>
          <span className="flex-1" />
          <Btn variant="line" icon="sparkle" disabled={aiBusy} onClick={aiTranslate} data-testid="item-translate">
            {t('cms.translate')} RU → UZ
          </Btn>
          <Btn variant="solid" icon="check" onClick={onClose} data-testid="item-done">
            {t('cms.save')}
          </Btn>
        </>
      }
    >
      <div className="grid gap-5 p-4">
        <div className="grid grid-cols-[1fr_1fr] gap-x-3 gap-y-3">
          <div className="flex items-center gap-2 font-mono text-2xs font-semibold text-muted">
            <span className="rounded bg-paper-3 px-1.5 py-0.5">RU</span> Русский
          </div>
          <div className="flex items-center gap-2 font-mono text-2xs font-semibold text-muted">
            <span className="rounded bg-accent-soft px-1.5 py-0.5 text-accent-2">UZ</span> Oʻzbekcha
          </div>
          {rows.map((r) =>
            (['ru', 'uz'] as Lang[]).map((l) => (
              <Field key={`${r.k}-${l}`} label={`${r.label} · ${l.toUpperCase()}`}>
                <TextInput value={it[r.k][l]} placeholder={l === 'uz' ? it[r.k].ru : ''} multiline={r.multi} rows={r.rows} onChange={(v) => loc(r.k, l, v)} testId={`item-${r.k}-${l}`} />
              </Field>
            )),
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
          <Field label={t('cms.fSlug')}>
            <TextInput mono value={it.slug} onBlurCommit onChange={(v) => patch({ slug: slugify(v) })} testId="item-slug" />
          </Field>
          <Field label={t('cms.fCategory')}>
            <select value={it.categoryId} onChange={(e) => patch({ categoryId: e.target.value })} className="h-7 rounded border border-line bg-paper-2 px-1.5 text-sm outline-none focus:border-ink" data-testid="item-category">
              <option value="">{t('cms.noCategory')}</option>
              {project.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name[uiLang] || c.name.ru}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('cms.fKind')}>
            <Segmented
              value={it.kind}
              onChange={(v) => patch({ kind: v, price: v === 'product' ? it.price ?? 100000 : it.price })}
              options={[
                { value: 'article', label: t('cms.articles') },
                { value: 'product', label: t('cms.products') },
              ]}
            />
          </Field>
          {it.kind === 'product' ? (
            <Field label={t('cms.fPrice')} hint={formatUZS(it.price, uiLang)}>
              <input
                type="number"
                min={0}
                step={1000}
                value={it.price ?? 0}
                onChange={(e) => patch({ price: Number(e.target.value) })}
                className="h-7 rounded border border-line bg-paper-2 px-2 text-right font-mono text-xs outline-none focus:border-ink"
                data-testid="item-price"
              />
            </Field>
          ) : (
            <Field label={t('cms.fDate')}>
              <input type="date" value={it.date} onChange={(e) => patch({ date: e.target.value })} className="h-7 rounded border border-line bg-paper-2 px-2 font-mono text-xs outline-none focus:border-ink" />
            </Field>
          )}
          <div className="col-span-2">
            <Toggle label={t('cms.fPublished')} checked={it.published} onChange={(v) => patch({ published: v })} />
          </div>
        </div>
        <Field label={t('cms.fImage')}>
          <ImageUploader value={it.image} onChange={(url) => patch({ image: url })} testId="item-image" />
        </Field>
      </div>
    </SlideOver>
  );
}

function Categories() {
  const t = useT();
  const project = useStudio((s) => s.project)!;
  const { upsertCategory, removeCategory } = useStudio.getState();
  const [ru, setRu] = useState('');
  const [uz, setUz] = useState('');
  const add = () => {
    if (!ru.trim()) return;
    const slug = slugify(ru);
    upsertCategory({ id: `c-${slug}-${Date.now().toString(36).slice(-3)}`, slug, name: { ru: ru.trim(), uz: uz.trim() } });
    setRu('');
    setUz('');
  };
  return (
    <div className="mx-auto max-w-[880px] p-6" data-testid="categories">
      <div className="mb-3 grid grid-cols-[1fr_1fr_auto] items-end gap-2 rounded-lg border border-line bg-paper-2 p-3">
        <Field label={`${t('cms.catName')} · RU`}>
          <TextInput value={ru} onChange={setRu} testId="cat-new-ru" />
        </Field>
        <Field label={`${t('cms.catName')} · UZ`}>
          <TextInput value={uz} onChange={setUz} testId="cat-new-uz" />
        </Field>
        <Btn variant="solid" icon="plus" onClick={add} data-testid="cat-add">
          {t('cms.catAdd')}
        </Btn>
      </div>
      <table className="w-full border-collapse overflow-hidden rounded-lg border border-line bg-paper-2 text-sm">
        <thead>
          <tr className="h-8 border-b border-line text-left text-2xs font-bold uppercase tracking-[0.06em] text-muted">
            <th className="px-3">RU</th>
            <th className="px-3">UZ</th>
            <th className="px-3">slug</th>
            <th className="w-20 px-3 text-right">#</th>
            <th className="w-10" />
          </tr>
        </thead>
        <tbody>
          {project.categories.map((c: Category) => (
            <tr key={c.id} className="h-8 border-b border-line last:border-0 hover:bg-paper" data-testid="cat-row">
              <td className="px-2">
                <input value={c.name.ru} onChange={(e) => upsertCategory({ ...c, name: { ...c.name, ru: e.target.value } })} className="h-7 w-full rounded bg-transparent px-1 outline-none focus:bg-paper-2 focus:ring-1 focus:ring-ink" />
              </td>
              <td className="px-2">
                <input
                  value={c.name.uz}
                  placeholder={c.name.ru}
                  onChange={(e) => upsertCategory({ ...c, name: { ...c.name, uz: e.target.value } })}
                  className={cx('h-7 w-full rounded bg-transparent px-1 outline-none focus:bg-paper-2 focus:ring-1 focus:ring-ink', !c.name.uz && 'placeholder:text-warn')}
                />
              </td>
              <td className="px-3 font-mono text-xs text-muted">{c.slug}</td>
              <td className="px-3 text-right font-mono text-xs">{project.items.filter((i) => i.categoryId === c.id).length}</td>
              <td className="px-1">
                <Btn icon="trash" variant="danger" title={t('common.delete')} onClick={() => window.confirm(t('common.confirmDelete')) && removeCategory(c.id)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Cms() {
  useProjectSync();
  const t = useT();
  const project = useStudio((s) => s.project);
  const uiLang = useStudio((s) => s.uiLang);
  const canUndo = useStudio((s) => s.past.length > 0);
  const { upsertItem, undo } = useStudio.getState();
  const [tab, setTab] = useState<Tab | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [editing, setEditing] = useState<Item | null>(null);
  const activeTab: Tab = tab ?? (project?.niche === 'shop' ? 'product' : 'article');

  const rows = useMemo(() => {
    if (!project || activeTab === 'categories') return [];
    const needle = q.trim().toLowerCase();
    return project.items.filter(
      (i) => i.kind === activeTab && (cat === 'all' || i.categoryId === cat) && (!needle || `${i.title.ru} ${i.title.uz} ${i.slug}`.toLowerCase().includes(needle)),
    );
  }, [project, activeTab, q, cat]);

  if (!project) return <div className="flex h-screen items-center justify-center font-mono text-xs text-muted">Usta Studio…</div>;
  const count = (k: Item['kind']) => project.items.filter((i) => i.kind === k).length;

  return (
    <div className="flex h-screen flex-col" data-testid="cms">
      <header className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-paper-2 px-2.5">
        <Logo />
        <span className="h-5 w-px bg-line" />
        <Link href="/" className="inline-flex h-7 items-center gap-1.5 rounded px-2 text-sm font-semibold text-ink-2 hover:bg-paper-3" data-testid="nav-editor">
          <Icon name="chevron" className="rotate-180" size={14} />
          {t('cms.back')}
        </Link>
        <span className="text-sm font-semibold">{project.name}</span>
        <span className="text-muted-2">/</span>
        <span className="text-sm font-bold">{t('cms.title')}</span>
        <div className="mx-auto w-[360px]">
          <Segmented<Tab>
            value={activeTab}
            onChange={(v) => {
              setTab(v);
              setCat('all');
            }}
            testId="cms-tabs"
            options={[
              { value: 'article', label: `${t('cms.articles')} · ${count('article')}` },
              { value: 'product', label: `${t('cms.products')} · ${count('product')}` },
              { value: 'categories', label: `${t('cms.categories')} · ${project.categories.length}` },
            ]}
          />
        </div>
        <Btn icon="undo" title={t('top.undo')} disabled={!canUndo} onClick={undo} />
        <UiLangSwitch />
      </header>

      <div className="u-scroll min-h-0 flex-1 overflow-y-auto bg-paper" data-testid="cms-scroll">
        {activeTab === 'categories' ? (
          <Categories />
        ) : (
          <div className="mx-auto max-w-[1120px] p-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <div className="flex h-7 w-60 items-center gap-1.5 rounded border border-line bg-paper-2 px-2 focus-within:border-ink">
                <Icon name="search" size={14} className="text-muted" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('cms.search')} className="min-w-0 flex-1 bg-transparent text-sm outline-none" data-testid="cms-search" />
              </div>
              <div className="flex flex-wrap gap-1">
                {[{ id: 'all', name: { ru: t('cms.all'), uz: t('cms.all') } }, ...project.categories].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCat(c.id)}
                    className={cx('h-7 rounded-full border px-2.5 text-xs font-semibold', cat === c.id ? 'border-ink bg-ink text-paper-2' : 'border-line bg-paper-2 text-ink-2 hover:border-line-2')}
                  >
                    {c.name[uiLang] || c.name.ru}
                  </button>
                ))}
              </div>
              <span className="flex-1" />
              <Btn
                variant="accent"
                icon="plus"
                data-testid="cms-new"
                onClick={() => {
                  const it = newItem(activeTab as Item['kind'], cat !== 'all' ? cat : project.categories[0]?.id ?? '');
                  upsertItem(it);
                  setEditing(it);
                }}
              >
                {activeTab === 'product' ? t('cms.newProduct') : t('cms.newArticle')}
              </Btn>
            </div>
            <table className="w-full border-collapse overflow-hidden rounded-lg border border-line bg-paper-2 text-sm" data-testid="cms-table">
              <thead>
                <tr className="h-8 border-b border-line text-left text-2xs font-bold uppercase tracking-[0.06em] text-muted">
                  <th className="w-12 px-3" />
                  <th className="px-3">{t('cms.colTitle')}</th>
                  <th className="px-3">{t('cms.colCategory')}</th>
                  <th className="px-3 text-right">{activeTab === 'product' ? t('cms.colPrice') : t('cms.colDate')}</th>
                  <th className="px-3">{t('cms.colLang')}</th>
                  <th className="px-3">{t('cms.colStatus')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((it) => {
                  const c = project.categories.find((x) => x.id === it.categoryId);
                  return (
                    <tr key={it.id} onClick={() => setEditing(it)} className="h-8 cursor-pointer border-b border-line last:border-0 hover:bg-paper" data-testid="cms-row" data-slug={it.slug}>
                      <td className="px-3 py-1">
                        <div className="h-6 w-9 overflow-hidden rounded-[3px] border border-line bg-paper-3">{it.image ? <img src={it.image} alt="" className="h-full w-full object-cover" /> : null}</div>
                      </td>
                      <td className="max-w-[420px] px-3">
                        <div className="truncate font-semibold">{it.title[uiLang] || it.title.ru || '—'}</div>
                      </td>
                      <td className="px-3 text-xs text-ink-2">{c ? c.name[uiLang] || c.name.ru : <span className="text-muted-2">—</span>}</td>
                      <td className="px-3 text-right font-mono text-xs">{it.kind === 'product' ? formatUZS(it.price, uiLang) : it.date.split('-').reverse().join('.')}</td>
                      <td className="px-3">
                        <span className="flex gap-1">
                          <Chip ok={itemMissing(it, 'ru') === 0}>RU</Chip>
                          <Chip ok={itemMissing(it, 'uz') === 0}>UZ</Chip>
                        </span>
                      </td>
                      <td className="px-3">
                        <span className={cx('inline-flex items-center gap-1.5 text-xs', it.published ? 'text-ok' : 'text-muted')}>
                          <span className={cx('h-1.5 w-1.5 rounded-full', it.published ? 'bg-ok' : 'bg-muted-2')} />
                          {it.published ? t('cms.published') : t('cms.draft')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-10 text-center text-sm text-muted">
                      {t('cms.empty')}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
            <p className="mt-2 font-mono text-2xs text-muted">{rows.length} / {project.items.length}</p>
          </div>
        )}
      </div>
      {editing ? <ItemEditor item={editing} onClose={() => setEditing(null)} /> : null}
      <StatusLine />
    </div>
  );
}
