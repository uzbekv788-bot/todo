'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motionOf } from '@/lib/blocks';
import { editedText, renderCustomHtml } from '@/lib/customBlock';
import type { Block, Item } from '@/lib/types';
import { formatUZS } from '@/lib/utils';
import { useRender } from './context';
import { Txt, textOf } from './Txt';

function list(b: Block, lang: 'ru' | 'uz', key: string): Record<string, string>[] {
  const own = b.content[lang]?.[key];
  const ru = b.content.ru?.[key];
  const arr = Array.isArray(own) && own.length ? own : Array.isArray(ru) ? ru : [];
  return arr as Record<string, string>[];
}

function Section({ b, children, as = 'section' }: { b: Block; children: ReactNode; as?: 'section' | 'header' | 'footer' }) {
  const Tag = as;
  const m = motionOf(b);
  return (
    <Tag id={`b-${b.id}`} className={`s s-${b.type}`} data-block={b.id} data-motion={m.motion} data-speed={m.speed} data-hover={m.hover ? '' : undefined} data-parallax={m.parallax ? '' : undefined} data-count={b.type === 'stats' ? '' : undefined}>
      <div className="s-bgimg" aria-hidden="true" />
      <div id={b.type} style={{ position: 'absolute', top: 0 }} />
      <div className="s-in">{children}</div>
    </Tag>
  );
}

function Head({ b, h = 'h2', size = 'h-xl' }: { b: Block; h?: 'h1' | 'h2'; size?: string }) {
  return (
    <div className="s-head">
      <Txt b={b} path="eyebrow" as="p" className="eyebrow" />
      <Txt b={b} path="title" as={h} className={size} always multiline />
      <Txt b={b} path="subtitle" as="p" className="lead" multiline />
    </div>
  );
}

function LangSwitch() {
  const { mode, lang } = useRender();
  if (mode !== 'static') return null;
  return (
    <div className="lang-sw" role="group" aria-label="Language">
      <button type="button" data-lang="ru" aria-pressed={lang === 'ru'}>RU</button>
      <button type="button" data-lang="uz" aria-pressed={lang === 'uz'}>UZ</button>
    </div>
  );
}

function Navbar({ b }: { b: Block }) {
  const { lang } = useRender();
  const links = list(b, lang, 'links');
  return (
    <Section b={b} as="header">
      <div className="nav-in">
        <Txt b={b} path="brand" as="a" className="nav-brand" href="index.html" always />
        <nav className="nav-links">
          {links.map((l, i) => (
            <Txt key={i} b={b} path={`links.${i}.label`} as="a" href={l.href || '#'} />
          ))}
        </nav>
        <Txt b={b} path="cta" as="a" className="btn btn-sm" href="#contacts" />
        <LangSwitch />
      </div>
    </Section>
  );
}

function Hero({ b }: { b: Block }) {
  const { resolveAsset } = useRender();
  const img = b.media.image;
  return (
    <Section b={b}>
      <div className="split">
        <div className="split-text">
          <Txt b={b} path="eyebrow" as="p" className="eyebrow" />
          <Txt b={b} path="title" as="h1" className="h-xl" always multiline />
          <Txt b={b} path="subtitle" as="p" className="lead" multiline />
          <div className="actions">
            <Txt b={b} path="primary" as="a" className="btn" href="#contacts" />
            <Txt b={b} path="secondary" as="a" className="btn btn-ghost" href="#features" />
          </div>
        </div>
        {img ? (
          <div className="split-media">
            <img className="media-img" src={resolveAsset(img)} alt="" loading="lazy" />
          </div>
        ) : null}
      </div>
    </Section>
  );
}

function Features({ b }: { b: Block }) {
  const { lang } = useRender();
  const items = list(b, lang, 'items');
  return (
    <Section b={b}>
      <Head b={b} />
      <div className="sgrid">
        {items.map((_, i) => (
          <div className="card" key={i}>
            <span className="num">{String(i + 1).padStart(2, '0')}</span>
            <Txt b={b} path={`items.${i}.title`} as="h3" className="h-sm" always />
            <Txt b={b} path={`items.${i}.text`} as="p" className="muted" multiline />
          </div>
        ))}
      </div>
    </Section>
  );
}

function ItemCard({ item, b }: { item: Item; b: Block }) {
  const { lang, project, resolveAsset, itemHref, mode } = useRender();
  const cat = project.categories.find((c) => c.id === item.categoryId);
  const t = (r: Record<'ru' | 'uz', string>) => r[lang] || r.ru;
  const i18n = (k: string) => (mode === 'static' ? { 'data-i18n': k } : {});
  return (
    <a className="item-card" href={itemHref(item)} data-cat={item.categoryId}>
      <div className="item-img">
        {item.image ? <img src={resolveAsset(item.image)} alt="" loading="lazy" /> : null}
        {t(item.badge) ? (
          <span className="badge" {...i18n(`item.${item.id}.badge`)}>
            {t(item.badge)}
          </span>
        ) : null}
      </div>
      <div className="item-body">
        <span className="item-meta">
          {cat ? <span {...i18n(`cat.${cat.id}`)}>{t(cat.name)}</span> : null}
          {item.kind === 'article' ? ` · ${item.date.split('-').reverse().join('.')}` : ''}
        </span>
        <h3 {...i18n(`item.${item.id}.title`)}>{t(item.title)}</h3>
        <p {...i18n(`item.${item.id}.excerpt`)}>{t(item.excerpt)}</p>
        <div className="item-foot">
          {item.kind === 'product' && item.price ? (
            <span className="price" {...i18n(`item.${item.id}.price`)}>
              {formatUZS(item.price, lang)}
            </span>
          ) : (
            <span />
          )}
          <span className="more" {...i18n(`${b.id}.moreLabel`)}>
            {textOf(b, lang, 'moreLabel') || textOf(b, 'ru', 'moreLabel')}
          </span>
        </div>
      </div>
    </a>
  );
}

function Feed({ b }: { b: Block }) {
  const { project, mode, lang } = useRender();
  const [active, setActive] = useState('all');
  const limit = Number(b.props.limit ?? 6) || 6;
  const items = project.items.filter((i) => i.published).slice(0, limit);
  const usedCats = project.categories.filter((c) => items.some((i) => i.categoryId === c.id));
  const showFilter = b.props.showFilter !== false && usedCats.length > 1;
  return (
    <Section b={b}>
      <Head b={b} />
      {showFilter ? (
        <div className="chips" data-filter-group="">
          <button type="button" className="chip" data-filter="all" aria-pressed={active === 'all'} onClick={() => setActive('all')}>
            {mode === 'static' ? (
              <span data-i18n={`${b.id}.allLabel`}>{textOf(b, lang, 'allLabel') || textOf(b, 'ru', 'allLabel')}</span>
            ) : (
              textOf(b, lang, 'allLabel') || textOf(b, 'ru', 'allLabel')
            )}
          </button>
          {usedCats.map((c) => (
            <button key={c.id} type="button" className="chip" data-filter={c.id} aria-pressed={active === c.id} onClick={() => setActive(c.id)}>
              <span data-i18n={mode === 'static' ? `cat.${c.id}` : undefined}>{c.name[lang] || c.name.ru}</span>
            </button>
          ))}
        </div>
      ) : null}
      {items.length ? (
        <div className="sgrid">
          {items.map((it) => (
            <div key={it.id} hidden={mode === 'edit' && active !== 'all' && it.categoryId !== active} style={{ display: 'contents' }}>
              <ItemCard item={it} b={b} />
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">{lang === 'uz' ? 'Yozuvlar yo‘q — ularni «Yozuvlar» bo‘limida qo‘shing' : 'Записей нет — добавьте их в разделе «Записи»'}</div>
      )}
    </Section>
  );
}

function About({ b }: { b: Block }) {
  const { lang, resolveAsset } = useRender();
  const bullets = list(b, lang, 'bullets');
  const img = b.media.image;
  return (
    <Section b={b}>
      <div className="split">
        <div className="split-text">
          <Txt b={b} path="eyebrow" as="p" className="eyebrow" />
          <Txt b={b} path="title" as="h2" className="h-xl" always multiline />
          <Txt b={b} path="text" as="p" className="about-text" multiline />
          {bullets.length ? (
            <ul className="bullets">
              {bullets.map((_, i) => (
                <Txt key={i} b={b} path={`bullets.${i}.text`} as="li" />
              ))}
            </ul>
          ) : null}
          <div className="actions">
            <Txt b={b} path="button" as="a" className="btn" href="#contacts" />
          </div>
        </div>
        {img ? (
          <div className="split-media">
            <img className="media-img" src={resolveAsset(img)} alt="" loading="lazy" />
          </div>
        ) : null}
      </div>
    </Section>
  );
}

function Stats({ b }: { b: Block }) {
  const { lang } = useRender();
  const items = list(b, lang, 'items');
  return (
    <Section b={b}>
      {textOf(b, 'ru', 'title') ? <Head b={b} size="h-lg" /> : null}
      <div className="sgrid">
        {items.map((_, i) => (
          <div className="stat" key={i}>
            <Txt b={b} path={`items.${i}.value`} as="div" className="stat-v" always />
            <Txt b={b} path={`items.${i}.label`} as="div" className="stat-l" />
          </div>
        ))}
      </div>
    </Section>
  );
}

function Testimonials({ b }: { b: Block }) {
  const { lang } = useRender();
  const items = list(b, lang, 'items');
  return (
    <Section b={b}>
      <Head b={b} />
      <div className="sgrid">
        {items.map((_, i) => (
          <figure className="card" key={i} style={{ margin: 0 }}>
            <Txt b={b} path={`items.${i}.quote`} as="blockquote" className="quote" multiline />
            <figcaption className="person">
              <Txt b={b} path={`items.${i}.name`} />
              <Txt b={b} path={`items.${i}.role`} as="span" />
            </figcaption>
          </figure>
        ))}
      </div>
    </Section>
  );
}

function Pricing({ b }: { b: Block }) {
  const { lang, mode } = useRender();
  const items = list(b, lang, 'items');
  const hl = Number(b.props.highlight ?? -1);
  return (
    <Section b={b}>
      <Head b={b} />
      <div className="sgrid">
        {items.map((it, i) => (
          <div className={`card price-card${i === hl ? ' hl' : ''}`} key={i}>
            <Txt b={b} path={`items.${i}.name`} as="h3" className="h-sm" always />
            <div className="price-v">
              <Txt b={b} path={`items.${i}.price`} />
              <Txt b={b} path={`items.${i}.period`} as="small" />
            </div>
            <ul className="price-f" data-i18n-lines={mode === 'static' ? `${b.id}.items.${i}.features` : undefined}>
              {(it.features || '')
                .split('\n')
                .filter(Boolean)
                .map((line, k) => (
                  <li key={k}>{line}</li>
                ))}
            </ul>
            <Txt b={b} path={`items.${i}.cta`} as="a" className={`btn${i === hl ? '' : ' btn-ghost'}`} href="#contacts" />
          </div>
        ))}
      </div>
    </Section>
  );
}

function Cta({ b }: { b: Block }) {
  return (
    <Section b={b}>
      <Txt b={b} path="title" as="h2" className="h-xl" always multiline />
      <Txt b={b} path="text" as="p" className="lead" multiline />
      <div className="actions">
        <Txt b={b} path="button" as="a" className="btn" href="#contacts" />
      </div>
      <Txt b={b} path="note" as="p" className="cta-note" />
    </Section>
  );
}

function Contacts({ b }: { b: Block }) {
  const { lang, mode: ctxMode } = useRender();
  const labels =
    lang === 'uz'
      ? { address: 'Manzil', phone: 'Telefon', email: 'E-mail', hours: 'Ish vaqti' }
      : { address: 'Адрес', phone: 'Телефон', email: 'E-mail', hours: 'Часы работы' };
  return (
    <Section b={b}>
      <Head b={b} />
      <div className="sgrid">
        {(['address', 'phone', 'email', 'hours'] as const).map((k) => (
          <div className="card" key={k}>
            <div className="contact-l" data-i18n={ctxMode === 'static' ? `ui.${k}` : undefined}>
              {labels[k]}
            </div>
            <Txt b={b} path={k} as="div" className="contact-v" multiline always />
          </div>
        ))}
      </div>
    </Section>
  );
}

function Footer({ b }: { b: Block }) {
  const { lang } = useRender();
  const links = list(b, lang, 'links');
  return (
    <Section b={b} as="footer">
      <div className="foot">
        <div>
          <Txt b={b} path="brand" as="div" className="foot-brand" always />
          <Txt b={b} path="text" as="p" className="muted" multiline />
        </div>
        <nav className="foot-links">
          {links.map((l, i) => (
            <Txt key={i} b={b} path={`links.${i}.label`} as="a" href={l.href || '#'} />
          ))}
        </nav>
      </div>
      <Txt b={b} path="copyright" as="div" className="foot-copy" />
    </Section>
  );
}

function Custom({ b }: { b: Block }) {
  const ctx = useRender();
  const custom = b.customBlockId ? ctx.customBlocks[b.customBlockId] : undefined;
  const ref = useRef<HTMLDivElement>(null);
  const values = (b.content[ctx.lang] ?? {}) as Record<string, string>;
  const fallback = (b.content.ru ?? {}) as Record<string, string>;
  const html = useMemo(
    () =>
      custom
        ? renderCustomHtml(custom.html, values, fallback, {
            resolveAsset: ctx.resolveAsset,
            i18nPrefix: ctx.mode === 'static' ? b.id : undefined,
          })
        : '',
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [custom, JSON.stringify(values), JSON.stringify(fallback), ctx.mode, b.id],
  );
  const { mode, onText, lang } = ctx;

  useEffect(() => {
    if (mode !== 'edit' || !ref.current) return;
    const els = Array.from(ref.current.querySelectorAll<HTMLElement>('[data-field]')).filter((el) => el.tagName !== 'IMG');
    const cleanups: (() => void)[] = [];
    for (const el of els) {
      const key = el.dataset.field!;
      el.contentEditable = 'true';
      el.spellcheck = false;
      el.classList.add('ed-text');
      if (!values[key] && fallback[key]) el.dataset.missing = 'true';
      const onBlur = () => {
        const next = editedText(el).trim();
        if (next !== (values[key] ?? '')) onText?.(b.id, key, next);
      };
      const onKey = (e: KeyboardEvent) => {
        e.stopPropagation();
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          el.blur();
        }
      };
      el.addEventListener('blur', onBlur);
      el.addEventListener('keydown', onKey);
      cleanups.push(() => {
        el.removeEventListener('blur', onBlur);
        el.removeEventListener('keydown', onKey);
      });
    }
    return () => cleanups.forEach((c) => c());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html, mode, lang]);

  if (!custom) {
    return (
      <Section b={b}>
        <div className="empty">{ctx.lang === 'uz' ? 'Chrome bloki topilmadi' : 'Блок из Chrome не найден'}</div>
      </Section>
    );
  }
  return (
    <Section b={b}>
      <div ref={ref} className={`cb${b.adaptPalette ? ' adapt' : ''}`} data-custom={custom.id} dangerouslySetInnerHTML={{ __html: html }} />
    </Section>
  );
}

export function SiteBlock({ b }: { b: Block }) {
  switch (b.type) {
    case 'navbar':
      return <Navbar b={b} />;
    case 'hero':
      return <Hero b={b} />;
    case 'features':
      return <Features b={b} />;
    case 'feed':
      return <Feed b={b} />;
    case 'about':
      return <About b={b} />;
    case 'stats':
      return <Stats b={b} />;
    case 'testimonials':
      return <Testimonials b={b} />;
    case 'pricing':
      return <Pricing b={b} />;
    case 'cta':
      return <Cta b={b} />;
    case 'contacts':
      return <Contacts b={b} />;
    case 'footer':
      return <Footer b={b} />;
    case 'custom':
      return <Custom b={b} />;
    default:
      return null;
  }
}

export function ItemPage({ item, article, navbar, footer }: { item: Item; article: Block; navbar?: Block; footer?: Block }) {
  const { lang, project, resolveAsset } = useRender();
  const cat = project.categories.find((c) => c.id === item.categoryId);
  const t = (r: Record<'ru' | 'uz', string>) => r[lang] || r.ru;
  return (
    <>
      {navbar ? <SiteBlock b={navbar} /> : null}
      <section id={`b-${article.id}`} className="s s-item">
        <div className="s-in article">
          <a className="back" href="../index.html" data-i18n="ui.back">
            {lang === 'uz' ? '← Orqaga' : '← Назад'}
          </a>
          <p className="item-meta">
            {cat ? <span data-i18n={`cat.${cat.id}`}>{t(cat.name)}</span> : null}
            {item.kind === 'article' ? ` · ${item.date.split('-').reverse().join('.')}` : ''}
          </p>
          <h1 className="h-xl" data-i18n={`item.${item.id}.title`} style={{ marginTop: 12 }}>
            {t(item.title)}
          </h1>
          {item.kind === 'product' && item.price ? (
            <p className="price" style={{ fontSize: 26, marginTop: 16 }} data-i18n={`item.${item.id}.price`}>
              {formatUZS(item.price, lang)}
            </p>
          ) : null}
          {item.image ? <img className="article-img" src={resolveAsset(item.image)} alt="" /> : null}
          <p className="lead" data-i18n={`item.${item.id}.excerpt`} style={{ marginInline: 0 }}>
            {t(item.excerpt)}
          </p>
          <div className="article-body" data-i18n={`item.${item.id}.body`} style={{ marginTop: 24 }}>
            {t(item.body)}
          </div>
        </div>
      </section>
      {footer ? <SiteBlock b={footer} /> : null}
    </>
  );
}
