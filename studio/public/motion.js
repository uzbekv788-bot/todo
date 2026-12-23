/* Usta Studio motion engine: reveal-on-scroll, count-up, background parallax and pinned scroll scenes.
   One file drives both the studio canvas and the exported site (it is appended to app.js).
   Without JS, or with prefers-reduced-motion, every block stays in its finished static state. */
(function (w) {
  'use strict';
  var REVEAL = '.eyebrow,.h-xl,.h-lg,.lead,.about-text,.bullets li,.actions,.split-media,.chips,.card,.item-card,.stat,.foot,.cta-note';
  var TEXTUAL = 'h1,h2,h3,p,li,img,figure,a,button,blockquote';

  function clamp(v, a, b) { return Math.min(b == null ? 1 : b, Math.max(a || 0, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function range(v, a, b) { return clamp((v - a) / (b - a)); }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  function countUp(el) {
    var node = el.firstChild;
    if (!node || node.nodeType !== 3 || document.activeElement === el) return;
    var full = node.nodeValue;
    var m = /^(\D*)(\d[\d\s\u00a0]*\d|\d)(.*)$/.exec(full);
    if (!m || /^[.,\/:\-–]\d/.test(m[3])) return;
    var grouped = /[\s\u00a0]/.test(m[2]);
    var target = parseInt(m[2].replace(/[\s\u00a0]/g, ''), 10);
    if (!(target > 1)) return;
    var start = 0;
    var last = full;
    requestAnimationFrame(function step(now) {
      // someone else changed the text (editing, language switch): leave it alone
      if (el.firstChild !== node || node.nodeValue !== last || document.activeElement === el) {
        if (el.firstChild === node && node.nodeValue === last) node.nodeValue = full;
        return;
      }
      if (!start) start = now;
      var k = clamp((now - start) / 1300);
      var v = Math.round(target * ease(k));
      last = k < 1 ? m[1] + (grouped ? v.toLocaleString('ru-RU') : v) + m[3] : full;
      node.nodeValue = last;
      if (k < 1) requestAnimationFrame(step);
    });
  }

  /* Each scene returns a per-frame function (or nothing) and may register cleanups. */
  var SCENES = {
    /* A framed picture opens to the full screen while the two halves of the headline meet over it. */
    expand: function (el, env) {
      var q = function (n) { return el.querySelector('[data-el="' + n + '"]'); };
      var frame = q('frame'), img = frame && frame.querySelector('img'), shade = q('shade'), a = q('a'), b = q('b'), more = q('more');
      if (!frame) return;
      var last = -1;
      return function () {
        var p = env.pin(el);
        if (p == null || Math.abs(p - last) < 0.0002) return;
        last = p;
        var k = ease(range(p, 0, 0.6)), m = ease(range(p, 0.5, 0.8));
        frame.style.clipPath = 'inset(' + lerp(24, 0, k) + '% ' + lerp(30, 0, k) + '% round ' + lerp(20, 0, k) + 'px)';
        if (img) img.style.transform = 'scale(' + lerp(1.3, 1, k) + ')';
        if (shade) shade.style.opacity = lerp(0.15, 1, k);
        if (a) a.style.transform = 'translateX(' + lerp(-18, 0, k) + '%)';
        if (b) b.style.transform = 'translateX(' + lerp(18, 0, k) + '%)';
        if (more) { more.style.opacity = m; more.style.transform = 'translateY(' + lerp(40, 0, m) + 'px)'; }
      };
    },

    /* Sticky cards pile up: each one steps back as the next slides over it. */
    stack: function (el, env) {
      var cards = Array.prototype.slice.call(el.querySelectorAll('[data-card]'));
      return function () {
        if (!env.visible(el)) return;
        var rects = cards.map(function (c) { return c.getBoundingClientRect(); });
        cards.forEach(function (c, i) {
          var inner = c.firstElementChild, next = rects[i + 1];
          var k = next ? clamp(1 - (next.top - rects[i].top) / Math.max(1, rects[i].height)) : 0;
          inner.style.transform = 'scale(' + (1 - k * 0.07) + ') rotate(' + (i % 2 ? 1 : -1) * k * 1.2 + 'deg)';
          inner.style.filter = 'brightness(' + (1 - k * 0.12) + ')';
        });
      };
    },

    /* Text fills with ink from the first line to the last as it crosses the screen. */
    ink: function (el, env) {
      var text = el.querySelector('[data-el="text"]');
      if (!text) return;
      return function () {
        if (!env.visible(el)) return;
        var r = text.getBoundingClientRect(), v = env.view();
        text.style.setProperty('--ink', (range(v.top + v.h * 0.78 - r.top, 0, r.height + v.h * 0.12) * 120).toFixed(1) + '%');
      };
    },

    marquee: function (el, env) {
      var track = el.querySelector('[data-marquee]');
      if (!track || !track.getAnimations) return;
      function rate(r) { track.getAnimations().forEach(function (a) { a.playbackRate = r; }); }
      function slow() { rate(env.edit ? 0 : 0.3); }
      function normal() { rate(1); }
      el.addEventListener('mouseenter', slow);
      el.addEventListener('mouseleave', normal);
      env.cleanup(function () { el.removeEventListener('mouseenter', slow); el.removeEventListener('mouseleave', normal); });
    },
  };

  /**
   * mount(root, { scroller, edit }) → { replay(id), destroy() }
   * `scroller` is the scrolling element (the window when omitted).
   */
  function mount(root, opts) {
    opts = opts || {};
    var reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var live = new Map();
    var seen = new WeakSet();
    var raf = 0;

    function view() {
      if (!opts.scroller) return { top: 0, h: w.innerHeight };
      return { top: opts.scroller.getBoundingClientRect().top, h: opts.scroller.clientHeight };
    }
    /* 0 when the section reaches the top of the view, 1 when its sticky stage unpins; null when off-screen. */
    function pin(el) {
      var r = el.getBoundingClientRect(), v = view();
      if (r.bottom < v.top || r.top > v.top + v.h) return null;
      return clamp((v.top - r.top) / Math.max(1, r.height - v.h));
    }

    function visible(el) {
      var r = el.getBoundingClientRect(), v = view();
      return r.bottom > v.top && r.top < v.top + v.h;
    }

    function start(el, make) {
      var off = [];
      var frame = make(el, { pin: pin, visible: visible, view: view, edit: !!opts.edit, cleanup: function (f) { off.push(f); } });
      live.set(el, { frame: frame, off: off });
    }
    function stop(el) {
      var x = live.get(el);
      if (x) x.off.forEach(function (f) { f(); });
      live.delete(el);
    }

    function show(els) {
      els.forEach(function (el, i) {
        el.style.setProperty('--i', Math.min(i, 8));
        el.setAttribute('data-in', '');
        var v = el.classList.contains('stat') && el.closest('[data-count]') && el.querySelector('.stat-v');
        if (v) countUp(v);
        // drop the reveal styles afterwards so hover effects own the element
        setTimeout(function () {
          el.removeAttribute('data-r');
          el.removeAttribute('data-in');
          el.setAttribute('data-rd', '');
        }, 2400);
      });
    }

    var io = reduced ? null : new IntersectionObserver(function (entries) {
      var els = entries.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      els.forEach(function (el) { io.unobserve(el); var s = el.closest('.s'); if (s) seen.add(s); });
      show(els);
    }, { root: opts.scroller || null, rootMargin: '0px 0px -8% 0px' });

    /* Elements at the very end of the page may never cross the reveal line: show them once scrolling stops there. */
    var scroller = opts.scroller || document.scrollingElement;
    function atEnd() {
      if (scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 4) return;
      var v = view();
      var els = Array.prototype.filter.call(root.querySelectorAll('[data-r]:not([data-in])'), function (el) {
        return el.closest('.s').getBoundingClientRect().top < v.top + v.h;
      });
      els.forEach(function (el) { io.unobserve(el); });
      show(els);
    }
    if (io) (opts.scroller || w).addEventListener('scroll', atEnd, { passive: true });

    function targets(sec) {
      if (!sec.classList.contains('s-custom')) return sec.querySelectorAll(REVEAL);
      var own = sec.querySelectorAll('[data-reveal]');
      if (own.length || sec.querySelector('[data-pin]')) return own;
      return Array.prototype.filter.call(sec.querySelectorAll(TEXTUAL), function (n) { return !n.parentElement.closest(TEXTUAL); });
    }

    function scan() {
      live.forEach(function (_, el) { if (!el.isConnected) stop(el); });
      if (reduced) return;
      each(root.querySelectorAll('[data-scene]'), function (el) {
        var f = SCENES[el.getAttribute('data-scene')];
        if (f && !live.has(el)) start(el, f);
      });
      each(root.querySelectorAll('.s[data-parallax]'), function (el) {
        var bg = el.querySelector('.s-bgimg');
        if (bg && !live.has(bg)) start(bg, function () {
          return function () {
            if (!el.hasAttribute('data-parallax')) { bg.style.translate = ''; return; }
            var r = el.getBoundingClientRect(), v = view();
            if (r.bottom < v.top || r.top > v.top + v.h) return;
            bg.style.translate = '0 ' + (((r.top + r.height / 2 - v.top) / v.h - 0.5) * -100).toFixed(1) + 'px';
          };
        });
      });
      each(root.querySelectorAll('.s[data-motion]'), function (sec) {
        if (sec.getAttribute('data-motion') === 'none') return;
        each(targets(sec), function (el) {
          if (el.hasAttribute('data-r') || el.hasAttribute('data-rd')) return;
          // re-rendered inside a section that already played (text edit, language switch): no second entrance
          if (seen.has(sec)) { el.setAttribute('data-rd', ''); return; }
          el.setAttribute('data-r', '');
          io.observe(el);
        });
      });
      var busy = false;
      live.forEach(function (x) { if (x.frame) busy = true; });
      if (busy && !raf) raf = requestAnimationFrame(loop);
    }
    function loop(t) {
      raf = 0;
      var any = false;
      live.forEach(function (x) { if (x.frame) { any = true; x.frame(t); } });
      if (any) raf = requestAnimationFrame(loop);
    }

    if (!reduced) root.setAttribute('data-fx-on', '');
    scan();
    if (io) requestAnimationFrame(atEnd);
    var mo = new MutationObserver(scan);
    mo.observe(root, { childList: true, subtree: true });

    return {
      scan: scan,
      replay: function (id) {
        var sec = root.querySelector('[data-block="' + id + '"]');
        if (!sec || reduced) return;
        var els = Array.prototype.slice.call(targets(sec));
        els.forEach(function (el) {
          io.unobserve(el);
          el.removeAttribute('data-rd');
          el.removeAttribute('data-in');
          el.removeAttribute('data-r');
        });
        seen.add(sec);
        if (sec.getAttribute('data-motion') === 'none') return;
        els.forEach(function (el) { el.setAttribute('data-r', ''); });
        void sec.offsetHeight;
        setTimeout(function () { show(els.filter(function (el) { return el.isConnected; })); }, 60);
      },
      destroy: function () {
        cancelAnimationFrame(raf);
        mo.disconnect();
        if (io) io.disconnect();
        (opts.scroller || w).removeEventListener('scroll', atEnd);
        Array.from(live.keys()).forEach(stop);
        root.removeAttribute('data-fx-on');
      },
    };
  }

  w.UstaMotion = { mount: mount };
})(window);
