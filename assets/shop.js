/* Nex Print online ordering: options, artwork upload with a live proof, delivery, live price, Stripe Checkout.
   Prices come from window.SHOP (built from shop/prices.json). The server checks the price again. */
(function () {
  'use strict';
  var SHOP = window.SHOP;
  if (!SHOP) return;
  var MAX_MB = 50;
  var BLEED = 0.125, SAFE = 0.125;            // inches
  var ACCEPT = '.pdf,.png,.jpg,.jpeg,.svg';
  var PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  var ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var OK_I = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
  var WARN_I = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/></svg>';

  function money(c) { return '$' + (c / 100).toFixed(2); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function inch(v) { return (Math.round(v * 100) / 100).toString(); }

  /* same rules as functions/_lib/pricing.js */
  function calc(key, qty, sel, deliveryId, artworkId) {
    var p = SHOP.products[key]; if (!p || !p.turnaround) return null;
    var q = String(qty), base = p.base[q];
    if (base == null) return null;
    var item = base;
    for (var i = 0; i < p.options.length; i++) {
      var o = p.options[i], ch = o.choices.filter(function (c) { return c.id === sel[o.id]; })[0];
      if (!ch || ch.add[q] == null) return null;
      item += ch.add[q];
    }
    var d = SHOP.delivery.filter(function (x) { return x.id === deliveryId; })[0];
    var a = SHOP.artwork.filter(function (x) { return x.id === artworkId; })[0];
    if (!d || d.price == null || !a || a.price == null) return null;
    var c = function (v) { return Math.round(v * 100); };
    var sub = c(item) + c(d.price) + c(a.price), tax = Math.round(sub * SHOP.tax.rate);
    return { item: c(item), delivery: c(d.price), artwork: c(a.price), tax: tax, total: sub + tax };
  }

  function chips(name, list, cur) {
    return '<div class="sh-chips" role="radiogroup">' + list.map(function (c) {
      return '<label class="sh-chip"><input type="radio" name="' + name + '" value="' + esc(c.id) + '"' + (c.id === cur ? ' checked' : '') + '><span>' + esc(c.label) + '</span></label>';
    }).join('') + '</div>';
  }
  function cards(name, list, cur) {
    return '<div class="sh-cards">' + list.map(function (c) {
      return '<label class="sh-card"><input type="radio" name="' + name + '" value="' + c.id + '"' + (c.id === cur ? ' checked' : '') + '><span><b>' + esc(c.label) + '</b><small>' + esc(c.note || '') + '</small></span></label>';
    }).join('') + '</div>';
  }

  /* ---------- reading a design file into a preview image ---------- */
  var pdfReady = null;
  function loadPdfJs() {
    if (pdfReady) return pdfReady;
    pdfReady = new Promise(function (ok, bad) {
      var s = document.createElement('script');
      s.src = PDFJS + 'pdf.min.js';
      s.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(window.pdfjsLib); };
      s.onerror = function () { pdfReady = null; bad(new Error('pdf')); };
      document.head.appendChild(s);
    });
    return pdfReady;
  }
  function renderPdfPage(pdf, n) {
    return pdf.getPage(n).then(function (page) {
      var v = page.getViewport({ scale: 1 });
      var scale = Math.min(4, 1400 / Math.max(v.width, v.height));
      var vp = page.getViewport({ scale: scale });
      var cv = document.createElement('canvas');
      cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function () {
        return { src: cv.toDataURL('image/png'), w: v.width / 72, h: v.height / 72, vector: true };
      });
    });
  }
  // resolves to { pages: [{src, w, h, vector, px?}] } where w/h are inches for PDF, pixels for images
  function readDesign(file) {
    var name = file.name.toLowerCase();
    if (/\.pdf$/.test(name)) {
      return loadPdfJs().then(function (lib) {
        return file.arrayBuffer().then(function (buf) { return lib.getDocument({ data: buf }).promise; });
      }).then(function (pdf) {
        var jobs = [renderPdfPage(pdf, 1)];
        if (pdf.numPages > 1) jobs.push(renderPdfPage(pdf, 2));
        return Promise.all(jobs).then(function (pages) { return { pages: pages, count: pdf.numPages }; });
      });
    }
    return new Promise(function (ok, bad) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight, vector = /\.svg$/.test(name);
        if (vector && (!w || !h)) { w = 1050; h = 600; }
        ok({ pages: [{ src: url, w: w, h: h, px: !vector, vector: vector, svg: vector }], count: 1 });
      };
      im.onerror = function () { bad(new Error('img')); };
      im.src = url;
    });
  }

  /* ---------- product size from the chosen options ---------- */
  function trimSize(p, sel) {
    var s = sel.size || '';
    var m = /^([\d.]+)x([\d.]+)$/.exec(s);
    if (m) return { w: +m[1], h: +m[2] };
    m = /([\d.]+)\s*[×x]\s*([\d.]+)/.exec(p.size || '');
    if (m) return { w: +m[1], h: +m[2] };
    return { w: 3.5, h: 2 };
  }
  function near(a, b, tol) { return Math.abs(a - b) / b <= tol; }

  // work out how one page lands on the product, and what to tell the customer
  function analyse(pg, trim, label) {
    var ar = pg.w / pg.h, portrait = ar < 1;
    var t = (portrait === (trim.w < trim.h)) ? { w: trim.w, h: trim.h } : { w: trim.h, h: trim.w };
    var b = { w: t.w + 2 * BLEED, h: t.h + 2 * BLEED };
    var res = { t: t, b: b, fit: 'bleed', checks: [] }, side = label ? label + ': ' : '';
    if (near(ar, b.w / b.h, 0.015)) {
      res.fit = 'bleed';
      res.checks.push({ ok: true, t: side + 'Size matches ' + inch(t.w) + ' × ' + inch(t.h) + ' in with bleed.' });
    } else if (near(ar, t.w / t.h, 0.015)) {
      res.fit = 'trim';
      res.checks.push({ ok: false, t: side + 'Your file is the finished size with no bleed. If your design runs to the edge, a thin white line may show after cutting. Add 1/8 in on every side to be safe.' });
    } else {
      res.fit = 'cover';
      var fw = pg.px ? null : pg.w, fh = pg.px ? null : pg.h;
      res.checks.push({ ok: false, t: side + 'Your file' + (fw ? ' (' + inch(fw) + ' × ' + inch(fh) + ' in)' : '') + ' is a different shape from ' + inch(t.w) + ' × ' + inch(t.h) + ' in. The preview shows what gets cut off. Check that nothing important is lost.' });
    }
    if (pg.vector && !pg.px && pg.w && near(ar, b.w / b.h, 0.015) && !near(pg.w, b.w, 0.03) && !near(pg.w, t.w, 0.03)) {
      res.checks.push({ ok: true, t: side + 'Your PDF is ' + inch(pg.w) + ' in wide. We scale it to fit.' });
    }
    if (pg.px) {
      var dpi = Math.round(pg.w / (res.fit === 'trim' ? t.w : b.w));
      if (dpi >= 300) res.checks.push({ ok: true, t: side + 'Image quality is good (' + dpi + ' DPI).' });
      else if (dpi >= 200) res.checks.push({ ok: false, t: side + 'Image quality is ' + dpi + ' DPI. It prints fine, but small text may look a little soft. 300 DPI is best.' });
      else res.checks.push({ ok: false, t: side + 'Image quality is low (' + dpi + ' DPI). It will likely print blurry. Upload a larger image or a PDF if you can.' });
    } else if (pg.svg) {
      res.checks.push({ ok: true, t: side + 'Vector file, text stays sharp at any size.' });
    }
    if (portrait !== (trim.w < trim.h) && trim.w !== trim.h) res.checks.push({ ok: true, t: side + 'Printed as a vertical ' + (trim.w * trim.h < 10 ? 'card' : 'sheet') + '.' });
    return res;
  }

  /* ---------- the proof box ---------- */
  function proofHTML(uid) {
    return '<div class="pf" hidden>' +
      '<div class="pf-top"><b class="pf-title">Your proof</b>' +
      '<div class="pf-tabs" role="tablist"><button type="button" class="on" data-side="front">Front</button><button type="button" data-side="back">Back</button></div>' +
      '<div class="pf-mode" role="group" aria-label="Preview view"><button type="button" class="on" data-mode="final">Finished</button><button type="button" data-mode="guides">Cut lines</button></div></div>' +
      '<div class="pf-stage"><div class="pf-sheet"><div class="pf-clip"><img class="pf-img" alt="Preview of your design"><div class="pf-fx"></div></div>' +
      '<div class="pf-trim"></div><div class="pf-safe"></div></div></div>' +
      '<p class="pf-legend"><span class="lg-trim"></span> Cut line <span class="lg-safe"></span> Keep text inside <span class="lg-bleed"></span> Trimmed off</p>' +
      '<p class="pf-spec"></p>' +
      '<ul class="pf-checks"></ul>' +
      '<label class="pf-ok"><input type="checkbox" name="approve" id="' + uid + '-ok"><span>I checked this proof: spelling, phone numbers, size, colours and layout. Nex Print prints my file exactly as shown, so mistakes in my own design can\'t be refunded.</span></label>' +
      '</div>';
  }

  function mount(el) {
    var key = el.dataset.shop, p = SHOP.products[key]; if (!p) return;
    var testMode = /[?&]shoptest\b/.test(location.search);
    // no online prices yet: keep only the quote form so the page has one clear form
    if (!testMode && (!p.turnaround || p.quantities.every(function (q) { return p.base[String(q)] == null; }))) {
      var qf = el.parentNode.querySelector('.order-form h3');
      if (qf) qf.textContent = 'Place your order for ' + p.name;
      el.remove();
      return;
    }
    var uid = 'sh-' + key;
    var st = { qty: p.quantities[0], sel: {}, delivery: SHOP.delivery[0].id, artwork: SHOP.artwork[0].id };
    p.options.forEach(function (o) { st.sel[o.id] = o.choices[0].id; });
    var hasSides = p.options.some(function (o) { return o.id === 'sides'; });
    var tabFront = p.multipage ? 'Cover' : 'Front';

    el.innerHTML =
      '<form class="sh-form" novalidate>' +
      '<div class="sh-head"><span class="sh-badge">Order online</span><h3>Build your ' + esc(p.name.toLowerCase()) + '</h3>' + (p.size ? '<p>Size ' + esc(p.size) + '</p>' : '') + '</div>' +
      '<fieldset><legend>Quantity</legend>' + chips(uid + '-qty', p.quantities.map(function (n) { return { id: String(n), label: n.toLocaleString('en-CA') }; }), String(st.qty)) + '</fieldset>' +
      p.options.map(function (o) { return '<fieldset><legend>' + esc(o.label) + '</legend>' + chips(uid + '-' + o.id, o.choices, st.sel[o.id]) + '</fieldset>'; }).join('') +
      '<fieldset><legend>Your design</legend>' + cards(uid + '-art', SHOP.artwork, st.artwork) +
      '<div class="sh-ups">' +
      '<label class="sh-drop" data-side="front"><input type="file" name="file" accept="' + ACCEPT + '"><span class="sh-drop-t">Choose your design file</span><small>PDF, PNG or JPG, up to ' + MAX_MB + ' MB. A 2 page PDF fills front and back.</small></label>' +
      (hasSides ? '<label class="sh-drop" data-side="back" hidden><input type="file" name="file_back" accept="' + ACCEPT + '"><span class="sh-drop-t">Choose the back design</span><small>PDF, PNG or JPG</small></label>' : '') +
      '</div>' +
      '<p class="sh-tip">Best results: a PDF at the finished size plus 1/8 in bleed on every side, text kept 1/8 in inside the edge. The proof shows exactly how it will be cut.</p>' +
      proofHTML(uid) +
      '<p class="sh-design-note" hidden>Our designer emails you a proof first. Nothing is printed until you approve it.</p>' +
      '</fieldset>' +
      '<fieldset><legend>Delivery</legend>' + cards(uid + '-del', SHOP.delivery, st.delivery) + '</fieldset>' +
      '<fieldset><legend>Your details</legend><div class="row">' +
      '<div class="field"><label for="' + uid + '-n">Full name</label><input id="' + uid + '-n" name="name" autocomplete="name" required></div>' +
      '<div class="field"><label for="' + uid + '-e">Email</label><input id="' + uid + '-e" name="email" type="email" autocomplete="email" required></div></div>' +
      '<div class="field"><label for="' + uid + '-p">Phone</label><input id="' + uid + '-p" name="phone" type="tel" autocomplete="tel"></div>' +
      '<div class="field"><label for="' + uid + '-x">Notes for our team (optional)</label><textarea id="' + uid + '-x" name="notes" maxlength="450"></textarea></div></fieldset>' +
      '<div class="sh-sum" aria-live="polite"></div>' +
      '<label class="pf-ok sh-terms"><input type="checkbox" name="terms"><span>I agree to the <a href="#terms" target="_blank">Terms of Service</a> and <a href="#refund-policy" target="_blank">Refund Policy</a>.</span></label>' +
      '<button class="btn btn-orange sh-pay" type="submit"></button>' +
      '<div class="sh-alt rq-done" hidden><p><strong>Almost done.</strong> Online payment opens soon. Send this order with one tap and we call you to confirm it and take payment. Please attach your design file in the chat or email.</p><div class="rq-send"><a class="btn btn-orange wa" target="_blank" rel="noopener">Send on WhatsApp</a><a class="btn btn-line mail">Send by email</a></div></div>' +
      '<p class="sh-msg" role="alert"></p>' +
      '<p class="sh-safe"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> Secure payment by Stripe. We never see your card number. <a href="#refund-policy">Refund policy</a></p>' +
      '</form>';

    var form = el.querySelector('form'), sum = el.querySelector('.sh-sum'), pay = el.querySelector('.sh-pay'), msg = el.querySelector('.sh-msg');
    var ups = el.querySelector('.sh-ups'), tip = el.querySelector('.sh-tip'), designNote = el.querySelector('.sh-design-note');
    var dropF = el.querySelector('.sh-drop[data-side="front"]'), dropB = el.querySelector('.sh-drop[data-side="back"]');
    var inF = dropF.querySelector('input'), inB = dropB ? dropB.querySelector('input') : null;
    var pf = el.querySelector('.pf'), pfImg = pf.querySelector('.pf-img'), pfSheet = pf.querySelector('.pf-sheet'), pfClip = pf.querySelector('.pf-clip');
    var pfTrim = pf.querySelector('.pf-trim'), pfSafe = pf.querySelector('.pf-safe'), pfFx = pf.querySelector('.pf-fx');
    var pfTabs = pf.querySelector('.pf-tabs'), pfChecks = pf.querySelector('.pf-checks'), pfSpec = pf.querySelector('.pf-spec');
    var okBox = pf.querySelector('[name="approve"]');
    // design state: pages read from files
    var art = { front: null, back: null, backFromPdf: false, side: 'front', mode: 'final', warnings: [], busy: 0 };

    function readyText() {
      var n = p.turnaround, dt = new Date(), added = 0;
      while (added < n) { dt.setDate(dt.getDate() + 1); if (dt.getDay() % 6) added++; }
      return 'in ' + n + ' business day' + (n > 1 ? 's' : '') + ' after you approve, around ' + dt.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' }) + (st.delivery === 'ship' ? ', plus shipping time' : ' for pickup');
    }
    function twoSided() { return hasSides && st.sel.sides === '2'; }
    function choiceLabel(id) { var o = p.options.filter(function (x) { return x.id === id; })[0]; if (!o) return ''; var c = o.choices.filter(function (x) { return x.id === st.sel[id]; })[0]; return c ? c.label : ''; }

    function setFile(drop, f, fallback) {
      drop.classList.toggle('has', !!f);
      drop.querySelector('.sh-drop-t').textContent = f ? f.name : fallback;
    }

    function readInto(side, file) {
      art[side] = null;
      if (side === 'front' && art.backFromPdf) { art.back = null; art.backFromPdf = false; }
      if (!file) { drawProof(); return; }
      art.busy++; pf.hidden = false; pf.classList.add('loading');
      readDesign(file).then(function (d) {
        art[side] = d.pages[0]; if (side === 'front') art.pageCount = d.count;
        if (side === 'front' && d.pages[1] && (!inB || !inB.files[0])) { art.back = d.pages[1]; art.backFromPdf = true; }
      }).catch(function () {
        msg.textContent = 'We couldn\'t open ' + file.name + '. Please upload a PDF, PNG or JPG.';
      }).then(function () { art.busy--; pf.classList.remove('loading'); drawProof(); });
    }

    function drawProof() {
      var showUp = st.artwork === 'upload';
      ups.hidden = tip.hidden = !showUp;
      designNote.hidden = showUp;
      if (dropB) {
        dropB.hidden = !(showUp && twoSided());
        if (art.backFromPdf && twoSided()) { dropB.classList.add('has'); dropB.querySelector('.sh-drop-t').textContent = 'Back: page 2 of your PDF'; }
        else if (!inB.files[0]) setFile(dropB, null, 'Choose the back design');
      }
      if (!showUp || !art.front) { pf.hidden = !art.busy || !showUp; return; }
      pf.hidden = false;
      var sides = twoSided() ? ['front', 'back'] : ['front'];
      if (sides.indexOf(art.side) < 0) art.side = 'front';
      pfTabs.hidden = sides.length < 2;
      [].forEach.call(pfTabs.children, function (b) { b.classList.toggle('on', b.dataset.side === art.side); b.setAttribute('aria-selected', b.dataset.side === art.side); });

      var trim = trimSize(p, st.sel), checks = [];
      sides.forEach(function (s) {
        if (!art[s]) { checks.push({ ok: false, t: 'Back: no design yet. Upload the back, or choose Front only.' }); return; }
        checks = checks.concat(analyse(art[s], trim, sides.length > 1 ? (s === 'front' ? 'Front' : 'Back') : '').checks);
      });
      if (p.multipage && st.sel.pages && art.pageCount) {
        var want = +st.sel.pages;
        if (art.pageCount === want) checks.push({ ok: true, t: 'Your PDF has ' + want + ' pages, matching your order.' });
        else checks.push({ ok: false, t: 'Your file has ' + art.pageCount + ' page' + (art.pageCount > 1 ? 's' : '') + ' but you chose ' + want + ' pages. Upload one PDF with all pages in order, cover first.' });
      }
      pfChecks.innerHTML = checks.map(function (c) { return '<li class="' + (c.ok ? 'ok' : 'warn') + '">' + (c.ok ? OK_I : WARN_I) + '<span>' + esc(c.t) + '</span></li>'; }).join('');
      art.warnings = checks.filter(function (c) { return !c.ok; }).map(function (c) { return c.t; });

      var pg = art[art.side];
      pfSheet.classList.toggle('empty', !pg);
      if (!pg) { pfImg.removeAttribute('src'); return; }
      var a = analyse(pg, trim, '');
      var t = a.t, b = a.b;
      // sheet = bleed box; trim and safe boxes positioned in %
      pfSheet.style.aspectRatio = b.w + ' / ' + b.h;
      pfSheet.style.maxWidth = (b.w >= b.h ? 520 : Math.round(520 * b.w / b.h * 0.8)) + 'px';
      var pos = function (box, inset) {
        box.style.left = (inset / b.w * 100) + '%'; box.style.right = (inset / b.w * 100) + '%';
        box.style.top = (inset / b.h * 100) + '%'; box.style.bottom = (inset / b.h * 100) + '%';
      };
      pos(pfTrim, BLEED); pos(pfSafe, BLEED + SAFE);
      // where the image sits
      pfImg.src = pg.src;
      if (a.fit === 'trim') { pfImg.style.cssText = 'left:' + (BLEED / b.w * 100) + '%;top:' + (BLEED / b.h * 100) + '%;width:' + (t.w / b.w * 100) + '%;height:' + (t.h / b.h * 100) + '%;object-fit:fill'; }
      else pfImg.style.cssText = 'left:0;top:0;width:100%;height:100%;object-fit:' + (a.fit === 'cover' ? 'cover' : 'fill');
      // finished view: clip to the trim box, round corners, finish effects
      var final = art.mode === 'final';
      pf.classList.toggle('final', final); pf.classList.toggle('guides', !final);
      if (final) {
        pfClip.style.clipPath = 'inset(' + (BLEED / b.h * 100) + '% ' + (BLEED / b.w * 100) + '% round ' + (st.sel.corners === 'rounded' ? (0.125 / b.w * 100) + '% / ' + (0.125 / b.h * 100) + '%' : '0') + ')';
      } else pfClip.style.clipPath = 'none';
      pos(pfFx, final ? BLEED : 0);
      var fin = st.sel.finish || st.sel.paper || '', foil = st.sel.foil || 'none';
      pfFx.className = 'pf-fx fx-' + fin + (foil !== 'none' ? ' fx-foil-' + foil : '');
      pfFx.style.borderRadius = st.sel.corners === 'rounded' ? '4% / 7%' : '0';
      pfSheet.dataset.thick = st.sel.stock || '';
      pfSheet.classList.toggle('rounded', st.sel.corners === 'rounded');
      var spec = [inch(t.w) + ' × ' + inch(t.h) + ' in'];
      p.options.forEach(function (o) { if (o.id !== 'size') spec.push(choiceLabel(o.id)); });
      if (foil !== 'none') spec.push('Tell us in the notes which parts get foil');
      pfSpec.textContent = spec.join(' · ');
    }

    pfTabs.addEventListener('click', function (e) { var bt = e.target.closest('button'); if (!bt) return; art.side = bt.dataset.side; drawProof(); });
    pf.querySelector('.pf-mode').addEventListener('click', function (e) {
      var bt = e.target.closest('button'); if (!bt) return;
      art.mode = bt.dataset.mode;
      [].forEach.call(bt.parentNode.children, function (x) { x.classList.toggle('on', x === bt); });
      drawProof();
    });

    function update() {
      st.qty = +form.querySelector('[name="' + uid + '-qty"]:checked').value;
      p.options.forEach(function (o) { st.sel[o.id] = form.querySelector('[name="' + uid + '-' + o.id + '"]:checked').value; });
      st.delivery = form.querySelector('[name="' + uid + '-del"]:checked').value;
      st.artwork = form.querySelector('[name="' + uid + '-art"]:checked').value;
      var r = calc(key, st.qty, st.sel, st.delivery, st.artwork);
      el.classList.toggle('sh-noprice', !r);
      if (!r) {
        sum.innerHTML = '<div class="sh-line sh-soon">Online price for this combination is coming soon. Send us a quote request and we reply within one business day.</div>';
        pay.innerHTML = 'Request a quote ' + ARROW;
        return null;
      }
      var lines = '<div class="sh-line"><span>' + st.qty.toLocaleString('en-CA') + ' ' + esc(p.name) + '</span><b>' + money(r.item) + '</b></div>';
      if (r.artwork) lines += '<div class="sh-line"><span>Design service</span><b>' + money(r.artwork) + '</b></div>';
      lines += '<div class="sh-line"><span>' + esc(SHOP.delivery.filter(function (d) { return d.id === st.delivery; })[0].label) + '</span><b>' + (r.delivery ? money(r.delivery) : 'Free') + '</b></div>';
      lines += '<div class="sh-line"><span>' + esc(SHOP.tax.label) + '</span><b>' + money(r.tax) + '</b></div>';
      lines += '<div class="sh-line sh-total"><span>Total (CAD)</span><b>' + money(r.total) + '</b></div>';
      lines += '<div class="sh-line sh-ready"><span>Ready ' + readyText() + '</span></div>';
      sum.innerHTML = lines;
      pay.innerHTML = (SHOP.checkout ? 'Pay ' + money(r.total) + ' securely ' : 'Place order, ' + money(r.total) + ' ') + ARROW;
      return r;
    }

    form.addEventListener('change', function (e) {
      var t = e.target;
      if (t === okBox || t.name === 'terms') { msg.textContent = ''; return; }
      if (t.name === 'name' || t.name === 'email' || t.name === 'phone' || t.name === 'notes') { update(); return; }
      // anything that changes the printed result needs a fresh approval
      okBox.checked = false;
      if (t === inF) { setFile(dropF, inF.files[0], 'Choose your design file'); update(); readInto('front', inF.files[0]); return; }
      if (inB && t === inB) { art.backFromPdf = false; setFile(dropB, inB.files[0], 'Choose the back design'); update(); readInto('back', inB.files[0]); return; }
      update(); drawProof();
    });
    update(); drawProof();

    function sendByMessage(r, name, email, f, fb) {
      var L = ['New order: ' + p.name, '', 'Quantity: ' + st.qty];
      p.options.forEach(function (o) { L.push(o.label + ': ' + choiceLabel(o.id)); });
      L.push('Design: ' + SHOP.artwork.filter(function (a) { return a.id === st.artwork; })[0].label);
      if (st.artwork === 'upload') {
        L.push('Files (attached in this chat): ' + [f && f.name, fb && fb.name].filter(Boolean).join(', '));
        L.push('Proof approved on the website: ' + new Date().toLocaleString('en-CA'));
        if (art.warnings.length) L.push('Proof warnings I saw: ' + art.warnings.join(' / '));
      }
      L.push('Delivery: ' + SHOP.delivery.filter(function (d) { return d.id === st.delivery; })[0].label);
      L.push('Total: ' + money(r.total) + ' CAD incl. HST', 'Ready: ' + readyText(), '', 'Name: ' + name, 'Email: ' + email);
      if (form.elements.phone.value.trim()) L.push('Phone: ' + form.elements.phone.value.trim());
      if (form.elements.notes.value.trim()) L.push('Notes: ' + form.elements.notes.value.trim());
      L.push('I agree to the Terms of Service and Refund Policy.');
      var text = L.join('\n'), alt = el.querySelector('.sh-alt');
      alt.querySelector('.wa').href = 'https://wa.me/14378608758?text=' + encodeURIComponent(text);
      alt.querySelector('.mail').href = 'mailto:info@nexprint.ca?subject=' + encodeURIComponent('Order: ' + p.name) + '&body=' + encodeURIComponent(text);
      alt.hidden = false; alt.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault(); msg.textContent = '';
      var r = update();
      if (!r) {
        var q = el.parentNode.querySelector('.order-form');
        if (q) {
          var m = q.querySelector('textarea'), parts = [st.qty + ' pcs'];
          p.options.forEach(function (o) { parts.push(o.label + ': ' + choiceLabel(o.id)); });
          if (m && !m.value) m.value = parts.join(', ');
          q.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
      var name = form.elements.name.value.trim(), email = form.elements.email.value.trim();
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = 'Please add your name and a valid email.'; return; }
      var f = inF.files[0], fb = inB && inB.files[0];
      if (st.artwork === 'upload') {
        if (!f) { msg.textContent = 'Please choose your design file, or pick "Design it for me".'; return; }
        if (art.busy) { msg.textContent = 'Your proof is still loading. One moment.'; return; }
        if (twoSided() && !fb && !art.backFromPdf) { msg.textContent = 'Please upload the back design, or choose Front only.'; return; }
        if (!okBox.checked) { msg.textContent = 'Please check your proof and tick the box to approve it.'; pf.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
        if (f.size > MAX_MB * 1048576 || (fb && fb.size > MAX_MB * 1048576)) { msg.textContent = 'A file is larger than ' + MAX_MB + ' MB. Email it to info@nexprint.ca after you order.'; return; }
      }

      if (!form.elements.terms.checked) { msg.textContent = 'Please tick the box to agree to the Terms of Service and Refund Policy.'; return; }
      if (!SHOP.checkout) { sendByMessage(r, name, email, f, fb); return; }
      var fd = new FormData();
      fd.append('product', key); fd.append('qty', st.qty); fd.append('options', JSON.stringify(st.sel));
      fd.append('delivery', st.delivery); fd.append('artwork', st.artwork);
      fd.append('name', name); fd.append('email', email);
      fd.append('phone', form.elements.phone.value.trim()); fd.append('notes', form.elements.notes.value.trim());
      fd.append('expected_total', r.total); fd.append('terms', 'agreed');
      if (st.artwork === 'upload') {
        fd.append('file', f);
        if (twoSided() && fb) fd.append('file_back', fb);
        fd.append('proof', JSON.stringify({ approved: true, at: new Date().toISOString(), back: twoSided() ? (fb ? 'file' : 'pdf page 2') : 'none', warnings: art.warnings }));
      }
      pay.disabled = true; pay.innerHTML = 'Preparing secure checkout…';
      (window.dataLayer = window.dataLayer || []).push({ event: 'begin_checkout', item: key, value: r.total / 100, currency: 'CAD' });
      fetch('/api/checkout', { method: 'POST', body: fd })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (j) { if (!res.ok || !j.url) throw new Error(j.error || 'Checkout is not available right now.'); return j; }); })
        .then(function (j) { window.location.href = j.url; })
        .catch(function (err) {
          msg.textContent = err.message + ' You can also call (905) 889-9797 or WhatsApp (437) 860-8758.';
          pay.disabled = false; update();
        });
    });
  }

  document.querySelectorAll('[data-shop]').forEach(mount);
})();
