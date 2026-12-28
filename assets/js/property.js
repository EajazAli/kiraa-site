/* Kiraa - listings, branch filter and enquiry form.
   Everything here enhances markup that already works as plain HTML. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var ar = document.documentElement.lang === 'ar';

  /* A swipe left or right on el calls fn(1) for next, fn(-1) for previous, in reading order */
  var swipe = function (el, fn) {
    var x = 0, y = 0, on = false;
    el.addEventListener('touchstart', function (e) { on = e.touches.length === 1; x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    el.addEventListener('touchend', function (e) {
      if (!on) return; on = false;
      var dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.6) fn((dx < 0) !== ar ? 1 : -1);
    }, { passive: true });
  };

  /* ---------- Facade: each window is a home ---------- */
  var fac = $('.facade');
  if (fac) {
    var wins = $$('.win', fac), panel = $('.panel', fac), inner = $('.panel__in', fac), at = $('[data-win-count]', fac);
    var live = function () { return wins.filter(function (w) { return !w.classList.contains('is-off'); }); };
    var pick = function (w) {
      wins.forEach(function (x) { x.setAttribute('aria-pressed', x === w ? 'true' : 'false'); });
      inner.innerHTML = $('#' + w.getAttribute('data-tpl')).innerHTML;
      inner.classList.remove('is-in'); void inner.offsetWidth; inner.classList.add('is-in');
      var l = live(); at.textContent = (l.indexOf(w) + 1) + ' / ' + l.length;
    };
    var step = function (d) {
      var l = live(), i = l.findIndex(function (w) { return w.getAttribute('aria-pressed') === 'true'; });
      var n = l[(i + d + l.length) % l.length]; pick(n); return n;
    };
    wins.forEach(function (w) {
      w.addEventListener('click', function () { if (w.classList.contains('is-off')) $('.chip[data-f="all"]').click(); pick(w); });
      w.addEventListener('keydown', function (e) {
        var d = { ArrowRight: ar ? -1 : 1, ArrowLeft: ar ? 1 : -1 }[e.key];
        if (d) { e.preventDefault(); step(d).focus(); }
      });
    });
    $$('[data-step]', panel).forEach(function (b) { b.addEventListener('click', function () { step(+b.getAttribute('data-step')); }); });
    swipe(panel, step);
    $$('.chip', fac.parentNode).forEach(function (c, _, all) {
      c.addEventListener('click', function () {
        all.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        var f = c.getAttribute('data-f');
        wins.forEach(function (w) { w.classList.toggle('is-off', !(f === 'all' || w.getAttribute('data-offer') === f || w.getAttribute('data-status') === f)); });
        var l = live(), now = l.filter(function (w) { return w.getAttribute('aria-pressed') === 'true'; })[0];
        pick(now || l.filter(function (w) { return w.getAttribute('data-status') === 'available'; })[0] || l[0]);
      });
    });
  }

  /* ---------- Property photos: which one is on screen (phones) ---------- */
  var shots = $('.shots'), shotAt = $('[data-shot]');
  if (shots && shotAt) shots.addEventListener('scroll', function () {
    shotAt.textContent = Math.round(Math.abs(shots.scrollLeft) / shots.clientWidth) + 1;
  }, { passive: true });

  /* ---------- Property list: filters, sorting, 12 at a time ---------- */
  var list = $('.units'), form = $('.find');
  if (list && form) {
    var STEP = 12, shown = STEP, cards = $$('.unit', list), KEYS = ['status', 'offer', 'type', 'city', 'beds'];
    var count = $('[data-count-out]'), empty = $('.empty'), more = $('.more'), clear = $('.bar [data-reset]');
    var val = function (k) { return form.elements[k].value; };
    var text = cards.map(function (c) { return c.textContent.toLowerCase(); });
    var q = new URLSearchParams(location.search);
    KEYS.concat('q', 'sort').forEach(function (k) {
      var el = form.elements[k], v = q.get(k);
      if (!v) return;
      if (k === 'q') el.value = v;
      else if ($$('[name="' + k + '"] option, input[name="' + k + '"]', form).some(function (o) { return o.value === v; })) el.value = v;
    });
    var num = function (c, k) { return +c.getAttribute('data-' + k); };
    var run = function () {
      var t = val('q').trim().toLowerCase(), sort = val('sort');
      var hit = cards.filter(function (c, i) {
        return KEYS.every(function (k) {
          var v = val(k); if (!v) return true;
          if (k !== 'beds') return c.getAttribute('data-' + k) === v;
          return v === '1' ? num(c, 'beds') === 1 : num(c, 'beds') >= +v;
        }) && (!t || text[i].indexOf(t) > -1);
      });
      if (sort) hit.sort(function (a, b) {
        if (sort === 'area') return num(b, 'area') - num(a, 'area');
        var x = num(a, 'price'), y = num(b, 'price');
        if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1);          /* no price: last */
        return sort === 'low' ? x - y : y - x;
      });
      cards.forEach(function (c) { c.hidden = true; });
      hit.forEach(function (c, i) { c.hidden = i >= shown; list.appendChild(c); });
      count.textContent = hit.length; $('[data-count-out2]').textContent = hit.length;
      var used = ['offer', 'type', 'city', 'beds'].filter(val).length;
      $$('[data-fcount]').forEach(function (b) { b.textContent = used; b.hidden = !used; });
      empty.hidden = hit.length > 0;
      more.hidden = hit.length <= shown;
      clear.hidden = !t && !KEYS.some(val);
      /* keep the address in step, so going back or sharing keeps the filters */
      var p = new URLSearchParams();
      KEYS.concat('q', 'sort').forEach(function (k) { if (val(k).trim()) p.set(k, val(k).trim()); });
      try { history.replaceState(history.state, '', location.pathname + (p.toString() ? '?' + p : '') + location.hash); } catch (e) {}
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    };
    form.addEventListener('input', function () { shown = STEP; run(); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    $('[data-more]').addEventListener('click', function () {
      var first = shown; shown += STEP; run();
      var next = $$('.unit:not([hidden]) a', list)[first]; if (next) next.focus({ preventScroll: true });
    });
    $$('[data-reset]').forEach(function (b) { b.addEventListener('click', function () { form.reset(); shown = STEP; run(); }); });
    run();

    /* On phones the filters open as a sheet from the bottom of the screen */
    var sheet = $('[data-sheet]'), from = null;
    document.body.classList.add('has-sheet');
    var toggle = function (on) {
      if (on === document.body.classList.contains('sheet-open')) return;
      document.body.classList.toggle('sheet-open', on);
      document.body.style.overflow = on ? 'hidden' : '';
      if (window.__lenisStop) window.__lenisStop(on);
      if (on) { sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); $('[data-sheet-close]', sheet).focus({ preventScroll: true }); }
      else {
        sheet.removeAttribute('role'); sheet.removeAttribute('aria-modal');
        if (from) from.focus({ preventScroll: true });
        /* bring the first result into view, below the header */
        var top = $('.bar').getBoundingClientRect().top;
        if (top < 60) window.scrollTo(0, window.pageYOffset + top - 84);
      }
    };
    $$('[data-sheet-open]').forEach(function (b) { b.addEventListener('click', function () { from = b; toggle(true); }); });
    $$('[data-sheet-close]').forEach(function (b) { b.addEventListener('click', function () { toggle(false); }); });
    window.matchMedia('(min-width: 761px)').addEventListener('change', function (m) { if (m.matches) toggle(false); });
    document.addEventListener('keydown', function (e) {
      if (!document.body.classList.contains('sheet-open')) return;
      if (e.key === 'Escape') toggle(false);
      if (e.key !== 'Tab') return;
      var f = $$('button, select', sheet), a = document.activeElement;
      if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
  }

  /* ---------- Share a property ---------- */
  var share = $('[data-share]');
  if (share) share.addEventListener('click', function () {
    var url = location.origin + location.pathname, was = share.textContent;
    if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
    navigator.clipboard.writeText(url).then(function () { share.textContent = share.getAttribute('data-done'); setTimeout(function () { share.textContent = was; }, 2200); });
  });

  /* ---------- Branches ---------- */
  var br = $('.br');
  if (br) {
    var items = $$('li', br);
    $$('.chip[data-city]').forEach(function (c, _, all) {
      c.addEventListener('click', function () {
        all.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        var v = c.getAttribute('data-city');
        items.forEach(function (li) { li.hidden = !!v && li.getAttribute('data-city') !== v; });
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();
      });
    });
  }

  /* ---------- Enquiry form: opens WhatsApp or the visitor's email app, already written ---------- */
  var f = $('.form');
  if (f) {
    var want = new URLSearchParams(location.search).get('service');
    if (want && f.elements.topic) $$('option', f.elements.topic).forEach(function (o) { if (o.getAttribute('data-k') === want) o.selected = true; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var body = $$('[name]', f).filter(function (x) { return x.value.trim(); }).map(function (x) { return x.getAttribute('data-l') + ': ' + x.value.trim(); }).join('\n');
      if (e.submitter && e.submitter.value === 'mail') location.href = 'mailto:Info@Kiraaa.net?subject=' + encodeURIComponent(f.elements.topic.value) + '&body=' + encodeURIComponent(body);
      else window.open('https://wa.me/966920032083?text=' + encodeURIComponent(body), '_blank', 'noopener');
    });
  }
})();
