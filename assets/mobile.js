/* Phone version: bottom bar, product search, sticky order button */
(function () {
  'use strict';
  var mq = window.matchMedia('(max-width: 760px)');
  var nav = document.querySelector('.m-nav'), box = document.querySelector('.m-search');
  var order = document.querySelector('.m-order');
  if (!nav || !box) return;
  var input = box.querySelector('input'), list = box.querySelector('.m-results');
  var INDEX = window.NX_INDEX || [];

  /* ---------- search ---------- */
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); }
  function render(q) {
    var words = norm(q).split(/\s+/).filter(Boolean);
    var hits = INDEX.filter(function (it) {
      var hay = norm(it.t + ' ' + it.k);
      return words.every(function (w) { return hay.indexOf(w) > -1; });
    });
    if (!words.length) hits = INDEX.filter(function (it) { return it.k === 'Category'; });
    hits = hits.slice(0, 30);
    list.innerHTML = hits.length ? hits.map(function (it) {
      return '<li><a href="' + it.h + '">' + (it.i ? '<img src="' + it.i + '" alt="" loading="lazy">' : '<i class="m-r-ic"></i>') +
        '<span><b>' + esc(it.t) + '</b><small>' + esc(it.k) + '</small></span></a></li>';
    }).join('') : '<li class="m-none">No match. Try another word, or <a href="#contact">ask us for a quote</a>.</li>';
    if (!words.length) list.insertAdjacentHTML('afterbegin', '<li class="m-r-title">Browse by category</li>');
  }
  function openSearch() {
    box.hidden = false; document.body.classList.add('m-lock');
    input.value = ''; render(''); setTimeout(function () { input.focus(); }, 30);
  }
  function closeSearch() { box.hidden = true; document.body.classList.remove('m-lock'); }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-msearch]')) { e.preventDefault(); openSearch(); }
    if (e.target.closest('.m-search-x')) closeSearch();
    if (e.target.closest('.m-results a')) closeSearch();
    if (e.target.closest('[data-mchat]')) { var b = document.querySelector('.nx-chat-btn'); if (b) b.click(); }
  });
  input.addEventListener('input', function () { render(input.value); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) closeSearch(); });

  /* ---------- active tab + order button ---------- */
  function route() {
    var h = (location.hash || '#home').slice(1);
    var tab = h === 'home' || h === '' ? 'home' : (h === 'services' || h.indexOf('cat-') === 0 || h.indexOf('product-') === 0 ? 'services' : '');
    nav.querySelectorAll('[data-mnav]').forEach(function (a) { a.classList.toggle('on', a.dataset.mnav === tab); });
    var isProd = h.indexOf('product-') === 0;
    order.hidden = !isProd;
    document.body.classList.toggle('m-has-order', isProd);
    if (isProd) {
      var v = document.getElementById('view-' + h);
      var shop = v && v.querySelector('.shop');
      order.textContent = shop ? 'Order online' : 'Get a quote';
    }
  }
  order.addEventListener('click', function (e) {
    e.preventDefault();
    var v = document.querySelector('.view.active');
    var t = v && (v.querySelector('.shop') || (v.querySelector('.order-form') || v.querySelector('form.rq')));
    if (t) {
      t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var f = t.querySelector('input:not([type=radio]):not([type=file]), textarea');
      if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 600);
    }
  });
  // hide the order button once the form itself is on screen
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.target.closest('.view.active')) order.classList.toggle('m-away', x.isIntersecting); });
    }, { rootMargin: '0px 0px -30% 0px' });
    document.querySelectorAll('.order-form, .shop, form.rq').forEach(function (f) { io.observe(f); });
  }
  window.addEventListener('hashchange', route);
  route();
})();
