/* Looper – stav hry, ukládání do tří pozic, migrace, export/import. */
(function (G) {
  'use strict';
  const SK = G.SK;
  const Save = (SK.save = { slot: 1 });
  const OLD = 'stinokov.save', KEY = SK.SAVE_KEY; // OLD = hra se dřív jmenovala Stínokov
  const key = (n) => KEY + '.s' + (n || Save.slot);
  const LAST = KEY + '.last';

  Save.cleanName = (s) => String(s || '').replace(/[^\p{L}\p{N} _.'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  const int = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? SK.clamp(Math.floor(v), lo, hi) : d);
  Save.cleanChar = (c) => {
    c = c && typeof c === 'object' ? c : {};
    return { name: Save.cleanName(c.name) || 'Hero', cls: SK.CLS.includes(c.cls) ? c.cls : 'warrior', skin: int(c.skin, 0, SK.LOOK.skin.length - 1, 0), hair: int(c.hair, 0, SK.LOOK.hair.length - 1, 0), hc: int(c.hc, 0, SK.LOOK.hc.length - 1, 0) };
  };

  Save.fresh = function (ch) {
    const zero = (o) => Object.keys(o).reduce((a, k) => ((a[k] = 0), a), {});
    const mastery = {}; for (const k in SK.MASTERY) mastery[k] = { l: 0, x: 0 };
    const eq = {}; SK.SLOTS.forEach((s) => (eq[s] = null));
    ch = Save.cleanChar(ch);
    eq.weapon = { id: 1, slot: 'weapon', kind: SK.CLASSES[ch.cls].weapons[0], ep: 0, r: 0, il: 1, plus: 0, pity: 0, rr: 0, lock: false, aff: [{ k: 'atk', q: 0.2 }] };
    return {
      v: SK.SCHEMA, created: Date.now(), last: Date.now(), ch,
      lvl: 1, maxLvl: 1, xp: 0, gold: 0, dust: 0, ore: 0, ess: 0, rune: 0,
      souls: 0, soulsTotal: 0, rebirths: 0,
      floor: 1, maxFloor: 1, bestFloor: 1, prog: 0, streak: 0, runTime: 0,
      train: zero(SK.TRAIN), tree: [], inf: {}, treeV: SK.tree.V, mastery, soul: zero(SK.SOUL),
      eq, inv: [], nextId: 2, craftPity: 0, contracts: [],
      arena: { rating: 1000, best: 1000, w: 0, l: 0, tix: SK.BAL.arenaTix, tixT: 0, season: 0, seed: 1 },
      stats: { kills: 0, items: 0, bosses: 0, deaths: 0, time: 0, best: 0, forged: 0 },
      set: { push: true, sfx: true, vol: 0.6, shake: true, fx: true, filter: -1, autoEquip: false, autoTrain: false, s0: true, s1: true, s2: true, protect: false, buy: 1 }
    };
  };

  /* Migrace: klíč = verze, ZE které se převádí. Při změně formátu zvyš SK.SCHEMA a přidej další krok. */
  const MIGRATIONS = {
    0: (d) => { d.v = 1; return d; },
    /* Verze 2 má jiné vyvážení, třídy i strom: nová postava si nese duše a suroviny na start. */
    1: (d) => {
      const n = Save.fresh({ name: 'Veteran', cls: 'warrior' }), num = (v, m) => int(v, 0, m, 0);
      n.v = 2; n.souls = n.soulsTotal = Math.min(40, num(d.soulsTotal, 1e6)) + Math.min(10, Math.floor(num(d.bestFloor, 5000) / 5));
      n.dust = Math.min(80, num(d.dust, 1e6)); n.ore = Math.min(25, num(d.ore, 1e6));
      n.needChar = true; return n;
    }
  };
  function migrate(d) {
    let v = Number.isInteger(d.v) ? d.v : 0;
    if (v > SK.SCHEMA) throw new Error(SK.t('Uložená hra je z novější verze.|This save is from a newer version.'));
    while (v < SK.SCHEMA) { d = MIGRATIONS[v](d); v++; }
    return d;
  }

  /* Bere jen známé klíče se správným typem, zbytek doplní z výchozího stavu. */
  function merge(def, src) {
    if (!src || typeof src !== 'object') return def;
    for (const k in def) {
      const a = def[k], b = src[k];
      if (b === undefined || b === null) continue;
      if (typeof a === 'number') { if (typeof b === 'number' && isFinite(b)) def[k] = b; }
      else if (typeof a === 'boolean') { if (typeof b === 'boolean') def[k] = b; }
      else if (a && typeof a === 'object' && !Array.isArray(a)) merge(a, b);
    }
    return def;
  }
  Save.cleanItem = function (it) {
    if (!it || typeof it !== 'object' || !SK.SLOTS.includes(it.slot)) return null;
    const aff = (Array.isArray(it.aff) ? it.aff : []).filter((a) => a && SK.AFFIX_KEYS.includes(a.k)).slice(0, 5).map((a) => ({ k: a.k, q: typeof a.q === 'number' && isFinite(a.q) ? SK.clamp(a.q, 0, 1) : 0.5 }));
    return {
      id: int(it.id, 1, 1e15, 1), slot: it.slot, kind: int(it.kind, 0, SK.SLOT[it.slot].kinds.length - 1, 0), ep: int(it.ep, 0, SK.EPITHET.length - 1, 0),
      r: int(it.r, 0, 4, 0), il: int(it.il, 1, 1e9, 1), plus: int(it.plus, 0, 1e4, 0), pity: int(it.pity, 0, 99, 0), rr: int(it.rr, 0, 1e4, 0), lock: it.lock === true, aff
    };
  };
  Save.sanitize = function (raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(SK.t('Neplatná data.|Invalid data.'));
    const d = migrate(raw), s = merge(Save.fresh(d.ch), d);
    s.v = SK.SCHEMA; s.ch = Save.cleanChar(d.ch); if (d.needChar === true) s.needChar = true;
    const eq = d.eq && typeof d.eq === 'object' ? d.eq : {};
    for (const sl of SK.SLOTS) { const it = Save.cleanItem(eq[sl]); s.eq[sl] = it && it.slot === sl ? it : null; }
    s.inv = (Array.isArray(d.inv) ? d.inv : []).slice(0, 200).map(Save.cleanItem).filter(Boolean);
    let id = 1; for (const sl of SK.SLOTS) if (s.eq[sl]) s.eq[sl].id = id++;
    s.inv.forEach((i) => (i.id = id++)); s.nextId = id;
    s.contracts = (Array.isArray(d.contracts) ? d.contracts : []).filter((c) => c && Object.prototype.hasOwnProperty.call(SK.CONTRACT, c.t))
      .slice(0, 3).map((c) => ({ t: c.t, n: int(c.n, 1, 1e4, 10), c: int(c.c, 0, 1e4, 0), rw: ['gold', 'dust', 'ore'].includes(c.rw) ? c.rw : 'gold' }));
    ['xp', 'gold', 'dust', 'ore', 'ess', 'rune', 'souls', 'soulsTotal', 'streak', 'prog', 'craftPity', 'rebirths', 'runTime'].forEach((k) => (s[k] = Math.max(0, s[k])));
    s.rebirths = Math.floor(s.rebirths);
    s.lvl = int(s.lvl, 1, 1e9, 1); s.maxLvl = Math.max(s.lvl, int(s.maxLvl, 1, 1e9, 1));
    s.maxFloor = int(s.maxFloor, 1, 1e9, 1); s.floor = int(s.floor, 1, s.maxFloor, 1); s.bestFloor = Math.max(s.maxFloor, int(s.bestFloor, 1, 1e9, 1));
    for (const o of [s.train, s.soul]) for (const k in o) o[k] = int(o[k], 0, 1e6, 0);
    for (const k in SK.SOUL) s.soul[k] = Math.min(s.soul[k], SK.SOUL[k].max);
    for (const k in s.mastery) { s.mastery[k].l = int(s.mastery[k].l, 0, 1e4, 0); s.mastery[k].x = Math.max(0, s.mastery[k].x); }
    /* strom: jen platné a propojené uzly, za které hráč opravdu má body */
    const T = SK.tree, N = T.nodes, start = T.start[s.ch.cls];
    let own = new Set(d.treeV === T.V && Array.isArray(d.tree) ? d.tree.filter((i) => Number.isInteger(i) && N[i] && N[i].t !== 'c' && N[i].t !== 'i') : []);
    s.inf = {}; s.treeV = T.V;
    if (d.treeV === T.V && d.inf && typeof d.inf === 'object') N.forEach((n) => { if (n.t === 'i' && Object.prototype.hasOwnProperty.call(d.inf, n.id)) { const v = int(d.inf[n.id], 0, 1e9, 0); if (v) s.inf[n.id] = v; } });
    const used = own.size + Object.values(s.inf).reduce((a, b) => a + b, 0), all = new Set([...own, ...Object.keys(s.inf).map(Number)]);
    if (used > Save.points(s) || !T.connected(all, start)) { own = new Set(); s.inf = {}; }
    s.tree = [...own];
    const a = s.arena; a.rating = int(a.rating, 0, 1e7, 1000); a.best = Math.max(a.rating, int(a.best, 0, 1e7, 1000)); a.tix = int(a.tix, 0, SK.BAL.arenaTix, 0); a.seed = int(a.seed, 1, 1e9, 1);
    s.set.vol = SK.clamp(s.set.vol, 0, 1); s.set.filter = int(s.set.filter, -1, 2, -1);
    if (![1, 10, 0].includes(s.set.buy)) s.set.buy = 1;
    return s;
  };
  Save.points = (s) => s.maxLvl - 1 + Math.floor((s.bestFloor - 1) / 10) + 2 * s.rebirths;

  const store = () => { try { return G.localStorage || null; } catch (e) { return null; } };
  const get = (k) => { try { return store().getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { store().setItem(k, v); return true; } catch (e) { return false; } };
  const del = (k) => { try { store().removeItem(k); } catch (e) { /* nic */ } };
  Save.ok = !!store();
  Save.frozen = false; // po importu/smazání nesmí starý stav přepsat nový
  Save.write = function (st) {
    if (Save.frozen) return false;
    st.last = Date.now();
    Save.ok = put(key(), JSON.stringify(st)); if (Save.ok) put(LAST, String(Save.slot));
    return Save.ok;
  };
  Save.lastSlot = () => SK.clamp(parseInt(get(LAST), 10) || 1, 1, 3);
  Save.load = function (n) {
    if (n === 1 && !get(key(1)) && get(OLD)) { if (put(key(1), get(OLD))) { put(OLD + '.v1', get(OLD)); del(OLD); del(OLD + '.bak'); } }
    const main = get(key(n)), bak = get(key(n) + '.bak');
    if (main) {
      try { const s = Save.sanitize(JSON.parse(main)); put(key(n) + '.bak', main); return { state: s, status: 'ok' }; } catch (e) { put(key(n) + '.corrupt', main); }
    }
    if (bak) { try { return { state: Save.sanitize(JSON.parse(bak)), status: 'backup' }; } catch (e) { /* nic */ } }
    return { state: null, status: main ? 'corrupt' : 'empty' };
  };
  Save.wipe = function (n) { [key(n), key(n) + '.bak', key(n) + '.corrupt'].forEach(del); };
  Save.pack = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
  Save.unpack = (t) => JSON.parse(decodeURIComponent(escape(atob(t))));
  Save.export = (st) => 'SK1.' + Save.pack(st);
  Save.import = function (txt) {
    txt = String(txt).replace(/\s+/g, '');
    if (!txt.startsWith('SK1.')) throw new Error(SK.t('Tohle není záloha hry Looper.|This is not a Looper backup.'));
    let d; try { d = Save.unpack(txt.slice(4)); } catch (e) { throw new Error(SK.t('Záloha je poškozená nebo neúplná.|The backup is damaged or incomplete.')); }
    return Save.sanitize(d);
  };
  Save.replace = function (st) { Save.frozen = false; const ok = Save.write(st); Save.frozen = ok; return ok; };
})(typeof window !== 'undefined' ? window : globalThis);
