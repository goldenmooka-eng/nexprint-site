/* Nex Print 3D hero: a business card / flyer that tilts toward the cursor, spins to switch
   products, floating mini cards that drift with parallax and are pushed away by the pointer,
   and CMYK ink dots rising from the bottom. Adapted from the "Soda" hero spec. */
(function () {
  'use strict';
  var hero = document.getElementById('h3');
  var canvas = document.getElementById('h3-canvas');
  if (!hero || !canvas || window.matchMedia('(max-width: 760px)').matches) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!window.gsap;

  /* ---------------- textures (drawn on canvas, Nex Print branding) ---------------- */
  // Nex Print logo drawn from its vector shapes (viewBox 20 -6 1545 700)
  var LOGO = [
    ['o', [[31,0],[170,0],[386,277],[386,0],[524,0],[524,521],[386,521],[169,237],[169,521],[31,521]]],
    ['o', [[589,0],[1013,0],[1013,123],[589,123]]],
    ['s', [[706,199],[1130,199],[1130,322],[706,322]]],
    ['o', [[586,397],[1010,397],[1010,521],[586,521]]],
    ['o', [[1385,70],[1550,70],[1422,256],[1550,441],[1387,441],[1257,256]]],
    ['s', [[1075,0],[1240,0],[1420,258],[1235,521],[1073,521],[1255,258]]]
  ];
  function drawLogo(x, ox, oy, w, second) {
    var k = w / 1545;
    x.save(); x.translate(ox - 20 * k, oy + 6 * k); x.scale(k, k);
    LOGO.forEach(function (sh) {
      x.fillStyle = sh[0] === 'o' ? '#EE9324' : second; x.beginPath();
      sh[1].forEach(function (pt, i) { if (i) x.lineTo(pt[0], pt[1]); else x.moveTo(pt[0], pt[1]); });
      x.closePath(); x.fill();
    });
    x.fillStyle = second; x.font = '500 74px Arial'; x.textAlign = 'left';
    'NEXPRINT'.split('').forEach(function (ch, i) { x.fillText(ch, 35 + i * 210, 668); });
    x.restore();
  }

  function cnv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function bars(ctx, x, y, w, h, color) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }

  function cardFront() {
    var c = cnv(1400, 800), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 1400, 800); g.addColorStop(0, '#1E3A8A'); g.addColorStop(1, '#0C1640');
    x.fillStyle = g; x.fillRect(0, 0, 1400, 800);
    bars(x, 0, 0, 1400, 14, '#EE9324');
    drawLogo(x, 420, 250, 560, '#FFFFFF');
    x.fillStyle = 'rgba(255,255,255,.55)'; x.font = '600 34px "DM Sans", Arial'; x.textAlign = 'center';
    x.fillText('FROM CONCEPT TO REALITY', 700, 640);
    return c;
  }
  function cardBack() {
    var c = cnv(1400, 800), x = c.getContext('2d');
    x.fillStyle = '#F7F8FC'; x.fillRect(0, 0, 1400, 800);
    bars(x, 90, 110, 180, 44, '#EE9324'); bars(x, 140, 176, 180, 44, '#13235F'); bars(x, 90, 242, 180, 44, '#EE9324');
    x.fillStyle = '#111827'; x.textAlign = 'left';
    x.font = '700 76px "Bricolage Grotesque", Arial'; x.fillText('Your Name', 90, 440);
    x.fillStyle = '#EE9324'; x.font = '600 38px "DM Sans", Arial'; x.fillText('Your Title', 92, 500);
    x.fillStyle = '#4B5563'; x.font = '500 34px "DM Sans", Arial';
    x.fillText('(905) 889-9797', 92, 610); x.fillText('info@nexprint.ca', 92, 660); x.fillText('nexprint.ca', 92, 710);
    drawLogo(x, 1000, 570, 300, '#283574');
    return c;
  }
  function flyerFront() {
    var c = cnv(1020, 1320), x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1020, 1320);
    var g = x.createLinearGradient(0, 0, 1020, 620); g.addColorStop(0, '#EE9324'); g.addColorStop(1, '#F6B560');
    x.fillStyle = g; x.fillRect(0, 0, 1020, 620);
    drawLogo(x, 80, 80, 300, '#FFFFFF');
    x.fillStyle = '#0C1640'; x.textAlign = 'left';
    x.font = '800 128px "Bricolage Grotesque", Arial'; x.fillText('Grand', 80, 420); x.fillText('Opening', 80, 545);
    x.fillStyle = '#13235F'; x.font = '700 58px "DM Sans", Arial'; x.fillText('Your event, your offer,', 80, 760);
    x.fillText('your brand.', 80, 830);
    x.fillStyle = '#4B5563'; x.font = '500 38px "DM Sans", Arial';
    x.fillText('Full colour flyers printed in Richmond Hill', 80, 930);
    bars(x, 80, 1010, 380, 96, '#13235F');
    x.fillStyle = '#fff'; x.font = '700 40px "DM Sans", Arial'; x.fillText('nexprint.ca', 128, 1072);
    bars(x, 0, 1250, 1020, 70, '#13235F');
    return c;
  }
  function flyerBack() {
    var c = cnv(1020, 1320), x = c.getContext('2d');
    x.fillStyle = '#13235F'; x.fillRect(0, 0, 1020, 1320);
    bars(x, 0, 0, 1020, 18, '#EE9324');
    drawLogo(x, 260, 520, 500, '#FFFFFF');
    return c;
  }

  /* ---- catalog ---- */
  function catalogFront() {
    var c = cnv(1020, 1320), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 1020, 1320); g.addColorStop(0, '#1E3A8A'); g.addColorStop(1, '#0C1640');
    x.fillStyle = g; x.fillRect(0, 0, 1020, 1320);
    drawLogo(x, 80, 90, 280, '#FFFFFF');
    var sw = ['#EE9324', '#F6B560', '#2546a8', '#ffffff', '#00AEEF', '#EC008C'];
    for (var r = 0; r < 2; r++) for (var q = 0; q < 3; q++) {
      x.fillStyle = sw[r * 3 + q]; x.globalAlpha = r * 3 + q === 3 ? .9 : 1;
      x.fillRect(80 + q * 296, 330 + r * 296, 268, 268);
    }
    x.globalAlpha = 1;
    x.fillStyle = '#fff'; x.textAlign = 'left';
    x.font = '800 120px "Bricolage Grotesque", Arial'; x.fillText('Product', 80, 1040); x.fillText('Catalog', 80, 1160);
    x.fillStyle = '#EE9324'; x.font = '700 44px "DM Sans", Arial'; x.fillText('2026 EDITION', 80, 1240);
    bars(x, 0, 0, 26, 1320, '#EE9324');
    return c;
  }
  function catalogBack() {
    var c = cnv(1020, 1320), x = c.getContext('2d');
    x.fillStyle = '#EE9324'; x.fillRect(0, 0, 1020, 1320);
    drawLogo(x, 260, 430, 500, '#0C1640');
    x.fillStyle = '#0C1640'; x.textAlign = 'center'; x.font = '600 40px "DM Sans", Arial';
    x.fillText('nexprint.ca  ·  (905) 889-9797', 510, 1180);
    return c;
  }
  function pages(vertical) {
    var c = cnv(256, 256), x = c.getContext('2d');
    x.fillStyle = '#f4f1ea'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = 'rgba(120,110,95,.35)';
    for (var i = 0; i < 256; i += 6) { if (vertical) x.fillRect(i, 0, 1.5, 256); else x.fillRect(0, i, 256, 1.5); }
    return c;
  }
  /* ---- sign: exterior lit face + interior acrylic face ---- */
  function signFront() {
    var c = cnv(1760, 600), x = c.getContext('2d');
    x.fillStyle = '#0A1336'; x.fillRect(0, 0, 1760, 600);
    var g = x.createRadialGradient(880, 300, 50, 880, 300, 900); g.addColorStop(0, 'rgba(37,70,168,.55)'); g.addColorStop(1, 'rgba(10,19,54,0)');
    x.fillStyle = g; x.fillRect(0, 0, 1760, 600);
    x.shadowColor = '#EE9324'; x.shadowBlur = 40;
    drawLogo(x, 120, 120, 640, '#FFFFFF');
    x.shadowBlur = 24; x.shadowColor = 'rgba(255,255,255,.8)';
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = '800 92px "Bricolage Grotesque", Arial';
    x.fillText('PRINT', 880, 270); x.fillStyle = '#EE9324'; x.fillText('& SIGNS', 880, 380);
    x.shadowBlur = 0; x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '600 34px "DM Sans", Arial';
    x.fillText('EXTERIOR · ILLUMINATED', 884, 460);
    return c;
  }
  function signBack() {
    var c = cnv(1760, 600), x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 1760, 600); g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#eef1f8'); g.addColorStop(1, '#dfe4ef');
    x.fillStyle = g; x.fillRect(0, 0, 1760, 600);
    x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(520, 0); x.lineTo(260, 600); x.lineTo(0, 600); x.fill();
    drawLogo(x, 170, 150, 560, '#283574');
    x.fillStyle = '#13235F'; x.textAlign = 'left'; x.font = '700 72px "Bricolage Grotesque", Arial'; x.fillText('Reception', 900, 290);
    x.fillStyle = '#B86A0C'; x.font = '600 34px "DM Sans", Arial'; x.fillText('INTERIOR · ACRYLIC', 904, 360);
    return c;
  }
  /* ---- roll-up banner ---- */
  function bannerFront() {
    var c = cnv(800, 2000), x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 800, 2000);
    var g = x.createLinearGradient(0, 0, 800, 900); g.addColorStop(0, '#EE9324'); g.addColorStop(1, '#F6B560');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(800, 0); x.lineTo(800, 760); x.lineTo(0, 900); x.fill();
    drawLogo(x, 150, 110, 500, '#0C1640');
    x.fillStyle = '#0C1640'; x.textAlign = 'left'; x.font = '800 118px "Bricolage Grotesque", Arial';
    x.fillText('Big', 70, 1060); x.fillText('ideas,', 70, 1180); x.fillStyle = '#EE9324'; x.fillText('bigger', 70, 1300); x.fillStyle = '#0C1640'; x.fillText('prints.', 70, 1420);
    x.fillStyle = '#4B5563'; x.font = '500 40px "DM Sans", Arial'; x.fillText('Roll-up banners, vinyl', 74, 1530); x.fillText('and trade show displays', 74, 1585);
    bars(x, 0, 1760, 800, 240, '#13235F');
    x.fillStyle = '#fff'; x.font = '700 56px "DM Sans", Arial'; x.textAlign = 'center'; x.fillText('nexprint.ca', 400, 1900);
    return c;
  }
  function plain(col) { var c = cnv(16, 16), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 16, 16); return c; }

  /* ---------------- three.js scene ---------------- */
  var THREE = window.THREE, renderer, scene, camera, mesh, tex = {}, kind = 'card';
  function makeTex(c) { var t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t; }
  function mat(o) { return new THREE.MeshStandardMaterial(o); }
  function buildMesh(k) {
    var m;
    if (k === 'card' || k === 'flyer') {
      var w = k === 'card' ? 3.5 : 2.55, h = k === 'card' ? 2.0 : 3.3, d = k === 'card' ? 0.035 : 0.018;
      var edge = mat({ color: k === 'card' ? 0xf3f4f8 : 0xffffff, roughness: 0.8 });
      m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [edge, edge, edge, edge,
        mat({ map: tex[k + 'F'], roughness: 0.55, metalness: 0.05 }), mat({ map: tex[k + 'B'], roughness: 0.6, metalness: 0.02 })]);
      m.scale.setScalar(k === 'card' ? 1.0 : 0.95);
    } else if (k === 'catalog') {
      var pv = mat({ map: tex.pagesV, roughness: 0.9 }), ph = mat({ map: tex.pagesH, roughness: 0.9 });
      var spine = mat({ color: 0x0C1640, roughness: 0.6 });
      m = new THREE.Mesh(new THREE.BoxGeometry(2.55, 3.3, 0.16), [pv, spine, ph, ph,
        mat({ map: tex.catalogF, roughness: 0.35, metalness: 0.05 }), mat({ map: tex.catalogB, roughness: 0.4 })]);
      m.scale.setScalar(0.95);
    } else if (k === 'sign') {
      m = new THREE.Group();
      var metal = mat({ color: 0x2a3150, roughness: 0.35, metalness: 0.8 });
      var face = mat({ color: 0x6f7896, map: tex.signF, emissive: 0xffffff, emissiveMap: tex.signF, emissiveIntensity: 0.3, roughness: 0.4 });
      var acr = mat({ map: tex.signB, roughness: 0.15, metalness: 0.1 });
      m.add(new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.5, 0.22), [metal, metal, metal, metal, face, acr]));
      var bolt = mat({ color: 0xd9dde6, roughness: 0.2, metalness: 0.95 });
      [[-2.0, 0.55], [2.0, 0.55], [-2.0, -0.55], [2.0, -0.55]].forEach(function (p) {
        var b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 20), bolt);
        b.rotation.x = Math.PI / 2; b.position.set(p[0], p[1], -0.17); m.add(b);
      });
      m.scale.setScalar(0.9);
    } else {
      m = new THREE.Group();
      var panel = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.4, 0.015), [mat({ color: 0xffffff }), mat({ color: 0xffffff }), mat({ color: 0xffffff }), mat({ color: 0xffffff }),
        mat({ map: tex.bannerF, roughness: 0.5 }), mat({ map: tex.bannerB, roughness: 0.7 })]);
      panel.position.y = 0.12; m.add(panel);
      var alu = mat({ color: 0xc9ced9, roughness: 0.3, metalness: 0.85 });
      var base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 0.34), alu); base.position.set(0, -1.66, 0); m.add(base);
      var rail = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.05), alu); rail.position.set(0, 1.83, 0); m.add(rail);
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.45, 12), alu); pole.position.set(0, 0.1, -0.1); m.add(pole);
      [-0.68, 0.68].forEach(function (xx) { var f = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.5), alu); f.position.set(xx, -1.73, 0); m.add(f); });
      m.scale.setScalar(0.88);
    }
    return m;
  }
  function refreshTextures() {
    tex.cardF = makeTex(cardFront()); tex.cardB = makeTex(cardBack());
    tex.flyerF = makeTex(flyerFront()); tex.flyerB = makeTex(flyerBack());
    tex.catalogF = makeTex(catalogFront()); tex.catalogB = makeTex(catalogBack());
    tex.pagesV = makeTex(pages(true)); tex.pagesH = makeTex(pages(false));
    tex.signF = makeTex(signFront()); tex.signB = makeTex(signBack());
    tex.bannerF = makeTex(bannerFront()); tex.bannerB = makeTex(plain('#e6e9f0'));
  }
  function size() {
    var r = canvas.getBoundingClientRect();
    if (!r.width) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / Math.max(r.height, 1);
    camera.position.z = camera.aspect < 1 ? 13 : 9.5;
    camera.updateProjectionMatrix();
  }
  if (THREE) {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 900 ? 1.25 : 1.5));
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    var key = new THREE.DirectionalLight(0xffffff, 0.9); key.position.set(3, 4, 6); scene.add(key);
    var rim = new THREE.DirectionalLight(0xEE9324, 0.5); rim.position.set(-5, -2, -3); scene.add(rim);
    refreshTextures();
    mesh = buildMesh('card'); scene.add(mesh);
    size();
    window.addEventListener('resize', size);
    var redraw = function () { refreshTextures(); var old = mesh; mesh = buildMesh(kind); mesh.rotation.copy(old.rotation); scene.remove(old); scene.add(mesh); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(redraw);
  }

  /* ---------------- floaters: parallax + pointer repulsion ---------------- */
  var fg = document.getElementById('h3-fg'), bg = document.getElementById('h3-bg');
  var ink = hero.querySelector('.h3-ink');
  var flts = Array.prototype.slice.call(hero.querySelectorAll('.flt'));
  var inks = Array.prototype.slice.call(hero.querySelectorAll('.ink'));
  flts.forEach(function (b) { b.dataset.rx = 0; b.dataset.ry = 0; b.dataset.angle = Math.random() * 360; b.dataset.baseX = 0; b.dataset.baseY = 0; });

  var mouse = { x: 0, y: 0, px: -9999, py: -9999 }, cur = { x: 0, y: 0 };
  window.addEventListener('mousemove', function (e) {
    mouse.x = e.clientX / window.innerWidth - 0.5; mouse.y = e.clientY / window.innerHeight - 0.5;
    mouse.px = e.clientX; mouse.py = e.clientY;
  });

  var TILT = { card: 0.22, flyer: 0.12, catalog: 0.14, sign: 0.07, banner: 0.03 };
  var switching = false, spin = 0, visible = true;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(hero);

  function frame() {
    requestAnimationFrame(frame);
    if (!visible || !hero.offsetParent) return;
    var t = Date.now() * 0.001;
    cur.x += (mouse.x - cur.x) * 0.05; cur.y += (mouse.y - cur.y) * 0.05;
    if (mesh) {
      if (canvas.clientWidth && (canvas.width !== Math.round(canvas.clientWidth * renderer.getPixelRatio()))) size();
      mesh.rotation.y = cur.x * 0.7 + spin * Math.PI / 180;
      mesh.rotation.x = cur.y * 0.35 - 0.08;
      mesh.rotation.z = TILT[kind] || 0.1;
      renderer.render(scene, camera);
    }
    fg.style.transform = 'translate(' + cur.x * 60 + 'px,' + cur.y * 60 + 'px)';
    bg.style.transform = 'translate(' + cur.x * -30 + 'px,' + cur.y * -30 + 'px)';
    ink.style.transform = 'translate(' + cur.x * -15 + 'px,' + cur.y * -15 + 'px)';
    if (!switching && !reduce) {
      flts.forEach(function (b, i) {
        var r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var dx = mouse.px - cx, dy = mouse.py - cy, dist = Math.sqrt(dx * dx + dy * dy) || 1;
        var trx = 0, try_ = 0, sp = 1;
        if (dist < 400) { var f = (400 - dist) / 400; trx = dx / dist * f * -80; try_ = dy / dist * f * -80; sp = 1 + f * 5; }
        var rx = +b.dataset.rx, ry = +b.dataset.ry, ang = +b.dataset.angle;
        rx += (trx - rx) * 0.1; ry += (try_ - ry) * 0.1; ang += 0.2 * sp;
        b.dataset.rx = rx; b.dataset.ry = ry; b.dataset.angle = ang;
        var dur = [5, 7, 6, 8, 5.5, 6.5, 9, 11, 10][i % 9], ph = (t + i * 0.7) * (Math.PI * 2 / dur);
        b.style.transform = 'translate(' + (rx + +b.dataset.baseX) + 'px,' + (ry + +b.dataset.baseY + Math.sin(ph) * 15) + 'px) rotate(' + (ang + Math.cos(ph) * 6) + 'deg)';
      });
    }
    inks.forEach(function (l, i) {
      var ph = (t + i * 1.2) * (Math.PI * 2 / (10 + i * 2));
      l.style.transform = 'translate(' + Math.cos(ph * 0.5) * 15 + 'px,' + Math.sin(ph) * 20 + 'px) rotate(' + Math.sin(ph * 0.3) * 15 + 'deg)';
    });
  }
  frame();

  /* ---------------- product switch: background morph, 720° spin, implode/explode ---------------- */
  var themes = { card: { inner: '#2546a8', mid: '#13235F', outer: '#050a22' }, flyer: { inner: '#c8741f', mid: '#5c2c0c', outer: '#170a03' },
    catalog: { inner: '#5b3fb5', mid: '#24125c', outer: '#0a0420' }, sign: { inner: '#0e7c86', mid: '#073b4c', outer: '#02141a' }, banner: { inner: '#b0246e', mid: '#4f0d33', outer: '#16030e' } };
  var ORDER = ['card', 'flyer', 'catalog', 'sign', 'banner'];
  var cards = Array.prototype.slice.call(hero.querySelectorAll('.h3-card'));
  var LINKS = { card: '#cat-business-cards', flyer: '#product-246', catalog: '#product-250', sign: '#cat-large-format', banner: '#cat-large-format' };
  var orderBtn = hero.querySelector('.h3-btn');
  function setLink(k) { if (orderBtn) orderBtn.setAttribute('href', LINKS[k] || '#services'); }
  setLink(kind);
  var COPY = {
    card: { t: '<span>Print</span><br>Perfect', s: '<span>Made to</span><br>Impress', b: 'Order business cards',
      d: 'Standard, premium and deluxe business cards in matte, gloss, soft touch or foil. Designed and printed by our team in Richmond Hill.' },
    flyer: { t: '<span>Spread</span><br>the Word', s: '<span>Read at</span><br>a Glance', b: 'Order flyers',
      d: 'Full colour flyers for openings, sales, menus and events. Pick a size from 4 × 6 to 8.5 × 11, one or two sides, gloss or matte.' },
    catalog: { t: '<span>Page</span><br>Turners', s: '<span>Bound to</span><br>Impress', b: 'Order catalogs',
      d: 'Catalogs and booklets that show your full range in one place. Made for trade shows, showrooms and sales meetings.' },
    sign: { t: '<span>Be</span><br>Seen', s: '<span>Inside &amp;</span><br>Outside', b: 'See our signs',
      d: 'Storefront, channel letter and lightbox signs that people notice from the street, plus lobby and office signs for inside your space.' },
    banner: { t: '<span>Stand</span><br>Out', s: '<span>Big &amp;</span><br>Bold', b: 'Get a banner quote',
      d: 'Roll-up and vinyl banners for trade shows, storefronts and events. Full colour, easy to carry and quick to set up.' }
  };
  var tEl = hero.querySelector('.h3-title'), dEl = hero.querySelector('.h3-desc'), sEl = hero.querySelector('.h3-side'), bEl = hero.querySelector('.h3-btn-t');
  function setCopy(k, animate) {
    var c = COPY[k]; if (!c) return;
    var apply = function () { tEl.innerHTML = c.t; sEl.innerHTML = c.s; dEl.textContent = c.d; if (bEl) bEl.textContent = c.b; };
    var els = [tEl, dEl, sEl, bEl].filter(Boolean);
    if (!animate || !hasGsap || reduce) { apply(); return; }
    gsap.to(els, { opacity: 0, y: 18, filter: 'blur(8px)', duration: 0.35, ease: 'power2.in', stagger: 0.04,
      onComplete: function () {
        apply();
        gsap.fromTo(els, { opacity: 0, y: -14, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.6, ease: 'power3.out', stagger: 0.06, clearProps: 'filter,transform' });
      } });
  }
  function swapTo(k) {
    kind = k;
    if (mesh) { var old = mesh; mesh = buildMesh(k); mesh.rotation.copy(old.rotation); scene.remove(old); scene.add(mesh); renderer.render(scene, camera); }
  }
  function select(k) {
    if (switching || k === kind) return;
    setLink(k); setCopy(k, true);
    cards.forEach(function (c) { var on = c.dataset.kind === k; c.classList.toggle('active', on); c.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) { var row = c.parentNode; row.scrollTo({ left: c.offsetLeft - row.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); } });
    if (!hasGsap || reduce) { hero.dataset.theme = k; var th = themes[k]; hero.style.setProperty('--bg-inner', th.inner); hero.style.setProperty('--bg-mid', th.mid); hero.style.setProperty('--bg-outer', th.outer); swapTo(k); return; }
    switching = true;
    var th = themes[k];
    gsap.to(hero, { '--bg-inner': th.inner, '--bg-mid': th.mid, '--bg-outer': th.outer, duration: 1.5, ease: 'power2.inOut' });
    var o = { val: 0, blur: 0 };
    gsap.to(o, { val: 360, blur: 15, duration: 0.6, ease: 'power2.in',
      onUpdate: function () { spin = o.val; canvas.style.filter = 'blur(' + o.blur + 'px)'; },
      onComplete: function () {
        hero.dataset.theme = k; swapTo(k);
        gsap.to(o, { val: 720, blur: 0, duration: 1.5, ease: 'back.out(0.7)',
          onUpdate: function () { spin = o.val; canvas.style.filter = 'blur(' + o.blur + 'px)'; },
          onComplete: function () { spin = 0; canvas.style.filter = 'none'; } });
      } });
    var done = 0, hr = hero.getBoundingClientRect();
    flts.forEach(function (b) {
      var cx = hr.width / 2 - b.offsetLeft - b.offsetWidth / 2, cy = hr.height / 2 - b.offsetTop - b.offsetHeight / 2;
      var a0 = +b.dataset.angle || 0, nx = (Math.random() - 0.5) * 200, ny = (Math.random() - 0.5) * 200;
      gsap.set(b, { rotation: a0, x: +b.dataset.baseX, y: +b.dataset.baseY });
      gsap.timeline()
        .to(b, { x: cx, y: cy, rotation: a0 + 45, scale: 0.1, opacity: 0, duration: 0.5, ease: 'power2.in' })
        .to(b, { duration: 0.3 })
        .to(b, { x: nx, y: ny, rotation: a0 + 90, scale: 1, opacity: b.classList.contains('b7') || b.classList.contains('b8') || b.classList.contains('b9') ? 0.65 : 1, duration: 0.9, ease: 'back.out(1.5)',
          onComplete: function () {
            b.dataset.angle = a0 + 90; b.dataset.baseX = nx; b.dataset.baseY = ny; b.dataset.rx = 0; b.dataset.ry = 0;
            gsap.set(b, { clearProps: 'x,y,rotation,scale' });
            if (++done === flts.length) switching = false;
          } });
    });
  }
  cards.forEach(function (c) { c.addEventListener('click', function () { select(c.dataset.kind); }); });
  hero.querySelectorAll('.h3-arrow').forEach(function (a) {
    a.addEventListener('click', function () {
      var i = (ORDER.indexOf(kind) + (+a.dataset.dir) + ORDER.length) % ORDER.length; select(ORDER[i]);
    });
  });

  /* ---------------- rising CMYK ink dots ---------------- */
  var dots = document.getElementById('h3-bubbles'), colors = ['#00AEEF', '#EC008C', '#FFF200', '#ffffff', '#EE9324'];
  function dot() {
    if (!visible || document.hidden) return;
    var d = document.createElement('span'), s = Math.random() * 20 + 10, dur = Math.random() * 6 + 4;
    d.className = 'h3-dot';
    d.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + Math.random() * 100 + '%;bottom:-50px;background:' + colors[Math.floor(Math.random() * colors.length)] + ';opacity:' + (Math.random() * 0.4 + 0.2) + ';animation:floatUpImg ' + dur + 's linear forwards';
    dots.appendChild(d);
    setTimeout(function () { d.remove(); }, dur * 1000);
  }
  if (!reduce) setInterval(dot, 400);
})();
