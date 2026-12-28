/* Kiraa - listings, branch filter and enquiry form.
   Everything here enhances markup that already works as plain HTML. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var ar = document.documentElement.lang === 'ar';

  /* ---------- Facade: each window is a listing ---------- */
  var fac = $('.facade');
  if (fac) {
    var wins = $$('.win', fac), panel = $('.panel', fac);
    var pick = function (w) {
      wins.forEach(function (x) { x.setAttribute('aria-pressed', x === w ? 'true' : 'false'); });
      panel.innerHTML = $('#' + w.getAttribute('data-tpl')).innerHTML;
    };
    wins.forEach(function (w, i) {
      w.addEventListener('click', function () { pick(w); });
      w.addEventListener('keydown', function (e) {
        var step = { ArrowRight: ar ? -1 : 1, ArrowLeft: ar ? 1 : -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        var n = wins[(i + step + wins.length) % wins.length]; n.focus(); pick(n);
      });
      w.style.setProperty('transition-delay', '0s');
    });
    $$('.chip', fac.parentNode).forEach(function (c, _, all) {
      c.addEventListener('click', function () {
        all.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        var f = c.getAttribute('data-f'), first = null;
        wins.forEach(function (w) {
          var on = f === 'all' || w.getAttribute('data-offer') === f || w.getAttribute('data-status') === f;
          w.classList.toggle('is-off', !on);
          if (on && (!first || (first.getAttribute('data-status') !== 'available' && w.getAttribute('data-status') === 'available'))) first = w;
        });
        if (first) pick(first);
      });
    });
  }

  /* ---------- Property list filters ---------- */
  var lots = $('.lots');
  if (lots) {
    var rows = $$('.lot', lots), form = $('.filters'), count = $('[data-count-out]'), empty = $('.empty');
    var q = new URLSearchParams(location.search);
    ['offer', 'city', 'status'].forEach(function (k) {
      var el = form.elements[k], v = q.get(k);
      if (v && $$('option', el).some(function (o) { return o.value === v; })) el.value = v;
    });
    var run = function () {
      var t = form.elements.q.value.trim().toLowerCase(), n = 0;
      rows.forEach(function (r) {
        var ok = ['offer', 'city', 'status'].every(function (k) { var v = form.elements[k].value; return !v || r.getAttribute('data-' + k) === v; }) &&
          (!t || r.textContent.toLowerCase().indexOf(t) > -1);
        r.hidden = !ok; if (ok) n++;
      });
      count.textContent = n;
      empty.hidden = n > 0;
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    };
    form.addEventListener('input', run);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    $$('[data-reset]').forEach(function (b) { b.addEventListener('click', function () { form.reset(); $$('select', form).forEach(function (s) { s.selectedIndex = 0; }); run(); }); });
    run();
  }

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
