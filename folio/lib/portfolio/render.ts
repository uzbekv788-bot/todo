/* Генератор статического сайта-портфолио: чистые HTML/CSS/JS-строки без фреймворка.
   Используется для превью (iframe srcDoc), публикации (/p/<slug>) и ZIP-экспорта. */
import { formatRange } from '../defaults';
import { escapeHtml as e } from '../highlight';
import type { ResumeDoc, SiteSettings, SiteSectionId } from '../types';

export interface RenderOpts {
  pdfHref?: string | null;
  /** заменить data:-URL изображений на файлы (для ZIP) */
  assetMap?: Map<string, string>;
}

const TITLES: Record<SiteSectionId, string> = {
  about: 'Обо мне',
  experience: 'Опыт',
  projects: 'Проекты',
  skills: 'Навыки',
  education: 'Образование',
  contacts: 'Контакты',
};

function href(u: string): string {
  const t = u.trim();
  if (!t) return '#';
  if (/^(https?:|mailto:|tel:)/i.test(t)) return e(t);
  if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(t)) return `mailto:${e(t)}`;
  return `https://${e(t.replace(/^\/+/, ''))}`;
}

const nl2p = (s: string) =>
  s
    .split(/\n{2,}/)
    .map((p) => `<p>${e(p).replace(/\n/g, '<br>')}</p>`)
    .join('');

function img(src: string | undefined, opts: RenderOpts): string | null {
  if (!src) return null;
  return opts.assetMap?.get(src) ?? src;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

export function siteSections(doc: ResumeDoc, site: SiteSettings): SiteSectionId[] {
  const d = doc.data;
  const has: Record<SiteSectionId, boolean> = {
    about: !!d.basics.summary.trim(),
    experience: d.experience.length > 0,
    projects: d.projects.length > 0,
    skills: d.skills.length > 0 || d.languages.length > 0,
    education: d.education.length + d.courses.length + d.certificates.length > 0,
    contacts: true,
  };
  return site.sections.filter((s) => s.visible && has[s.id]).map((s) => s.id);
}

function sectionHtml(id: SiteSectionId, doc: ResumeDoc, site: SiteSettings, n: number, opts: RenderOpts): string {
  const d = doc.data;
  const label = `<div class="sec-label rv"><span class="num">${String(n).padStart(2, '0')}</span><h2>${TITLES[id]}</h2></div>`;
  let body = '';
  switch (id) {
    case 'about':
      body = `<div class="about rv">${nl2p(d.basics.summary)}</div>`;
      break;
    case 'experience':
      body = `<ol class="timeline">${d.experience
        .map(
          (x) => `<li class="rv">
  <div class="tl-date">${e(formatRange(x.start, x.end, x.current, doc.locale))}</div>
  <div class="tl-body"><h3>${e(x.position)}</h3><div class="tl-org">${e(x.company)}${x.city ? ` · ${e(x.city)}` : ''}</div>
  ${x.description ? `<p>${e(x.description)}</p>` : ''}
  ${x.achievements.filter((a) => a.trim()).length ? `<ul>${x.achievements.filter((a) => a.trim()).map((a) => `<li>${e(a)}</li>`).join('')}</ul>` : ''}</div>
</li>`,
        )
        .join('')}</ol>`;
      break;
    case 'projects':
      body = `<div class="gallery">${d.projects
        .map((p, i) => {
          const src = img(p.image, opts);
          return `<article class="proj rv" style="--i:${i}">
  <div class="proj-cover">${src ? `<img src="${e(src)}" alt="${e(p.name)}" loading="lazy">` : `<span>${e(initials(p.name) || '◆')}</span>`}</div>
  <div class="proj-body"><h3>${e(p.name)}</h3>${p.role ? `<div class="proj-role">${e(p.role)}</div>` : ''}
  ${p.description ? `<p>${e(p.description)}</p>` : ''}
  ${p.tags.length ? `<div class="chips">${p.tags.map((t) => `<span>${e(t)}</span>`).join('')}</div>` : ''}
  ${p.url ? `<a class="proj-link" href="${href(p.url)}" target="_blank" rel="noopener">Открыть проект →</a>` : ''}</div>
</article>`;
        })
        .join('')}</div>`;
      break;
    case 'skills': {
      const groups = new Map<string, string[]>();
      d.skills.forEach((s) => groups.set(s.group || 'Навыки', [...(groups.get(s.group || 'Навыки') ?? []), s.name]));
      body = `<div class="skills">${Array.from(groups)
        .map(([g, list]) => `<div class="skill-group rv"><h3>${e(g)}</h3><div class="chips">${list.map((s) => `<span>${e(s)}</span>`).join('')}</div></div>`)
        .join('')}${
        d.languages.length
          ? `<div class="skill-group rv"><h3>Языки</h3><ul class="langs">${d.languages.map((l) => `<li><b>${e(l.name)}</b><span>${e(l.level)}</span></li>`).join('')}</ul></div>`
          : ''
      }</div>`;
      break;
    }
    case 'education':
      body = `<div class="edu">${[
        ...d.education.map(
          (x) => `<div class="edu-item rv"><div class="tl-date">${e(formatRange(x.start, x.end, false, doc.locale))}</div><h3>${e(x.institution)}</h3><p>${e([x.degree, x.field].filter(Boolean).join(', '))}</p></div>`,
        ),
        ...d.courses.map((c) => `<div class="edu-item rv"><div class="tl-date">${e(c.year)}</div><h3>${e(c.name)}</h3><p>${e(c.provider)}</p></div>`),
        ...d.certificates.map((c) => `<div class="edu-item rv"><div class="tl-date">${e(c.year)}</div><h3>${e(c.name)}</h3><p>${e(c.issuer)}</p></div>`),
      ].join('')}</div>`;
      break;
    case 'contacts': {
      const b = d.basics;
      const items = [
        b.email && `<a href="mailto:${e(b.email)}"><small>E-mail</small>${e(b.email)}</a>`,
        b.phone && `<a href="tel:${e(b.phone.replace(/[^\d+]/g, ''))}"><small>Телефон</small>${e(b.phone)}</a>`,
        b.website && `<a href="${href(b.website)}" target="_blank" rel="noopener"><small>Сайт</small>${e(b.website)}</a>`,
        ...b.socials.filter((s) => s.url).map((s) => `<a href="${href(s.url)}" target="_blank" rel="noopener"><small>${e(s.label)}</small>${e(s.url)}</a>`),
      ].filter(Boolean);
      body = `<div class="contact-grid rv">${items.join('')}</div>${
        opts.pdfHref ? `<a class="btn-main rv" href="${e(opts.pdfHref)}" download>Скачать резюме (PDF)</a>` : ''
      }`;
      break;
    }
  }
  return `<section id="${id}" class="sec sec-${id}">${label}<div class="sec-body">${body}</div></section>`;
}

export function renderSite(doc: ResumeDoc, site: SiteSettings, opts: RenderOpts = {}) {
  const b = doc.data.basics;
  const ids = siteSections(doc, site);
  const photo = doc.design.showPhoto !== false ? img(b.photo, opts) : null;
  const nav = ids.map((id) => `<a href="#${id}">${TITLES[id]}</a>`).join('');
  const title = `${b.fullName || 'Портфолио'}${b.title ? ` — ${b.title}` : ''}`;
  const fontParam = encodeURIComponent(site.font).replace(/%20/g, '+');

  const body = `
<header class="nav"><div class="wrap nav-in">
  <a class="logo" href="#top">${e(initials(b.fullName) || 'CV')}</a>
  <button class="burger" aria-label="Меню" aria-expanded="false"><i></i><i></i></button>
  <nav class="links">${nav}</nav>
</div></header>
<main id="top">
<section class="hero"><div class="wrap hero-in">
  <div class="hero-text">
    ${b.city ? `<div class="kicker rv">${e(b.city)}</div>` : ''}
    <h1 class="rv">${e(b.fullName || 'Имя Фамилия')}</h1>
    ${b.title ? `<p class="lead rv">${e(b.title)}</p>` : ''}
    <div class="cta rv">
      ${b.email ? `<a class="btn-main" href="mailto:${e(b.email)}">Написать мне</a>` : ''}
      ${opts.pdfHref ? `<a class="btn-sub" href="${e(opts.pdfHref)}" download>Скачать резюме</a>` : ''}
    </div>
  </div>
  ${photo ? `<div class="hero-photo rv"><img src="${e(photo)}" alt="${e(b.fullName)}"></div>` : ''}
</div></section>
<div class="wrap">${ids.map((id, i) => sectionHtml(id, doc, site, i + 1, opts)).join('')}</div>
</main>
<footer class="foot"><div class="wrap">© ${new Date().getFullYear()} ${e(b.fullName)} · Сделано в Folio</div></footer>`;

  const html = (css: string, js: string) => `<!DOCTYPE html>
<html lang="${e(doc.locale || 'ru')}" data-anim="${site.animation}" data-tpl="${site.template}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(b.summary.slice(0, 160))}">
<meta property="og:title" content="${e(title)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=${fontParam}:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap&subset=cyrillic" rel="stylesheet">
${css}
</head>
<body>${body}
${js}
</body>
</html>`;

  const css = siteCss(site);
  const js = SITE_JS;
  return {
    css,
    js,
    /** самодостаточный HTML (превью, публикация) */
    inline: html(`<style>${css}</style>`, `<script>${js}</script>`),
    /** HTML со ссылками на styles.css / script.js (ZIP) */
    linked: html('<link rel="stylesheet" href="styles.css">', '<script src="script.js" defer></script>'),
  };
}

export const SITE_JS = `(function(){
document.documentElement.classList.add('js');
var b=document.querySelector('.burger'),n=document.querySelector('.nav');
if(b)b.addEventListener('click',function(){var o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)});
document.querySelectorAll('.links a').forEach(function(a){a.addEventListener('click',function(){n.classList.remove('open')})});
var els=document.querySelectorAll('.rv');
var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(document.documentElement.dataset.anim==='none'||reduce||!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.05});
els.forEach(function(e){io.observe(e)});
window.addEventListener('scroll',function(){n.classList.toggle('scrolled',window.scrollY>10)},{passive:true});
})();`;

function siteCss(site: SiteSettings): string {
  const a = site.accent;
  const font = `'${site.font}', system-ui, -apple-system, 'Segoe UI', sans-serif`;
  const base = `
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:72px}
body{margin:0;font-family:${font};font-size:17px;line-height:1.6;-webkit-font-smoothing:antialiased;background:var(--bg);color:var(--fg)}
:root{--accent:${a};--mono:'JetBrains Mono',ui-monospace,monospace}
a{color:inherit}img{max-width:100%;display:block}
.wrap{max-width:1120px;margin:0 auto;padding:0 28px}
h1,h2,h3{margin:0;line-height:1.1}p{margin:0 0 .8em}
.nav{position:sticky;top:0;z-index:10;background:color-mix(in srgb,var(--bg) 86%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid transparent;transition:border-color .2s}
.nav.scrolled{border-bottom-color:var(--line)}
.nav-in{display:flex;align-items:center;gap:24px;height:64px}
.logo{font-weight:700;text-decoration:none;font-size:15px;letter-spacing:.04em;width:38px;height:38px;display:grid;place-items:center;border:1.5px solid currentColor;border-radius:50%}
.links{margin-left:auto;display:flex;gap:22px;font-size:14.5px}.links a{text-decoration:none;opacity:.75}.links a:hover{opacity:1;color:var(--accent)}
.burger{display:none;margin-left:auto;background:none;border:0;width:40px;height:40px;cursor:pointer;color:inherit}
.burger i{display:block;height:2px;background:currentColor;margin:6px 8px;transition:transform .2s}
.nav.open .burger i:first-child{transform:translateY(4px) rotate(45deg)}.nav.open .burger i:last-child{transform:translateY(-4px) rotate(-45deg)}
.hero{padding:96px 0 72px}.hero-in{display:grid;grid-template-columns:1fr auto;gap:56px;align-items:center}
.kicker{font-family:var(--mono);font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--accent);margin-bottom:18px}
.hero h1{font-size:clamp(44px,8vw,96px);letter-spacing:-.035em;font-weight:700}
.lead{font-size:clamp(19px,2.4vw,26px);margin-top:18px;color:var(--muted)}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin-top:34px}
.btn-main,.btn-sub{display:inline-flex;align-items:center;height:48px;padding:0 24px;border-radius:999px;text-decoration:none;font-weight:600;font-size:15px;transition:transform .15s,background .15s}
.btn-main{background:var(--accent);color:#fff}.btn-main:hover{transform:translateY(-2px)}
.btn-sub{border:1.5px solid var(--line-strong)}.btn-sub:hover{border-color:var(--accent);color:var(--accent)}
.hero-photo img{width:min(320px,34vw);aspect-ratio:4/5;object-fit:cover;border-radius:var(--radius)}
.sec{padding:72px 0;border-top:1px solid var(--line);display:grid;grid-template-columns:240px 1fr;gap:40px}
.sec-label .num{font-family:var(--mono);font-size:13px;color:var(--accent)}.sec-label h2{font-size:30px;letter-spacing:-.02em;margin-top:8px}
.about p{font-size:clamp(19px,2.2vw,24px);line-height:1.5}
.timeline{list-style:none;margin:0;padding:0}
.timeline>li{display:grid;grid-template-columns:170px 1fr;gap:24px;padding:0 0 36px}
.tl-date{font-family:var(--mono);font-size:13px;color:var(--muted);padding-top:4px}
.tl-body h3{font-size:21px}.tl-org{color:var(--accent);font-weight:500;margin:4px 0 10px}
.tl-body ul{margin:8px 0 0;padding-left:20px}.tl-body li{margin-bottom:4px}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:22px}
.proj{border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;background:var(--card);display:flex;flex-direction:column;transition:transform .2s,border-color .2s}
.proj:hover{transform:translateY(-4px);border-color:var(--accent)}
.proj-cover{aspect-ratio:16/10;background:color-mix(in srgb,var(--accent) 14%,var(--card));display:grid;place-items:center;overflow:hidden}
.proj-cover img{width:100%;height:100%;object-fit:cover}.proj-cover span{font-size:44px;font-weight:700;color:var(--accent);letter-spacing:-.03em}
.proj-body{padding:20px 22px 22px;display:flex;flex-direction:column;flex:1}.proj-body h3{font-size:20px}
.proj-role{font-family:var(--mono);font-size:12.5px;color:var(--muted);margin:4px 0 10px}.proj-body p{font-size:15.5px}
.proj-link{margin-top:auto;padding-top:8px;color:var(--accent);font-weight:600;text-decoration:none;font-size:15px}
.chips{display:flex;flex-wrap:wrap;gap:8px}.chips span{font-size:14px;padding:5px 12px;border-radius:999px;border:1px solid var(--line-strong)}
.skills{display:grid;gap:28px}.skill-group h3{font-family:var(--mono);font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:500;margin-bottom:12px}
.langs{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.langs li{display:flex;justify-content:space-between;gap:12px;padding:10px 14px;border:1px solid var(--line);border-radius:12px}.langs span{color:var(--muted)}
.edu{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:18px}
.edu-item{padding:20px;border:1px solid var(--line);border-radius:var(--radius);background:var(--card)}.edu-item h3{font-size:18px;margin:6px 0}.edu-item p{color:var(--muted);margin:0}
.contact-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin-bottom:28px}
.contact-grid a{display:flex;flex-direction:column;padding:18px 20px;border:1px solid var(--line);border-radius:var(--radius);text-decoration:none;font-weight:600;word-break:break-all;background:var(--card);transition:border-color .15s}
.contact-grid a:hover{border-color:var(--accent)}.contact-grid small{font-family:var(--mono);font-weight:400;font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.1em;margin-bottom:6px}
.foot{padding:40px 0;font-size:14px;color:var(--muted);border-top:1px solid var(--line)}
.js [data-anim="soft"] .rv,html.js[data-anim="soft"] .rv{opacity:0;transform:translateY(18px);transition:opacity .7s ease,transform .7s ease}
html.js[data-anim="bold"] .rv{opacity:0;transform:translateY(46px) scale(.97);transition:opacity .9s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i,0)*90ms)}
html.js .rv.in{opacity:1;transform:none}
@media (max-width:860px){
 body{font-size:16px}.wrap{padding:0 20px}
 .burger{display:block}.links{display:none;position:absolute;top:64px;left:0;right:0;flex-direction:column;gap:0;background:var(--bg);border-bottom:1px solid var(--line);padding:8px 20px 16px}
 .nav.open .links{display:flex}.links a{padding:12px 0;border-bottom:1px solid var(--line)}
 .hero{padding:56px 0 48px}.hero-in{grid-template-columns:1fr;gap:32px}.hero-photo{order:-1}.hero-photo img{width:140px}
 .sec{grid-template-columns:1fr;gap:20px;padding:52px 0}.timeline>li{grid-template-columns:1fr;gap:4px}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.rv{opacity:1!important;transform:none!important;transition:none!important}}
`;
  const themes: Record<string, string> = {
    atelier: `:root{--bg:#f7f4ee;--fg:#1c1a17;--muted:#6f685c;--line:#e0d9cb;--line-strong:#c9bfac;--card:#fffdf8;--radius:6px}
.hero h1{font-weight:600;font-style:normal}.sec-label h2{font-weight:600}
.hero{border-bottom:1px solid var(--fg)}.sec{border-top:0}.sec+.sec{border-top:1px solid var(--line)}`,
    grid: `:root{--bg:#efefec;--fg:#151515;--muted:#666;--line:#dcdcd6;--line-strong:#c8c8c0;--card:#fff;--radius:22px}
.hero-in{background:#fff;border-radius:28px;padding:56px;border:1px solid var(--line)}.hero{padding:40px 0}
.sec{grid-template-columns:1fr;border-top:0;padding:16px 0}.sec-body{background:#fff;border-radius:28px;padding:40px;border:1px solid var(--line)}
.sec-label{display:flex;align-items:baseline;gap:12px;padding:0 8px}.sec-label h2{font-size:22px;margin:0}
.timeline>li{padding:24px 0;border-bottom:1px solid var(--line)}.timeline>li:last-child{border-bottom:0}
.proj,.edu-item,.contact-grid a,.langs li{background:#f6f6f3;border-color:transparent}
.chips span{background:#f0f0ec;border-color:transparent}
@media (max-width:860px){.hero-in{padding:28px}.sec-body{padding:22px;border-radius:20px}}`,
    mono: `:root{--bg:#0e100f;--fg:#e8eae6;--muted:#8b918a;--line:#232725;--line-strong:#3a403c;--card:#141716;--radius:4px}
body{font-size:16px}.hero h1{font-family:var(--mono);font-weight:500;letter-spacing:-.04em}
.hero h1::before{content:'> ';color:var(--accent)}.sec-label h2{font-family:var(--mono);font-weight:500;font-size:24px}
.sec-label h2::before{content:'# ';color:var(--accent)}.btn-main{color:#0e100f;border-radius:4px}.btn-sub{border-radius:4px}
.chips span{border-radius:4px;font-family:var(--mono);font-size:13px}.logo{border-radius:4px}
.proj-cover{background:repeating-linear-gradient(45deg,var(--card),var(--card) 8px,color-mix(in srgb,var(--accent) 10%,var(--card)) 8px,color-mix(in srgb,var(--accent) 10%,var(--card)) 16px)}`,
  };
  return base + (themes[site.template] ?? themes.atelier);
}
