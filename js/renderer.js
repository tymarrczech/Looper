/* Looper – aréna na Canvasu: kulisy zón, postavy skládané z kloubů a výbavy, nepřátelé, částice, čísla. */
(function (G) {
  'use strict';
  const SK = G.SK, X = SK.gfx, S = SK.sys, D = G.GFX, IM = X.im, t_ = SK.t;
  const V = (SK.view = {});
  let cv, ctx, W = 0, H = 0, P = 1, dpr = 1, gy = 0, hz = 0, t = 0, zone = -1, sky = null, vign = null, scroll = 0, walkV = 0, still = false;
  let shake = 0, flash = 0, flashCol = '#fff', fade = 0, banner = null, critT = -9;
  const parts = [], nums = [], drops = [], slashes = [], amb = [], dying = [], shots = [], words = [], labels = [], views = new Map();
  const H0 = { pet: 9, swing: 9, hurt: 9, dead: 0, burst: 9, level: 9, cast: 9 };
  const tmp = X.cv(4, 4), tx = tmp.getContext('2d');

  /* ---------- postava ---------- */
  const piv = D.piv, wkind = (k) => D.wk[k] || 'sword';
  const RANGED = { bow: 1, crossbow: 1, staff: 1, wand: 1 };
  V.ranged = (eq) => !!(eq.weapon && RANGED[wkind(eq.weapon.kind)]);
  function gear(c, slot, key) { const m = D.parts[slot][key]; if (m) c.drawImage(IM[slot], m[0], m[1], m[2], m[3], m[4], m[5], m[2], m[3]); }
  const joint = (c, p, rot, fn) => { c.save(); c.translate(p[0], p[1]); c.rotate(rot); c.translate(-p[0], -p[1]); fn(); c.restore(); };
  /* a: swing 0–1 (1 = klid), walk 0–1, gait fáze, t čas, aim = v boji. Předlohy hledí doleva. */
  function body(c, ch, eq, a) {
    const L = SK.LOOK, sk = L.skin[ch.skin], hc = L.hc[ch.hc], k = (s) => `${s}.${eq[s].kind}.${eq[s].r}`;
    const bp = (n) => { const q = X.part(n, sk, hc); if (q) c.drawImage(q.c, q.x, q.y); };
    const wk = eq.weapon ? wkind(eq.weapon.kind) : 'fist', q = a.swing, on = q < 1, s1 = on ? Math.sin(Math.min(1, (1 - q) * 1.25) * Math.PI / 2) : 0, sw = Math.sin(a.gait) * 0.74 * a.walk, br = Math.sin(a.t * 2.2) * (1 - a.walk);
    let r = 0.28, w = 0, lean = 0.05 * a.walk, r0 = -sw * 0.8 + 0.06 + br * 0.03;
    if (wk === 'bow') { const e = a.aim ? 0.8 + s1 * 0.2 : 0; r = 0.5 + e * 0.9; w = -e * 0.9; r0 = e * (1.25 - s1 * 0.35); }
    else if (wk === 'crossbow') { const e = a.aim ? 1 : 0; r = 0.3 + e * 1.2 + s1 * 0.25; w = -e * 1.5 - s1 * 0.2; r0 = e * 1.1; }
    else if (wk === 'staff' || wk === 'wand') { r = 0.2 + s1 * 0.95; w = -s1 * 0.75; lean += s1 * 0.05; }
    else if (wk === 'spear') { r = 0.24 + s1 * 1.1; w = s1 * 0.25; lean += s1 * 0.1; }
    else if (wk === 'fist') { r = 0.55 + s1 * 1.15; r0 = 0.55 + (on ? Math.sin(q * Math.PI) * 1 : 0); lean += s1 * 0.1; }
    else { r = 0.3; if (on) { const e = 1 - (1 - q) * (1 - q); r = 2.35 - e * 2.35; lean += Math.sin(q * Math.PI) * 0.14; } if (wk === 'dagger') r0 = 0.4 + (on ? Math.sin(q * Math.PI) * 1.3 : 0); }
    r += sw * 0.45 + br * 0.03;
    const leg = (i) => joint(c, piv['leg' + i], sw * (i ? 1 : -1), () => { bp(`${ch.cls}.leg${i}`); if (eq.boots) gear(c, 'boots', `${k('boots')}.${i}`); });
    const up = Math.abs(Math.sin(a.gait)) * 5 * a.walk + br * 1.2;
    const arm = (i, rot, wr) => joint(c, piv['arm' + i], rot, () => {
      if (eq.weapon && wr !== null) { const m = `${k('weapon')}.${i}`; if (D.parts.weapon[m]) joint(c, piv['hand' + i], wr, () => { if (i && eq.weapon.plus >= 10) glow(c, piv.hand1[0] - 14, piv.hand1[1] - 50, 80, SK.RAR[eq.weapon.r].col, 0.35); gear(c, 'weapon', m); }); }
      bp(`${ch.cls}.arm${i}`); if (eq.gloves) gear(c, 'gloves', `${k('gloves')}.${i}`);
    });
    c.save(); c.translate(0, -up); c.translate(0, -100); c.rotate(-lean); c.translate(0, 100);
    if (eq.cape) { c.save(); c.translate(20, -175); c.rotate(-0.05 - a.walk * 0.14 + Math.sin(a.t * 2.6) * 0.025 * (1 + a.walk)); c.translate(-20, 175); gear(c, 'cape', k('cape')); c.restore(); }
    arm(0, r0, 0); c.restore();
    leg(0); leg(1);
    c.save(); c.translate(0, -up); c.translate(0, -100); c.rotate(-lean); c.translate(0, 100);
    bp(ch.cls + '.body'); if (eq.armor) gear(c, 'armor', k('armor')); if (eq.amulet) gear(c, 'amulet', k('amulet'));
    c.save(); c.translate(0, -178); c.rotate(br * 0.012); c.translate(0, 178); bp('head' + ch.hair); if (eq.helm) gear(c, 'helm', k('helm')); c.restore();
    arm(1, r, w);
    if (eq.armor && D.parts.armor[k('armor') + '.f']) gear(c, 'armor', k('armor') + '.f'); else if (!eq.armor) bp(ch.cls + '.sh');
    if (eq.ring) { const col = SK.RAR[eq.ring.r].col; joint(c, piv.arm1, r, () => { c.fillStyle = '#1a1424'; c.beginPath(); c.arc(piv.hand1[0] - 4, piv.hand1[1] - 2, 4.6, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(piv.hand1[0] - 4, piv.hand1[1] - 2, 3.2, 0, 7); c.fill(); }); }
    /* plameny a jiskry legendární a mýtické výbavy */
    for (const s of ['helm', 'armor']) { const f = eq[s] && D.fx[k(s)]; if (f) for (const [kd, x, y, z, col] of f) aura(c, kd, x, y, z, col, a.t); }
    const wf = eq.weapon && D.fx[k('weapon')]; if (wf) joint(c, piv.arm1, r, () => joint(c, piv.hand1, w, () => { for (const [kd, x, y, z, col] of wf) aura(c, kd, x, y, z, col, a.t); }));
    c.restore();
  }
  const gc = {};
  function glow(c, x, y, r, col, al) { // měkké světlo z předkreslené textury
    let g = gc[col]; if (!g) { g = gc[col] = X.cv(64, 64); const q = g.getContext('2d'), z = q.createRadialGradient(32, 32, 0, 32, 32, 32); z.addColorStop(0, col); z.addColorStop(0.35, col + '88'); z.addColorStop(1, col + '00'); q.fillStyle = z; q.fillRect(0, 0, 64, 64); }
    const o = c.globalAlpha, m = c.globalCompositeOperation; c.globalAlpha = o * al; c.globalCompositeOperation = 'lighter'; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = o; c.globalCompositeOperation = m;
  }
  function aura(c, kd, x, y, z, col, tm) {
    if (kd === 'flame') { glow(c, x, y, z * 0.8, col, 0.5); for (let i = 0; i < 4; i++) { const p = (tm * 1.7 + i / 4) % 1; glow(c, x + Math.sin(tm * 8 + i * 2.3) * 5, y - p * z, z * 0.42 * (1 - p), i % 2 ? '#ffe9a8' : col, 0.8 * (1 - p)); } }
    else if (kd === 'mote') for (let i = 0; i < 3; i++) { const p = tm * 1.4 + i * 2.1; glow(c, x + Math.cos(p) * 34, y + Math.sin(p) * 9, 9, col, 0.8); }
    else for (let i = 0; i < 2; i++) { const p = (tm * 0.6 + i / 2 + x * 0.01) % 1; glow(c, x + Math.sin(i * 2.4 + tm) * 12, y - p * 46, z * 0.35 * (1 - p * 0.6), col, 0.8 * (1 - p)); }
  }
  function person(c, ch, eq, x, y, sc, dir, a) {
    a = Object.assign({ swing: 1, walk: 0, gait: 0, t: t, aim: false, white: 0, fall: 0 }, a);
    c.save(); c.translate(x, y);
    if (a.fall) c.rotate(-dir * a.fall * 1.5);
    if (a.white > 0) { // bílé probliknutí při zásahu
      const s = Math.max(0.3, sc * dpr), w = Math.ceil(420 * s), h = Math.ceil(420 * s); if (tmp.width < w || tmp.height < h) { tmp.width = Math.max(w, tmp.width); tmp.height = Math.max(h, tmp.height); }
      tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, tmp.width, tmp.height); tx.setTransform(s * -dir, 0, 0, s, w / 2, h * 0.88); body(tx, ch, eq, a);
      tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'source-atop'; tx.globalAlpha = a.white; tx.fillStyle = '#fff'; tx.fillRect(0, 0, w, h); tx.globalAlpha = 1;
      c.drawImage(tmp, 0, 0, w, h, -w / 2 / dpr * (sc * dpr / s), -h * 0.88 / dpr * (sc * dpr / s), w / dpr * (sc * dpr / s), h / dpr * (sc * dpr / s));
    } else { c.scale(sc * -dir, sc); body(c, ch, eq, a); }
    c.restore();
  }
  V.preview = function (el, ch, eq, tm, dir, k) {
    const b = el.getBoundingClientRect(); if (b.width < 10 || !IM.weapon) return; const d = Math.min(2, G.devicePixelRatio || 1), w = Math.round(b.width * d), h = Math.round(b.height * d); if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    const c = el.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); const sc = Math.min(h / 318, w / 210) * (k || 1), o = dpr; dpr = 1; t = tm;
    c.fillStyle = 'rgba(6,8,26,.5)'; c.beginPath(); c.ellipse(w / 2, h - 13 * sc, 62 * sc, 11 * sc, 0, 0, 7); c.fill();
    person(c, ch, eq, w / 2, h - 13 * sc, sc, dir || 1, { t: tm, swing: tm % 5 < 0.35 ? (tm % 5) / 0.35 : 1 }); dpr = o;
  };

  /* ---------- kulisy ---------- */
  const SKY = [['#2c6a9c', '#78bcd0', '#d8eeb8', '#fff6d0'], ['#121938', '#36437a', '#8a94c4', '#dfe8ff'], ['#160e38', '#40297c', '#9a68d8', '#d8b8ff'], ['#3f86c0', '#e8c48a', '#ffe9b8', '#fff4d0'], ['#132c20', '#3f6c3c', '#b4cc70', '#e8ffa8'], ['#3f78c0', '#9ccdf0', '#eef8ff', '#ffffff'], ['#33264a', '#a8683c', '#f4c478', '#ffe6b0'], ['#1a0c16', '#6c2018', '#ff9440', '#ffd08a'], ['#180408', '#7c1016', '#ff6434', '#ffb06a'], ['#0b0620', '#3c1674', '#a848d8', '#ff9af0']];
  function buildSky(w, h, z) {
    const c = X.cv(w, h), x = c.getContext('2d'), q = SKY[z], g = x.createLinearGradient(0, 0, 0, h * 0.95);
    g.addColorStop(0, q[0]); g.addColorStop(0.55, q[1]); g.addColorStop(1, q[2]); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const R = h * 0.1, ox = w * 0.7, oy = h * 0.2; glow(x, ox, oy, R * 4.5, q[3], 0.45); x.fillStyle = q[3]; x.globalAlpha = 0.9; x.beginPath(); x.arc(ox, oy, R, 0, 7); x.fill(); x.globalAlpha = 1; return c;
  }
  const AMB = { leaf: [18, 26], mist: [-6, 6], dust: [-26, 6], snow: [-14, 40], firefly: [6, -8], ember: [6, -30], mote: [4, -14], spark: [4, -22] };
  function tiles(c, img, sp, y, sc, off) { const w = img.width * sc; let x = -((scroll * sp + (off || 0)) % w); for (; x < W; x += w) c.drawImage(img, Math.floor(x), y, Math.ceil(w) + 1, img.height * sc); }
  function resize() {
    const b = cv.getBoundingClientRect(); if (b.width < 10 || b.height < 10) return;
    W = b.width; H = b.height; dpr = Math.min(2, G.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    P = Math.min((H * 0.46) / 250, (W * 0.34) / 170); hz = H * 0.62; gy = Math.round(H * 0.815);
    vign = X.cv(W, H); const x = vign.getContext('2d'), g = x.createRadialGradient(W / 2, H * 0.5, H * 0.4, W / 2, H * 0.5, Math.max(W, H) * 0.8); g.addColorStop(0, 'rgba(10,12,34,0)'); g.addColorStop(1, 'rgba(10,12,34,.72)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const l = x.createLinearGradient(0, H * 0.8, 0, H); l.addColorStop(0, 'rgba(10,12,34,0)'); l.addColorStop(1, 'rgba(10,12,34,.6)'); x.fillStyle = l; x.fillRect(0, H * 0.8, W, H * 0.2);
    sky = null; amb.length = 0; views.forEach(place); dying.forEach(place);
  }

  /* ---------- částice ---------- */
  const part = (o) => { if (parts.length > 260) parts.shift(); parts.push(o); };
  function spray(x, y, n, cols, sp, o) {
    if (!S.st.set.fx) n = Math.ceil(n / 3); o = o || {};
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = sp * (0.3 + Math.random() * 0.7); part({ x, y, vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v - (o.lift || 0), g: o.g === undefined ? 420 : o.g, l: 0, m: SK.rnd(0.3, 0.7) * (o.life || 1), s: SK.rnd(2, 5) * P * 2, c: SK.pick(cols), k: o.k }); }
  }
  const num = (txt, x, y, s, c, o) => { if (nums.length > 30) nums.shift(); nums.push(Object.assign({ txt, x: SK.clamp(x, 30, W - 30), y, s, c, l: 0, m: 0.85, vy: -90 }, o)); };
  const bump = (v) => { if (S.st.set.shake && !still) shake = Math.max(shake, v); };
  function flashIt(c, a) { if (still) a *= 0.3; if (a >= flash) { flash = a; flashCol = c; } }
  const say = (txt, c) => { words.push({ txt, c, l: 0 }); if (words.length > 3) words.shift(); };
  const word = (txt, x, y, c) => { if (labels.length > 6) labels.shift(); labels.push({ txt, x, y, c, l: 0 }); };

  /* ---------- nepřátelé ---------- */
  function place(v) {
    const e = v.e; v.tx = v.fx * W; v.y = gy + v.yo * P;
    if (v.boss) v.sc = Math.min((W * 0.6) / 400, (gy - 46) / 430); else v.sc = P * (v.el ? 1.32 : e.kind === 'chest' ? 1.15 : 1.12);
    v.h = (v.ref ? -v.ref[5] : 120) * v.sc; v.w = (v.ref ? v.ref[2] : 100) * v.sc; v.fly = (v.info ? v.info.fly : 0) * 112 * v.sc;
  }
  const top = (v) => v.y - v.h - (v.fly || 0), midY = (v) => v.y - v.h * 0.5 - (v.fly || 0);
  const vpos = (e) => views.get(e.id) || { x: W * 0.7, y: gy, h: 80 * P, w: 60 * P, fly: 0, cols: ['#fff'] };
  function shatter(v) { spray(v.x, midY(v), v.boss ? 90 : 26, v.cols, v.boss ? 420 : 240, { lift: 90, vx: 30, life: v.boss ? 1.8 : 1.1 }); for (let i = 0; i < (v.boss ? 14 : 5); i++) part({ x: v.x + SK.rnd(-0.3, 0.3) * v.w, y: midY(v) + SK.rnd(-0.3, 0.3) * v.h, vx: SK.rnd(-30, 30), vy: SK.rnd(-60, -10), g: -30, l: 0, m: SK.rnd(0.4, 0.9), s: SK.rnd(14, 30) * P * (v.boss ? 2 : 1), c: '#cfd6ea', k: 'smoke' }); }

  function bind() {
    const on = SK.on, hx = () => W * 0.24;
    on('spawn', ({ list }) => {
      const n = list.length, pos = n === 1 ? [0.74] : n === 2 ? [0.62, 0.86] : [0.55, 0.72, 0.89];
      list.forEach((e, i) => {
        const z = e.zone, boss = e.kind === 'boss', chest = e.kind === 'chest', el = e.kind === 'elite';
        const v = { e, z, boss, el, chest, fx: boss ? 0.7 : pos[i], x: W * (1.1 + pos[i] * 0.3), yo: n > 1 ? (i % 2 ? 9 : -7) : 0, hit: 9, lunge: 9, swing: 9, ph: Math.random() * 6, shown: 1 };
        v.ref = chest ? D.misc.chest : boss ? D.boss[z]['0'] : D.en['a' + z][e.art + '.0']; v.info = boss || chest ? { fly: 0 } : D.en[z + '.' + e.art];
        v.cols = chest ? ['#8a5230', '#ffd76a', '#ffe9a8'] : D.pal[z][boss ? 6 : e.art].map((c) => (c === '#000000' ? '#443355' : c));
        views.set(e.id, v); place(v);
      });
    });
    on('swing', ({ tg }) => { H0.swing = 0; const v = views.get(tg.id); if (V.ranged(S.st.eq) && v) { const k = wkind(S.st.eq.weapon.kind); shots.push({ x: hx() + 34 * P, y: gy - 135 * P, tx: v.x, ty: midY(v), l: 0, bow: k === 'bow' || k === 'crossbow', c: S.cls().col }); if (shots.length > 8) shots.shift(); } });
    on('hit', ({ e, d, crit, src }) => {
      const v = vpos(e), y = midY(v), big = src === 'skill', dot = src === 'dot' || src === 'minion'; if (!dot) v.hit = 0;
      num(SK.fmt(d) + (crit ? '!' : ''), v.x + SK.rnd(-16, 16), Math.max(30, top(v)) + SK.rnd(-2, 14), (crit ? 27 : big ? 24 : src === 'splash' || dot ? 14 : 19) * (H < 230 ? 0.85 : 1), crit ? '#ffd23e' : big ? '#ff8f6a' : dot ? '#a6f07a' : '#ffffff', { m: crit ? 1.05 : 0.75, pop: crit });
      if (src !== 'splash' && !dot) { if (!V.ranged(S.st.eq) || big) slashes.push({ x: v.x, y, l: 0, m: 0.18, a: SK.rnd(-0.9, 0.5), r: (crit ? 62 : 46) * P, c: crit ? '#ffe27a' : big ? S.cls().col : '#ffffff' }); if (slashes.length > 8) slashes.shift(); }
      spray(v.x, y, crit ? 12 : dot ? 2 : 5, crit ? ['#ffe27a', '#ffffff', '#ff9a3d'] : ['#ffffff', v.cols[0]], crit ? 260 : 150, { vx: 60, lift: 60, k: crit ? 'star' : 0 });
      if (crit) { bump(e.kind === 'boss' ? 5 : 3); if (t - critT > 0.5) { critT = t; flashIt('#fff2cc', 0.1); } }
      if (!dot) SK.audio.play(crit ? 'crit' : 'hit');
    });
    on('hurt', ({ e, d }) => { const v = views.get(e.id); if (v) { v.lunge = 0; v.swing = 0; } H0.hurt = 0; const heavy = d > S.stats.hp * 0.12; if (d > 0) num('-' + SK.fmt(d), hx(), gy - 215 * P, 17, '#ff6a74'); bump(heavy ? 5 : 1.4); if (heavy) flashIt('#ff2a3c', 0.13); SK.audio.play('hurt'); });
    on('kill', ({ e, gold }) => {
      const v = vpos(e); if (views.has(e.id)) { shatter(v); views.delete(e.id); lastX = v.x; }
      num('+' + SK.fmt(gold), v.x, gy - 30 * P, 15, '#ffd23e', { vy: -45, m: 1 });
      const n = e.kind === 'boss' || e.kind === 'chest' ? 14 : e.kind === 'elite' ? 8 : 3; for (let i = 0; i < n; i++) drops.push({ coin: 1, x: v.x, y: v.y - 50 * P, vx: SK.rnd(-90, 90), vy: SK.rnd(-260, -120), l: 0, wait: SK.rnd(0.5, 0.9) });
      if (e.kind === 'boss') { bump(12); flashIt('#ffffff', 0.5); spray(v.x, midY(v), 50, ['#ffe27a', '#ff9a3d', '#ffffff'], 420, { life: 1.6, k: 'star' }); }
      SK.audio.play('kill'); SK.audio.play('coin');
    });
    on('fled', ({ e }) => { const v = views.get(e.id); if (v) { v.flee = 0.01; dying.push(v); views.delete(e.id); } say(t_('Truhla utekla|The chest got away'), '#c3ccce'); });
    on('loot', ({ it, from }) => { const x = from && views.has(from.id) ? views.get(from.id).x : lastX || W * 0.7; drops.push({ it, x, y: gy - 60 * P, vx: SK.rnd(-50, 50), vy: -240, l: 0, wait: it.r >= 3 ? 1.9 : it.r === 2 ? 1.3 : 0.8 }); if (drops.length > 40) drops.shift(); if (it.r >= 3) { bump(6); flashIt(SK.RAR[it.r].col, 0.35); } SK.audio.play('drop' + it.r); });
    on('skill', ({ q }) => { const c = SK.EL[q.el].col; H0.swing = 0; say(t_(q.n), c); if (q.t === 'hit') { H0.burst = 0; H0.bc = c; bump(3); spray(W * 0.6, gy - 80 * P, 16, [c, '#ffffff'], 300, { g: 0, k: 'star' }); } else { H0.cast = 0; H0.cc = c; } SK.audio.play({ hit: 'burst', dot: 'dot', shield: 'heal', buff: 'rage', heal: 'heal', summon: 'dot' }[q.t]); });
    on('react', ({ e, key }) => { const c = SK.EL[key.split('+')[0]].col, c2 = SK.EL[key.split('+')[1]].col, v = vpos(e), y = midY(v); word(t_(SK.REACT[key][0]) + '!', SK.clamp(v.x, 80, W - 80), top(v) - 14, c2); spray(v.x, y, 26, [c, c2, '#ffffff'], 320, { g: 60, k: 'star', life: 1.3 }); H0.react = { l: 0, x: v.x, y, c, c2 }; bump(4); });
    on('petHit', () => { H0.pet = 0; });
    const got = (txt, c) => word(txt, lastX || W * 0.7, gy - 60 * P, c);
    on('gem', ({ g }) => { got('+ ' + t_(SK.GEMS[g.split('.')[0]].n), '#d8c8ff'); SK.audio.play('drop1'); }); on('page', ({ n }) => got('+' + n + ' ' + t_('stránka|page'), '#ffe9b0')); on('key', () => { got('+1 ' + t_('klíč|key'), '#d0a8ff'); SK.audio.play('drop2'); });
    on('riftin', ({ d }) => { banner = { a: t_('Trhlina|Rift') + ' ' + d, b: t_(SK.riftMod(d).d), l: 0, m: 1.9 }; flashIt('#c78aff', 0.8); SK.audio.play('boss'); }); on('riftend', ({ win }) => { flashIt(win ? '#ffe08a' : '#c78aff', 0.6); });
    on('miss', ({ e }) => { const v = vpos(e); word(t_('Úhyb|Dodge'), v.x, top(v), '#c3ccce'); }); on('dodge', () => word(t_('Úhyb|Dodge'), hx(), gy - 230 * P, '#9fe8ff'));
    on('heal', ({ h }) => { num('+' + SK.fmt(h), hx(), gy - 220 * P, 18, '#8ff07a'); for (let i = 0; i < 14; i++) part({ x: hx() + SK.rnd(-50, 50) * P, y: gy - SK.rnd(0, 90) * P, vx: 0, vy: SK.rnd(-120, -50), g: 0, l: 0, m: 0.8, s: 6 * P * 2, c: '#8fffa8', k: 'star' }); });
    on('undying', () => { flashIt('#8ff07a', 0.4); say(t_('Druhá smrt!|Second Death!'), '#8fffa8'); });
    on('level', () => { H0.level = 0; spray(hx(), gy - 90 * P, 24, ['#ffd76a', '#ffffff', '#8fd0ff'], 240, { g: 60, k: 'star' }); SK.audio.play('level'); });
    on('boss', ({ name }) => { banner = { a: t_(name), b: t_('Boss patra|Floor boss'), l: 0, m: 1.7 }; bump(6); SK.audio.play('boss'); });
    on('elite', ({ name }) => { banner = { a: t_(name), b: t_('Elita|Elite'), l: 0, m: 1.2 }; }); on('chest', () => say(t_('Truhla! Rychle!|A chest! Quick!'), '#ffd76a'));
    on('defeat', ({ why }) => { H0.dead = 0.01; views.forEach((v) => { v.flee = 0.01; dying.push(v); }); views.clear(); banner = { a: why === 'time' ? t_('Čas vypršel|Time ran out') : t_('Padl jsi|You have fallen'), b: t_('Zesil a zkus to znovu|Get stronger and try again'), l: 0, m: 1.8, bad: 1 }; bump(8); flashIt('#ff2a3c', 0.3); SK.audio.play('defeat'); });
    on('floor', ({ zoneChanged }) => { views.clear(); H0.dead = 0; if (zoneChanged) fade = 1; });
    on('unlock', ({ zone: z }) => { if (z) { const f = SK.floorInfo(S.st.maxFloor); banner = { a: t_(SK.ZONES[f.zone].name), b: t_('Nová zóna odemčena|New zone unlocked'), l: 0, m: 2.2 }; SK.audio.play('unlock'); } });
    on('rebirth', () => { parts.length = nums.length = drops.length = dying.length = 0; views.clear(); banner = { a: t_('Znovuzrození|Rebirth'), b: t_('Duše tě posilují|The souls empower you'), l: 0, m: 2.4 }; flashIt('#7dffd4', 1); fade = 1; SK.audio.play('rebirth'); });
  }
  let lastX = 0;

  /* ---------- snímek ---------- */
  function label(txt, x, y, size, col, al, f) { ctx.globalAlpha = al === undefined ? 1 : al; ctx.font = `${f ? 400 : 800} ${size}px ${f ? V.title : V.font}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 4.5); ctx.strokeStyle = '#141030'; ctx.strokeText(txt, x, y); ctx.fillStyle = col; ctx.fillText(txt, x, y); ctx.globalAlpha = 1; }
  function fit(txt, size, max) { ctx.font = `400 ${size}px ${V.title}`; const w = ctx.measureText(txt).width; return w > max ? Math.floor(size * max / w) : size; }
  const shadow = (x, w) => { ctx.fillStyle = 'rgba(8,8,24,.42)'; ctx.beginPath(); ctx.ellipse(x, gy + 5 * P, w, w * 0.2, 0, 0, 7); ctx.fill(); };
  function sprite(img, m, x, y, sc, sx, sy, rot, white, al) {
    ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(sc * sx, sc * sy); if (al !== undefined) ctx.globalAlpha = al; ctx.drawImage(img, m[0], m[1], m[2], m[3], m[4], m[5], m[2], m[3]);
    if (white > 0) { if (tmp.width < m[2] || tmp.height < m[3]) { tmp.width = Math.max(tmp.width, m[2]); tmp.height = Math.max(tmp.height, m[3]); } tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, m[2], m[3]); tx.drawImage(img, m[0], m[1], m[2], m[3], 0, 0, m[2], m[3]); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = '#fff'; tx.fillRect(0, 0, m[2], m[3]); ctx.globalAlpha = white * (al === undefined ? 1 : al); ctx.drawImage(tmp, 0, 0, m[2], m[3], m[4], m[5], m[2], m[3]); }
    ctx.restore();
  }
  function enemy(v, x, y, sx, white, al) {
    const e = v.e, z = v.z; if (v.chest) return sprite(IM.misc, D.misc.chest, x, y, v.sc, sx, 1, 0, white, al);
    const img = IM[(v.boss ? 'boss' : 'en') + z]; if (!img) return;
    if (v.boss) { const l = v.lunge, i = l < 0.55 ? (l < 0.18 ? 8 : l < 0.36 ? 9 : 10) : (() => { const q = Math.floor(v.ph * 5) % 14; return q < 8 ? q : 14 - q; })(); return sprite(img, D.boss[z][i], x, y, v.sc, sx, 1 + Math.sin(v.ph * 2.4) * 0.008, 0, white, al); }
    const f = Math.floor(v.ph * 7) % 6, lu = v.lunge < 0.26 ? Math.sin((v.lunge / 0.26) * Math.PI) : 0;
    sprite(img, D.en['a' + z][e.art + '.' + f], x, y, v.sc, sx, 1 + Math.sin(v.ph * 4) * 0.02, -lu * 0.12, white, al);
  }
  V.frame = function (dt) {
    if (!cv.offsetParent) return; if (!W) { resize(); if (!W) return; }
    const st = S.st, R = S.R, inf = S.here(), z = inf.zone, rt = dt; dt *= st.set.speed; t += dt; // rt = skutečný čas pro nápisy a otřesy
    if (z !== zone) { zone = z; sky = null; amb.length = 0; X.zone(z); if (st.maxFloor >= st.floor) X.zone((z + 1) % SK.ZONES.length); }
    if (!sky) sky = buildSky(Math.ceil(W), Math.ceil(H * 0.7), z);
    const q = D.bg[z];
    walkV += ((R.walk > 0 && R.dead <= 0 ? 1 : 0) - walkV) * Math.min(1, dt * 12); scroll += walkV * dt * 190 * P * 1.6; H0.gait = (H0.gait || 0) + walkV * dt * 11;
    shake = Math.max(0, shake - rt * 26); flash = Math.max(0, flash - rt * 2.4); if (X.zoneReady(z)) fade = Math.max(0, fade - rt * 2.2); else fade = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.imageSmoothingEnabled = true; ctx.fillStyle = q.fog; ctx.fillRect(0, 0, W, H);
    if (shake > 0) ctx.translate(SK.rnd(-shake, shake), SK.rnd(-shake, shake));
    ctx.drawImage(sky, 0, 0);
    if (X.zoneReady(z)) {
      const fs = (hz * 0.55) / 230, ms = (hz * 1.0) / 400, gs = Math.max(0.42, (H - hz) / 200) * 1.02;
      tiles(ctx, IM['far' + z], 0.16, hz - 226 * fs * 1.0 + 4, fs); { const g = ctx.createLinearGradient(0, hz * 0.5, 0, hz); g.addColorStop(0, SKY[z][2] + '00'); g.addColorStop(1, SKY[z][2] + '77'); ctx.fillStyle = g; ctx.fillRect(0, hz * 0.5, W, hz * 0.5 + 1); }
      tiles(ctx, IM['gr' + z], 0.95, hz, gs); const g = ctx.createLinearGradient(0, hz, 0, hz + H * 0.1), fg = SKY[z][2]; g.addColorStop(0, fg + 'cc'); g.addColorStop(1, fg + '00'); ctx.fillStyle = g; ctx.fillRect(0, hz - 1, W, H * 0.1);
      tiles(ctx, IM['mid' + z], 0.62, hz - 384 * ms + 6, ms, 60);
    }
    if (R.rift) { ctx.globalAlpha = 0.26 + 0.05 * Math.sin(t * 1.6); ctx.fillStyle = '#7a2ad0'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
    /* částice prostředí */
    const am = AMB[q.amb[0]] || AMB.dust, want = st.set.fx ? 24 : 8; while (amb.length < want) amb.push({ x: Math.random() * W, y: Math.random() * gy, a: Math.random() * 6, s: SK.rnd(0.5, 1.3), c: SK.pick(q.amb[1]) });
    for (const p of amb) { p.a += dt; p.x += (am[0] + Math.sin(p.a * 1.3) * 10 - walkV * 70) * dt * p.s; p.y += (am[1] + Math.cos(p.a) * 5) * dt * p.s; if (p.x < -6) p.x = W + 5; if (p.x > W + 6) p.x = -5; if (p.y > gy) p.y = -4; if (p.y < -5) p.y = gy; if (q.amb[2]) glow(ctx, p.x, p.y, 7 * p.s, p.c, 0.5 + 0.4 * Math.sin(p.a * 2)); else { ctx.globalAlpha = 0.65; ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(p.x, p.y, 2.6 * p.s, 1.6 * p.s, p.a, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } }

    /* hrdina */
    H0.swing += dt * Math.max(1, S.stats.as * 0.9); H0.hurt += dt; H0.burst += dt; H0.level += dt; H0.cast += dt; H0.pet += dt;
    const hx = W * 0.24, col = S.cls().col; if (R.dead > 0) H0.dead += dt; else H0.dead = 0; const fall = Math.min(1, H0.dead / 0.35), rg = V.ranged(st.eq), sw = H0.swing < 0.34 ? H0.swing / 0.34 : 1;
    shadow(hx, 52 * P); if (R.buffs.length) { glow(ctx, hx, gy - 95 * P, 150 * P, col, 0.45 + 0.1 * Math.sin(t * 6)); if (Math.random() < 0.4) part({ x: hx + SK.rnd(-45, 45) * P, y: gy - SK.rnd(0, 90) * P, vx: 0, vy: -90, g: 0, l: 0, m: 0.5, s: 9 * P, c: col, k: 'star' }); }
    const best = SK.SLOTS.reduce((a, s) => Math.max(a, st.eq[s] ? st.eq[s].r : 0), 0); if (best >= 3) glow(ctx, hx, gy - 95 * P, 135 * P, SK.RAR[best].col, 0.2);
    if (R.minion) for (let i = 0; i < 2; i++) { const m = D.misc['minion.' + (Math.floor(t * 7 + i * 3) % 6)]; sprite(IM.misc, m, hx + (i ? 74 : -66) * P, gy + (i ? 10 : -6) * P, P * 0.95, -1, 1, 0, 0, 0.92); }
    if (st.pet >= 0 && IM.mini) { const p = SK.PETS[st.pet], c = 104, k = P * 0.62, lu = H0.pet < 0.3 ? Math.sin((H0.pet / 0.3) * Math.PI) * 26 * P : 0, x = hx - 78 * P + lu, y = gy + 12 * P - Math.abs(Math.sin(t * (walkV > 0.3 ? 9 : 2.6))) * (walkV > 0.3 ? 9 : 3) * P; shadow(x, 26 * P); ctx.save(); ctx.translate(x, y); ctx.scale(-k, k); ctx.drawImage(IM.mini, p.a * c, st.pet * c, c, c, -c / 2, -c + 3, c, c); ctx.restore(); }
    if (R.markT > 0) for (let i = 0; i < 2; i++) glow(ctx, hx + Math.cos(t * 3.4 + i * 3.14) * 62 * P, gy - 95 * P + Math.sin(t * 3.4 + i * 3.14) * 20 * P, 15 * P + 3, SK.EL[R.mark].col, 1);
    const lunge = !rg && sw < 1 ? Math.sin(sw * Math.PI) * 30 * P : 0;
    person(ctx, st.ch, st.eq, hx + lunge - (H0.hurt < 0.12 ? 7 * P : 0), gy, P, 1, { swing: sw, walk: walkV, gait: H0.gait, t, aim: views.size > 0 && R.walk <= 0, white: H0.hurt < 0.06 ? 0.4 : 0, fall });
    if (R.sh > 0) { ctx.globalAlpha = 0.2 + 0.08 * Math.sin(t * 5); ctx.fillStyle = '#8fd0ff'; ctx.beginPath(); ctx.ellipse(hx, gy - 98 * P, 88 * P, 122 * P, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 0.85; ctx.lineWidth = 4 * P; ctx.strokeStyle = '#d8f0ff'; ctx.stroke(); ctx.globalAlpha = 1; }
    if (H0.cast < 0.5) { const k = H0.cast / 0.5; ctx.globalAlpha = 1 - k; ctx.strokeStyle = H0.cc; ctx.lineWidth = 12 * P * (1 - k); ctx.beginPath(); ctx.arc(hx, gy - 95 * P, 150 * P * k, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    if (H0.level < 0.8) { const k = H0.level / 0.8; ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 12 * P * (1 - k); ctx.beginPath(); ctx.ellipse(hx, gy, 160 * P * k, 40 * P * k, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; glow(ctx, hx, gy - 100 * P, 170 * P, '#ffd76a', (1 - k) * 0.8); }

    /* nepřátelé */
    for (let i = dying.length - 1; i >= 0; i--) { const v = dying[i]; v.flee += dt; v.x += 380 * dt; v.ph += dt; enemy(v, v.x, v.y - v.fly, -1, 0, Math.max(0, 1 - v.flee)); if (v.flee > 1) dying.splice(i, 1); }
    [...views.values()].sort((a, b) => a.y - b.y).forEach((v) => {
      const e = v.e; v.hit += dt; v.lunge += dt; if (e.stun <= 0) v.ph += dt; v.x += (v.tx - v.x) * Math.min(1, dt * 9); lastX = v.x;
      const lu = v.lunge < 0.26 ? Math.sin((v.lunge / 0.26) * Math.PI) : 0, kb = v.hit < 0.13 ? 1 - v.hit / 0.13 : 0, wh = v.hit < 0.07 ? (v.boss ? 0.3 : 0.7) : 0;
      const x = v.x - lu * (v.boss ? 12 : 42) * P + kb * (v.boss ? 4 : 13) * P, y = v.y - v.fly - (v.fly ? Math.sin(v.ph * 2.6) * 8 * P : 0) - (v.chest ? Math.abs(Math.sin(v.ph * 9)) * 18 * P : 0);
      shadow(v.x, v.w * 0.42); if (v.el || v.chest) glow(ctx, v.x, midY(v), v.w * 0.95, v.chest ? '#ffd76a' : '#ff9a4a', 0.4);
      enemy(v, x, y, 1, wh);
      if (e.dots.length && Math.random() < 0.35) part({ x: v.x + SK.rnd(-0.3, 0.3) * v.w, y: v.y - SK.rnd(0.2, 0.9) * v.h, vx: 0, vy: -40, g: 0, l: 0, m: 0.6, s: 9 * P, c: '#a6f07a', k: 'star' });
      if (e.stun > 0) for (let i = 0; i < 3; i++) glow(ctx, v.x + Math.cos(t * 5 + i * 2.1) * 34 * P, top(v) + Math.sin(t * 5 + i * 2.1) * 9 * P, 9 * P + 3, '#ffe08a', 1);
      const f = Math.max(0, e.hp / e.max); v.shown += (f - v.shown) * Math.min(1, dt * 7);
      if (!v.boss) { const bw = SK.clamp(v.w * 0.75, 38, 74), bx = v.x - bw / 2, by = Math.max(26, top(v) - 12), bh = v.el ? 7 : 6; ctx.fillStyle = '#141030'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, bh + 3, 4) : ctx.rect(bx - 1.5, by - 1.5, bw + 3, bh + 3); ctx.fill(); ctx.fillStyle = '#ffe9d0'; ctx.fillRect(bx, by, bw * v.shown, bh); ctx.fillStyle = v.el ? '#ffab3a' : '#f0515c'; ctx.fillRect(bx, by, bw * f, bh); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(bx, by, bw * f, 2); }
    });

    if (H0.react) { const q = H0.react, k = (q.l += dt) / 0.45; if (k >= 1) H0.react = null; else { ctx.globalAlpha = 1 - k; ctx.lineWidth = 14 * P * (1 - k); ctx.strokeStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, 120 * P * k, 0, 7); ctx.stroke(); ctx.strokeStyle = q.c2; ctx.beginPath(); ctx.arc(q.x, q.y, 78 * P * k, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; } }
    /* kořist */
    for (let i = drops.length - 1; i >= 0; i--) {
      const o = drops[i]; o.l += dt;
      if (o.l < o.wait) { o.vy += 760 * dt; o.x += o.vx * dt; o.y += o.vy * dt; const fl = gy + 6 * P; if (o.y > fl) { o.y = fl; o.vy *= -0.35; o.vx *= 0.5; } o.x = SK.clamp(o.x, 20, W - 20); }
      else { const k = o.l - o.wait, ty = o.coin ? -20 : H + 40, gx = o.coin ? W * 0.12 : W * 0.3; o.x += (gx - o.x) * Math.min(1, dt * 7); o.y += (ty - o.y) * Math.min(1, dt * (3 + k * 14)); if (k > 0.6) { drops.splice(i, 1); continue; } }
      if (o.coin) { const w = Math.abs(Math.cos(o.l * 9 + i)) * 0.8 + 0.2, s = 8; ctx.fillStyle = '#8a5a10'; ctx.beginPath(); ctx.ellipse(o.x, o.y - s, s * w, s, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#ffcf4a'; ctx.beginPath(); ctx.ellipse(o.x, o.y - s, Math.max(1, s * w - 1.6), s - 1.6, 0, 0, 7); ctx.fill(); }
      else {
        const c = SK.RAR[o.it.r].col, s = 21, m = D.icons[`${o.it.slot}.${o.it.kind}.${o.it.r}`]; glow(ctx, o.x, o.y - s, s * 1.7, c, 0.7);
        if (o.it.r >= 2 && o.l < o.wait) { const bw = (o.it.r - 1) * 13 * (0.85 + Math.sin(t * 14) * 0.15), g = ctx.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, c + '00'); g.addColorStop(1, c + 'cc'); ctx.fillStyle = g; ctx.fillRect(o.x - bw / 2, 0, bw, gy); ctx.fillStyle = '#ffffff88'; ctx.fillRect(o.x - bw / 8, gy * 0.3, bw / 4, gy * 0.7); }
        ctx.drawImage(IM.icons, m[0], m[1], 92, 92, o.x - s, o.y - s * 2, s * 2, s * 2); if (o.it.r >= 2 && o.l < o.wait) label(t_(SK.RAR[o.it.r].name), SK.clamp(o.x, 50, W - 50), o.y - s * 2 - 6, 15, c);
      }
    }
    for (let i = shots.length - 1; i >= 0; i--) { const o = shots[i]; o.l += dt / 0.14; if (o.l >= 1) { shots.splice(i, 1); continue; } const x = o.x + (o.tx - o.x) * o.l, y = o.y + (o.ty - o.y) * o.l; if (o.bow) { ctx.strokeStyle = '#141030'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x, y); ctx.stroke(); ctx.strokeStyle = '#f4e2b8'; ctx.lineWidth = 2.4; ctx.stroke(); } else { glow(ctx, x, y, 20, o.c, 1); glow(ctx, x, y, 9, '#ffffff', 1); if (Math.random() < 0.7) part({ x, y, vx: -40, vy: SK.rnd(-20, 20), g: 0, l: 0, m: 0.3, s: 9, c: o.c, k: 'star' }); } }
    for (let i = slashes.length - 1; i >= 0; i--) { const s = slashes[i]; s.l += dt; const k = s.l / s.m; if (k >= 1) { slashes.splice(i, 1); continue; } ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a + k * 0.7); ctx.globalAlpha = 1 - k * k; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(0, 0, s.r, -1.2, 1.2); ctx.quadraticCurveTo(s.r * (0.55 + k * 0.4), 0, Math.cos(-1.2) * s.r, Math.sin(-1.2) * s.r); ctx.fill(); ctx.restore(); }
    if (H0.burst < 0.3) { const k = H0.burst / 0.3, y = gy - 95 * P, w = (1 - k) * 34 * P; ctx.globalAlpha = 1 - k; ctx.fillStyle = H0.bc; ctx.beginPath(); ctx.moveTo(hx + 40 * P, y); ctx.lineTo(W, y - w); ctx.lineTo(W, y + w); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(hx + 44 * P, y - w * 0.12, W, w * 0.24); ctx.globalAlpha = 1; }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l += dt; if (p.l >= p.m) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = p.l / p.m; if (p.k === 'star') glow(ctx, p.x, p.y, p.s * (1 - k * 0.5), p.c, 1 - k); else { ctx.globalAlpha = (1 - k) * (p.k ? 0.3 : 1); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (p.k ? 0.5 + k * 0.6 : 0.5 * (1 - k * 0.5)), 0, 7); ctx.fill(); } }
    ctx.globalAlpha = 1; ctx.drawImage(vign, 0, 0, W, H);
    if (R.hp < S.stats.hp * 0.3 && R.dead <= 0) { ctx.globalAlpha = 0.2 + 0.1 * Math.sin(t * 7); ctx.strokeStyle = '#ff2038'; ctx.lineWidth = 10; ctx.strokeRect(0, 0, W, H); ctx.globalAlpha = 1; }
    const big = R.enemies[0] && R.enemies[0].kind === 'boss' && R.walk <= 0;
    for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.l += dt; if (n.l >= n.m) { nums.splice(i, 1); continue; } n.y += n.vy * dt; n.vy *= 1 - dt * 3.2; const k = n.l / n.m; label(n.txt, n.x, Math.max(big ? 74 : 24, n.y), Math.round(n.pop && n.l < 0.12 ? n.s * (1.7 - n.l * 5.8) : n.s), n.c, k > 0.6 ? (1 - k) / 0.4 : 1, 1); }
    /* boss: lišta života a čas */
    const b = R.enemies[0];
    if (b && b.kind === 'boss' && b.hp > 0) {
      const bw = W - 32, y = 38, v = views.get(b.id), f = Math.max(0, b.hp / b.max), tl = R.bossT / SK.BAL.bossTime;
      ctx.fillStyle = '#141030'; ctx.fillRect(14, y - 2, bw + 4, 15); ctx.fillStyle = '#ffe9d0'; ctx.fillRect(16, y, bw * (v ? v.shown : f), 11); ctx.fillStyle = '#f0515c'; ctx.fillRect(16, y, bw * f, 11); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(16, y, bw * f, 3);
      ctx.fillStyle = '#141030'; ctx.fillRect(14, y + 13, bw + 4, 6); ctx.fillStyle = tl < 0.25 ? '#ff9a3d' : '#7fd0ff'; ctx.fillRect(16, y + 14, bw * Math.max(0, tl), 4); if (!banner) { const n = t_(b.name); label(n, W / 2, y - 9, fit(n, 17, W * 0.7), '#ffe7b0', 1, 1); }
    }
    if (banner) { banner.l += rt; const k = banner.l / banner.m; if (k >= 1) banner = null; else { const a = k < 0.12 ? k / 0.12 : k > 0.75 ? (1 - k) / 0.25 : 1, y = H * 0.4, hh = 60 * Math.min(1, a * 1.3); ctx.globalAlpha = a * 0.86; ctx.fillStyle = '#1a2256'; ctx.fillRect(0, y - hh / 2, W, hh); ctx.fillStyle = '#d6a54a'; ctx.fillRect(0, y - hh / 2, W, 2); ctx.fillRect(0, y + hh / 2 - 2, W, 2); label(banner.a, W / 2 + (1 - a) * 40, y + 4, fit(banner.a, 27, W * 0.88), banner.bad ? '#ff8a7a' : '#ffe08a', a, 1); label(banner.b, W / 2 - (1 - a) * 40, y + 23, 14, '#ffffff', a); } }
    for (let i = labels.length - 1; i >= 0; i--) { const w = labels[i]; w.l += dt; if (w.l > 0.7) { labels.splice(i, 1); continue; } label(w.txt, w.x, Math.max(26, w.y - w.l * 30), 15, w.c, Math.min(1, (0.7 - w.l) * 4)); }
    for (let i = words.length - 1; i >= 0; i--) { const w = words[i]; w.l += rt; if (w.l > 1.2) { words.splice(i, 1); continue; } label(w.txt, W * 0.27, Math.max(big ? 84 : 44, gy - 262 * P) - w.l * 12 + i * 18, 16, w.c, Math.min(1, (1.2 - w.l) * 3), 1); }
    if (flash > 0) { ctx.globalAlpha = Math.min(0.8, flash); ctx.fillStyle = flashCol; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
    if (fade > 0) { ctx.globalAlpha = Math.min(1, fade * 1.4); ctx.fillStyle = '#111632'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
  };
  /* kulisa hlavního menu */
  V.scene = async function (el, z) {
    await X.zone(z); const b = el.getBoundingClientRect(), d = Math.min(2, G.devicePixelRatio || 1), w = b.width, h = b.height; if (w < 10 || !X.zoneReady(z)) return; el.width = w * d; el.height = h * d; const c = el.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
    const y = h * 0.56, q = D.bg[z], sW = W; W = w; const so = scroll; scroll = 40; c.fillStyle = q.g[2]; c.fillRect(0, 0, w, h); c.drawImage(buildSky(Math.ceil(w), Math.ceil(y + 10), z), 0, 0); tiles(c, IM['far' + z], 0.2, y - 226 * 0.9 + 4, 0.9); tiles(c, IM['gr' + z], 1, y, Math.max(1.2, (h - y) / 200)); tiles(c, IM['mid' + z], 0.6, y - 384 * 0.95 + 10, 0.95, 200); W = sW; scroll = so;
  };
  V.init = function (c) {
    cv = c; ctx = c.getContext('2d', { alpha: false }); const cs = getComputedStyle(document.body); V.font = cs.fontFamily; V.title = "'Titan One'," + cs.fontFamily;
    const mq = G.matchMedia && matchMedia('(prefers-reduced-motion: reduce)'); still = !!(mq && mq.matches); resize(); if (G.ResizeObserver) new ResizeObserver(resize).observe(c); else addEventListener('resize', resize); bind();
  };
})(window);
