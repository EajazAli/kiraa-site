/* Kiraa - listings, branch filter and enquiry form.
   Everything here enhances markup that already works as plain HTML. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var ar = document.documentElement.lang === 'ar';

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
      count.textContent = hit.length;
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
