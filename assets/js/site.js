/* ==========================================================================
   Kiraa Real Estate - motion engine
   GSAP + ScrollTrigger + SplitText + Lenis (loaded from the jsDelivr CDN)
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hasLibs = !!(window.gsap && window.ScrollTrigger && window.SplitText);

  var menuTl = null, menuOpen = false;
  var isRTL = root.getAttribute('dir') === 'rtl';
  var isArabic = (root.getAttribute('lang') || '').indexOf('ar') === 0;
  var I18N = window.KIRAA_I18N || {};

  /* Language toggle: remember the choice so the head script opens the right version next time */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-set-lang]') : null;
    if (!a) return;
    try { localStorage.setItem('kiraa-lang', a.getAttribute('data-set-lang')); } catch (err) { /* private mode */ }
  }, true);

  function bail() { root.classList.remove('js', 'is-preloading', 'is-entering'); }
  window.__kiraaReady = true;

  /* ---------- Things that work with or without the motion libraries ---------- */
  initVideos();
  initLightbox();

  if (!hasLibs || reduced) {
    bail();
    initVideos('.chapter video');
    initMenuBasic();
    return;
  }

  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.defaults({ ease: 'expo.out', duration: 1.2 });
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- Smooth scroll ---------- */
  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({
      duration: 1.15,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      autoRaf: false
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  function lockScroll(on) { if (lenis) { on ? lenis.stop() : lenis.start(); } body.style.overflow = on ? 'hidden' : ''; }
  function scrollToTarget(target, immediate) {
    var el = typeof target === 'string' ? $(target) : target;
    if (!el && target !== 0) return;
    if (lenis) lenis.scrollTo(target === 0 ? 0 : el, { offset: 0, duration: 1.6, immediate: !!immediate });
    else (target === 0 ? window.scrollTo({ top: 0, behavior: 'smooth' }) : el.scrollIntoView({ behavior: 'smooth' }));
  }

  /* ---------- Boot sequence ---------- */
  var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  var fontsOrTimeout = Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 1800); })]);

  initMenu();
  initHeader();
  initLinks();

  var boot = root.classList.contains('is-preloading') ? runPreloader : runEnter;
  fontsOrTimeout.then(function () {
    boot(function () {
      initScrollMotion();
      if (location.hash && $(location.hash)) {
        setTimeout(function () { ScrollTrigger.refresh(); scrollToTarget(location.hash, true); }, 60);
      }
    });
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    var t = $('.doors');
    if (t) { t.classList.remove('is-active'); gsap.set($$('.leaf', t), { clearProps: 'transform' }); }
    lockScroll(false);
    root.classList.remove('is-entering', 'is-preloading');
  });

  /* ======================================================================
     Doors - two leaves: open on first visit, close and open between pages
     ====================================================================== */
  function doorsOpen(d, done, at) {
    var L = $('.leaf--l', d), R = $('.leaf--r', d);
    return gsap.timeline({ onComplete: function () {
        root.classList.remove('is-preloading', 'is-entering');
        d.classList.remove('is-active');
        gsap.set([L, R], { clearProps: 'transform' });
        lockScroll(false);
      } })
      .to(L, { xPercent: -101, duration: 1.25, ease: 'expo.inOut' }, at)
      .to(R, { xPercent: 101, duration: 1.25, ease: 'expo.inOut' }, at)
      .add(function () { done(); }, at + .45);
  }
  function runPreloader(done) {
    var d = $('.doors');
    if (!d) { root.classList.remove('is-preloading'); done(); return; }
    d.classList.add('is-active');
    lockScroll(true);
    window.scrollTo(0, 0);
    try { sessionStorage.setItem('kiraa-seen', '1'); } catch (e) { /* private mode */ }
    var mark = $('.doors__mark', d);
    gsap.fromTo(mark, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut' });
    gsap.to(mark, { opacity: 0, duration: .3, ease: 'power2.in', delay: 1.35 });
    doorsOpen(d, done, 1.5);
  }
  function runEnter(done) {
    var d = $('.doors');
    if (!d || !root.classList.contains('is-entering')) { done(); return; }
    d.classList.add('is-active');
    doorsOpen(d, done, .05);
  }
  function leaveTo(url, name) {
    var d = $('.doors');
    if (!d) { location.href = url; return; }
    var L = $('.leaf--l', d), R = $('.leaf--r', d), label = $('.doors__label', d);
    if (label) label.textContent = name || '';
    d.classList.add('is-active');
    lockScroll(true);
    gsap.timeline({ onComplete: function () { location.href = url; } })
      .fromTo(L, { x: 0, xPercent: -101 }, { xPercent: 0, duration: .7, ease: 'expo.inOut' }, 0)
      .fromTo(R, { x: 0, xPercent: 101 }, { xPercent: 0, duration: .7, ease: 'expo.inOut' }, 0)
      .fromTo(label, { opacity: 0 }, { opacity: 1, duration: .3 }, .35);
  }

  /* ---------- Internal links → page transition ---------- */
  function initLinks() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      var href = a.getAttribute('href');
      if (!href || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      var url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) return;

      var samePage = url.pathname === location.pathname;
      if (samePage && url.hash) {
        var target = $(url.hash);
        if (!target) return;
        e.preventDefault();
        closeMenu(function () { scrollToTarget(target); });
        history.replaceState(null, '', url.hash);
        return;
      }
      if (samePage && !url.hash) {
        e.preventDefault();
        closeMenu(function () { scrollToTarget(0); });
        return;
      }
      e.preventDefault();
      var name = a.getAttribute('data-label') || a.textContent.trim().slice(0, 40);
      leaveTo(url.href, name);
    });

    $$('[data-top]').forEach(function (b) { b.addEventListener('click', function () { scrollToTarget(0); }); });
  }

  /* ======================================================================
     Scroll-driven motion (created once the curtain lifts)
     ====================================================================== */
  function initScrollMotion() {
    initSplits();
    initReveals();
    initFacade();
    initHero();
    initStatement();
    initChapters();
    initMarquees();
    initCounters();
    initParallax();
    initSideNav();
    /* lazy images change the page height — keep trigger positions honest */
    var refreshTimer = null;
    $$('img').forEach(function (img) {
      if (img.complete) return;
      img.addEventListener('load', function () { clearTimeout(refreshTimer); refreshTimer = setTimeout(function () { ScrollTrigger.refresh(); }, 250); }, { once: true });
    });
    gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
    ScrollTrigger.refresh();
  }

  /* Line splitter for Arabic. SplitText finds lines by x-position, which mixed right-to-left /
     left-to-right text (Arabic next to "JP&P" or "2018") defeats; this one groups whole words by
     their vertical position only, and never cuts inside a word, so letters stay joined. */
  var bidiSplits = [];
  function splitLinesBidi(el) {
    if (el.__src === undefined) el.__src = el.innerHTML;
    el.innerHTML = el.__src;
    var units = [];
    /* short accent phrases stay together; long ones may wrap inside their own line */
    $$('*', el).forEach(function (n) { if (n.tagName !== 'BR' && n.textContent.trim().split(/\s+/).length <= 2) n.style.whiteSpace = 'nowrap'; });
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var s = document.createElement('span'); s.textContent = part; s.__word = true; frag.appendChild(s); units.push(s);
        });
        el.replaceChild(frag, n);
      } else if (n.nodeType === 1) { units.push(n); }
    });
    var lh = parseFloat(getComputedStyle(el).lineHeight) || (parseFloat(getComputedStyle(el).fontSize) * 1.3);
    var groups = [], cur = null, top = 0;
    units.forEach(function (u) {
      if (u.tagName === 'BR') { cur = null; return; }
      var t = u.offsetTop;
      if (!cur || Math.abs(t - top) > lh * .5) { cur = []; groups.push(cur); top = t; }
      cur.push(u);
    });
    el.innerHTML = '';
    return groups.map(function (ws) {
      var mask = document.createElement('div'); mask.className = 'sl-mask';
      var line = document.createElement('div'); line.className = 'sl';
      ws.forEach(function (w, i) {
        if (i) line.appendChild(document.createTextNode(' '));
        line.appendChild(w.__word ? document.createTextNode(w.textContent) : w);
      });
      mask.appendChild(line); el.appendChild(mask);
      return line;
    });
  }
  var lastW = window.innerWidth, bidiTimer = null;
  window.addEventListener('resize', function () {
    if (!bidiSplits.length || window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(bidiTimer);
    bidiTimer = setTimeout(function () { bidiSplits.forEach(function (el) { gsap.killTweensOf($$('.sl', el)); splitLinesBidi(el); }); ScrollTrigger.refresh(); }, 250);
  });

  function initSplits() {
    $$('[data-split]').forEach(function (el) {
      var mode = el.getAttribute('data-split') || 'lines';
      if (isArabic) {
        var arLines = splitLinesBidi(el);
        el.classList.add('is-split');
        bidiSplits.push(el);
        gsap.from(arLines, { yPercent: 115, duration: 1.3, stagger: .1, delay: parseFloat(el.getAttribute('data-delay') || 0), scrollTrigger: { trigger: el, start: 'top 94%', once: true } });
        return;
      }
      var delay = parseFloat(el.getAttribute('data-delay') || 0);
      SplitText.create(el, {
        type: mode === 'chars' ? 'lines,chars' : 'lines',
        mask: 'lines',
        linesClass: 'sl',
        charsClass: 'sc',
        autoSplit: true,
        onSplit: function (self) {
          el.classList.add('is-split');
          var targets = mode === 'chars' ? self.chars : self.lines;
          return gsap.from(targets, {
            yPercent: 115,
            rotate: mode === 'chars' ? 0 : 1.5,
            duration: mode === 'chars' ? 1.25 : 1.3,
            stagger: mode === 'chars' ? .022 : .09,
            delay: delay,
            scrollTrigger: { trigger: el, start: 'top 92%', once: true }
          });
        }
      });
    });
  }

  function initReveals() {
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 98%', once: true,
      onEnter: function (batch) {
        gsap.to(batch, {
          opacity: 1, y: 0, duration: 1.3, stagger: .08, overwrite: true,
          delay: function (i, el) { return parseFloat(el.getAttribute('data-delay') || 0); }
        });
      }
    });
    $$('[data-rule]').forEach(function (el) {
      gsap.to(el, { scaleX: 1, duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 95%', once: true } });
    });
    $$('.img-reveal').forEach(function (el) {
      var inner = el.querySelector('img, video');
      var st = { trigger: el, start: 'top 88%', once: true };
      gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: st });
      if (inner) gsap.to(inner, { scale: 1, duration: 2, ease: 'expo.out', scrollTrigger: st });
    });
  }

  /* The facade: lights come on once the building is in view */
  function initFacade() {
    var f = $('.facade');
    if (f) ScrollTrigger.create({ trigger: f, start: 'top 62%', once: true, onEnter: function () { f.classList.add('is-lit'); } });
  }

  function initParallax() {
    $$('[data-parallax]').forEach(function (el) {
      var inner = el.querySelector('img, video');
      if (!inner) return;
      var amt = parseFloat(el.getAttribute('data-parallax')) || 8;
      gsap.fromTo(inner, { yPercent: -amt }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    $$('[data-float]').forEach(function (el) {
      var amt = parseFloat(el.getAttribute('data-float')) || 60;
      gsap.fromTo(el, { y: amt }, { y: -amt, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: .6 } });
    });
  }

  function initHero() {
    var hero = $('.hero');
    if (!hero) return;
    var media = $('.hero__media', hero);
    var inner = media ? media.querySelector('video, img') : null;
    var content = $('.hero__content', hero);
    if (inner) gsap.fromTo(inner, { scale: 1.35 }, { scale: 1, duration: 2.6, ease: 'expo.out' });
    if (media) gsap.to(media, { yPercent: 16, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    if (content) gsap.to(content, { yPercent: -22, opacity: 0, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: '70% top', scrub: true } });
  }

  function initStatement() {
    $$('[data-words]').forEach(function (el) {
      SplitText.create(el, {
        type: 'words', wordsClass: 'word', autoSplit: true,
        onSplit: function (self) {
          return gsap.fromTo(self.words, { opacity: .12 }, {
            opacity: 1, ease: 'none', stagger: .08, duration: .4,
            scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 48%', scrub: .4 }
          });
        }
      });
    });
  }

  /* ---------- Chapters: pinned sequence, each film wipes over the last ---------- */
  function initChapters() {
    var sec = $('[data-chapters]');
    if (!sec) return;
    var chs = $$('.chapter', sec);
    var n = chs.length;
    var bar = $('.chapters__bar i', sec);
    var numCol = $$('.chapters__count b span', sec);
    var names = $$('.chapters__names span', sec);
    var HOLD = 1, MOVE = 1;
    var starts = [];
    var active = -1;
    sec.style.setProperty('--n', n);

    var parts = chs.map(function (ch, i) {
      ch.style.zIndex = i + 1;
      var title = $('.chapter__title', ch);
      var split = isArabic ? { lines: splitLinesBidi(title) } : SplitText.create(title, { type: 'lines', mask: 'lines', linesClass: 'sl' });
      var fades = $$('[data-ch]', ch);
      gsap.set(split.lines, { yPercent: 115 });
      gsap.set(fades, { opacity: 0, y: 30 });
      if (i > 0) gsap.set(ch, { clipPath: 'inset(100% 0% 0% 0%)' });
      return { lines: split.lines, fades: fades, video: $('video', ch) };
    });

    function setActive(idx) {
      if (idx === active) return;
      active = idx;
      if (idx < 0) return;
      var p = parts[idx];
      gsap.fromTo(p.lines, { yPercent: 115 }, { yPercent: 0, duration: 1.3, stagger: .1, overwrite: true });
      gsap.fromTo(p.fades, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.2, stagger: .08, delay: .15, overwrite: true });
      numCol.forEach(function (s) { s.style.transform = 'translateY(' + (-100 * idx) + '%)'; });
      names.forEach(function (s, i) { s.classList.toggle('is-on', i === idx); });
      parts.forEach(function (q, i) {
        if (!q.video) return;
        if (i === idx || i === idx + 1) { var pr = q.video.play(); if (pr && pr.catch) pr.catch(function () {}); }
        else q.video.pause();
      });
    }

    var tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: .5 },
      /* driven by the timeline itself so it stays true while the scrub eases to rest */
      onUpdate: function () {
        var t = tl.time(), idx = 0;
        if (bar) bar.style.transform = 'scaleX(' + tl.progress().toFixed(4) + ')';
        for (var i = 1; i < n; i++) if (t >= starts[i] + MOVE * .45) idx = i;
        if (active !== -1) setActive(idx);
      }
    });
    tl.to({}, { duration: HOLD });
    for (var i = 1; i < n; i++) {
      var at = tl.duration();
      starts[i] = at;
      var prev = chs[i - 1], cur = chs[i];
      tl.to(cur, { clipPath: 'inset(0% 0% 0% 0%)', duration: MOVE }, at)
        .fromTo($('.chapter__media', cur), { scale: 1.3 }, { scale: 1, duration: MOVE }, at)
        .to($('.chapter__media', prev), { yPercent: -14, scale: 1.06, duration: MOVE }, at)
        .to($('.chapter__body', prev), { yPercent: -24, opacity: 0, duration: MOVE * .55 }, at)
        .to({}, { duration: HOLD });
    }

    ScrollTrigger.create({
      trigger: sec, start: 'top 55%', end: 'bottom top',
      onEnter: function () { if (active < 0) { active = -2; setActive(0); } },
      onLeave: function () { parts.forEach(function (q) { if (q.video) q.video.pause(); }); },
      onLeaveBack: function () { parts.forEach(function (q) { if (q.video) q.video.pause(); }); },
      onEnterBack: function () { var a = active; active = -2; setActive(a < 0 ? n - 1 : a); }
    });
  }

  /* ---------- Marquees that lean on scroll velocity ---------- */
  function initMarquees() {
    $$('.marquee').forEach(function (mq) {
      var track = $('.marquee__track', mq);
      var first = track.children[0];
      if (!first) return;
      var copies = 0;
      while ((copies < 1 || track.scrollWidth < first.offsetWidth + window.innerWidth * 1.5) && copies < 8) { var c = first.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); copies++; }
      var dir = mq.getAttribute('data-dir') === 'right' ? 1 : -1;
      var x = 0, w = first.getBoundingClientRect().width, skew = 0;
      window.addEventListener('resize', function () { w = first.getBoundingClientRect().width; });
      var visible = true;
      if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(mq);
      gsap.ticker.add(function (time, dt) {
        if (!visible || !w) return;
        var v = lenis ? lenis.velocity : 0;
        var speed = (0.06 * dt) + Math.abs(v) * 1.1;
        var d = v < 0 ? -dir : dir;
        x += speed * d;
        if (x <= -w) x += w;
        if (x > 0) x -= w;
        skew += ((v * .25) - skew) * .1;
        track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      });
    });
  }

  function initCounters() {
    $$('[data-count]').forEach(function (el) {
      var end = parseFloat(el.getAttribute('data-count'));
      var dec = parseInt(el.getAttribute('data-decimals') || 0, 10);
      var pad = parseInt(el.getAttribute('data-pad') || 0, 10);
      var o = { v: parseFloat(el.getAttribute('data-from') || 0) };
      var fmt = function (v) { var s = v.toFixed(dec); while (s.length < pad) s = '0' + s; return s; };
      el.textContent = fmt(o.v);
      gsap.to(o, { v: end, duration: 2.4, ease: 'expo.out', onUpdate: function () { el.textContent = fmt(o.v); }, scrollTrigger: { trigger: el, start: 'top 95%', once: true } });
    });
  }

  function initSideNav() {
    var links = $$('.svc__nav a');
    if (!links.length) return;
    links.forEach(function (a) {
      var sec = $(a.getAttribute('href'));
      if (!sec) return;
      ScrollTrigger.create({
        trigger: sec, start: 'top 45%', end: 'bottom 45%',
        onToggle: function (self) {
          if (!self.isActive) return;
          links.forEach(function (l) { l.classList.toggle('is-on', l === a); });
          var nav = a.parentNode; /* phones: keep the current service in sight in the scrolling row */
          if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
        }
      });
    });
  }

  /* ---------- Header ---------- */
  function initHeader() {
    var hdr = $('.hdr'), wa = $('.wa'), late = $('.dock--late');
    if (!hdr) return;
    function onScroll() {
      var y = window.pageYOffset;
      hdr.classList.toggle('is-scrolled', y > 40);
      if (late) late.classList.toggle('is-on', y > window.innerHeight * .5);
      if (wa) wa.classList.toggle('is-on', y > window.innerHeight * .6 && y + window.innerHeight < root.scrollHeight - 110);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Fullscreen menu ---------- */
  function initMenu() {
    var menu = $('.menu'), btn = $('.menu-btn');
    if (!menu || !btn) return;
    var links = $$('.menu__link b', menu);
    var rows = $$('.menu__link', menu);
    var aside = $$('.menu__aside > *', menu);
    menuTl = gsap.timeline({ paused: true, onReverseComplete: function () { gsap.set(menu, { visibility: 'hidden' }); } })
      .set(menu, { visibility: 'visible' })
      .fromTo(menu, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'expo.inOut' })
      .fromTo(links, { yPercent: 120 }, { yPercent: 0, duration: 1.1, stagger: .06 }, .35)
      .fromTo(rows, { borderBottomColor: 'rgba(255,255,255,0)' }, { borderBottomColor: 'rgba(255,255,255,.2)', duration: 1, stagger: .06 }, .4)
      .fromTo(aside, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: .08 }, .55);
    btn.addEventListener('click', function () { menuOpen ? closeMenu() : openMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) closeMenu(); });
  }
  function openMenu() {
    if (!menuTl) return;
    menuOpen = true;
    body.classList.add('menu-open');
    var btn = $('.menu-btn');
    btn.setAttribute('aria-expanded', 'true');
    lockScroll(true);
    menuTl.timeScale(1).play();
  }
  function closeMenu(cb) {
    if (!menuOpen || !menuTl) { if (cb) cb(); return; }
    menuOpen = false;
    body.classList.remove('menu-open');
    $('.menu-btn').setAttribute('aria-expanded', 'false');
    lockScroll(false);
    menuTl.timeScale(1.7).reverse();
    if (cb) setTimeout(cb, 350);
  }
  /* Fallback (no libs / reduced motion): plain toggle */
  function initMenuBasic() {
    var menu = $('.menu'), btn = $('.menu-btn');
    if (!menu || !btn) return;
    function set(on) {
      menu.style.visibility = on ? 'visible' : 'hidden';
      menu.style.clipPath = on ? 'none' : '';
      body.classList.toggle('menu-open', on);
      body.style.overflow = on ? 'hidden' : '';
      btn.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    btn.addEventListener('click', function () { set(!body.classList.contains('menu-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    $$('[data-top]').forEach(function (b) { b.addEventListener('click', function () { window.scrollTo(0, 0); }); });
  }

  /* ---------- Videos: only play what is on screen ---------- */
  function initVideos(sel) {
    var vids = $$(sel || 'video[data-auto]');
    if (!vids.length) return;
    vids.forEach(function (v) { v.muted = true; v.setAttribute('playsinline', ''); });
    if (!('IntersectionObserver' in window)) { vids.forEach(function (v) { v.play && v.play().catch(function () {}); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: .15 });
    vids.forEach(function (v) { io.observe(v); });
  }

  /* ---------- Certificate lightbox ---------- */
  function initLightbox() {
    var lb = $('.lightbox');
    var all = $$('[data-lightbox]');
    if (!lb || !all.length) return;
    var img = $('img', lb), cap = $('[data-lb-cap]', lb), cnt = $('[data-lb-count]', lb);
    var items = all, i = 0;
    function show(n) {
      i = (n + items.length) % items.length;
      var it = items[i];
      img.style.opacity = 0;
      setTimeout(function () {
        img.src = it.getAttribute('data-lightbox');
        img.alt = it.getAttribute('data-name') || '';
        img.style.opacity = '';
      }, 160);
      cap.textContent = it.getAttribute('data-name') || '';
      cnt.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + items.length).slice(-2);
    }
    function open(n) { show(n); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); if (window.__lenisStop) window.__lenisStop(true); body.style.overflow = 'hidden'; }
    function close() { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); if (window.__lenisStop) window.__lenisStop(false); body.style.overflow = ''; }
    /* each gallery / certificate grid pages through its own set */
    all.forEach(function (it) {
      it.addEventListener('click', function () {
        var group = it.closest('.gallery, .certs, .shots');
        items = group ? $$('[data-lightbox]', group) : all;
        open(items.indexOf(it));
      });
    });
    $('[data-lb-close]', lb).addEventListener('click', close);
    $('[data-lb-prev]', lb).addEventListener('click', function () { show(i - 1); });
    $('[data-lb-next]', lb).addEventListener('click', function () { show(i + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lightbox__stage')) close(); });
    var tx = 0, ty = 0, rtl = root.dir === 'rtl';
    lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (items.length > 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.6) show(i + ((dx < 0) !== rtl ? 1 : -1));
    }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(i - 1);
      if (e.key === 'ArrowRight') show(i + 1);
    });
  }
  window.__lenisStop = function (on) { if (lenis) { on ? lenis.stop() : lenis.start(); } };

})();
