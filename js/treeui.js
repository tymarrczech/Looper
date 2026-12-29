/* Looper – plátno stromu: posun, přiblížení dvěma prsty, náhled cesty. */
(function (G) {
  'use strict';
  const SK = G.SK, T = SK.tree, S = SK.sys, X = SK.gfx, t_ = SK.t;
  const V = (SK.treeui = { sel: null, stat: null });
  let cv, ctx, W = 0, H = 0, dpr = 1, z = 0.7, ox = 0, oy = 0, dirty = true, path = null, tm = 0, own = new Set();
  const N = T.nodes, sec = T.SEC.map((s) => SK.CLASSES[s.c].col), R = { s: 13, n: 25, k: 31, c: 30, i: 26 };
  const hist = new Map(), KI = { berserk: 27, colossus: 61, titan: 37, retri: 64, halo: 24, steadfast: 1, endless: 3, glass: 22, archmage: 16, pact: 52, plague: 56, undeath: 53, gambler: 45, execute: 30, shadow: 62, double: 5, sniper: 58, pack: 29, rampage: 18, bulwark: 37, zeal: 19, bastion: 64, echo: 6, cataclysm: 65, reaper: 52, epidemic: 56, assassin: 0, fingers: 50, volley: 31, patience: 40 };
  V.refresh = function () { own = S.treeOwn(); path = V.sel !== null ? S.treePath(V.sel) : null; dirty = true; };
  V.center = function (id, zoom) { const n = N[id]; if (zoom) z = zoom; ox = -n.x * z; oy = -n.y * z; dirty = true; };
  V.zoom = function (f) { const nz = SK.clamp(z * f, 0.07, 1.6); ox *= nz / z; oy *= nz / z; z = nz; dirty = true; };
  V.fit = function () { z = Math.min(W, H) / 4600; ox = oy = 0; dirty = true; };
  V.select = function (id) { V.sel = id; V.refresh(); if (V.onsel) V.onsel(id); };
  V.match = (n) => V.stat && ((n.s && n.s[V.stat]) || false);
  function draw() {
    dirty = false; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#111632'; ctx.fillRect(0, 0, W, H);
    ctx.translate(W / 2 + ox, H / 2 + oy); ctx.scale(z, z);
    for (let i = 0; i < 6; i++) { // barevné výseče tříd
      const a = (i * 60 - 120) * Math.PI / 180, g = ctx.createRadialGradient(0, 0, 60, 0, 0, 2300); g.addColorStop(0, sec[i] + '30'); g.addColorStop(1, sec[i] + '0c'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 2280, a, a + Math.PI / 3); ctx.fill();
    }
    const st = S.start(), on = (i) => own.has(i) || i === st, ps = new Set(path || []), seen = (n, m) => { const x = n.x * z + W / 2 + ox, y = n.y * z + H / 2 + oy; return x > -m && y > -m && x < W + m && y < H + m; };
    const lines = [[], [], []];
    for (const [a, b] of T.links) { if (!seen(N[a], 170 * z) && !seen(N[b], 170 * z)) continue; const o = on(a) && on(b), p = !o && (ps.has(a) || on(a)) && (ps.has(b) || on(b)) && (ps.has(a) || ps.has(b)); lines[o ? 2 : p ? 1 : 0].push(a, b); }
    [['#3c4a90', 3], ['#f1e6d4', 5], ['#f2c14e', 6]].forEach(([c, w], q) => { ctx.strokeStyle = c; ctx.lineWidth = Math.max(w, 1 / z); ctx.beginPath(); const l = lines[q]; for (let i = 0; i < l.length; i += 2) { ctx.moveTo(N[l[i]].x, N[l[i]].y); ctx.lineTo(N[l[i + 1]].x, N[l[i + 1]].y); } ctx.stroke(); });
    for (const n of N) {
      if (!seen(n, 40)) continue; const o = on(n.id), p = ps.has(n.id), r = R[n.t], c = sec[n.sec], m = V.stat ? V.match(n) : true;
      ctx.globalAlpha = m || o ? 1 : 0.22; ctx.beginPath();
      if (n.t === 'k') { ctx.moveTo(n.x, n.y - r * 1.25); ctx.lineTo(n.x + r * 1.25, n.y); ctx.lineTo(n.x, n.y + r * 1.25); ctx.lineTo(n.x - r * 1.25, n.y); ctx.closePath(); }
      else if (n.t === 'i') for (let q = 0; q < 6; q++) ctx.lineTo(n.x + Math.cos(q * 1.0472) * r * 1.2, n.y + Math.sin(q * 1.0472) * r * 1.2);
      else ctx.arc(n.x, n.y, r, 0, 7);
      ctx.closePath(); ctx.fillStyle = o ? (n.t === 's' ? '#f2c14e' : c) : n.t === 's' ? '#263272' : X.mix('#1a2150', c, 0.32); ctx.fill();
      ctx.lineWidth = n.t === 's' ? 3 : 5; ctx.strokeStyle = V.sel === n.id ? '#ffffff' : o ? '#ffe9ad' : p ? '#f1e6d4' : V.stat && m ? '#ffffff' : n.t === 's' ? X.mix('#3c4a90', c, 0.35) : c; ctx.stroke();
      const ic = n.t === 'n' ? SK.STATI[n.k1 || 'atk'] : n.t === 'k' ? KI[n.k] : n.t === 'i' ? SK.STATI[Object.keys(n.s)[0]] : -1;
      if (ic >= 0 && z > 0.3 && X.im.abil) { const q = r * (n.t === 'k' ? 0.86 : 0.9); ctx.save(); ctx.beginPath(); ctx.arc(n.x, n.y, q, 0, 7); ctx.clip(); if (!o) ctx.globalAlpha *= 0.62; ctx.drawImage(X.im.abil, (ic % 12) * 144 + 6, Math.floor(ic / 12) * 144 + 6, 132, 132, n.x - q, n.y - q, q * 2, q * 2); ctx.restore(); }
      if (n.t === 'c') { ctx.fillStyle = '#111632'; ctx.beginPath(); ctx.arc(n.x, n.y, 11, 0, 7); ctx.fill(); if (n.id === st) { ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(n.x, n.y, 7, 0, 7); ctx.fill(); } }
      if (n.t === 'i' && S.st.inf[n.id]) { ctx.font = `800 20px ${V.font}`; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = '#111632'; ctx.strokeText(S.st.inf[n.id], n.x, n.y + 7); ctx.fillStyle = '#ffe08a'; ctx.fillText(S.st.inf[n.id], n.x, n.y + 7); }
      const q = hist.get(n.id); if (q !== undefined) { ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 * (1 - q); ctx.beginPath(); ctx.arc(n.x, n.y, r + q * 46, 0, 7); ctx.stroke(); }
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    const lab = (t, x, y, px, c) => { const s = px / z; ctx.font = `800 ${s}px ${V.font}`; ctx.lineWidth = 4 / z; ctx.strokeStyle = '#111632'; ctx.strokeText(t, x, y); ctx.fillStyle = c; ctx.fillText(t, x, y); };
    if (z > 0.42) for (const n of N) { if ((n.t === 'n' || n.t === 'k' || n.t === 'i') && seen(n, 60) && (!V.stat || V.match(n))) lab(t_(n.name), n.x, n.y + R[n.t] + 14 / z + 5, 12, n.t === 'k' ? '#ffd98a' : '#e4d8c6'); }
    else T.SEC.forEach((s, i) => lab(t_(SK.CLASSES[s.c].name), Math.sin(i * 1.0472) * 1180, -Math.cos(i * 1.0472) * 1180, 15, sec[i]));
  }
  V.pulse = (ids) => ids.forEach((i) => hist.set(i, 0));
  V.frame = function (dt) {
    if (!cv.offsetParent) return; const b = cv.clientWidth, h = cv.clientHeight; if (b !== W || h !== H) { W = b; H = h; dpr = Math.min(2, G.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; dirty = true; }
    if (hist.size) { hist.forEach((v, k) => (v + dt * 2 > 1 ? hist.delete(k) : hist.set(k, v + dt * 2))); dirty = true; }
    if (dirty) draw();
  };
  function tap(x, y) { const wx = (x - W / 2 - ox) / z, wy = (y - H / 2 - oy) / z; let b = null, bd = Math.max(26, 24 / z); for (const n of N) { const d = Math.hypot(n.x - wx, n.y - wy) - (n.t === 's' ? 0 : 8); if (d < bd) { bd = d; b = n; } } V.select(b ? b.id : null); }
  V.init = function (c) {
    cv = c; ctx = c.getContext('2d', { alpha: false }); V.font = getComputedStyle(document.body).fontFamily;
    const P = new Map(); let moved = 0, pinch = 0;
    c.addEventListener('pointerdown', (e) => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) { /* nic */ } P.set(e.pointerId, [e.offsetX, e.offsetY]); if (P.size === 1) moved = 0; else { moved = 99; const [a, b] = [...P.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    c.addEventListener('pointermove', (e) => {
      const p = P.get(e.pointerId); if (!p) return; const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (P.size === 1) { ox += x - p[0]; oy += y - p[1]; moved += Math.hypot(x - p[0], y - p[1]); P.set(e.pointerId, [x, y]); }
      else { P.set(e.pointerId, [x, y]); const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2 - W / 2, my = (a[1] + b[1]) / 2 - H / 2, nz = SK.clamp(z * d / (pinch || d), 0.07, 1.6); ox = mx - (mx - ox) * nz / z; oy = my - (my - oy) * nz / z; z = nz; pinch = d; }
      const m = 2300 * z; ox = SK.clamp(ox, -m, m); oy = SK.clamp(oy, -m, m); dirty = true;
    });
    const up = (e) => { if (P.size === 1 && moved < 9 && e.type === 'pointerup') { const p = P.get(e.pointerId); if (p) tap(p[0], p[1]); } P.delete(e.pointerId); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); V.zoom(e.deltaY < 0 ? 1.15 : 0.87); }, { passive: false });
  };
})(window);
