(function () {
  'use strict';
  var header = document.getElementById('header');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BASE_TITLE = 'Nex Print | Printing, Signage & Packaging in Richmond Hill and Toronto';

  /* ---------- missing images: show a branded placeholder ---------- */
  function markMissing(img) {
    var ph = img.closest && img.closest('.ph');
    if (ph) ph.classList.add('missing');
    var slide = img.closest && img.closest('.slide');
    if (slide) { slide.dataset.missing = '1'; checkSlider(); }
  }
  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG') markMissing(e.target);
  }, true);
  document.querySelectorAll('img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) markMissing(img);
  });

  /* ---------- reveal ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }) : null;
  function watchReveals(root) {
    root.querySelectorAll('.reveal:not(.in)').forEach(function (el) { if (io) io.observe(el); else el.classList.add('in'); });
  }

  /* ---------- routing ---------- */
  function viewFor(hash) {
    var h = (hash || '').replace('#', '') || 'home';
    if (h === 'web-design') { location.replace('/web-design/'); }
    var el = document.getElementById('view-' + h);
    if (el) return el;
    if (h === 'about-section') return document.getElementById('view-home');
    return document.getElementById('view-home');
  }
  var current = null;
  function show(hash) {
    var v = viewFor(hash);
    if (current && current !== v) current.classList.remove('active');
    v.classList.add('active');
    current = v;
    var key = v.getAttribute('data-view');
    document.querySelectorAll('[data-route]').forEach(function (a) {
      var r = a.getAttribute('data-route');
      var on = r === key || (r === 'services' && (key.indexOf('cat-') === 0 || key.indexOf('product-') === 0));
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.title = v.getAttribute('data-title') || ({ services: 'Services | Nex Print', about: 'About Us | Nex Print', contact: 'Contact Us | Nex Print' }[key]) || BASE_TITLE;
    watchReveals(v);
    window.scrollTo(0, 0);
    onScroll();
  }
  window.addEventListener('hashchange', function () { show(location.hash); });
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="#"]');
    if (!a) return;
    if (a.hasAttribute('data-close')) closeMenu();
    var href = a.getAttribute('href');
    if (href === '#') { ev.preventDefault(); return; }
    if (href === location.hash || (href === '#home' && !location.hash)) { ev.preventDefault(); show(href); }
  });

  /* ---------- header ---------- */
  function onScroll() { header.classList.toggle('solid', window.scrollY > 40 || (current && /^(product-)/.test(current.getAttribute('data-view')))); }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- mobile menu ---------- */
  var menu = document.getElementById('mobile-menu');
  var openBtn = document.getElementById('menu-open');
  var closeBtn = document.getElementById('menu-close');
  function openMenu() { menu.classList.add('open'); openBtn.setAttribute('aria-expanded', 'true'); closeBtn.focus(); document.body.style.overflow = 'hidden'; }
  function closeMenu() { menu.classList.remove('open'); openBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
  openBtn.addEventListener('click', openMenu);
  closeBtn.addEventListener('click', function () { closeMenu(); openBtn.focus(); });
  menu.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); openBtn.focus(); } });

  /* ---------- hero: banner slider over 3D box ---------- */
  var slider = document.getElementById('slider');
  function checkSlider() {
    if (!slider) return;
    var all = slider.querySelectorAll('.slide');
    var bad = slider.querySelectorAll('.slide[data-missing]');
    if (all.length && bad.length === all.length) slider.classList.add('empty');
  }
  if (slider) {
    var slides = slider.querySelectorAll('.slide'), dots = slider.querySelectorAll('.dot'), si = 0;
    function go(i) {
      si = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('on', k === si); });
      dots.forEach(function (d, k) { d.classList.toggle('on', k === si); });
    }
    dots.forEach(function (d) { d.addEventListener('click', function () { go(+d.dataset.slide); }); });
    if (!reduce && slides.length > 1) setInterval(function () { go(si + 1); }, 5000);
    checkSlider();
  }
  var box = document.getElementById('box');
  if (box && !reduce) {
    var spin = 0;
    (function loop() { spin += 0.4; box.style.transform = 'rotateX(-18deg) rotateY(' + (-32 + Math.sin(spin / 60) * 24).toFixed(2) + 'deg)'; requestAnimationFrame(loop); })();
  }

  /* ---------- hero background crossfade ---------- */
  var hbs = document.querySelectorAll('#hero-bg .hb'), hi = 0;
  if (hbs.length > 1 && !reduce) setInterval(function () {
    hbs[hi].classList.remove('on'); hi = (hi + 1) % hbs.length;
    var im = hbs[hi].querySelector('img'); im.style.animation = 'none'; void im.offsetWidth; im.style.animation = '';
    hbs[hi].classList.add('on');
  }, 7000);

  /* ---------- featured products scroller ---------- */
  document.querySelectorAll('.feat-row').forEach(function (row) {
    var sec = row.closest('section');
    function go(d) { var c = row.querySelector('.feat'); row.scrollBy({ left: d * ((c ? c.getBoundingClientRect().width : 300) + 20) * 2, behavior: reduce ? 'auto' : 'smooth' }); }
    sec.querySelector('.f-prev').addEventListener('click', function () { go(-1); });
    sec.querySelector('.f-next').addEventListener('click', function () { go(1); });
    row.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
  });

  /* ---------- reviews slider ---------- */
  document.querySelectorAll('.quotes').forEach(function (q) {
    var sec = q.closest('section');
    function slide(dir) {
      var c = q.querySelector('.quote'); var step = c ? c.getBoundingClientRect().width + 24 : 400;
      q.scrollBy({ left: dir * step, behavior: reduce ? 'auto' : 'smooth' });
    }
    var p = sec.querySelector('.q-prev'), n = sec.querySelector('.q-next');
    if (p) p.addEventListener('click', function () { slide(-1); });
    if (n) n.addEventListener('click', function () { slide(1); });
    q.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); slide(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); slide(-1); } });
  });

  /* ---------- product galleries ---------- */
  var lb = document.getElementById('lightbox'), lbImg = lb.querySelector('img');
  function openLightbox(src, alt) { lbImg.src = src; lbImg.alt = alt || ''; lbImg.classList.remove('zoomed'); lb.hidden = false; lb.querySelector('.lb-close').focus(); }
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-close')) lb.hidden = true; });
  lbImg.addEventListener('click', function (e) { e.stopPropagation(); lbImg.classList.toggle('zoomed'); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { lb.hidden = true; qrBox.hidden = true; } });

  document.querySelectorAll('[data-gallery]').forEach(function (g) {
    var slides = g.querySelectorAll('.g-slide'), thumbs = g.querySelectorAll('.thumb'), count = g.querySelector('.g-count b'), i = 0;
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      thumbs.forEach(function (t, k) { t.classList.toggle('on', k === i); });
      if (thumbs[i]) thumbs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (count) count.textContent = i + 1;
    }
    thumbs.forEach(function (t) { t.addEventListener('click', function () { go(+t.dataset.i); }); });
    var prev = g.querySelector('.g-arrow.prev'), next = g.querySelector('.g-arrow.next');
    if (prev) prev.addEventListener('click', function () { go(i - 1); });
    if (next) next.addEventListener('click', function () { go(i + 1); });
    g.querySelector('.g-stage').addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'ArrowRight') go(i + 1); });
    g.querySelector('.g-zoom').addEventListener('click', function () {
      var im = slides[i].querySelector('img');
      if (im && im.naturalWidth) openLightbox(im.dataset.full || im.currentSrc || im.src, im.alt);
    });
  });

  /* ---------- share + QR ---------- */
  var qrBox = document.getElementById('qrbox');
  qrBox.addEventListener('click', function (e) { if (e.target === qrBox || e.target.classList.contains('lb-close')) qrBox.hidden = true; });
  function pageUrl() { return location.href; }
  document.querySelectorAll('[data-share]').forEach(function (a) {
    a.addEventListener('click', function () {
      var t = encodeURIComponent(document.title), u = encodeURIComponent(pageUrl());
      var map = {
        facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + u,
        x: 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t,
        whatsapp: 'https://wa.me/?text=' + t + '%20' + u,
        linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + u
      };
      a.setAttribute('href', map[a.dataset.share]);
      a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener');
    });
  });
  document.querySelectorAll('[data-copylink]').forEach(function (b) {
    b.addEventListener('click', function () {
      try { navigator.clipboard.writeText(pageUrl()).then(function () { b.textContent = 'Link copied'; }, function () { b.textContent = 'Copy failed'; }); }
      catch (x) { b.textContent = 'Copy failed'; }
    });
  });
  document.querySelectorAll('[data-qr]').forEach(function (b) {
    b.addEventListener('click', function () {
      var el = document.getElementById('qr'); el.innerHTML = '';
      document.getElementById('qr-title').textContent = b.dataset.qr;
      if (window.QRCode) new window.QRCode(el, { text: pageUrl(), width: 200, height: 200, colorDark: '#13235F', colorLight: '#ffffff' });
      else el.textContent = 'QR code could not load.';
      qrBox.hidden = false; qrBox.querySelector('.lb-close').focus();
    });
  });

  /* ---------- forms (no server yet: prepare the message) ---------- */
  document.querySelectorAll('form.form:not(.rq)').forEach(function (form) {
    var err = form.querySelector('.form-note'), done = form.querySelector('.form-done');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, name = f['name'].value.trim(), email = f['email'].value.trim();
      if (!name || !/^\S+@\S+\.\S+$/.test(email)) { err.textContent = 'Please add your name and a valid email so we can reply.'; (!name ? f['name'] : f['email']).focus(); return; }
      err.textContent = '';
      var subject = (f['subject'] && f['subject'].value.trim()) || (form.dataset.product ? 'Order: ' + form.dataset.product : 'Website enquiry');
      var body = ['Name: ' + name, 'Email: ' + email, form.dataset.product ? 'Product: ' + form.dataset.product : '', '', f['message'].value.trim()].filter(function (l, k) { return l !== '' || k === 3; }).join('\n');
      done.querySelector('pre').textContent = 'Subject: ' + subject + '\n\n' + body;
      done.querySelector('.mail').href = 'mailto:info@nexprint.ca?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      done.classList.add('show');
      var copy = done.querySelector('.copy');
      copy.onclick = function () {
        try { navigator.clipboard.writeText(done.querySelector('pre').textContent).then(function () { copy.textContent = 'Copied'; }, function () { copy.textContent = 'Select and copy above'; }); }
        catch (x) { copy.textContent = 'Select and copy above'; }
      };
    });
  });

  show(location.hash);
})();

/* ===== v6: carry the hero's motion through the site ===== */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(pointer: fine)').matches;
  var INKS = ['#00AEEF', '#EC008C', '#FFF200', '#EE9324'];

  /* background glow follows the mouse (one composited layer, no repaint) */
  if (fine && !reduce) {
    var glow = document.createElement('div'); glow.className = 'bg-glow'; glow.setAttribute('aria-hidden', 'true');
    document.body.appendChild(glow);
    var graf = 0, gx = 0, gy = 0;
    window.addEventListener('pointermove', function (e) {
      gx = e.clientX; gy = e.clientY;
      if (!graf) graf = requestAnimationFrame(function () { glow.style.transform = 'translate3d(' + gx + 'px,' + gy + 'px,0)'; graf = 0; });
    }, { passive: true });
  }

  /* floating cards, flyers and ink dots in section backgrounds */
  function rand(a, b) { return a + Math.random() * (b - a); }
  function decorate(sec, n, heroLike) {
    if (sec.querySelector(':scope > .fx')) return;
    var fx = document.createElement('div'); fx.className = 'fx'; fx.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) {
      var f = document.createElement('div');
      var kind = Math.random() < 0.6 ? 'card' + (Math.random() < 0.4 ? ' lt' : '') : 'flyer';
      f.className = 'flt ' + kind;
      f.innerHTML = '<i></i><i></i>';
      var edge = i % 2 ? rand(84, 97) : rand(-3, 10);
      f.style.left = (heroLike ? rand(70, 94) : edge) + '%';
      f.style.top = rand(6, 86) + '%';
      var w = kind === 'flyer' ? rand(44, 90) : rand(60, 130);
      if (heroLike && i === 0) w *= 1.8;
      f.style.width = w + 'px';
      f.style.opacity = rand(.35, .8).toFixed(2);
      f.style.setProperty('--d', rand(5, 10).toFixed(1) + 's');
      f.dataset.r = rand(-28, 28).toFixed(1);
      f.dataset.z = (w / 130).toFixed(2);
      f.style.transform = 'rotate(' + f.dataset.r + 'deg)';
      if (w < 70) f.style.filter = 'blur(1.5px)';
      fx.appendChild(f);
    }
    for (var j = 0; j < 3; j++) {
      var d = document.createElement('span'); d.className = 'ink';
      var s = rand(14, heroLike ? 120 : 70);
      d.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + rand(0, 100) + '%;top:' + rand(0, 100) + '%;background:' + INKS[(j + n) % 4] + ';opacity:' + (s > 60 ? .16 : .4);
      fx.appendChild(d);
    }
    sec.insertBefore(fx, sec.firstChild);
  }
  function initDecor(root) {
    (root || document).querySelectorAll('.page-hero').forEach(function (s) { decorate(s, fine ? 7 : 3, true); });
    (root || document).querySelectorAll('.why, .ready, .sales, .cta2, .section-deco').forEach(function (s) { decorate(s, 5, false); });
    var plain = (root || document).querySelectorAll('.view .section');
    plain.forEach(function (s, i) { if (i % 2 === 0) decorate(s, fine ? 4 : 2, false); });
  }

  /* cards in the decor drift away from the pointer and move with scroll (desktop only) */
  function tickDecor(e) {
    var vh = innerHeight;
    document.querySelectorAll('.view.active .fx').forEach(function (fx) {
      var r = fx.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var mid = r.top + r.height / 2 - vh / 2;
      fx.querySelectorAll('.flt').forEach(function (f) {
        var z = +f.dataset.z || 1, tx = 0, ty = 0;
        if (e) {
          var cx = r.left + f.offsetLeft + f.offsetWidth / 2, cy = r.top + f.offsetTop + f.offsetHeight / 2;
          var dx = e.clientX - cx, dy = e.clientY - cy, d2 = dx * dx + dy * dy;
          if (d2 < 67600) { var dist = Math.sqrt(d2) || 1, k = (1 - dist / 260) * -70; tx = dx / dist * k; ty = dy / dist * k; }
        }
        f.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + (ty - mid * 0.08 * z).toFixed(1) + 'px,0) rotate(' + f.dataset.r + 'deg)';
      });
    });
  }
  if (!reduce && fine) {
    var last = null, pend = false;
    var req = function () { if (!pend) { pend = true; requestAnimationFrame(function () { tickDecor(last); pend = false; }); } };
    window.addEventListener('pointermove', function (e) { last = e; req(); }, { passive: true });
    window.addEventListener('scroll', req, { passive: true });
  }

  /* 3D tilt + light on cards, like the hero card following the mouse */
  if (fine && !reduce) {
    var SEL = '.cat-card, .sub-card, .bento, .feat, .why-item, .st';
    document.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest(SEL); if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--px', (x * 100) + '%'); c.style.setProperty('--py', (y * 100) + '%');
      c.style.transform = 'perspective(900px) rotateY(' + ((x - .5) * 10).toFixed(2) + 'deg) rotateX(' + ((.5 - y) * 8).toFixed(2) + 'deg) translateY(-6px)';
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      var c = e.target.closest && e.target.closest(SEL);
      if (c && !c.contains(e.relatedTarget)) c.style.transform = '';
    });
  }

  /* italic word strips between home sections */
  function strip(words) {
    var d = document.createElement('div'); d.className = 'sx-strip'; d.setAttribute('aria-hidden', 'true');
    var h = words.map(function (w) { return '<span>' + w + '</span>'; }).join('');
    d.innerHTML = '<div class="t">' + h + h + '</div>'; return d;
  }
  var home = document.getElementById('view-home');
  if (home && !home.querySelector('.sx-strip')) {
    var secs = home.querySelectorAll(':scope > section, :scope > div.section');
    var w1 = ['Business Cards', 'Flyers', 'Labels', 'Packaging', 'Banners', 'Signs', 'Stickers', 'Menus'];
    var w2 = ['Designed in Richmond Hill', 'Printed with care', 'Delivered across the GTA', 'From concept to reality'];
    if (secs[2]) secs[2].after(strip(w1));
    if (secs[5]) secs[5].after(strip(w2));
  }

  initDecor();
  if (fine) { window.addEventListener('hashchange', function () { setTimeout(function () { tickDecor(null); }, 60); }); tickDecor(null); }
})();

/* ===== v9: project request forms (a specialist calls back) ===== */
(function () {
  var LABELS = { qty: 'Quantity', size: 'Size', size_other: 'Size', width: 'Width', height: 'Height', placement: 'Where it goes', material: 'Material',
    lighting: 'Lighting', install: 'Installation', pages: 'Pages', binding: 'Binding', sides: 'Printed sides', paper: 'Paper', details: 'Details', deadline: 'Needed by' };
  document.querySelectorAll('form.rq').forEach(function (form) {
    var note = form.querySelector('.form-note'), done = form.querySelector('.rq-done');
    var have = form.querySelector('.rq-have'), need = form.querySelector('.rq-need'), other = form.querySelector('.rq-other');
    function sync() {
      var d = (form.querySelector('[name="design"]:checked') || {}).value;
      if (have) have.hidden = d !== 'have'; if (need) need.hidden = d !== 'need';
      var sz = form.querySelector('[name="size"]:checked');
      if (other) other.hidden = !(sz && sz.value === 'Other size');
    }
    form.addEventListener('change', function (e) {
      if (e.target.type === 'file') {
        var t = e.target.parentNode.querySelector('.sh-drop-t'), fs = [].map.call(e.target.files, function (f) { return f.name; });
        e.target.parentNode.classList.toggle('has', fs.length > 0);
        if (!t.dataset.def) t.dataset.def = t.textContent;
        t.textContent = fs.length ? fs.join(', ') : t.dataset.def;
      }
      sync(); done.hidden = true;
    });
    sync();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, name = f.name.value.trim(), phone = f.phone.value.trim();
      if (!name) { note.textContent = 'Please add your name.'; f.name.focus(); return; }
      if ((phone.match(/\d/g) || []).length < 7) { note.textContent = 'Please add a phone number so our specialist can call you.'; f.phone.focus(); return; }
      note.textContent = '';
      if (form.classList.contains('rq-generic')) {
        var G = ['New request: ' + form.dataset.product, ''];
        form.querySelectorAll('[data-q]').forEach(function (q) {
          var v = [].map.call(q.querySelectorAll('input:checked'), function (i) { return i.value; });
          if (!v.length) { var t = q.querySelector('input:not([type=radio]):not([type=checkbox]), textarea, select'); if (t && t.value.trim()) v = [t.value.trim()]; }
          if (v.length) G.push(q.dataset.q + ': ' + v.join(', '));
        });
        G.push('', 'Name: ' + name, 'Phone: ' + phone);
        if (f.email.value.trim()) G.push('Email: ' + f.email.value.trim());
        G.push('Best time to call: ' + f.call_time.value);
        var gt = G.join('\n');
        done.querySelector('.wa').href = 'https://wa.me/14378608758?text=' + encodeURIComponent(gt);
        done.querySelector('.mail').href = 'mailto:info@nexprint.ca?subject=' + encodeURIComponent('Quote request: ' + form.dataset.product) + '&body=' + encodeURIComponent(gt);
        done.hidden = false; done.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      var val = function (n) { var el = form.querySelector('[name="' + n + '"]:checked') || form.querySelector('[name="' + n + '"]:not([type=radio])'); return el && !el.closest('[hidden]') ? el.value.trim() : ''; };
      var lines = ['New request: ' + form.dataset.product, ''];
      ['qty', 'size', 'size_other', 'width', 'height', 'placement', 'material', 'lighting', 'install', 'pages', 'binding', 'sides', 'paper', 'details', 'deadline'].forEach(function (k) {
        var v = val(k); if (k === 'size' && v === 'Other size') return; if (v) lines.push(LABELS[k] + ': ' + v);
      });
      var design = val('design'), files = [];
      [].forEach.call(form.querySelectorAll('input[type=file]'), function (i) { if (!i.closest('[hidden]')) [].forEach.call(i.files, function (x) { files.push(x.name); }); });
      lines.push('');
      if (design === 'need') {
        lines.push('Design: I don\'t have a design, please design it for me');
        if (val('brief_for')) lines.push('What it is for: ' + val('brief_for'));
        if (val('brief_text')) lines.push('Text to include: ' + val('brief_text'));
        if (val('brief_style')) lines.push('Style: ' + val('brief_style'));
      } else lines.push('Design: I have my design');
      if (files.length) lines.push('Files I will attach: ' + files.join(', '));
      lines.push('', 'Name: ' + name, 'Phone: ' + phone);
      if (val('email')) lines.push('Email: ' + val('email'));
      lines.push('Best time to call: ' + val('call_time'));
      if (val('notes')) lines.push('Notes: ' + val('notes'));
      var text = lines.join('\n');
      done.querySelector('.wa').href = 'https://wa.me/14378608758?text=' + encodeURIComponent(text);
      done.querySelector('.mail').href = 'mailto:info@nexprint.ca?subject=' + encodeURIComponent('Quote request: ' + form.dataset.product) + '&body=' + encodeURIComponent(text);
      done.querySelector('.rq-files').hidden = !files.length;
      done.hidden = false;
      done.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
})();

/* ===== v12: services deck (3D cards, like the hero) ===== */
(function () {
  var sec = document.getElementById('svc'); if (!sec) return;
  var stage = sec.querySelector('.sv-stage'), cards = [].slice.call(sec.querySelectorAll('.sv-card'));
  var dots = [].slice.call(sec.querySelectorAll('.sv-dot')), num = sec.querySelector('.sv-count b');
  var N = cards.length, cur = 0, timer = null;
  function layout() {
    var w = stage.clientWidth, step = Math.min(400, Math.max(190, w * 0.28));
    cards.forEach(function (c, i) {
      var d = i - cur; if (d > N / 2) d -= N; if (d < -N / 2) d += N;
      var a = Math.abs(d);
      c.style.transform = 'translate(-50%,-50%) translateX(' + (d * step) + 'px) translateZ(' + (-a * 260) + 'px) rotateY(' + (-d * 9) + 'deg)';
      c.style.opacity = a > 2 ? 0 : 1;
      c.style.filter = a === 0 ? '' : 'brightness(' + (a === 1 ? .5 : .28) + ') saturate(.8)';
      c.style.zIndex = 10 - a;
      c.style.pointerEvents = a > 2 ? 'none' : '';
      c.classList.toggle('on', d === 0);
      c.setAttribute('tabindex', d === 0 ? '0' : '-1');
      c.setAttribute('aria-hidden', a > 2 ? 'true' : 'false');
    });
    dots.forEach(function (b, i) { b.classList.toggle('on', i === cur); });
    if (num) num.textContent = (cur < 9 ? '0' : '') + (cur + 1);
  }
  function go(i) { cur = (i + N) % N; layout(); }
  cards.forEach(function (c, i) { c.addEventListener('click', function (e) { if (i !== cur) { e.preventDefault(); stop(); go(i); } }); });
  dots.forEach(function (b, i) { b.addEventListener('click', function () { stop(); go(i); }); });
  sec.querySelector('.sv-prev').addEventListener('click', function () { stop(); go(cur - 1); });
  sec.querySelector('.sv-next').addEventListener('click', function () { stop(); go(cur + 1); });
  stage.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { stop(); go(cur - 1); } if (e.key === 'ArrowRight') { stop(); go(cur + 1); } });
  // swipe
  var sx = null;
  stage.addEventListener('pointerdown', function (e) { sx = e.clientX; });
  stage.addEventListener('pointerup', function (e) { if (sx == null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) { stop(); go(cur + (dx < 0 ? 1 : -1)); } });
  // tilt the front card toward the pointer
  stage.addEventListener('pointermove', function (e) {
    var c = cards[cur], r = c.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); return; }
    c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg');
    c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 8 + 'deg');
  });
  function stop() { clearInterval(timer); timer = null; }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (en) { stop(); if (en.isIntersecting) timer = setInterval(function () { go(cur + 1); }, 4000); });
    }, { threshold: .4 }).observe(stage);
    stage.addEventListener('mouseenter', stop);
  }
  window.addEventListener('resize', layout);
  layout();
})();

/* ===== v11: events for Google Tag Manager / Google Ads conversions ===== */
(function () {
  window.dataLayer = window.dataLayer || [];
  function push(ev, extra) { var o = { event: ev, page_path: location.pathname + location.hash }; for (var k in extra || {}) o[k] = extra[k]; window.dataLayer.push(o); }
  // page views inside the one-page site (#product-41, #contact ...)
  window.addEventListener('hashchange', function () { push('virtual_page_view', { page_title: document.title }); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href');
    var form = a.closest('form'), what = form ? (form.dataset.product || (form.closest('[data-shop]') || {}).dataset && form.closest('[data-shop]').dataset.shop || '') : '';
    if (/^https:\/\/wa\.me\//.test(h)) push(a.closest('.sh-alt') ? 'order_submit' : a.closest('.rq-done') ? 'quote_request' : 'whatsapp_click', { method: 'whatsapp', item: what });
    else if (/^mailto:/.test(h)) push(a.closest('.sh-alt') ? 'order_submit' : a.closest('.rq-done') ? 'quote_request' : 'email_click', { method: 'email', item: what });
    else if (/^tel:/.test(h)) push('phone_click');
  }, true);
})();
