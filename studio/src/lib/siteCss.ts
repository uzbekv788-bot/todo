import { bpQuery, type CssMode } from './css';

/**
 * Base stylesheet shared by the canvas and the exported site.
 * Every block reads its look from CSS variables emitted by blocksCSS().
 * `@bp-tablet` / `@bp-mobile` are replaced by media or container queries.
 */
const BASE = String.raw`
.site{font-family:var(--bf);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
.site *,.site *::before,.site *::after{box-sizing:border-box}
:where(.site) img{max-width:100%;display:block}
:where(.site) a{color:inherit}
.s{position:relative;width:var(--w);margin:var(--mt) auto var(--mb);padding:var(--pt) var(--px) var(--pb);min-height:var(--minh);background:var(--bg);color:var(--fg);border-radius:var(--r);border:var(--bw) solid var(--bc);box-shadow:var(--sh);opacity:var(--op);display:flex;flex-direction:column;justify-content:var(--jy);font-size:var(--bs);line-height:var(--lh);overflow:hidden;overflow:clip;isolation:isolate}
.s-bgimg{position:absolute;inset:0;background-image:var(--bgimg);background-size:cover;background-position:center;z-index:-1}
.s-bgimg::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,var(--ov))}
.s-in{position:relative;width:100%;max-width:var(--cw);margin:0 auto;text-align:var(--ta)}
.s:not(.s-custom) :is(h1,h2,h3,h4){font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--ls);line-height:1.12;margin:0;text-wrap:balance}
.s:not(.s-custom) p{margin:0}
.h-xl{font-size:var(--hs)}
.h-lg{font-size:calc(var(--hs) * .82)}
.h-md{font-size:max(18px,calc(var(--hs) * .5))}
.h-sm{font-size:max(16px,calc(var(--hs) * .42))}
.eyebrow{display:inline-block;font-size:.78em;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ac);margin-bottom:14px}
.lead{font-size:1.12em;opacity:.78;margin-top:18px;max-width:60ch;margin-left:var(--hml);margin-right:var(--hmr)}
.muted{opacity:.66}
.s-head{max-width:720px;margin:0 var(--hmr) 40px var(--hml);text-align:var(--ta)}
.actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px;justify-content:var(--jx)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 22px;border-radius:var(--rb);background:var(--ac);color:var(--aci);font-weight:700;font-size:15px;text-decoration:none;border:1.5px solid var(--ac);cursor:pointer;transition:filter .14s ease}
.btn:hover{filter:brightness(1.06)}
.btn-ghost{background:transparent;color:var(--fg);border-color:color-mix(in srgb,var(--fg) 28%,transparent)}
.btn-sm{min-height:38px;padding:0 16px;font-size:14px}
.split{display:grid;grid-template-columns:var(--split);gap:var(--gap);align-items:var(--ai)}
.split-media{order:var(--mo)}
.media-img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:var(--rc);background:color-mix(in srgb,var(--fg) 8%,var(--bg))}
.sgrid{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:var(--gap)}
.card{background:color-mix(in srgb,var(--fg) 4%,var(--bg));border:1px solid color-mix(in srgb,var(--fg) 10%,transparent);border-radius:var(--rc);padding:28px;text-align:left}
.card h3{margin-bottom:10px}
.num{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:13px;font-weight:600;color:var(--ac);display:block;margin-bottom:18px}
/* navbar */
.nav-in{display:flex;align-items:center;gap:28px}
.nav-brand{font-family:var(--hf);font-weight:var(--hw);font-size:var(--hs);letter-spacing:var(--ls);text-decoration:none;white-space:nowrap}
.nav-links{display:flex;gap:24px;margin-left:auto;font-size:15px;font-weight:600}
.nav-links a{text-decoration:none;opacity:.8}
.nav-links a:hover{opacity:1}
.lang-sw{display:inline-flex;border:1px solid color-mix(in srgb,var(--fg) 22%,transparent);border-radius:999px;padding:2px;gap:2px;font-size:12px;font-weight:700}
.lang-sw button{all:unset;cursor:pointer;padding:4px 9px;border-radius:999px;color:inherit}
.lang-sw button[aria-pressed="true"]{background:var(--fg);color:var(--bg)}
/* feed */
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:-16px 0 28px;justify-content:var(--jx)}
.chip{all:unset;cursor:pointer;font-size:14px;font-weight:600;padding:7px 14px;border-radius:999px;border:1px solid color-mix(in srgb,var(--fg) 18%,transparent)}
.chip[aria-pressed="true"]{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.item-card{display:flex;flex-direction:column;text-decoration:none;color:inherit;border-radius:var(--rc);overflow:hidden;background:color-mix(in srgb,var(--fg) 4%,var(--bg));border:1px solid color-mix(in srgb,var(--fg) 10%,transparent);text-align:left}
.item-card[hidden]{display:none}
.item-img{position:relative;aspect-ratio:4/3;background:color-mix(in srgb,var(--fg) 8%,var(--bg))}
.item-img img{width:100%;height:100%;object-fit:cover}
.badge{position:absolute;top:12px;left:12px;background:var(--ac);color:var(--aci);font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px}
.item-body{padding:18px 20px 22px;display:flex;flex-direction:column;gap:8px;flex:1}
.item-meta{font-size:12.5px;font-weight:600;opacity:.6;text-transform:uppercase;letter-spacing:.05em}
.item-body h3{font-size:max(17px,calc(var(--hs) * .58));line-height:1.25}
.item-body p{opacity:.72;font-size:.95em}
.item-foot{margin-top:auto;padding-top:10px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.price{font-family:var(--hf);font-weight:800;font-size:18px}
.more{font-weight:700;color:var(--ac);font-size:14px}
.empty{padding:32px;border:1px dashed color-mix(in srgb,var(--fg) 25%,transparent);border-radius:var(--rc);opacity:.7;text-align:center}
/* about */
.bullets{list-style:none;padding:0;margin:22px 0 0;display:grid;gap:10px}
.bullets li{display:flex;gap:12px;align-items:baseline}
.bullets li::before{content:"";flex:none;width:8px;height:8px;border-radius:2px;background:var(--ac);transform:translateY(-1px)}
.about-text{margin-top:18px;opacity:.8;white-space:pre-line}
/* stats */
.stat{text-align:var(--ta)}
.stat-v{font-family:var(--hf);font-weight:var(--hw);font-size:var(--hs);letter-spacing:var(--ls);line-height:1}
.stat-l{margin-top:10px;opacity:.7}
/* testimonials */
.quote{font-size:1.08em;line-height:1.55;margin:0 0 22px}
.quote::before{content:"“";display:block;font-family:var(--hf);font-size:56px;line-height:.6;color:var(--ac);margin-bottom:6px}
.person{font-weight:700}
.person span{display:block;font-weight:500;opacity:.65;font-size:.9em}
/* pricing */
.price-card{display:flex;flex-direction:column;gap:14px;position:relative}
.price-card.hl{border:2px solid var(--ac)}
.price-v{font-family:var(--hf);font-weight:var(--hw);font-size:max(26px,calc(var(--hs) * .9));line-height:1}
.price-v small{font-size:14px;font-weight:500;opacity:.65;margin-left:6px;font-family:var(--bf)}
.price-f{list-style:none;padding:0;margin:0;display:grid;gap:8px;font-size:.95em}
.price-f li{padding-left:22px;position:relative}
.price-f li::before{content:"";position:absolute;left:2px;top:.45em;width:10px;height:6px;border-left:2px solid var(--ac);border-bottom:2px solid var(--ac);transform:rotate(-45deg)}
.price-card .btn{margin-top:auto}
/* cta */
.cta-note{margin-top:16px;font-size:.9em;opacity:.75;font-family:'IBM Plex Mono',ui-monospace,monospace}
/* contacts */
.contact-l{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin-bottom:8px}
.contact-v{font-weight:600;white-space:pre-line}
/* footer */
.foot{display:flex;justify-content:space-between;gap:32px;flex-wrap:wrap;align-items:flex-start}
.foot-brand{font-family:var(--hf);font-weight:var(--hw);font-size:var(--hs)}
.foot-links{display:flex;gap:20px;flex-wrap:wrap;font-weight:600}
.foot-links a{text-decoration:none;opacity:.8}
.foot-copy{margin-top:32px;padding-top:20px;border-top:1px solid color-mix(in srgb,var(--fg) 14%,transparent);font-size:.9em;opacity:.6}
/* item page */
.article{max-width:760px;margin:0 auto}
.article-img{width:100%;border-radius:var(--rc);margin:28px 0;aspect-ratio:16/9;object-fit:cover}
.article-body{white-space:pre-line;font-size:1.08em}
.back{display:inline-block;margin-bottom:24px;font-weight:700;color:var(--ac);text-decoration:none}
/* chrome blocks: scoped preflight so Tailwind markup renders as on the source site */
.cb{font-family:var(--bf);line-height:1.5}
:where(.cb) *,:where(.cb) ::before,:where(.cb) ::after{box-sizing:border-box;border-width:0;border-style:solid;border-color:#e5e7eb}
:where(.cb) :is(h1,h2,h3,h4,h5,h6){font-size:inherit;font-weight:inherit;margin:0;font-family:inherit;letter-spacing:inherit;line-height:inherit}
:where(.cb) :is(p,blockquote,figure,dl,dd){margin:0}
:where(.cb) :is(ul,ol){list-style:none;margin:0;padding:0}
:where(.cb) a{color:inherit;text-decoration:inherit}
:where(.cb) :is(img,svg,video){display:block;vertical-align:middle;max-width:100%;height:auto}
:where(.cb) :is(input,select,textarea){font:inherit}
:where(.cb) button{font:inherit;color:inherit;background:transparent;cursor:pointer;padding:0}
/* "adapt to site palette" */
.cb.adapt{font-family:var(--bf)}
.cb.adapt h1,.cb.adapt h2,.cb.adapt h3,.cb.adapt h4{font-family:var(--thf)}
@adapt-bg
.cb.adapt :is([class*="text-blue-"],[class*="text-indigo-"],[class*="text-violet-"],[class*="text-purple-"],[class*="text-sky-"],[class*="text-cyan-"],[class*="text-teal-"],[class*="text-emerald-"],[class*="text-green-"],[class*="text-orange-"],[class*="text-red-"],[class*="text-rose-"],[class*="text-pink-"],[class*="text-fuchsia-"]){color:var(--t-accent)!important}
.cb.adapt :is([class*="border-blue-"],[class*="border-indigo-"],[class*="border-violet-"],[class*="border-purple-"],[class*="border-sky-"],[class*="border-teal-"],[class*="border-emerald-"],[class*="border-orange-"],[class*="border-rose-"]){border-color:var(--t-accent)!important}
.cb.adapt :is([class*="from-"],[class*="via-"],[class*="to-"]){--tw-gradient-from:var(--t-accent)!important;--tw-gradient-to:var(--t-dark)!important;--tw-gradient-stops:var(--t-accent),var(--t-dark)!important}
.cb.adapt :is(.bg-white){background-color:var(--t-paper)!important}
.cb.adapt :is(.bg-gray-900,.bg-slate-900,.bg-zinc-900,.bg-neutral-900,.bg-black,.bg-gray-950,.bg-slate-950){background-color:var(--t-dark)!important;color:var(--t-dark-ink)}
.cb.adapt :is(.bg-gray-50,.bg-slate-50,.bg-gray-100,.bg-slate-100,.bg-zinc-50,.bg-neutral-50){background-color:var(--t-surface)!important}
.cb.adapt :is(button,a[class*="bg-"],a[class*="rounded"],[class*="btn"]){border-radius:var(--rb)!important}
@motion
@bp-tablet{
  .nav-links{gap:16px}
}
@bp-mobile{
  .nav-in{flex-wrap:wrap;gap:12px 16px}
  .nav-links{order:3;width:100%;margin-left:0;gap:16px;overflow-x:auto;font-size:14px}
  .s-head{margin-bottom:28px}
  .card{padding:22px}
  .actions .btn{flex:1 1 auto}
  .foot{flex-direction:column}
}
`;

/* Exact class names: a substring match on "-50" would also catch bg-blue-500. */
const HUES = 'blue indigo violet purple sky cyan teal emerald green lime orange amber red rose pink fuchsia yellow'.split(' ');
const bgClasses = (shades: number[]) => HUES.flatMap((h) => shades.map((n) => `.bg-${h}-${n}`)).join(',');
const ADAPT_BG = `.cb.adapt :is(${bgClasses([300, 400, 500, 600, 700, 800, 900, 950])}){background-color:var(--t-accent)!important;color:var(--t-accent-ink)!important}
.cb.adapt :is(${bgClasses([50, 100, 200])}){background-color:color-mix(in srgb,var(--t-accent) 12%,var(--t-paper))!important}`;

/* Entrance states exist only under [data-fx-on], set by motion.js, so a page without JS shows everything. */
const MOTION = String.raw`
.s{--md:.8s}
.s[data-speed="fast"]{--md:.45s}
.s[data-speed="slow"]{--md:1.4s}
[data-fx-on] [data-r]{transition:opacity var(--md) cubic-bezier(.2,.7,.1,1),translate var(--md) cubic-bezier(.2,.7,.1,1),scale var(--md) cubic-bezier(.2,.7,.1,1),clip-path var(--md) cubic-bezier(.2,.7,.1,1);transition-delay:calc(var(--i,0)*80ms)}
[data-fx-on] [data-r]:not([data-in]){opacity:0;transition:none}
[data-fx-on] [data-motion="up"] [data-r]:not([data-in]){translate:0 32px}
[data-fx-on] [data-motion="zoom"] [data-r]:not([data-in]){scale:.92}
[data-fx-on] [data-motion="slide"] [data-r]:not([data-in]){translate:-48px 0}
[data-fx-on] [data-motion="slide"] .split-media[data-r]:not([data-in]){translate:48px 0}
[data-fx-on] [data-motion="mask"] [data-r]{clip-path:inset(-10% -10% -15% -10%)}
[data-fx-on] [data-motion="mask"] [data-r]:not([data-in]){clip-path:inset(-10% -10% 100% -10%);translate:0 24px}
[data-fx-on] [data-motion="mask"] .split-media[data-r]:not([data-in]){clip-path:inset(0 0 0 100%);translate:none;scale:1.04}
[data-parallax]>.s-bgimg{inset:-60px 0}
.nav-links a{background:linear-gradient(currentColor,currentColor) left bottom/0 1.5px no-repeat;transition:background-size .25s ease,opacity .15s ease}
.nav-links a:hover{background-size:100% 1.5px}
@media (hover:hover) and (prefers-reduced-motion:no-preference){
[data-hover] :is(.card,.item-card):not([data-r]){transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease}
[data-hover] :is(.card,.item-card):not([data-r]):hover{transform:translateY(-5px);box-shadow:0 18px 36px -18px rgba(0,0,0,.28);border-color:color-mix(in srgb,var(--ac) 45%,transparent)}
[data-hover] .item-img{overflow:hidden}
[data-hover] .item-img img{transition:transform .6s cubic-bezier(.2,.7,.1,1)}
[data-hover] .item-card:hover .item-img img{transform:scale(1.05)}
[data-hover] .btn{transition:filter .14s ease,transform .18s ease}
[data-hover] .btn:hover{transform:translateY(-2px)}
[data-hover] .btn:active{transform:none}
}
/* pinned scroll scenes: one screen tall until motion.js takes over */
.cb [data-pin]{height:calc(var(--vh,1svh)*100)}
[data-fx-on] .cb [data-pin]{height:calc(var(--vh,1svh)*var(--pin,300))}
[data-fx-on] .cb [data-scene="ink"] [data-el="text"]:not(:focus){color:transparent;background:linear-gradient(180deg,var(--t-ink) calc(var(--ink,0%) - 18%),color-mix(in srgb,var(--t-ink) 20%,transparent) var(--ink,0%));-webkit-background-clip:text;background-clip:text}
.cb details{interpolate-size:allow-keywords}
.cb details::details-content{block-size:0;overflow:clip;transition:block-size .35s cubic-bezier(.2,.7,.1,1),content-visibility .35s allow-discrete}
.cb details[open]::details-content{block-size:auto}
.cb summary::-webkit-details-marker{display:none}
[data-fx-on] .cb [data-marquee]{animation:usta-marquee 60s linear infinite}
@keyframes usta-marquee{to{transform:translateX(-50%)}}
@media print{[data-fx-on] [data-r]{opacity:1!important;translate:none!important;scale:none!important;clip-path:none!important}}
`;

export function siteBaseCSS(mode: CssMode): string {
  return BASE.replace('@adapt-bg', ADAPT_BG).replace('@motion', MOTION).replace('@bp-tablet', bpQuery('tablet', mode)).replace('@bp-mobile', bpQuery('mobile', mode));
}
