/* Looper – herní logika: boj, schopnosti, kořist, kovárna, strom, prestige, offline. Bez DOM. */
(function (G) {
  'use strict';
  const SK = G.SK, B = SK.BAL, TR = SK.tree;
  const S = (SK.sys = {});
  let st = null, stats = null, uid = 1, own = new Set();

  /* běhový stav, neukládá se */
  const R = (S.R = {});
  function resetRun() {
    Object.assign(R, { hp: 1, mp: 60, enemies: [], walk: 0.8, dead: 0, atkT: 0, bossT: 0, retry: 0, need: B.perFloor, cd: [0, 0, 0], buffs: [], sh: 0, shT: 0, minion: null, undyingT: 0, tickT: 0, duel: null, gcd: 0 });
  }
  S.init = function (state) {
    st = S.st = state; own = new Set(st.tree); stats = null; resetRun(); S.recalc(); R.hp = stats.hp; R.mp = stats.mp; R.need = S.need(st.floor);
    while (st.contracts.length < 3) st.contracts.push(newContract());
  };
  S.cls = () => SK.CLASSES[st.ch.cls];

  /* ---------- staty ---------- */
  S.itemMain = (it) => SK.SLOT[it.slot].base * SK.grow(B.gearGrow, it.il) * SK.RAR[it.r].mult * (1 + 0.1 * it.plus) * SK.grow(1.02, it.plus);
  S.affVal = function (it, a) {
    const d = SK.AFFIX[a.k], v = (d.min + (d.max - d.min) * a.q) * (1 + 0.15 * it.r) * (1 + 0.02 * it.plus);
    return d.scale ? v * (1 + Math.sqrt(it.il) / 12) : v;
  };
  const trainMult = (n) => (1 + 0.05 * n) * Math.pow(1.15, Math.floor(n / 25));
  S.calc = function (eq) {
    const a = {}, k = {}; for (const s in SK.STAT) a[s] = 0;
    const c = S.cls().base; for (const s in c) if (s in a && s !== 'as') a[s] += c[s];
    let fa = 0, fh = 0;
    for (const sl of SK.SLOTS) {
      const it = eq[sl]; if (!it) continue;
      if (SK.SLOT[sl].main === 'atk') fa += S.itemMain(it); else fh += S.itemMain(it);
      for (const x of it.aff) a[x.k] += S.affVal(it, x);
    }
    for (const i of own) { const n = TR.nodes[i]; if (n.k) k[n.k] = true; for (const s in n.s) a[s] += n.s[s]; }
    for (const i in st.inf) { const n = TR.nodes[i]; for (const s in n.s) a[s] += n.s[s] * st.inf[i]; }
    const m = st.mastery, s = st.soul, L = st.lvl, o = { k };
    if (k.titan) { a.hp += 40; a.as -= 15; } if (k.glass) a.atk += 60; if (k.archmage) a.skill += 80; if (k.sniper) { a.critd += 70; a.as -= 18; }
    if (k.pack) a.splash += 45; if (k.shadow) a.dodge += 18; if (k.steadfast) { a.def += 15; a.critd -= 20; } if (k.plague) { a.dot += 100; a.critd -= 40; }
    let hpM = c.hpM; if (k.berserk) hpM *= 0.85; if (k.glass) hpM *= 0.6; if (k.shadow) hpM *= 0.8;
    o.hp = (75 + 8 * L + fh) * SK.grow(1.012, L - 1) * (1 + a.hp / 100) * trainMult(st.train.hp) * (1 + 0.15 * s.life) * (1 + 0.01 * st.soulsTotal) * hpM;
    o.atk = (6 + 1.2 * L + fa) * SK.grow(1.012, L - 1) * (1 + a.atk / 100) * trainMult(st.train.atk) * (1 + 0.01 * m.kill.l) * (1 + 0.15 * s.might) * (1 + 0.02 * st.soulsTotal) * c.atkM;
    if (k.colossus) o.atk += o.hp * 0.04;
    o.crit = Math.min(100, a.crit);
    o.critd = Math.max(110, 150 + a.critd + Math.max(0, a.crit - 100) * 2 + 2 * m.crit.l + 3 * st.train.critd);
    o.as = SK.clamp(c.as * (1 + a.as / 100), 0.3, B.maxAs);
    o.def = Math.min(k.steadfast ? 85 : 75, a.def); o.dodge = Math.min(60, a.dodge);
    o.ls = a.ls * (k.pact ? 2 : 1); o.regen = k.pact ? 0 : 0.3 + a.regen;
    o.skill = 1 + a.skill / 100; o.dot = 1 + a.dot / 100; o.splash = a.splash / 100; o.boss = 1 + a.boss / 100 + 0.02 * m.boss.l;
    o.cdr = Math.max(0.35, 1 / (1 + a.cdr / 100)) * (k.endless ? 1.35 : 1); o.mp = 100; o.mpr = 5 * (1 + a.mp / 100);
    o.gold = (1 + a.gold / 100) * (1 + 0.05 * st.train.gold) * (1 + 0.2 * s.greed);
    o.drop = (1 + a.drop / 100) * (1 + 0.01 * m.loot.l); o.luck = 1 + a.luck / 100;
    o.xp = (1 + a.xp / 100) * (1 + 0.1 * s.wisdom); o.raw = a;
    o.dps = o.atk * o.as * (1 + (o.crit / 100) * (o.critd / 100 - 1)) * (k.double ? 1.22 : 1) * (k.archmage ? 0.75 : 1) * (k.gambler ? 1.2 : 1);
    /* odhad včetně schopností; slouží k porovnávání a offline */
    const mpNeed = S.cls().skills.reduce((x, q) => x + q.mp / (q.cd * o.cdr), 0), up = k.endless ? 1 : Math.min(1, o.mpr / mpNeed);
    let sk = 0; S.cls().skills.forEach((q, i) => { if (L < B.unlock[i]) return; const cd = q.cd * o.cdr;
      if (q.t === 'hit') sk += (q.m * o.skill * (q.crit ? o.critd / 100 : 1) + (q.dot || 0) * 4 * o.dot) / cd; else if (q.t === 'dot') sk += q.m * q.s * o.skill * o.dot / cd; else if (q.t === 'summon') sk += q.m * q.s * o.skill / cd; });
    o.power = o.dps + o.atk * sk * up;
    return o;
  };
  S.recalc = function () {
    const f = stats ? R.hp / stats.hp : 1; stats = S.stats = S.calc(st.eq); R.hp = SK.clamp(f * stats.hp, 0, stats.hp); S.dirty = true;
  };
  S.ehp = (o) => o.hp / (1 - o.def / 100) / (1 - o.dodge / 100) * (1 + o.ls / 8) * (1 + o.regen / 8);
  S.score = (o) => o.power * Math.pow(o.boss, 0.3) * Math.pow(S.ehp(o), 0.5) * Math.pow(o.gold * o.drop * o.xp, 0.2);
  /* procentní změna síly po nasazení (vylepšení +X přechází na nový kus) */
  S.compare = function (it) {
    const cur = st.eq[it.slot], eq = Object.assign({}, st.eq);
    eq[it.slot] = Object.assign({}, it, { plus: Math.max(it.plus, cur ? cur.plus : 0) });
    return (S.score(S.calc(eq)) / S.score(stats) - 1) * 100;
  };

  /* ---------- nepřátelé a patra ---------- */
  S.need = (f) => (SK.floorInfo(f).type === 'boss' ? 1 : B.perFloor);
  S.goldAt = (f) => B.gold * SK.grow(B.goldGrow, f - 1) * (1 + 0.05 * (f - 1));
  S.hpAt = (f) => B.mobHp * SK.grow(B.mobHpGrow, f - 1) * (1 + 0.32 * (f - 1) + 0.035 * (f - 1) * (f - 1));
  S.atkAt = (f) => B.mobAtk * SK.grow(B.mobAtkGrow, f - 1) * (1 + 0.2 * (f - 1));
  S.xpAt = (f) => B.xp * SK.grow(B.xpGrow, f - 1);
  function mkEnemy(kind, n) {
    const f = st.floor, inf = SK.floorInfo(f), Z = SK.ZONES[inf.zone];
    let hp = S.hpAt(f), atk = S.atkAt(f), gold = S.goldAt(f), xp = S.xpAt(f), def = SK.pick(Z.mobs);
    if (kind === 'mob') { hp *= SK.rnd(0.85, 1.15); if (n > 1) { hp *= 0.8; atk *= 0.7; } }
    if (kind === 'elite') { def = Z.elite; hp *= B.eliteHp; atk *= B.eliteAtk; gold *= 5; xp *= 4; }
    if (kind === 'boss') { def = ['boss', Z.boss]; hp *= B.bossHp; atk *= B.bossAtk; gold *= 15; xp *= 10; }
    if (kind === 'chest') { def = ['chest', 'Prchající truhla|Runaway Chest']; hp *= 2; atk = 0; gold *= 20; }
    return { id: uid++, kind, art: def[0], zone: inf.zone, name: def[1], hp, max: hp, atk, gold, xp, t: SK.rnd(0.5, 1.4), life: 0, stun: 0, dots: [], def: 0, dodge: 0 };
  }
  function spawn() {
    const inf = SK.floorInfo(st.floor), left = R.need - st.prog;
    if (inf.type === 'boss') { R.enemies = [mkEnemy('boss', 1)]; R.bossT = B.bossTime; SK.emit('boss', { name: R.enemies[0].name }); }
    else if (inf.type === 'elite' && left <= 1) { R.enemies = [mkEnemy('elite', 1)]; SK.emit('elite', { name: R.enemies[0].name }); }
    else if (Math.random() < 0.012 && st.stats.kills > 30) { R.enemies = [mkEnemy('chest', 1)]; SK.emit('chest'); }
    else if (st.floor > 5 && Math.random() < 0.015) { R.enemies = [mkEnemy('elite', 1)]; SK.emit('elite', { name: R.enemies[0].name }); }
    else {
      const max = Math.min(st.floor < 3 ? 1 : st.floor < 6 ? 2 : 3, Math.max(1, left - (inf.type === 'elite' ? 1 : 0))), n = SK.irnd(1, max);
      R.enemies = []; for (let i = 0; i < n; i++) R.enemies.push(mkEnemy('mob', n));
    }
    SK.emit('spawn', { list: R.enemies });
  }
  function goFloor(f, keep) {
    const z = SK.floorInfo(st.floor).zone; st.floor = f; if (!keep) st.prog = 0;
    R.need = S.need(f); R.enemies = []; R.walk = 0.9; R.bossT = 0;
    SK.emit('floor', { zoneChanged: SK.floorInfo(f).zone !== z }); S.dirty = true;
  }
  S.gotoFloor = function (f) {
    f = Math.floor(f); if (f < 1 || f > st.maxFloor || f === st.floor || R.dead > 0 || R.duel) return false;
    if (f < st.floor) st.set.push = false; // hráč se chce vrátit a farmit
    R.retry = 0; goFloor(f); return true;
  };
  S.setPush = function (on) { st.set.push = on; R.retry = 0; S.dirty = true; if (on && st.floor < st.maxFloor && R.dead <= 0 && !R.duel) goFloor(st.floor + 1); };
  function clearFloor() {
    const f = st.floor, inf = SK.floorInfo(f); track('floor', 1);
    if (f === st.maxFloor) {
      st.maxFloor = f + 1;
      if (st.maxFloor > st.bestFloor) { st.bestFloor = st.maxFloor; if (inf.type === 'boss') { st.rune += 1; SK.emit('first', {}); } }
      SK.emit('unlock', { floor: st.maxFloor, zone: inf.type === 'boss' });
    }
    if (st.set.push && st.floor < st.maxFloor) { if (R.retry > 0) { R.retry--; goFloor(f); } else goFloor(f + 1); } else goFloor(f);
  }
  function defeat(why) {
    if (R.duel) return S.duelEnd(false);
    st.stats.deaths++; st.streak = 0; SK.emit('defeat', { why });
    R.enemies = []; R.dead = why === 'time' ? 1 : 2; R.retry = 4; clearFx();
  }
  function clearFx() { R.buffs = []; R.sh = 0; R.minion = null; }

  /* ---------- boj ---------- */
  const alive = () => R.enemies.filter((e) => e.hp > 0);
  const buff = (k) => R.buffs.reduce((a, b) => a + (b.b[k] || 0), 0);
  function lose(e, d, info) { // společný odečet života
    const boss = e.kind === 'boss';
    if (boss || e.kind === 'elite') d *= boss ? stats.boss : 1;
    if (stats.k.execute && boss && e.hp < e.max * 0.3) d *= 1.4;
    d *= 1 - e.def / 100; e.hp -= d; if (d > st.stats.best && !R.duel) st.stats.best = d;
    if (stats.k.execute && !boss && e.kind !== 'duel' && e.hp > 0 && e.hp < e.max * 0.15) e.hp = 0;
    SK.emit('hit', Object.assign({ e, d }, info)); if (e.hp <= 0) kill(e);
  }
  function heal(h) {
    const over = R.hp + h - stats.hp; R.hp = Math.min(stats.hp, R.hp + h);
    if (stats.k.halo && over > 0) { R.sh = Math.min(stats.hp * 0.3, R.sh + over); R.shT = 10; }
  }
  function damage(e, mult, src, sure) {
    if (!e || e.hp <= 0) return;
    if (e.dodge && Math.random() * 100 < e.dodge) { SK.emit('miss', { e }); return; }
    const k = stats.k; let d = stats.atk * mult * (1 + buff('atk') / 100) * (k.gambler ? SK.rnd(0.3, 2.1) : SK.rnd(0.92, 1.08)), crit = false;
    if (k.berserk) d *= 1 + 0.6 * (1 - R.hp / stats.hp);
    if (src === 'auto' && k.archmage) d *= 0.75;
    if (sure || (src !== 'splash' && Math.random() * 100 < stats.crit + buff('crit'))) { crit = true; d *= (stats.critd + buff('critd')) / 100; track('crit', 1); mastery('crit', 1); }
    if (stats.ls && src !== 'splash') heal(stats.hp * (stats.ls / 100) * (crit ? 1.5 : 1));
    lose(e, d, { crit, src });
  }
  function strike(mult) {
    const l = alive(); if (!l.length) return;
    const tg = l[0]; SK.emit('swing', { tg }); damage(tg, mult, 'auto');
    if (stats.splash > 0) for (const o of l) if (o !== tg) damage(o, mult * stats.splash, 'splash');
  }
  /* schopnosti se sesílají samy; vypínač na tlačítku jen říká, že se má šetřit mana */
  S.skillOpen = (i) => st.lvl >= B.unlock[i];
  S.skillCost = (q) => (stats.k.endless ? 0 : q.mp);
  function wants(q, l) {
    const big = l[0] && l[0].kind !== 'mob' && l[0].kind !== 'chest', hp = R.hp / stats.hp;
    if (q.t === 'heal') return hp < 0.6; if (q.t === 'shield') return hp < 0.75 && R.sh <= 0;
    if (q.t === 'buff') return big || R.mp > 75 || (q.b.def && hp < 0.6);
    if (q.t === 'summon') return big || R.mp > 70;
    return !q.heal || q.all || hp < 0.75 || R.mp > 60;
  }
  function cast(i) {
    const q = S.cls().skills[i], l = alive();
    R.mp -= S.skillCost(q); R.cd[i] = q.cd * stats.cdr; R.gcd = 0.45; track('skill', 1); SK.emit('skill', { i, q });
    if (q.t === 'hit') {
      for (const e of q.all ? l : [l[0]]) { if (q.stun) e.stun = q.stun * (e.kind === 'boss' || e.kind === 'duel' ? 0.5 : 1); if (q.dot) e.dots.push({ d: q.dot * stats.dot * stats.skill, t: 4 }); damage(e, q.m * stats.skill, 'skill', !!q.crit); }
      if (q.heal) { heal(stats.hp * q.heal / 100); SK.emit('heal', { h: stats.hp * q.heal / 100 }); }
    } else if (q.t === 'dot') { for (const e of q.all ? l : [l[0]]) e.dots.push({ d: q.m * stats.dot * stats.skill, t: q.s }); }
    else if (q.t === 'buff') R.buffs.push({ b: q.b, t: q.s, i });
    else if (q.t === 'shield') { R.sh = stats.hp * q.v / 100; R.shT = q.s; }
    else if (q.t === 'heal') { const h = stats.hp * q.v / 100; heal(h); SK.emit('heal', { h }); }
    else if (q.t === 'summon') R.minion = { m: q.m * stats.skill, t: q.s };
  }
  function autoSkills() {
    if (R.gcd > 0) return; const l = alive(); if (!l.length || l[0].kind === 'chest') return;
    for (const i of [2, 1, 0]) { const q = S.cls().skills[i]; if (st.set['s' + i] && S.skillOpen(i) && R.cd[i] <= 0 && R.mp >= S.skillCost(q) && wants(q, l)) { cast(i); return; } }
  }
  S.streakBonus = () => Math.min(0.5, st.streak * 0.0005);
  function kill(e) {
    if (e.kind === 'duel') return S.duelEnd(true);
    st.stats.kills++; st.streak++;
    const g = e.gold * stats.gold * (1 + S.streakBonus()) * SK.rnd(0.9, 1.1); st.gold += g;
    track('kill', 1); mastery('kill', 1); if (e.kind === 'boss') { st.stats.bosses++; mastery('boss', 1); }
    SK.emit('kill', { e, gold: g }); S.addXp(e.xp * stats.xp);
    const boss = e.kind === 'boss', first = boss && st.floor === st.bestFloor, easy = st.floor < st.maxFloor - 12 ? 0.4 : 1; // na dávno překonaných patrech padá míň
    let n = Math.random() < B.dropBase * stats.drop * easy ? 1 : 0, w = null;
    if (e.kind === 'elite') { n = Math.random() < 0.4 * stats.drop * easy ? 1 : 0; w = [58, 36, 5.5, 0.25, 0.01]; }
    if (e.kind === 'chest') { n = 1; w = [50, 43, 6.6, 0.35, 0.015]; }
    if (boss) { const fresh = st.floor >= st.maxFloor - 10; n = fresh ? 1 : Math.random() < 0.3 * easy ? 1 : 0; if (n && st.rebirths >= 5) n++; w = fresh ? [25, 65, 9.5, 0.5, 0.025] : [72, 25, 2.9, 0.1, 0.005]; }
    for (let i = 0; i < n; i++) S.gain(S.roll({ w, min: first && !i ? 1 : 0 }), e);
    if (e.kind !== 'chest') st.prog++;
    if (!alive().length) { if (st.prog >= R.need) clearFloor(); else R.walk = 0.7; }
  }
  /* Další úroveň stojí stále víc zabití nepřátel stejné síly: 18, 30, 45, 63 … bez stropu. */
  S.xpNeed = (l) => S.xpAt(l) * (12 + 6 * Math.pow(l, 1.55));
  S.addXp = function (x, quiet) {
    st.xp += x; let up = 0;
    while (st.xp >= S.xpNeed(st.lvl) && up < 5000) { st.xp -= S.xpNeed(st.lvl); st.lvl++; up++; }
    if (!up) return 0; if (st.lvl > st.maxLvl) st.maxLvl = st.lvl;
    S.recalc(); if (!R.duel) { R.hp = stats.hp; R.mp = stats.mp; } if (!quiet) SK.emit('level', { lvl: st.lvl }); return up;
  };
  function hurt(e, d) {
    if (Math.random() * 100 < Math.min(75, stats.dodge + buff('dodge'))) { SK.emit('dodge'); return false; }
    d *= 1 - Math.min(stats.k.steadfast ? 85 : 75, stats.def + buff('def')) / 100;
    if (R.sh > 0) { const a = Math.min(R.sh, d); R.sh -= a; d -= a; }
    R.hp -= d; SK.emit('hurt', { e, d });
    if (stats.k.retri && e.hp > 0) lose(e, stats.atk * 0.6, { src: 'splash' });
    if (R.hp > 0) return false;
    if (stats.k.undeath && R.undyingT <= 0) { R.undyingT = 120; R.hp = stats.hp * 0.5; SK.emit('undying'); return false; }
    R.hp = 0; defeat('death'); return true;
  }
  function step(dt) {
    st.stats.time += dt; st.runTime += dt;
    for (let i = 0; i < 3; i++) if (R.cd[i] > 0) R.cd[i] -= dt;
    if (R.gcd > 0) R.gcd -= dt; if (R.undyingT > 0) R.undyingT -= dt;
    if (R.shT > 0 && (R.shT -= dt) <= 0) R.sh = 0;
    for (const b of R.buffs) b.t -= dt; if (R.buffs.length) R.buffs = R.buffs.filter((b) => b.t > 0);
    R.mp = Math.min(stats.mp, R.mp + stats.mpr * dt);
    if (R.dead > 0) { R.dead -= dt; if (R.dead <= 0) { R.hp = stats.hp; goFloor(Math.max(1, st.floor - 1)); } return; }
    if (stats.regen) R.hp = Math.min(stats.hp, R.hp + (stats.hp * stats.regen / 100) * dt);
    if (R.walk > 0) {
      if (!R.duel) R.hp = Math.min(stats.hp, R.hp + stats.hp * 0.05 * dt);
      R.walk -= dt; if (R.walk <= 0) { R.atkT = 0.15; if (!R.duel) spawn(); } return;
    }
    const D = R.duel;
    autoSkills(); if (R.walk > 0 || R.dead > 0 || R.duel !== D) return;
    R.atkT -= dt * (1 + buff('as') / 100);
    if (R.atkT <= 0) { R.atkT += 1 / stats.as; strike(1); if (stats.k.double && Math.random() < 0.22 && R.walk <= 0 && R.duel === D) strike(1); if (R.walk > 0 || R.duel !== D) return; }
    /* poškození v čase a přisluhovači tikají po půl vteřině */
    R.tickT -= dt;
    if (R.tickT <= 0) {
      R.tickT += 0.5;
      for (const e of alive()) { if (!e.dots.length) continue; let s = 0; for (const q of e.dots) { s += q.d; q.t -= 0.5; } e.dots = e.dots.filter((q) => q.t > 0); lose(e, stats.atk * s * 0.5 * (1 + buff('atk') / 100), { src: 'dot' }); if (R.walk > 0 || R.duel !== D) return; }
      if (R.minion) { const l = alive(); if (l.length) lose(l[0], stats.atk * R.minion.m * 0.5 * (1 + buff('atk') / 100), { src: 'minion' }); if (R.minion && (R.minion.t -= 0.5) <= 0) R.minion = null; if (R.walk > 0 || R.duel !== D) return; }
    }
    for (const e of R.enemies) {
      if (e.hp <= 0) continue; e.life += dt;
      if (e.kind === 'chest') { if (e.life > 12) { e.hp = 0; SK.emit('fled', { e }); R.walk = 0.7; return; } continue; }
      if (e.stun > 0) { e.stun -= dt; continue; }
      e.t -= dt;
      if (e.t <= 0) {
        if (e.kind === 'duel') { e.t += 1 / e.as; const big = (e.n = (e.n || 0) + 1) % 5 === 0, cr = Math.random() * 100 < e.crit; const d = e.atk * SK.rnd(0.9, 1.1) * (cr ? e.critd / 100 : 1) * (big ? 2.2 : 1); if (hurt(e, d) || R.duel !== D) return; if (e.ls && e.hp > 0) e.hp = Math.min(e.max, e.hp + e.max * e.ls / 100); }
        else { e.t += e.kind === 'boss' ? 1.8 : 1.6; if (hurt(e, e.atk * SK.rnd(0.85, 1.15)) || R.walk > 0) return; }
      }
    }
    if (D) { D.t -= dt; if (D.t <= 0) S.duelEnd(R.hp / stats.hp >= D.e.hp / D.e.max); }
    else if (R.bossT > 0) { R.bossT -= dt; if (R.bossT <= 0) defeat('time'); }
  }
  let trainT = 0;
  S.update = function (dt) {
    dt = Math.min(dt, 0.25); trainT -= dt;
    while (dt > 1e-6) { const d = Math.min(dt, 0.05); step(d); dt -= d; }
    if (st.set.autoTrain && st.rebirths >= 2 && trainT <= 0) { trainT = 1; autoTrain(); }
  };

  /* ---------- souboj (soupeře připravuje arena.js) ---------- */
  S.duelStart = function (o, friendly) {
    if (R.duel || R.dead > 0) return false;
    const mine = stats.power, t1 = (o.hp / (1 - o.def / 100)) / mine, t2 = stats.hp / (o.atk * o.as * (1 + o.crit / 100 * (o.critd / 100 - 1))), s = 15 / Math.sqrt(t1 * t2);
    const e = { id: uid++, kind: 'duel', name: o.name, ch: o.ch, eq: o.eq, hp: o.hp * s, max: o.hp * s, atk: o.atk / s, as: o.as, crit: o.crit, critd: o.critd, def: o.def, dodge: o.dodge, ls: o.ls, t: 0.8, life: 0, stun: 0, dots: [], gold: 0, xp: 0 };
    R.duel = { o, e, friendly, t: 60 }; clearFx(); R.hp = stats.hp; R.mp = 60; R.cd = [2, 4, 6]; R.enemies = [e]; R.walk = 1.6; R.bossT = 0;
    SK.emit('duel', { o }); SK.emit('spawn', { list: R.enemies }); return true;
  };
  S.duelEnd = function (win) {
    const D = R.duel; if (!D) return; R.duel = null; clearFx(); R.hp = stats.hp; R.mp = 60; R.cd = [0, 0, 0];
    SK.emit('duelEnd', { win, D }); goFloor(st.floor, true); R.walk = 1.8;
  };

  /* ---------- kořist ---------- */
  function rollAffixes(it) {
    const keys = SK.AFFIX_KEYS.slice(); it.aff = [];
    for (let i = 0; i < SK.RAR[it.r].affix; i++) it.aff.push({ k: keys.splice(Math.floor(Math.random() * keys.length), 1)[0], q: Math.random() });
  }
  S.roll = function (o) {
    o = o || {}; const luck = stats.luck;
    let w = (o.w || SK.RAR.map((r) => r.w)).map((x, i) => (i < (o.min || 0) ? 0 : x * (i >= 2 ? luck : 1) * (i === 4 && st.rebirths >= 10 ? 2 : 1)));
    const slot = o.slot || SK.pick(SK.SLOTS);
    const it = { id: st.nextId++, slot, kind: slot === 'weapon' ? SK.pick(S.cls().weapons) : SK.irnd(0, 7), ep: SK.irnd(0, SK.EPITHET.length - 1), r: SK.weighted(w), il: Math.max(1, o.il || st.floor), plus: 0, pity: 0, rr: 0, lock: false, aff: [] };
    rollAffixes(it); return it;
  };
  S.itemName = (it) => SK.t(SK.SLOT[it.slot].kinds[it.kind]) + (it.r > 0 ? ' ' + SK.t(SK.EPITHET[it.ep]) : '');
  S.salvageValue = function (it) {
    const o = {}, m = SK.RAR[it.r].mat, k = (1 + Math.sqrt(it.il) / 8) * (st.rebirths >= 3 ? 1.5 : 1);
    for (const x in m) o[x] = x === 'rune' ? m[x] : Math.max(1, Math.round(m[x] * k)); return o;
  };
  function melt(it) { const v = S.salvageValue(it); for (const k in v) st[k] += v[k]; track('salvage', 1); return v; }
  S.gain = function (it, from) {
    st.stats.items++; track('loot', 1); mastery('loot', 1); let fate;
    if (st.set.autoEquip && st.rebirths >= 1 && S.compare(it) > 0.5) { const old = swap(it); fate = 'equip'; S.recalc(); if (old) stash(old); } else fate = stash(it);
    SK.emit('loot', { it, from, fate }); S.dirty = true; return fate;
  };
  function stash(it, keep) {
    if (!keep && it.r <= st.set.filter && !it.lock && st.eq[it.slot] && S.compare(it) <= 0) { melt(it); return 'melt'; }
    st.inv.push(it);
    if (st.inv.length > B.invBase) { // plný batoh: rozloží nejslabší kus
      let w = -1; st.inv.forEach((x, i) => { if (!x.lock && (w < 0 || x.r < st.inv[w].r || (x.r === st.inv[w].r && x.il < st.inv[w].il))) w = i; });
      if (w < 0) w = st.inv.length - 1; const out = st.inv.splice(w, 1)[0]; melt(out); return out === it ? 'melt' : 'bag';
    }
    return 'bag';
  }
  function swap(it) { // vrací sundaný kus; +X a jeho pity se přenáší
    const old = st.eq[it.slot];
    if (old && old.plus > it.plus) { [old.plus, it.plus] = [it.plus, old.plus]; [old.pity, it.pity] = [it.pity, old.pity]; }
    st.eq[it.slot] = it; return old;
  }
  const inBag = (id) => st.inv.findIndex((x) => x.id === id);
  S.find = (id) => SK.SLOTS.map((s) => st.eq[s]).find((x) => x && x.id === id) || st.inv[inBag(id)] || null;
  S.fits = (it) => it.slot !== 'weapon' || S.cls().weapons.includes(it.kind);
  S.equip = function (id) {
    const i = inBag(id); if (i < 0 || !S.fits(st.inv[i])) return false; const it = st.inv.splice(i, 1)[0], old = swap(it); if (old) st.inv.push(old);
    S.recalc(); SK.emit('equip', { it }); return true;
  };
  S.equipBest = function () {
    let n = 0;
    for (const sl of SK.SLOTS) { let best = null, bv = 0.01; for (const it of st.inv) if (it.slot === sl && S.fits(it)) { const c = S.compare(it); if (c > bv) { bv = c; best = it; } } if (best) { S.equip(best.id); n++; } }
    return n;
  };
  S.salvage = function (id) { const i = inBag(id); if (i < 0 || st.inv[i].lock) return null; const v = melt(st.inv.splice(i, 1)[0]); S.dirty = true; SK.emit('salvage', v); return v; };
  /* hromadný rozklad nechá zamčené kusy a ty, které by hráče posílily */
  S.meltable = (maxR) => st.inv.filter((x) => !x.lock && x.r <= maxR && S.compare(x) <= 0);
  S.salvageAll = function (maxR) {
    const l = new Set(S.meltable(maxR)), t = {}; if (!l.size) return { n: 0, t };
    st.inv = st.inv.filter((x) => !l.has(x)); l.forEach((x) => { const v = melt(x); for (const k in v) t[k] = (t[k] || 0) + v[k]; });
    S.dirty = true; SK.emit('salvage', t); return { n: l.size, t };
  };

  /* ---------- kovárna ---------- */
  const cm = () => 1 - 0.03 * st.soul.craft;
  const can = (S.can = (c) => { for (const k in c) if (st[k] < c[k]) return false; return true; });
  function pay(c) { if (!can(c)) return false; for (const k in c) st[k] -= c[k]; return true; }
  const BASECH = [100, 100, 95, 88, 80, 72, 64, 56, 49, 43, 38, 33, 29, 25, 22, 20];
  S.upInfo = function (it) {
    const p = it.plus, m = cm() * (1 + 0.15 * it.r) * (1 + Math.sqrt(it.il) / 10);
    const base = (p < BASECH.length ? BASECH[p] : 18) + 0.5 * Math.min(30, st.mastery.forge.l), bonus = it.pity * 5;
    const c = { gold: Math.ceil(S.goldAt(it.il) * 14 * SK.grow(1.2, p)), dust: Math.ceil((2 + 1.6 * p) * SK.grow(1.06, p) * m) };
    if (p >= 4) c.ore = Math.ceil((p - 2) * 1.2 * SK.grow(1.05, p - 4) * m);
    if (p >= 8) c.ess = Math.ceil((p - 6) * 0.7 * SK.grow(1.05, p - 8) * m);
    if (p >= 13) c.rune = 1 + Math.floor((p - 13) / 3);
    const drop = p >= 10, guard = drop && st.set.protect; if (guard) c.ess += Math.ceil(p / 3);
    return { cost: c, chance: Math.min(100, base + bonus), bonus, drop, guard };
  };
  S.upgrade = function (id) {
    const it = S.find(id); if (!it) return null; const u = S.upInfo(it); if (!pay(u.cost)) return null;
    st.stats.forged++; track('forge', 1); mastery('forge', 1);
    const ok = Math.random() * 100 < u.chance; if (ok) { it.plus++; it.pity = 0; } else { it.pity++; if (u.drop && !u.guard) it.plus--; }
    S.recalc(); SK.emit('forge', { ok, it }); return { ok, it, down: !ok && u.drop && !u.guard };
  };
  S.rerollCost = function (it) {
    const m = cm() * (1 + Math.sqrt(it.il) / 10) * Math.pow(1.06, Math.min(it.rr, 40)), c = { dust: Math.ceil(6 * m) };
    if (it.r >= 1) c.ore = Math.ceil(3 * it.r * m); if (it.r >= 2) c.ess = Math.ceil(1.5 * (it.r - 1) * m); if (it.r >= 4) c.rune = 1; return c;
  };
  S.reroll = function (id, idx) {
    const it = S.find(id); if (!it || !it.aff[idx] || !pay(S.rerollCost(it))) return null;
    const used = it.aff.filter((_, i) => i !== idx).map((a) => a.k);
    it.aff[idx] = { k: SK.pick(SK.AFFIX_KEYS.filter((k) => !used.includes(k))), q: Math.random() };
    it.rr++; track('forge', 1); mastery('forge', 1); S.recalc(); SK.emit('forge', { ok: true, it }); return it.aff[idx];
  };
  /* povýšení rarity: jediná jistá cesta k legendám a mýtům, draze */
  S.ascendCost = function (it) {
    const m = cm() * (1 + Math.sqrt(it.il) / 10), r = (x) => Math.ceil(x * m);
    return [{ dust: r(30), ore: r(5) }, { dust: r(70), ore: r(45), ess: r(5) }, { ore: r(140), ess: r(55), rune: 6 }, { ess: r(260), rune: 45 }][it.r] || null;
  };
  S.ascend = function (id) {
    const it = S.find(id), c = it && S.ascendCost(it); if (!c || !pay(c)) return null;
    it.r++; const free = SK.AFFIX_KEYS.filter((k) => !it.aff.some((a) => a.k === k)); it.aff.push({ k: SK.pick(free), q: Math.random() });
    st.stats.forged++; track('forge', 1); mastery('forge', 1); S.recalc(); SK.emit('forge', { ok: true, it, ascend: true }); return it;
  };
  S.CRAFT_PITY = 40;
  S.craftCost = () => { const m = cm() * (1 + Math.sqrt(st.maxFloor) / 8); return { dust: Math.ceil(18 * m), ore: Math.ceil(7 * m) }; };
  S.craft = function (slot) {
    if (!pay(S.craftCost())) return null; const sure = st.craftPity + 1 >= S.CRAFT_PITY;
    const it = S.roll({ slot, il: st.maxFloor, min: sure ? 3 : 0, w: [32, 59, 8.5, 0.5, 0.02] });
    st.craftPity = it.r >= 3 ? 0 : st.craftPity + 1; track('forge', 1); mastery('forge', 1); st.stats.items++;
    SK.emit('forge', { ok: true, it, craft: true }); stash(it, true); S.dirty = true; return it;
  };

  /* ---------- trénink ---------- */
  S.trainCost = function (k, n) { const q = B.trainCostGrow; return Math.ceil(SK.TRAIN[k].cost * Math.pow(q, st.train[k]) * (Math.pow(q, n) - 1) / (q - 1)); };
  S.trainN = function (k) { if (st.set.buy) return st.set.buy; const q = B.trainCostGrow, c = SK.TRAIN[k].cost * Math.pow(q, st.train[k]); return Math.max(1, Math.floor(Math.log(1 + st.gold * (q - 1) / c) / Math.log(q) + 1e-9)); };
  S.train = function (k, n) {
    n = n || S.trainN(k); if (!st.set.buy && n > 1 && st.gold < S.trainCost(k, n)) n--;
    if (!pay({ gold: S.trainCost(k, n) })) return false; st.train[k] += n; track('train', n); S.recalc(); SK.emit('train', { k, n }); return true;
  };
  function autoTrain() {
    let done = false;
    for (let i = 0; i < 25; i++) { let b = null, bc = Infinity; for (const k in SK.TRAIN) { const c = S.trainCost(k, 1); if (c < bc) { bc = c; b = k; } } if (bc > st.gold * 0.5) break; st.gold -= bc; st.train[b]++; track('train', 1); done = true; } // půlku zlata nechá na kovárnu
    if (done) S.recalc();
  }

  /* ---------- strom, mistrovství ---------- */
  S.own = () => own;
  S.treeOwn = () => new Set([...own, ...Object.keys(st.inf).map(Number)]);
  S.tpTotal = () => SK.save.points(st);
  S.tpUsed = () => own.size + Object.values(st.inf).reduce((a, b) => a + b, 0);
  S.tpFree = () => S.tpTotal() - S.tpUsed();
  S.start = () => TR.start[st.ch.cls];
  S.treePath = (id) => TR.path(S.treeOwn(), S.start(), id);
  function treeSave() { st.tree = [...own]; S.recalc(); SK.emit('learn'); }
  S.learn = function (id) { // koupí celou cestu k uzlu, u nekonečného uzlu další stupeň
    const n = TR.nodes[id]; if (!n || n.t === 'c') return 0; const p = S.treePath(id); if (!p) return 0;
    const list = p.length ? p : n.t === 'i' ? [id] : []; if (!list.length || list.length > S.tpFree()) return 0;
    for (const i of list) { if (TR.nodes[i].t === 'i') st.inf[i] = (st.inf[i] || 0) + 1; else own.add(i); }
    treeSave(); return list.length;
  };
  S.canForget = function (id) { const o = S.treeOwn(); if (!o.has(id)) return false; if ((st.inf[id] || 0) > 1) return true; o.delete(id); return TR.connected(o, S.start()); };
  S.forget = function (id) { if (!S.canForget(id)) return false; if (st.inf[id]) { if (--st.inf[id] <= 0) delete st.inf[id]; } else own.delete(id); treeSave(); return true; };
  S.respec = function () { own.clear(); st.inf = {}; treeSave(); };
  S.masteryNeed = (k) => Math.ceil(SK.MASTERY[k].base * SK.grow(1.2, st.mastery[k].l));
  function mastery(k, n) { const m = st.mastery[k]; m.x += n; let up = false; while (m.x >= S.masteryNeed(k)) { m.x -= S.masteryNeed(k); m.l++; up = true; } if (up) { S.recalc(); SK.emit('mastery', { k, l: m.l }); } }

  /* ---------- zakázky ---------- */
  function newContract() {
    let t; const busy = st.contracts.map((c) => c.t); do t = SK.pick(Object.keys(SK.CONTRACT)); while (busy.includes(t));
    return { t, n: SK.irnd(...SK.CONTRACT[t].n), c: 0, rw: SK.pick(['gold', 'gold', 'dust', 'dust', 'ore']) };
  }
  const track = (S.track = function (t, n) { for (const c of st.contracts) if (c.t === t && c.c < c.n) { c.c = Math.min(c.n, c.c + n); if (c.c >= c.n) { SK.emit('contract'); S.dirty = true; } } });
  S.contractReward = (c) => (c.rw === 'gold' ? Math.ceil(S.goldAt(st.maxFloor) * 45 * stats.gold) : Math.ceil((c.rw === 'dust' ? 5 : 2) * (1 + Math.sqrt(st.maxFloor) / 6)));
  S.claim = function (i) { const c = st.contracts[i]; if (!c || c.c < c.n) return null; const v = S.contractReward(c); st[c.rw] += v; st.contracts[i] = newContract(); S.dirty = true; SK.emit('claim', { rw: c.rw, v }); return { rw: c.rw, v }; };

  /* ---------- prestige ---------- */
  S.soulsFor = (f) => (f < B.prestigeFloor ? 0 : Math.floor(Math.pow(f / 10, 2) * 0.9));
  S.soulGain = () => S.soulsFor(st.maxFloor);
  S.soulCost = (k) => Math.ceil(SK.SOUL[k].cost * SK.grow(SK.SOUL[k].grow, st.soul[k]));
  S.buySoul = function (k) { if (st.soul[k] >= SK.SOUL[k].max || !pay({ souls: S.soulCost(k) })) return false; st.soul[k]++; S.recalc(); return true; };
  S.startFloor = () => Math.max(1, Math.min(1 + 5 * st.soul.path, Math.floor(st.bestFloor / 2)));
  S.rebirth = function () {
    const g = S.soulGain(); if (!g || R.duel) return 0;
    st.souls += g; st.soulsTotal += g; st.rebirths++; st.lvl = 1; st.xp = 0; st.streak = 0; st.runTime = 0; for (const k in st.train) st.train[k] = 0;
    const f = S.startFloor(); st.floor = f; st.maxFloor = f; st.prog = 0; st.set.push = true; st.gold = f > 1 ? S.goldAt(f) * 300 : 0;
    resetRun(); S.recalc(); R.hp = stats.hp; R.need = S.need(f); SK.emit('rebirth', { g }); SK.emit('floor', { zoneChanged: true }); return g;
  };

  /* ---------- offline ---------- */
  S.offlineCap = () => (B.offlineCapH + 2 * st.soul.sleep) * 3600;
  S.offline = function (sec) {
    if (!(sec > B.offlineMin)) return null;
    const t = Math.min(sec, S.offlineCap()); let f = st.floor; if (SK.floorInfo(f).type === 'boss' && f > 1) f--;
    const perAt = (x) => Math.max(S.hpAt(x) / stats.power, 1 / stats.as) + 0.6; while (f > 1 && perAt(f) > 6) f--; // bez dozoru loví tam, kde to zvládá
    const kills = Math.floor((t / perAt(f)) * 0.5); if (kills < 1) return null;
    const o = { sec, used: t, kills, gold: kills * S.goldAt(f) * stats.gold, mats: {}, items: [], n: Math.floor(kills * B.dropBase * stats.drop) };
    st.gold += o.gold; st.stats.kills += kills; o.lvls = S.addXp(kills * S.xpAt(f) * stats.xp, true);
    const all = []; for (let i = 0; i < Math.min(o.n, 400); i++) all.push(S.roll({ il: f }));
    all.sort((a, b) => b.r - a.r); o.items = all.slice(0, 10); // nejlepší do batohu, zbytek na suroviny
    all.slice(10).forEach((it) => { const v = S.salvageValue(it); for (const k in v) { o.mats[k] = (o.mats[k] || 0) + v[k]; st[k] += v[k]; } });
    st.stats.items += o.n; o.items.forEach((it) => stash(it)); S.recalc(); R.hp = stats.hp; return o;
  };
})(typeof window !== 'undefined' ? window : globalThis);
