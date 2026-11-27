/* Nex Print online ordering: options, artwork upload, delivery, live price, Stripe Checkout.
   Prices come from window.SHOP (built from shop/prices.json). The server checks the price again. */
(function () {
  'use strict';
  var SHOP = window.SHOP;
  if (!SHOP) return;
  var MAX_MB = 50;
  var ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function money(c) { return '$' + (c / 100).toFixed(2); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }

  /* same rules as functions/_lib/pricing.js */
  function calc(key, qty, sel, deliveryId, artworkId) {
    var p = SHOP.products[key]; if (!p) return null;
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

  function mount(el) {
    var key = el.dataset.shop, p = SHOP.products[key]; if (!p) return;
    // no online prices yet: keep only the quote form so the page has one clear form
    if (p.quantities.every(function (q) { return p.base[String(q)] == null; })) {
      var qf = el.parentNode.querySelector('.order-form h3');
      if (qf) qf.textContent = 'Place your order for ' + p.name;
      el.remove();
      return;
    }
    var uid = 'sh-' + key;
    var st = { qty: p.quantities[0], sel: {}, delivery: SHOP.delivery[0].id, artwork: SHOP.artwork[0].id };
    p.options.forEach(function (o) { st.sel[o.id] = o.choices[0].id; });

    el.innerHTML =
      '<form class="sh-form" novalidate>' +
      '<div class="sh-head"><span class="sh-badge">Order online</span><h3>Build your ' + esc(p.name.toLowerCase()) + '</h3>' + (p.size ? '<p>Size ' + esc(p.size) + '</p>' : '') + '</div>' +
      '<fieldset><legend>Quantity</legend>' + chips(uid + '-qty', p.quantities.map(function (n) { return { id: String(n), label: n.toLocaleString('en-CA') }; }), String(st.qty)) + '</fieldset>' +
      p.options.map(function (o) { return '<fieldset><legend>' + esc(o.label) + '</legend>' + chips(uid + '-' + o.id, o.choices, st.sel[o.id]) + '</fieldset>'; }).join('') +
      '<fieldset><legend>Your design</legend>' + cards(uid + '-art', SHOP.artwork, st.artwork) +
      '<label class="sh-drop"><input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg,.ai,.eps,.svg"><span class="sh-drop-t">Choose your design file</span><small>PDF, PNG, JPG, AI or EPS, up to ' + MAX_MB + ' MB</small></label></fieldset>' +
      '<fieldset><legend>Delivery</legend>' + cards(uid + '-del', SHOP.delivery, st.delivery) + '</fieldset>' +
      '<fieldset><legend>Your details</legend><div class="row">' +
      '<div class="field"><label for="' + uid + '-n">Full name</label><input id="' + uid + '-n" name="name" autocomplete="name" required></div>' +
      '<div class="field"><label for="' + uid + '-e">Email</label><input id="' + uid + '-e" name="email" type="email" autocomplete="email" required></div></div>' +
      '<div class="field"><label for="' + uid + '-p">Phone</label><input id="' + uid + '-p" name="phone" type="tel" autocomplete="tel"></div>' +
      '<div class="field"><label for="' + uid + '-x">Notes for our team (optional)</label><textarea id="' + uid + '-x" name="notes" maxlength="450"></textarea></div></fieldset>' +
      '<div class="sh-sum" aria-live="polite"></div>' +
      '<button class="btn btn-orange sh-pay" type="submit"></button>' +
      '<p class="sh-msg" role="alert"></p>' +
      '<p class="sh-safe"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> Secure payment by Stripe. We never see your card number.</p>' +
      '</form>';

    var form = el.querySelector('form'), sum = el.querySelector('.sh-sum'), pay = el.querySelector('.sh-pay'), msg = el.querySelector('.sh-msg');
    var drop = el.querySelector('.sh-drop'), fileIn = drop.querySelector('input'), dropT = drop.querySelector('.sh-drop-t');

    function update() {
      st.qty = +form.querySelector('[name="' + uid + '-qty"]:checked').value;
      p.options.forEach(function (o) { st.sel[o.id] = form.querySelector('[name="' + uid + '-' + o.id + '"]:checked').value; });
      st.delivery = form.querySelector('[name="' + uid + '-del"]:checked').value;
      st.artwork = form.querySelector('[name="' + uid + '-art"]:checked').value;
      drop.hidden = st.artwork !== 'upload';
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
      lines += '<div class="sh-line sh-total"><span>Total</span><b>' + money(r.total) + '</b></div>';
      sum.innerHTML = lines;
      pay.innerHTML = 'Pay ' + money(r.total) + ' securely ' + ARROW;
      return r;
    }
    form.addEventListener('change', function (e) {
      if (e.target === fileIn) {
        var f = fileIn.files[0];
        drop.classList.toggle('has', !!f);
        dropT.textContent = f ? f.name : 'Choose your design file';
      }
      update();
    });
    update();

    form.addEventListener('submit', function (e) {
      e.preventDefault(); msg.textContent = '';
      var r = update();
      if (!r) {
        var q = el.parentNode.querySelector('.order-form');
        if (q) {
          var m = q.querySelector('textarea'), parts = [st.qty + ' pcs'];
          p.options.forEach(function (o) { parts.push(o.label + ': ' + o.choices.filter(function (c) { return c.id === st.sel[o.id]; })[0].label); });
          if (m && !m.value) m.value = parts.join(', ');
          q.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
      var name = form.elements.name.value.trim(), email = form.elements.email.value.trim();
      if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = 'Please add your name and a valid email.'; return; }
      var f = fileIn.files[0];
      if (st.artwork === 'upload' && !f) { msg.textContent = 'Please choose your design file, or pick "Design it for me".'; return; }
      if (f && f.size > MAX_MB * 1048576) { msg.textContent = 'That file is larger than ' + MAX_MB + ' MB. Email it to info@nexprint.ca after you order.'; return; }

      var fd = new FormData();
      fd.append('product', key); fd.append('qty', st.qty); fd.append('options', JSON.stringify(st.sel));
      fd.append('delivery', st.delivery); fd.append('artwork', st.artwork);
      fd.append('name', name); fd.append('email', email);
      fd.append('phone', form.elements.phone.value.trim()); fd.append('notes', form.elements.notes.value.trim());
      fd.append('expected_total', r.total);
      if (f && st.artwork === 'upload') fd.append('file', f);
      pay.disabled = true; pay.innerHTML = 'Preparing secure checkout…';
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
