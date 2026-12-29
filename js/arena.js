/* Looper – aréna: nekonečný žebříček, týdenní sezóny a souboje s postavami přátel přes kód. Bez serveru. */
(function (G) {
  'use strict';
  const SK = G.SK, S = SK.sys, B = SK.BAL;
  const A = (SK.arena = {});
  A.LEAGUES = [[0, 'Bez ligy|Unranked', '#8d8399'], [1000, 'Bronz|Bronze', '#c9824a'], [1200, 'Stříbro|Silver', '#c4cbd8'], [1450, 'Zlato|Gold', '#f2c14e'], [1750, 'Platina|Platinum', '#6fdcd0'], [2100, 'Diamant|Diamond', '#6fb4ff'], [2500, 'Mistr|Master', '#c26bff'], [3000, 'Legenda|Legend', '#ff9d2e'], [3600, 'Král smyčky|Loop King', '#ff3f6c']];
  A.league = (r) => { let i = 0; while (i + 1 < A.LEAGUES.length && r >= A.LEAGUES[i + 1][0]) i++; return { i, name: A.LEAGUES[i][1], col: A.LEAGUES[i][2], next: A.LEAGUES[i + 1] || null }; };
  const NAMES = ['Radovan', 'Drahomíra', 'Vojslav', 'Krutomil', 'Zlata', 'Havran', 'Bořek', 'Mlhoslava', 'Sudivoj', 'Jasna', 'Temnobor', 'Libuna', 'Vlkan', 'Rozárka', 'Ostroslav', 'Morana', 'Svárad', 'Kvido', 'Živa', 'Hromdar', 'Slavěna', 'Bohdan', 'Ctirad', 'Vesna', 'Dalimír', 'Rusalka', 'Mstivoj', 'Ludmila', 'Perunek', 'Stojan'];
  const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  A.week = (d) => { d = d || new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 3) / 7); }; // týden začíná pondělím

  /* síla soupeře odpovídá patru: rating 1000 = začátek, každých 10 bodů zhruba patro */
  A.floorOf = (r) => Math.max(1, 2 + (r - 1000) / 10);
  A.make = function (rating, seed) {
    const r = rng(seed), p = (a) => a[Math.floor(r() * a.length)], f = A.floorOf(rating), cls = p(SK.CLS), eq = {};
    const best = Math.min(4, Math.floor(f / 28)), il = Math.max(1, Math.floor(f));
    SK.SLOTS.forEach((s) => { if (s !== 'weapon' && r() > 0.35 + f / 25) { eq[s] = null; return; } eq[s] = { slot: s, kind: s === 'weapon' ? p(SK.CLASSES[cls].weapons) : Math.floor(r() * 8), r: Math.max(0, Math.min(4, best + (r() < 0.3 ? 1 : r() < 0.4 ? -1 : 0))), il, plus: Math.floor(r() * Math.min(15, f / 4)) }; });
    const b = SK.CLASSES[cls].base, v = 0.92 + r() * 0.16;
    return { name: p(NAMES), rating: Math.round(rating), ch: { cls, skin: Math.floor(r() * 4), hair: Math.floor(r() * 8), hc: Math.floor(r() * 7) }, eq, lvl: Math.max(1, Math.round(f * 0.9 + r() * 3)),
      atk: (S.hpAt(f) / 4.2) / b.as * b.atkM * v, hp: S.atkAt(f) * 26 * b.hpM * v, as: b.as, crit: b.crit + Math.min(25, f / 4), critd: 160 + Math.min(120, f), def: b.def || 0, dodge: Math.min(25, b.dodge || 0), ls: b.ls ? 0.8 : 0 };
  };
  A.opponents = function () { const a = S.st.arena; const l = [-55, 0, 55].map((d, i) => A.make(Math.max(850, a.rating + d), a.seed * 31 + i * 7 + a.season * 977)); l.forEach((o, i) => { while (l.some((q, j) => j < i && q.name === o.name)) o.name = NAMES[(NAMES.indexOf(o.name) + 1) % NAMES.length]; }); return l; };
  A.gain = (o) => { const e = 1 / (1 + Math.pow(10, (o.rating - S.st.arena.rating) / 220)); return { win: Math.max(4, Math.round(32 * (1 - e))), lose: Math.max(3, Math.round(26 * e)) }; };

  /* vstupenky a sezóna */
  A.tick = function () {
    const a = S.st.arena, now = Date.now(), per = B.arenaTixMin * 6e4;
    if (a.tix >= B.arenaTix || !a.tixT || a.tixT > now) a.tixT = now; // posunuté hodiny nic nepřidají
    while (a.tix < B.arenaTix && now - a.tixT >= per) { a.tix++; a.tixT += per; S.dirty = true; }
    const w = A.week(); let prize = null;
    if (!a.season) a.season = w;
    else if (w > a.season) {
      const L = A.league(a.rating); if (a.w + a.l > 0 && L.i > 0) { prize = { name: L.name, rune: L.i, ess: L.i * 5, dust: L.i * 30 }; S.st.rune += prize.rune; S.st.ess += prize.ess; S.st.dust += prize.dust; }
      a.season = w; a.w = a.l = 0; a.rating = a.rating > 1000 ? Math.round(1000 + (a.rating - 1000) * 0.6) : a.rating; S.dirty = true;
    }
    return prize;
  };
  A.next = () => Math.max(0, B.arenaTixMin * 60 - (Date.now() - S.st.arena.tixT) / 1000);
  A.seasonLeft = () => { const n = new Date(), d = (n.getDay() + 6) % 7; return (7 - d) * 86400 - (n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds()); };
  A.fight = function (i) {
    const a = S.st.arena; if (a.tix < 1) return false; const o = A.opponents()[i]; if (!o || !S.duelStart(o, false)) return false;
    if (a.tix >= B.arenaTix) a.tixT = Date.now(); a.tix--; return true;
  };
  SK.on('duelEnd', ({ win, D }) => {
    const a = S.st.arena; if (D.friendly) { SK.emit('duelResult', { win, D }); return; }
    const g = A.gain(D.o), was = A.league(a.rating).i; let prize = null;
    if (win) { a.w++; a.rating += g.win; S.track('duel', 1); prize = { gold: Math.ceil(S.goldAt(S.st.maxFloor) * 40 * S.stats.gold), dust: 4 + Math.ceil(A.floorOf(a.rating) / 8), ore: 1 + Math.floor(A.floorOf(a.rating) / 15) }; for (const k in prize) S.st[k] += prize[k]; }
    else { a.l++; a.rating = Math.max(800, a.rating - g.lose); }
    a.best = Math.max(a.best, a.rating); a.seed = (a.seed % 1e8) + 1;
    const now = A.league(a.rating); SK.emit('duelResult', { win, D, delta: win ? g.win : -g.lose, prize, promo: now.i > was ? now : null }); S.dirty = true;
  });

  /* žebříček: 29 herních soupeřů kolem hráče, během sezóny se posouvají */
  A.ladder = function () {
    const a = S.st.arena, r = rng(a.season * 7919 + 13), day = 7 - A.seasonLeft() / 86400, l = [];
    for (let i = 0; i < 29; i++) { const base = 3300 - Math.pow(i / 28, 0.55) * 2350; l.push({ name: NAMES[(i * 7 + a.season) % NAMES.length], cls: SK.CLS[Math.floor(r() * 6)], rating: Math.round(base + day * r() * 30) }); }
    l.push({ name: S.st.ch.name, cls: S.st.ch.cls, rating: a.rating, me: true }); return l.sort((x, y) => y.rating - x.rating);
  };

  /* kód postavy pro přítele */
  A.code = function () {
    const s = S.stats, st = S.st, eq = {}; SK.SLOTS.forEach((k) => { const i = st.eq[k]; if (i) eq[k] = [i.kind, i.r, i.il, i.plus]; });
    const n = (v) => +v.toPrecision(5);
    return 'SKD.' + SK.save.pack({ v: 2, c: st.ch, l: st.lvl, r: st.arena.rating, s: [s.power / (s.as * (1 + s.crit / 100 * (s.critd / 100 - 1))), s.hp * (1 + s.regen / 10), s.as, s.crit, s.critd, s.def, s.dodge, s.ls].map(n), eq });
  };
  A.parse = function (txt) {
    txt = String(txt).replace(/\s+/g, ''); if (!txt.startsWith('SKD.')) throw new Error(SK.t('Tohle není kód postavy (začíná SKD.).|This is not a character code (it starts with SKD.).'));
    let d; try { d = SK.save.unpack(txt.slice(4)); } catch (e) { throw new Error(SK.t('Kód je poškozený nebo neúplný.|The code is damaged or incomplete.')); }
    const s = d && Array.isArray(d.s) ? d.s : []; if (s.length !== 8 || !s.every((x) => typeof x === 'number' && isFinite(x) && x >= 0)) throw new Error(SK.t('Kód je poškozený nebo neúplný.|The code is damaged or incomplete.'));
    const c = SK.clamp, eq = {}, q = d.eq && typeof d.eq === 'object' ? d.eq : {}, num = (v, hi) => c(Math.floor(+v) || 0, 0, hi);
    SK.SLOTS.forEach((k) => { const i = Object.prototype.hasOwnProperty.call(q, k) && Array.isArray(q[k]) ? q[k] : null; eq[k] = i ? { slot: k, kind: num(i[0], SK.SLOT[k].kinds.length - 1), r: num(i[1], 4), il: Math.max(1, num(i[2], 1e9)), plus: num(i[3], 1e4) } : null; });
    const ch = SK.save.cleanChar(d.c);
    return { name: ch.name, ch, eq, lvl: Math.max(1, num(d.l, 1e9)), rating: num(d.r, 1e7), atk: c(s[0], 1, 1e290), hp: c(s[1], 1, 1e290), as: c(s[2], 0.3, B.maxAs), crit: c(s[3], 0, 100), critd: c(s[4], 100, 1e6), def: c(s[5], 0, 85), dodge: c(s[6], 0, 60), ls: c(s[7], 0, 10) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
