/* Nex Print chat assistant: collects the request, then hands it to WhatsApp */
(function () {
  /* ===== WhatsApp numbers: country code + number, digits only ===== */
  var TEAM = [
    { name: 'Nex Print Sales', role: 'Quotes and orders', number: '14378608758' }
  ];

  var TOPICS = ['Business Cards', 'Flyers & Print', 'Labels & Packaging', 'Signs & Large Format', 'Promotional & Apparel', 'Design only', 'Something else'];
  var state = { step: 0, topic: '', name: '', details: '', when: '', who: TEAM[0] };

  var css = document.createElement('style');
  css.textContent = [
    '.nx-chat-btn{position:fixed;right:22px;bottom:22px;z-index:90;width:62px;height:62px;border-radius:50%;border:0;cursor:pointer;background:var(--orange,#EE9324);color:#0C1640;display:flex;align-items:center;justify-content:center;box-shadow:0 14px 40px -10px rgba(238,147,36,.8);transition:transform .3s cubic-bezier(.2,.7,.2,1)}',
    '.nx-chat-btn:hover{transform:scale(1.07) rotate(-6deg)}',
    '.nx-chat-btn::after{content:"";position:absolute;inset:-6px;border-radius:50%;border:2px solid rgba(238,147,36,.5);animation:nxPulse 2.4s ease-out infinite}',
    '@keyframes nxPulse{from{transform:scale(.9);opacity:1}to{transform:scale(1.35);opacity:0}}',
    '.nx-chat-btn .nx-dot{position:absolute;top:4px;right:4px;width:14px;height:14px;border-radius:50%;background:#25D366;border:2px solid #060B26}',
    '.nx-chat{position:fixed;right:22px;bottom:98px;z-index:91;width:min(380px,calc(100vw - 28px));height:min(600px,calc(100vh - 130px));display:flex;flex-direction:column;border-radius:26px;overflow:hidden;',
    'background:rgba(10,18,52,.86);backdrop-filter:blur(22px) saturate(140%);-webkit-backdrop-filter:blur(22px) saturate(140%);border:1px solid rgba(255,255,255,.12);box-shadow:0 40px 90px -30px rgba(0,0,0,.9),0 0 60px -25px rgba(37,70,168,.9);',
    'transform-origin:bottom right;transition:opacity .35s,transform .45s cubic-bezier(.2,.7,.2,1),filter .35s;color:#EEF1FA;font-family:var(--sans,sans-serif)}',
    '.nx-chat[hidden]{display:flex!important;opacity:0;transform:scale(.85) translateY(20px);filter:blur(8px);pointer-events:none}',
    '.nx-head{position:relative;padding:18px 20px;display:flex;align-items:center;gap:12px;background:radial-gradient(circle at 20% 0%,#2546a8,#13235F 60%,#0A1336);border-bottom:1px solid rgba(255,255,255,.08)}',
    '.nx-av{width:42px;height:42px;border-radius:12px;background:#0C1640;border:1px solid rgba(255,255,255,.15);display:flex;align-items:center;justify-content:center;flex:none}',
    '.nx-head b{display:block;font-size:15px}.nx-head small{font-size:12px;color:#A6B0D0;display:flex;align-items:center;gap:6px}',
    '.nx-head small::before{content:"";width:8px;height:8px;border-radius:50%;background:#25D366}',
    '.nx-x{margin-left:auto;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.15);background:rgba(0,0,0,.25);color:#fff;font-size:22px;line-height:1;cursor:pointer}',
    '.nx-body{flex:1;overflow-y:auto;padding:18px 16px;display:flex;flex-direction:column;gap:10px;scrollbar-width:thin}',
    '.nx-msg{max-width:86%;padding:11px 14px;border-radius:18px;font-size:14.5px;line-height:1.5;animation:nxIn .4s cubic-bezier(.2,.7,.2,1) both;white-space:pre-wrap}',
    '@keyframes nxIn{from{opacity:0;transform:translateY(10px);filter:blur(4px)}}',
    '.nx-bot{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08);border-bottom-left-radius:6px;align-self:flex-start}',
    '.nx-me{background:var(--orange,#EE9324);color:#0C1640;font-weight:500;border-bottom-right-radius:6px;align-self:flex-end}',
    '.nx-typing{display:inline-flex;gap:4px}.nx-typing i{width:7px;height:7px;border-radius:50%;background:#A6B0D0;animation:nxB 1s infinite}.nx-typing i:nth-child(2){animation-delay:.15s}.nx-typing i:nth-child(3){animation-delay:.3s}',
    '@keyframes nxB{50%{transform:translateY(-4px);opacity:.5}}',
    '.nx-opts{display:flex;flex-wrap:wrap;gap:8px;animation:nxIn .4s both}',
    '.nx-opt{min-height:40px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.04);color:#fff;font:inherit;font-size:13.5px;cursor:pointer;transition:border-color .25s,background .25s}',
    '.nx-opt:hover{border-color:var(--orange,#EE9324);background:rgba(238,147,36,.14)}',
    '.nx-wa{display:flex;align-items:center;justify-content:center;gap:10px;min-height:48px;border-radius:999px;background:#25D366;color:#062b14;font-weight:700;text-decoration:none;font-size:14.5px;box-shadow:0 12px 30px -10px rgba(37,211,102,.7);animation:nxIn .4s both}',
    '.nx-foot{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.2)}',
    '.nx-foot input{flex:1;min-height:46px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.3);color:#fff;padding:0 16px;font:inherit;font-size:14.5px}',
    '.nx-foot input:focus{outline:none;border-color:var(--orange,#EE9324)}',
    '.nx-foot button{width:46px;height:46px;border-radius:50%;border:0;background:var(--orange,#EE9324);color:#0C1640;cursor:pointer;display:flex;align-items:center;justify-content:center}',
    '.nx-foot input:disabled,.nx-foot button:disabled{opacity:.4}',
    '@media (max-width:480px){.nx-chat{right:14px;bottom:90px}.nx-chat-btn{right:16px;bottom:16px}}'
  ].join('');
  document.head.appendChild(css);

  var ICON = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z"/></svg>';
  var WA = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z"/></svg>';

  var btn = document.createElement('button');
  btn.className = 'nx-chat-btn'; btn.setAttribute('aria-label', 'Chat with Nex Print'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = ICON + '<span class="nx-dot"></span>';
  var box = document.createElement('section');
  box.className = 'nx-chat'; box.hidden = true; box.setAttribute('aria-label', 'Nex Print chat');
  box.innerHTML = '<header class="nx-head"><div class="nx-av"><img src="assets/logo-light.svg" alt="" width="30"></div><div><b>Nex Print</b><small>Usually replies within minutes</small></div><button class="nx-x" aria-label="Close chat">&times;</button></header>' +
    '<div class="nx-body" role="log" aria-live="polite"></div>' +
    '<form class="nx-foot"><input type="text" placeholder="Type your message" aria-label="Your message" disabled><button type="submit" aria-label="Send" disabled><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>';
  document.body.appendChild(btn); document.body.appendChild(box);

  var body = box.querySelector('.nx-body'), form = box.querySelector('form'), input = form.querySelector('input'), send = form.querySelector('button');
  var started = false, expecting = null;

  function scroll() { body.scrollTop = body.scrollHeight; }
  function me(t) { var d = document.createElement('div'); d.className = 'nx-msg nx-me'; d.textContent = t; body.appendChild(d); scroll(); }
  function bot(t, cb) {
    var d = document.createElement('div'); d.className = 'nx-msg nx-bot'; d.innerHTML = '<span class="nx-typing"><i></i><i></i><i></i></span>';
    body.appendChild(d); scroll();
    setTimeout(function () { d.textContent = t; scroll(); if (cb) cb(); }, Math.min(1100, 350 + t.length * 8));
  }
  function opts(list, fn) {
    var w = document.createElement('div'); w.className = 'nx-opts';
    list.forEach(function (o) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'nx-opt'; b.textContent = o.label || o;
      b.onclick = function () { w.remove(); me(o.label || o); fn(o); };
      w.appendChild(b);
    });
    body.appendChild(w); scroll();
  }
  function ask(key, ph) { expecting = key; input.disabled = send.disabled = false; input.placeholder = ph; input.focus(); }
  function lock() { expecting = null; input.disabled = send.disabled = true; input.value = ''; input.placeholder = 'Pick an option above'; }

  function currentProduct() {
    var v = document.querySelector('.view.active');
    if (v && /^product-/.test(v.dataset.view || '')) { var h = v.querySelector('h1'); return h ? h.textContent.trim() : ''; }
    return '';
  }

  function start() {
    started = true;
    var prod = currentProduct();
    bot('Hi! I\'m the Nex Print assistant. I\'ll take a few details and pass you to our team on WhatsApp.', function () {
      if (prod) {
        bot('Is this about ' + prod + '?', function () {
          opts(['Yes, ' + prod, 'Something else'], function (o) {
            if (o.indexOf('Yes') === 0) { state.topic = prod; askName(); } else pickTopic();
          });
        });
      } else pickTopic();
    });
  }
  function pickTopic() {
    bot('What can we help you with?', function () { opts(TOPICS, function (t) { state.topic = t; askName(); }); });
  }
  function askName() { bot('Great choice. What\'s your name?', function () { ask('name', 'Your name'); }); }
  function askDetails() {
    bot('Nice to meet you, ' + state.name + '. Tell us a bit about the job: quantity, size, finish, or anything you have in mind.', function () { ask('details', 'e.g. 500 cards, matte, double sided'); });
  }
  function askWhen() {
    bot('When do you need it?', function () {
      opts(['This week', 'Within 2 weeks', 'This month', 'No rush'], function (w) { state.when = w; pickWho(); });
    });
  }
  function pickWho() {
    if (TEAM.length > 1) {
      bot('Who would you like to talk to?', function () {
        opts(TEAM.map(function (p) { return { label: p.name + ' · ' + p.role, p: p }; }), function (o) { state.who = o.p; finish(); });
      });
    } else finish();
  }
  function finish() {
    var msg = 'Hi Nex Print, I\'m ' + state.name + '.\n' +
      'I\'m interested in: ' + state.topic + '\n' +
      'Details: ' + state.details + '\n' +
      'Needed: ' + state.when + '\n' +
      '(Sent from nexprint.ca)';
    bot('Thanks! Here\'s your message. Tap the button to send it to ' + state.who.name + ' on WhatsApp.', function () {
      var pre = document.createElement('div'); pre.className = 'nx-msg nx-bot'; pre.textContent = msg; body.appendChild(pre);
      var a = document.createElement('a'); a.className = 'nx-wa'; a.target = '_blank'; a.rel = 'noopener';
      a.href = 'https://wa.me/' + state.who.number + '?text=' + encodeURIComponent(msg);
      a.innerHTML = WA + 'Continue on WhatsApp';
      body.appendChild(a);
      opts(['Start over'], function () { body.innerHTML = ''; state = { step: 0, topic: '', name: '', details: '', when: '', who: TEAM[0] }; start(); });
      scroll();
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim(); if (!v || !expecting) return;
    var k = expecting; lock(); me(v); state[k] = v;
    if (k === 'name') askDetails(); else if (k === 'details') askWhen();
  });

  function toggle(open) {
    box.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.innerHTML = open ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' : ICON + '<span class="nx-dot"></span>';
    if (open && !started) start();
    if (!open) btn.focus();
  }
  btn.addEventListener('click', function () { toggle(box.hidden); });
  box.querySelector('.nx-x').addEventListener('click', function () { toggle(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.hidden) toggle(false); });
  lock();
})();
