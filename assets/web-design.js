/* Nex Print /web-design/ page */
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

/* portfolio videos: play only while on screen, respect reduced motion */
(function () {
  var vids = document.querySelectorAll('.wk video'); if (!vids.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  if (!('IntersectionObserver' in window)) { vids.forEach(function (v) { v.play().catch(function () {}); }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) { var v = en.target; if (en.isIntersecting) v.play().catch(function () {}); else v.pause(); });
  }, { threshold: .25 });
  vids.forEach(function (v) { io.observe(v); });
})();
