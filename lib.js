// Socle commun des web apps pour Meta Ray-Ban Display : canevas 600 x 600 sur fond noir (affichage additif),
// touches fléchées + Entrée (Neural Band), balayage et toucher pour les essais sur téléphone.
window.G = (function () {
  'use strict';
  var C = { white: '#ffffff', soft: '#cfe8ef', cyan: '#7fe3ff', amber: '#ffc247', green: '#5ee6a8', dim: '#5f93ad', warn: '#ff8a5c', track: '#1b3a4a' };
  var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
  var st = document.createElement('style');
  st.textContent = 'html,body{margin:0;height:100%;background:#000;overflow:hidden;-webkit-user-select:none;user-select:none;touch-action:none}' +
    '#stage{position:fixed;inset:0;display:flex;align-items:center;justify-content:center}canvas{width:min(100vw,100vh);height:min(100vw,100vh);display:block;outline:none}';
  document.head.appendChild(st);
  var stage = document.createElement('div'); stage.id = 'stage';
  var canvas = document.createElement('canvas'); canvas.tabIndex = 0; stage.appendChild(canvas); document.body.appendChild(stage);
  var ctx = canvas.getContext('2d');
  function resize() {
    var side = Math.max(1, Math.min(window.innerWidth, window.innerHeight)), dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = canvas.height = Math.round(side * dpr);
  }
  window.addEventListener('resize', resize); resize();

  function font(px, w) { ctx.font = (w || 500) + ' ' + px + 'px ' + FONT; }
  function text(t, x, y, color, align) { ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.fillText(t, x, y); }
  function fit(t, maxW) { t = String(t == null ? '' : t); if (ctx.measureText(t).width <= maxW) return t; while (t.length > 2 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); return t + '…'; }
  function wrap(t, maxW, maxLines) {
    var words = String(t == null ? '' : t).replace(/\s+/g, ' ').trim().split(' '), lines = [], cur = '', i;
    for (i = 0; i < words.length; i++) {
      var tryL = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(tryL).width <= maxW) cur = tryL;
      else { if (cur) lines.push(cur); cur = words[i]; if (lines.length === maxLines) break; }
    }
    if (lines.length < maxLines) { if (cur) lines.push(cur); }
    else if (i < words.length) lines[maxLines - 1] = fit(lines[maxLines - 1] + ' …', maxW);
    return lines;
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function bar(x, y, w, h, frac, color) { ctx.fillStyle = C.track; rr(x, y, w, h, h / 2); ctx.fill(); var f = Math.max(0, Math.min(1, frac)); if (f > 0) { ctx.fillStyle = color; rr(x, y, Math.max(h, w * f), h, h / 2); ctx.fill(); } }
  function ring(cx, cy, r, w, frac, color) {
    ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.strokeStyle = C.track; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    var f = Math.max(0, Math.min(1, frac)); if (f > 0.004) { ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.stroke(); }
  }
  function line(x0, y0, x1, y1, color, w) { ctx.strokeStyle = color || C.dim; ctx.lineWidth = w || 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
  function fmt(n) { return Math.round(n || 0).toLocaleString('fr-CH'); }
  function clock(ms) { var s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60; return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + r).slice(-2); }
  function hhmm(d) { d = d || new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function header(name, title, right, rightColor) {
    font(24, 800); text(name, 24, 42, C.cyan); var w = ctx.measureText(name).width;
    font(22, 600); text(fit(title || '', 330 - w), 36 + w, 42, C.white);
    font(22, 700); text(right == null ? hhmm() : right, 576, 42, rightColor || C.soft, 'right');
    line(24, 58, 576, 58);
  }
  function hint(left, right, mid) { font(18, 600); if (left) text(left, 24, 580, C.dim); if (right) text(right, 576, 580, C.dim, 'right'); if (mid) text(mid, 300, 580, C.dim, 'center'); }
  function dots(n, cur, y) { for (var i = 0; i < n; i++) { ctx.fillStyle = i === cur ? C.cyan : C.dim; ctx.beginPath(); ctx.arc(300 + (i - (n - 1) / 2) * 24, y || 548, i === cur ? 7 : 5, 0, Math.PI * 2); ctx.fill(); } }

  var keyFn = null;
  function fire(k) { if (keyFn) keyFn(k); }
  window.addEventListener('keydown', function (e) { if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].indexOf(e.key) >= 0) { e.preventDefault(); fire(e.key); } });
  var down = null;
  canvas.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', function (e) {
    if (!down) return; var dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (Math.hypot(dx, dy) < 24) fire('Enter');
    else if (Math.abs(dx) > Math.abs(dy)) fire(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); else fire(dy > 0 ? 'ArrowDown' : 'ArrowUp');
  });
  function loop(drawFn) {
    (function frame() {
      requestAnimationFrame(frame);
      var k = canvas.width / 600; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 600, 600);
      ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      drawFn();
    })();
    try { canvas.focus(); } catch (e) {}
  }
  function store(key, val) { try { if (val === undefined) return JSON.parse(localStorage.getItem(key) || 'null'); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { return null; } }

  // Relais des données : adresse donnée une fois dans l'URL (#src=https://…) puis gardée sur l'appareil.
  // La même adresse sert toutes les apps du site ; « f » choisit le fichier (carnet, agenda, prompteur).
  var src = null;
  try {
    var h = /(?:^#|&)src=([^&]+)/.exec(location.hash || ''), q = new URLSearchParams(location.search).get('src'), s = null;
    if (h) { try { s = decodeURIComponent(h[1]); } catch (e) { s = h[1]; } } else if (q) s = q;
    if (s && /^https:\/\//.test(s)) { localStorage.setItem('carnet.src', s); history.replaceState(null, '', location.pathname); }
    src = localStorage.getItem('carnet.src');
  } catch (e) {}
  function relay(name, ok, fail) {
    if (!src) { fail('nosrc'); return; }
    var url = src + (src.indexOf('?') < 0 ? '?' : '&') + (name && name !== 'carnet' ? 'f=' + name + '&' : '') + 't=' + Date.now();
    var ctl = ('AbortController' in window) ? new AbortController() : null, timer = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
    fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
      .then(function (d) { clearTimeout(timer); if (!d || typeof d !== 'object' || d.error) fail(d && d.error ? d.error : 'json'); else ok(d); })
      .catch(function () { clearTimeout(timer); fail('net'); });
  }
  return { C: C, canvas: canvas, ctx: ctx, font: font, text: text, fit: fit, wrap: wrap, rr: rr, bar: bar, ring: ring, line: line, fmt: fmt, clock: clock,
           hhmm: hhmm, today: today, header: header, hint: hint, dots: dots, onKey: function (f) { keyFn = f; }, loop: loop, store: store, relay: relay, hasSrc: function () { return !!src; } };
})();
