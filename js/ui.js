/* Looper – HUD, panely, okna a ovládání. */
(function (G) {
  'use strict';
  const SK = G.SK, X = SK.gfx, S = SK.sys, A = SK.audio, V = SK.view, TU = SK.treeui, B = SK.BAL, f = SK.fmt, t = SK.t;
  const U = (SK.ui = {}), $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  let st, tab = 'fight', sub = { fight: 'tr', spell: 'set', world: 'rift', forge: 'up', soul: 're' }, pg = {}, altar = 'might', zp = 0, fid = 0, down = false, dirty = true, lastR = 0, holdT = 0, held = false, tm = 0;
  const panel = $('panel'), modal = $('modal'), app = $('app');
  const txt = (el, v) => { if (el._t !== v) { el._t = v; el.textContent = v; } };
  const fill = (el, v) => { v = SK.clamp(v, 0, 1).toFixed(3); if (el._w !== v) { el._w = v; el.style.transform = `scaleX(${v})`; } };
  const cls = (el, c, on) => { if (el['_' + c] !== on) { el['_' + c] = on; el.classList.toggle(c, on); } };
  const IC = { gold: 'gold', dust: 'dust', ore: 'ore', ess: 'ess', rune: 'rune', souls: 'soul', page: 'page', key: 'key' }, NAME = () => ({ gold: t('zlato|gold'), dust: t('prach|dust'), ore: t('ruda|ore'), ess: t('esence|essence'), rune: t('runy|runes'), souls: t('duše|souls'), page: t('stránky|pages'), key: t('klíče|keys'), gem: t('drahokamy|gems'), track: t('stopy|tracks') });
  const cost = (c) => `<span class="cost">${Object.keys(c).filter((k) => c[k]).map((k) => `<span>${X.icon(IC[k])}${f(c[k])}</span>`).join('')}</span>`;
  const afford = (c) => `data-c='${JSON.stringify(c)}'`, stat = (k) => t(SK.STAT[k]), rarN = (r) => t(SK.RAR[r].name);
  const affTxt = (it, a) => { const v = S.affVal(it, a); return `+${v >= 100 ? f(v) : v.toFixed(1)} % ${stat(a.k).toLowerCase()}`; };
  const mainTxt = (it) => `${f(S.itemMain(it))} ${SK.SLOT[it.slot].main === 'atk' ? t('útok|attack') : t('zdraví|health')}`;
  function cell(it, o) {
    o = o || {}; const c = o.cmp ? S.compare(it) : 0;
    return `<button class="it ${o.sel ? 'sel' : ''}" style="--c:${SK.RAR[it.r].col}" data-act="${o.act || 'item'}" data-v="${it.id}" aria-label="${S.itemName(it)}, ${rarN(it.r)}">${X.item(it)}${it.plus ? `<span class="pl">+${it.plus}</span>` : ''}${c > 0.5 && S.fits(it) ? '<span class="up">▲</span>' : ''}${it.lock ? `<span class="lk">${X.svg('lock')}</span>` : ''}</button>`;
  }
  const empty = (s) => `<button class="it empty" data-act="emptySlot" data-v="${s}">${t(SK.SLOT[s].name)}</button>`;
  const tog = (k, n) => `<button class="btn ${st.set[k] ? 'on' : ''}" data-act="tog" data-v="${k}">${n}: ${st.set[k] ? t('zap.|on') : t('vyp.|off')}</button>`;
  const segs = (k, l) => `<div class="seg full">${l.map((a) => `<button data-act="sub" data-v="${a[0]}" class="${sub[k] === a[0] ? 'on' : ''}">${t(a[1])}</button>`).join('')}</div>`;
  const mats = () => `<div class="mats">${['gold', 'dust', 'ore', 'ess', 'rune'].map((k) => `<span>${X.icon(IC[k])} <span data-l="cur:${k}"></span></span>`).join('')}</div>`;

  /* ---------- panely: každý se vejde na obrazovku, delší seznamy mají stránky ---------- */
  function pager(k, total, per) { const n = Math.max(1, Math.ceil(total / per)); pg[k] = Math.min(pg[k] || 0, n - 1); return n < 2 ? '' : `<div class="pgr"><button data-act="pg" data-v="${k}:-1" class="${pg[k] ? '' : 'cant'}" aria-label="◀">◀</button><span>${pg[k] + 1} / ${n}</span><button data-act="pg" data-v="${k}:1" class="${pg[k] < n - 1 ? '' : 'cant'}" aria-label="▶">▶</button></div>`; }
  const cut = (k, l, per) => l.slice((pg[k] || 0) * per, ((pg[k] || 0) + 1) * per);
  const P = {
    fight() {
      const lab = { 1: '1×', 10: '10×', 0: 'Max' }, m = sub.fight, done = st.contracts.filter((c) => c.c >= c.n).length, ad = Object.keys(SK.ACH).filter(S.achDone).length, c1 = (n) => (n ? '<i class="nd"></i>' : '');
      return `<div class="row sp"><div class="seg">${[['tr', t('Trénink|Training')], ['co', t('Zakázky|Contracts') + c1(done)], ['ac', t('Úspěchy|Feats') + c1(ad)]].map((a) => `<button data-act="sub" data-v="${a[0]}" class="${m === a[0] ? 'on' : ''}">${a[1]}</button>`).join('')}</div>${m === 'tr' ? `<div class="seg">${st.rebirths >= 2 ? `<button data-act="tog" data-v="autoTrain" class="${st.set.autoTrain ? 'on' : ''}">Auto</button>` : ''}<button data-act="buy" class="on">${lab[st.set.buy]}</button></div>` : m === 'ac' ? pager('ach', Object.keys(SK.ACH).length, 6) : ''}</div>
      ${m === 'tr' ? `<div class="train">${Object.keys(SK.TRAIN).map((k) => `<button data-hold="train" data-v="${k}" data-af="1"><b>${t(SK.TRAIN[k].name)}</b><span class="good" data-l="te:${k}"></span><span class="c"><span data-l="tc:${k}"></span></span></button>`).join('')}</div>` : m === 'ac' ? K.ach()
        : `<div class="fillv">${st.contracts.map((c, i) => `<button class="quest ${c.c >= c.n ? 'done' : ''}" data-act="claim" data-v="${i}"><span class="t">${SK.CONTRACT[c.t].text(c.n)} <span class="dim" data-l="qc:${i}"></span><span class="m"><i data-w="${i}"></i></span></span><span class="rw">${X.icon(IC[c.rw])} ${f(S.contractReward(c))}</span></button>`).join('')}</div>`}`;
    },
    bag() { // nasazená výbava i batoh na jedné záložce
      const sl = (k) => (st.eq[k] ? cell(st.eq[k]) : empty(k)), inv = st.inv.slice().sort((a, b) => b.r - a.r || b.il - a.il), per = invPer(), p = pager('inv', inv.length, per);
      return `<div class="wear">${['weapon', 'helm'].map(sl).join('')}<canvas data-pv="me"></canvas>${['gloves', 'boots', 'armor', 'cape', 'ring', 'amulet'].map(sl).join('')}</div>
      <div class="row sp"><button class="pwb" data-act="stats"><span class="dim small">${t('Poškození / s|Damage / s')} ▸</span><span class="power">${f(S.stats.power)}</span></button><div class="row"><button class="btn" data-act="meltopen">${t('Rozklad|Salvage')}</button><button class="btn pri" data-act="best">${t('Nasadit nejlepší|Equip best')}</button></div></div>
      <div class="row sp hd"><b>${t('Batoh|Backpack')} <span class="dim">${st.inv.length} / ${B.invBase}</span></b>${p}</div>
      ${inv.length ? `<div class="grid">${cut('inv', inv, per).map((i) => cell(i, { cmp: true })).join('')}</div>` : `<p class="dim fillc small">${t('Batoh je prázdný. Kořist padá jen občas, nejlepší nosí elita a bossové.|Your backpack is empty. Loot drops only now and then, elites and bosses carry the best.')}</p>`}`;
    },
    forge() {
      const seg0 = segs('forge', [['up', 'Vylepšit|Upgrade'], ['re', 'Přerazit|Reroll'], ['as', 'Povýšit|Ascend'], ['cr', 'Vyrobit|Craft'], ['gem', 'Kameny|Gems']]); if (sub.forge === 'gem') return seg0 + K.gems(); const seg = seg0 + mats();
      if (sub.forge === 'cr') {
        const c = S.craftCost();
        return seg + `<div class="fillv"><div class="row sp"><b>${t('Úroveň výroby|Item level')} ${st.maxFloor}</b>${cost(c)}</div><div class="four">${SK.SLOTS.map((k) => `<button class="btn tile" data-act="craft" data-v="${k}" ${afford(c)}><span class="p">${X.item({ slot: k, kind: k === 'weapon' ? S.cls().weapons[0] : 0, r: 1 })}</span>${t(SK.SLOT[k].name)}</button>`).join('')}</div><div class="meter"><i style="width:${(st.craftPity / S.CRAFT_PITY) * 100}%"></i><span>${t('Jistá legenda|Sure legendary')} ${st.craftPity} / ${S.CRAFT_PITY}</span></div></div>`;
      }
      let it = S.find(fid); if (!it) { it = st.eq.weapon; fid = it ? it.id : 0; }
      const pick = `<div class="slots">${SK.SLOTS.map((k) => (st.eq[k] ? cell(st.eq[k], { act: 'fpick', sel: st.eq[k] === it }) : `<button class="it empty" data-act="emptySlot" data-v="${k}">–</button>`)).join('')}</div>`; if (!it) return seg + pick;
      const col = SK.RAR[it.r].col, bag = !SK.SLOTS.some((k) => st.eq[k] === it), head = `<h3 class="one" style="color:${col}">${S.itemName(it)}${bag ? ` <span class="dim small">(${t('batoh|backpack')})</span>` : ''}</h3>`;
      if (sub.forge === 're') { const c = S.rerollCost(it); return seg + pick + `<div class="row sp small"><span class="dim">${t('Cena přeražení|Reroll cost')}</span>${cost(c)}</div><div id="anv" class="fillv afs">${it.aff.map((a, i) => `<div class="aff"><div class="t"><span class="row sp"><b>${affTxt(it, a)}</b><span class="dim small">${Math.round(a.q * 100)} %</span></span><span class="q"><i style="width:${(a.q * 100).toFixed(0)}%"></i></span></div><button class="btn" data-act="reroll" data-v="${i}" ${afford(c)}>${t('Přerazit|Reroll')}</button></div>`).join('')}</div>`; }
      if (sub.forge === 'as') {
        const c = S.ascendCost(it), nx = Object.assign({}, it, { r: Math.min(4, it.r + 1) }); if (!c) return seg + pick + `<div class="fillc">${head}<p>${t('Mýtický kus už výš povýšit nejde.|A mythic item cannot ascend any further.')}</p></div>`;
        return seg + pick + `<div class="fillv"><div class="anvil" id="anv">${cell(it)}<b style="font-size:24px">→</b>${cell(nx, { act: 'none' })}<div style="flex:1"><b style="color:${SK.RAR[nx.r].col}">${rarN(nx.r)}</b><div class="good small">${mainTxt(it)} → ${f(S.itemMain(nx))}</div><div class="small">${t('+1 náhodná vlastnost|+1 random affix')}</div></div></div><button class="btn pri wide" data-act="ascend" ${afford(c)}>${t('Povýšit raritu, vždy se povede|Ascend rarity, never fails')}<br>${cost(c)}</button></div>`;
      }
      const u = S.upInfo(it), nx = Object.assign({}, it, { plus: it.plus + 1 }), base = u.chance - Math.min(u.bonus, u.chance), note = u.drop ? (u.guard ? t('Ochrana: stupeň neklesne|Protected: no level loss') : t('Neúspěch: −1 stupeň|Failure: −1 level')) : t('Neúspěch spálí suroviny|Failure burns materials');
      return seg + pick + `<div class="fillv"><div class="anvil" id="anv">${cell(it)}<div style="flex:1">${head}<b class="power">+${it.plus} → +${it.plus + 1}</b><div class="good small">${mainTxt(it)} → ${f(S.itemMain(nx))}</div></div></div>
      <div><div class="meter"><i style="width:${base}%"></i>${u.bonus ? `<i style="left:${base}%;width:${u.chance - base}%"></i>` : ''}<span>${t('Šance|Chance')} ${Math.round(u.chance)} %${u.bonus && u.chance > base ? ` (${t('smůla|bad luck')} +${Math.round(u.chance - base)} %)` : ''}</span></div><p class="dim small" style="text-align:center">${u.chance >= 100 ? t('Teď se to povede vždy|This one never fails') : note}</p></div>
      <div class="row">${u.drop ? tog('protect', t('Ochrana|Protect')) : ''}<button class="btn pri" style="flex:1" data-hold="upgrade" data-v="${it.id}" ${afford(u.cost)}>${t('Vylepšit|Upgrade')}<br>${cost(u.cost)}</button></div></div>`;
    },
    tree: () => '',
    soul() {
      const seg = segs('soul', [['re', 'Zrození|Rebirth'], ['altar', 'Oltář|Altar'], ['mast', 'Mistrovství|Mastery'], ['mile', 'Milníky|Goals']]);
      if (sub.soul === 'mast') return seg + `<div class="fillv">${Object.keys(SK.MASTERY).map((k) => { const m = SK.MASTERY[k]; return `<div class="mas"><div class="row sp"><b>${t(m.name)} <span style="color:#ffe08a">${st.mastery[k].l}</span></b><span class="good small">${m.desc(st.mastery[k].l)}</span></div><div class="meter"><i data-mw="${k}"></i><span><span data-l="mx:${k}"></span> · ${t(m.how)}</span></div></div>`; }).join('')}</div>`;
      if (sub.soul === 'mile') return seg + `<div class="fillv"><p class="small">${t('Počet znovuzrození|Rebirths')}: <b>${st.rebirths}</b></p>${SK.MILES.map((m) => `<div class="row" style="${st.rebirths >= m.r ? '' : 'opacity:.65'}"><b style="width:34px;flex:none">${m.r}×</b><span style="flex:1">${t(m.text)}</span>${st.rebirths >= m.r ? `<b class="good small">${t('Máš|Active')}</b>` : ''}</div>`).join('')}</div>`;
      if (sub.soul === 'altar') {
        const k = altar, d = SK.SOUL[k], l = st.soul[k], mx = l >= d.max, c = { souls: S.soulCost(k) };
        return seg + `<div class="fillv"><div class="four alt">${Object.keys(SK.SOUL).map((q) => `<button class="btn tile ${q === k ? 'sel' : ''}" data-act="altar" data-v="${q}">${t(SK.SOUL[q].name)}<b>${st.soul[q]}${SK.SOUL[q].max < Infinity ? ' / ' + SK.SOUL[q].max : ''}</b></button>`).join('')}<div class="tile2">${X.icon('soul')}<b>${f(st.souls)}</b></div></div>
        <div class="anvil"><div style="flex:1"><h3 style="color:var(--soul)">${t(d.name)}</h3><div class="small">${l ? `<span class="dim">${t('Teď|Now')}: ${d.desc(l)}</span><br>` : ''}${mx ? t('Maximum|Max') : t('Další|Next') + ': ' + d.desc(l + 1)}</div></div>${mx ? '' : `<button class="btn soul" data-act="soul" data-v="${k}" ${afford(c)}>${t('Koupit|Buy')}<br>${cost(c)}</button>`}</div></div>`;
      }
      const g = S.soulGain(), F = B.prestigeFloor; let nf = Math.max(F, st.maxFloor + 1); while (S.soulsFor(nf) <= g) nf++;
      return seg + `<div class="fillv"><div class="soulbox"><div>${g ? t('Znovuzrození ti teď dá|Rebirth now gives you') : t(`Znovuzrození se otevře na patře ${F}|Rebirth unlocks on floor ${F}`)}</div><div class="n">${X.icon('soul')} ${g}</div><div class="small">${t(`Patro ${nf} přidá +${S.soulsFor(nf) - g}|Floor ${nf} adds +${S.soulsFor(nf) - g}`)}</div><button class="btn soul wide ${g ? '' : 'cant'}" style="margin-top:8px" data-act="rebirth">${t('Znovuzrodit se|Be reborn')}</button></div>
      <p class="small">${t('Duše navždy: +2 % útoku a +1 % zdraví. Znovuzrození: +2 body do stromu.|Each soul, forever: +2% attack and +1% health. Each rebirth: +2 tree points.')}<br>${t('Teď|Now')}: <b style="color:var(--soul)">+${f(st.soulsTotal * 2)} % / +${f(st.soulsTotal)} %</b></p></div>`;
    }
  };
  /* kolik řad se vejde podle skutečné výšky panelu */
  const cellW = () => (panel.clientWidth - 22 - 30) / 6, wearW = () => SK.clamp(app.clientWidth * 0.13, 44, 58);
  function invPer() { return 6 * Math.max(1, Math.floor((panel.clientHeight - 16 - (2 * wearW() + 5) - 50 - 38 - 21 + 6) / (cellW() + 6))); }
  function meltSheet() {
    const n = [0, 1, 2].map((r) => S.meltable(r).length);
    sheet(`<h2>${t('Rozklad|Salvage')}</h2><p class="small gap">${t('Rozlož, co nepotřebuješ. Zamčené kusy a ty, které by tě posílily (▲), zůstanou.|Break down what you do not need. Locked items and upgrades (▲) are kept.')}</p><div class="chips gap">${['Běžné|Common', '+ Vzácné|+ Rare', '+ Epické|+ Epic'].map((x, i) => `<button class="btn ${n[i] ? '' : 'cant'}" data-act="melt" data-v="${i}">${t(x)}<br>${n[i]} ${t('ks|pcs')}</button>`).join('')}</div>
    <div class="row sp gap"><span>${t('Rozkládat samo|Auto-salvage')}</span><div class="seg">${['Nic|None', 'Běžné|Com.', 'Vzácné|Rare', 'Epické|Epic'].map((x, i) => `<button data-act="filter" data-v="${i - 1}" class="${st.set.filter === i - 1 ? 'on' : ''}" style="padding:0 6px">${t(x)}</button>`).join('')}</div></div>${st.rebirths >= 1 ? `<div class="gap">${tog('autoEquip', t('Nasazovat lepší samo|Auto-equip better')).replace('class="btn', 'class="btn wide')}</div>` : ''}`);
  }

  /* živé texty bez překreslení panelu (aby se neztrácely doteky) */
  const L = {
    te: (k) => S.trainEff(k), tc: (k) => (S.trainLeft(k) < 1 ? 'Max' : (S.trainN(k) > 1 ? S.trainN(k) + '× ' : '') + f(S.trainCost(k, S.trainN(k)))), cur: (k) => f(st[k]),
    qc: (i) => { const c = st.contracts[i]; return c ? (c.c >= c.n ? t('hotovo, vyzvedni|done, collect') : c.c + ' / ' + c.n) : ''; }, mx: (k) => f(st.mastery[k].x) + ' / ' + f(S.masteryNeed(k))
  };
  function live() {
    panel.querySelectorAll('[data-l]').forEach((e) => { const [k, a] = e.dataset.l.split(':'); txt(e, L[k](a)); });
    panel.querySelectorAll('[data-c]').forEach((e) => { if (!e._c) e._c = JSON.parse(e.dataset.c); cls(e, 'cant', !S.can(e._c)); });
    panel.querySelectorAll('[data-af]').forEach((e) => { const k = e.dataset.v; cls(e, 'cant', S.trainLeft(k) < 1 || st.gold < S.trainCost(k, S.trainN(k))); });
    panel.querySelectorAll('[data-w]').forEach((e) => { const c = st.contracts[e.dataset.w]; if (c) fill(e, c.c / c.n); });
    panel.querySelectorAll('[data-mw]').forEach((e) => { const k = e.dataset.mw; e.style.width = (st.mastery[k].x / S.masteryNeed(k)) * 100 + '%'; }); K.live(panel);
  }
  function previews() { if (tab !== 'bag') return; const c = panel.querySelector('[data-pv]'); if (c) V.preview(c, st.ch, st.eq, tm, 1); }
  function render() {
    dirty = false; S.dirty = false; lastR = performance.now(); if (tab === 'tree') return treeBar();
    const y = panel.scrollTop; panel.innerHTML = P[tab](); panel.scrollTop = y; live(); previews();
  }
  U.setTab = function (n) {
    const same = tab === n; tab = n; app.dataset.tab = n; document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === n)); render(); if (!same) panel.scrollTop = 0;
    if (n === 'tree') { TU.refresh(); if (!U._tc) { U._tc = true; TU.center(S.start(), 0.62); } }
  };

  /* ---------- strom ---------- */
  function treeBar() {
    TU.refresh(); const keep = document.querySelector('#treeTop .scx'), sx = keep ? keep.scrollLeft : 0;
    $('treeTop').innerHTML = `<div class="row sp"><h2 style="text-shadow:0 1px 4px #000">${t('Volné body|Free points')}: ${S.tpFree()} <span class="dim small">/ ${S.tpTotal()}</span></h2><button class="btn" data-act="respec">${t('Vrátit vše|Reset all')}</button></div><div class="scx">${Object.keys(SK.STAT).map((k) => `<button data-act="tstat" data-v="${k}" class="${TU.stat === k ? 'on' : ''}">${stat(k)}</button>`).join('')}</div>`; document.querySelector('#treeTop .scx').scrollLeft = sx; treeInfo();
  }
  const nodeStats = (n, m) => Object.keys(n.s).map((k) => `+${+(n.s[k] * (m || 1)).toFixed(2)} % ${stat(k).toLowerCase()}`).join('<br>');
  function treeInfo() {
    const e = $('treeInfo'), id = TU.sel; if (id === null) { e.innerHTML = `<div class="t small">${t('Klepni na uzel a uvidíš nejkratší cestu k němu. Bod dostaneš za každou úroveň, za prvního bosse zóny i za znovuzrození.|Tap a node to see the shortest path to it. You earn a point per level, per first zone boss and per rebirth.')}</div>`; return; }
    const n = SK.tree.nodes[id], own = S.treeOwn().has(id), p = S.treePath(id), len = own ? 0 : p ? p.length : 0, free = S.tpFree(), c = SK.CLASSES[SK.tree.SEC[n.sec].c];
    if (n.t === 'c') { e.innerHTML = `<div class="t"><h3 style="color:${c.col}">${t(c.name)}</h3><span class="small dim">${id === S.start() ? t('Tady začínáš.|This is where you start.') : t('Start jiné třídy.|Another class starts here.')}</span></div>`; return; }
    const ic = n.t === 'k' || n.t === 's' ? null : SK.STATI[n.k1 || Object.keys(n.s)[0]], body = n.k ? t(n.desc) : nodeStats(n) + (st.inf[id] ? `<br><span class="dim">${t('Stupeň|Rank')} ${st.inf[id]}: ${nodeStats(n, st.inf[id])}</span>` : n.t === 'i' ? `<br><span class="dim">${t('Lze zvyšovat donekonečna.|Can be raised forever.')}</span>` : '');
    const learn = own && n.t !== 'i' ? '' : `<button class="btn pri ${(len || 1) <= free ? '' : 'cant'}" data-hold="learn" data-v="${id}">${own ? '+1' : t('Naučit|Learn')}${len > 1 ? `<br><span class="small">${len} ${t('bodů|points')}</span>` : ''}</button>`;
    e.innerHTML = `${ic !== null ? `<div class="pic">${X.abil(ic)}</div>` : ''}<div class="t">${n.name ? `<h3 style="color:${n.t === 'k' ? '#ffe08a' : c.col}">${t(n.name)}</h3>` : ''}<div class="small">${body}</div></div>${learn}${own ? `<button class="btn ${S.canForget(id) ? '' : 'cant'}" data-act="forget" data-v="${id}">${t('Vrátit|Refund')}</button>` : ''}`;
  }
  TU.onsel = () => { A.play('click'); treeInfo(); };

  /* ---------- HUD ---------- */
  const el = {}; ['zoneName', 'zoneSub', 'hpF', 'hpT', 'mpF', 'mpT', 'xpF', 'xpT', 'prF', 'prT', 'streak', 'floorbar'].forEach((i) => (el[i] = $(i)));
  let slowT = 0, act = [], pushB = null, wal = {}, lvB = null, actSig = '';
  function chrome() { // části, které se mění jen s jazykem nebo postavou
    $('face').innerHTML = X.abil(X.port[st.ch.cls]) + '<b></b>'; lvB = $('face').lastChild; $('setBtn').innerHTML = X.svg('gear');
    $('wallet').innerHTML = ['gold', 'dust', 'ore', 'ess', 'souls'].map((k) => `<div title="${NAME()[k]}">${X.icon(IC[k])}<b data-k="${k}"></b></div>`).join(''); wal = {}; $('wallet').querySelectorAll('b').forEach((b) => (wal[b.dataset.k] = b));
    actSig = ''; $('actions').innerHTML = [0, 1, 2, 3].map((i) => `<button class="act" data-act="sk" data-v="${i}"><div class="pic"><div class="pi"></div><em></em></div><span></span></button>`).join('') + `<button class="act push" data-act="push"><span></span></button>`;
    act = [...$('actions').children]; pushB = act.pop(); act.forEach((b) => { b._e = b.querySelector('em'); b._s = b.querySelector('span'); b._p = b.querySelector('.pi'); });
    $('tabs').innerHTML = [['fight', 'sword', 'Boj|Fight'], ['bag', 'jacket', 'Výbava|Gear'], ['forge', 'anvil', 'Kovárna|Forge'], ['spell', 'bolt', 'Kouzla|Spells'], ['tree', 'vines', 'Strom|Tree'], ['world', 'map', 'Svět|World'], ['soul', 'flame', 'Duše|Souls']].map((a) => `<button data-tab="${a[0]}" class="${tab === a[0] ? 'on' : ''}">${X.svg(a[1])}<span>${t(a[2])}</span></button>`).join('');
  }
  U.update = function (dt) {
    tm += dt; const R = S.R, s = S.stats, inf = S.here(), Z = SK.ZONES[inf.zone], rf = R.rift;
    if (tab === 'tree') TU.frame(dt); else previews();
    fill(el.hpF, R.hp / s.hp); txt(el.hpT, f(Math.max(0, R.hp)) + ' / ' + f(s.hp) + (R.sh > 0 ? ' +' + f(R.sh) : '')); fill(el.mpF, R.mp / s.mp); txt(el.mpT, Math.floor(R.mp) + ' / ' + s.mp);
    const nx = S.xpNeed(st.lvl); fill(el.xpF, st.xp / nx); txt(el.xpT, f(st.xp) + ' / ' + f(nx) + ' XP'); for (const k in wal) txt(wal[k], f(st[k])); txt(lvB, String(st.lvl));
    txt(el.zoneName, rf ? t('Trhlina|Rift') + ' ' + rf.d : t(Z.name) + (inf.tier ? ' · ' + SK.tierName(inf.tier) : '')); txt(el.zoneSub, rf ? t(SK.riftMod(rf.d).n) : `${t('Patro|Floor')} ${st.floor} · ${inf.local} / 10`);
    if (app._z !== inf.zone) { app._z = inf.zone; app.style.setProperty('--zone', Z.col); }
    fill(el.prF, (rf ? rf.p : st.prog) / R.need); const wait = R.retry > 0 && st.set.push;
    txt(el.prT, rf ? `${rf.p} / ${R.need} · ${Math.ceil(rf.t)} s` : inf.type === 'boss' ? t('Boss patra|Floor boss') : `${Math.min(st.prog, R.need)} / ${R.need}${wait ? ` · ${t('nový pokus za|retry in')} ${R.retry}×` : inf.type === 'elite' ? t(' · na konci elita| · elite at the end') : !st.set.push ? t(' · farmíš| · farming') : ''}`);
    txt(el.streak, st.streak >= 20 && inf.type !== 'boss' ? `${t('Série|Streak')} ${f(st.streak)} · ${t('zlato|gold')} +${Math.round(S.streakBonus() * 100)} %` : '');
    if (tab === 'fight') {
      const SP = S.spells(), sig = SP.map((q) => (q ? q.id : '-')).join(); if (sig !== actSig) { actSig = sig; act.forEach((b, i) => { const q = SP[i]; b._p.innerHTML = q ? X.abil(q.i) : S.slotOpen(i) ? '<b class="plus">+</b>' : X.svg('lock'); b.style.setProperty('--el', q ? SK.EL[q.el].col : '#38468f'); }); }
      act.forEach((b, i) => { const q = SP[i], v = q ? (Math.max(0, R.cd[i]) / (q.cd * s.cdr)).toFixed(2) : '0'; if (b._cd !== v) { b._cd = v; b._e.style.transform = `scaleY(${Math.min(1, v)})`; } cls(b, 'off', !q || !st.set['s' + i]); cls(b, 'live', !!q && (R.buffs.some((x) => x.i === i) || (q.t === 'summon' && !!R.minion) || (q.t === 'shield' && R.sh > 0))); txt(b._s, q ? t(q.n) : S.slotOpen(i) ? t('Vybrat|Choose') : t('Úr.|Lv.') + ' ' + B.unlock[i]); });
    }
    cls(pushB, 'on', st.set.push); txt(pushB.firstChild, st.set.push ? t('Postup|Advance') : t('Farmení|Farming')); cls(el.floorbar.children[0], 'off', st.floor <= 1); cls(el.floorbar.children[2], 'off', st.floor >= st.maxFloor); txt($('spdBtn'), st.set.speed + '×'); cls($('spdBtn'), 'on', st.set.speed > 1);
    slowT -= dt; if (slowT > 0) return; slowT = 0.2; const typing = document.activeElement && document.activeElement.tagName === 'TEXTAREA';
    if ((S.dirty || dirty) && !down && !typing && performance.now() - lastR > 300) render(); else live(); badges();
  };
  let badgeT = 0;
  function badges() {
    if (--badgeT > 0) return; badgeT = 5; const b = {}; document.querySelectorAll('#tabs button').forEach((x) => (b[x.dataset.tab] = x));
    const kd = K.dots(st); cls(b.spell, 'dot', kd.spell); cls(b.world, 'dot', kd.world); cls(b.fight, 'dot', kd.ach || st.contracts.some((c) => c.c >= c.n)); cls(b.bag, 'dot', st.inv.some((i) => S.fits(i) && S.compare(i) > 0.5));
    cls(b.forge, 'dot', SK.SLOTS.some((k) => { const i = st.eq[k]; if (!i) return false; const u = S.upInfo(i); return u.chance >= 70 && S.can(u.cost); }) || S.mergeable()); cls(b.tree, 'dot', S.tpFree() > 0);
    cls(b.soul, 'dot', Object.keys(SK.SOUL).some((k) => st.soul[k] < SK.SOUL[k].max && st.souls >= S.soulCost(k)));
  }
  U.toast = function (m, c) { const b = $('toasts'), d = document.createElement('div'); d.className = 'toast'; d.textContent = m; if (c) d.style.setProperty('--c', c); b.appendChild(d); while (b.children.length > 2) b.firstChild.remove(); setTimeout(() => d.remove(), 3000); };

  /* ---------- okna ---------- */
  let onClose = null;
  function sheet(html, col, cb) { modal.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" style="${col ? '--c:' + col : ''}"><button class="xb" data-act="close" aria-label="${t('Zavřít|Close')}">×</button>${html}</div>`; modal.hidden = false; onClose = cb || null; }
  U.close = function () { if (modal.hidden) return; modal.hidden = true; modal.innerHTML = ''; const c = onClose; onClose = null; if (c) c(); };
  function itemSheet(id) {
    const it = S.find(id); if (!it) return U.close(); const cur = st.eq[it.slot], on = cur === it, R = SK.RAR[it.r], c = on ? 0 : S.compare(it), v = S.salvageValue(it), fit = S.fits(it), u = S.upInfo(it);
    const block = (x) => `<div><b>${mainTxt(x)}</b></div>${x.aff.map((a) => `<div class="small">${affTxt(x, a)} <span class="dim">${Math.round(a.q * 100)} %</span></div>`).join('')}`, vs = !on && cur;
    sheet(`<div class="row"><div class="it" style="--c:${R.col};width:78px;flex:none">${X.item(it)}${it.plus ? `<span class="pl">+${it.plus}</span>` : ''}</div><div><h2 style="color:${R.col}">${S.itemName(it)}${it.plus ? ' +' + it.plus : ''}</h2><div class="dim">${rarN(it.r)} · ${t(SK.SLOT[it.slot].name)} · ${t('úroveň|level')} ${it.il}</div>${on ? `<div>${t('Nasazeno|Equipped')}</div>` : fit ? `<b class="${c > 0 ? 'good' : 'bad'}">${c > 0 ? '+' : ''}${c >= 1000 ? f(c) : c.toFixed(1)} % ${t('celkové síly|total power')}</b>` : `<b class="bad">${t('Tvoje třída tuhle zbraň neunese|Your class cannot use this weapon')}</b>`}</div></div>
    <div class="${vs ? 'two' : 'gap'}"><div>${vs ? `<h3 class="dim">${t('Tento kus|This item')}</h3>` : ''}${block(it)}</div>${vs ? `<div><h3 class="dim">${t('Teď máš|Equipped now')}</h3>${block(cur)}</div>` : ''}</div>
    ${vs && cur.plus > it.plus ? `<p class="small good gap">${t(`Vylepšení +${cur.plus} se na nový kus přenese.|The +${cur.plus} upgrade moves to the new item.`)}</p>` : ''}
    <div class="two">${on ? '' : `<button class="btn pri ${fit ? '' : 'cant'}" data-act="equip" data-v="${id}">${t('Nasadit|Equip')}</button><button class="btn ${it.lock ? 'cant' : ''}" data-act="salv" data-v="${id}">${t('Rozložit|Salvage')}<br>${cost(v)}</button>`}<button class="btn" data-act="toforge" data-v="${id}">${t('Vylepšit|Upgrade')}<br>${cost(u.cost)}</button>${on ? '' : `<button class="btn" data-act="lock" data-v="${id}">${it.lock ? t('Odemknout|Unlock') : t('Zamknout|Lock')}</button>`}</div>`, R.col);
  }
  const row = (a, b) => `<div class="stat"><span>${a}</span><b>${b}</b></div>`;
  let sp = 'ab', setp = 'g';
  const mseg = (act2, cur, l) => `<div class="seg full" style="margin:10px 0">${l.map((a) => `<button data-act="${act2}" data-v="${a[0]}" class="${cur === a[0] ? 'on' : ''}">${t(a[1])}</button>`).join('')}</div>`;
  function statSheet() {
    const s = S.stats, q = st.stats, p1 = (v) => (v >= 1000 ? f(v) : v.toFixed(1)) + ' %', C = S.cls();
    const body = sp === 'ab' ? `<p class="dim small">${t('Sesílají se samy, vybíráš je v Kouzlech. Klepnutím pod arénou kouzlo vypneš.|They cast themselves, pick them in Spells. Tap one under the arena to switch it off.')}</p>${S.spells().filter(Boolean).map((k) => `<div class="skl"><div class="pic">${X.abil(k.i)}</div><div style="flex:1"><b>${t(k.n)}</b> <span class="dim small">${Math.round(S.skillCost(k))} ${t('many|mana')} · ${(k.cd * s.cdr).toFixed(1)} s</span><div class="small">${SK.spellText(k)}</div></div></div>`).join('')}`
      : sp === 'st' ? `<div class="stg">${row(t('Poškození / s|Damage / s'), f(s.power)) + row(stat('atk'), f(s.atk)) + row(stat('hp'), f(s.hp)) + row(t('Útoky / s|Attacks / s'), s.as.toFixed(2)) + row(stat('crit'), p1(s.crit)) + row(stat('critd'), p1(s.critd)) + row(stat('def'), p1(s.def)) + row(stat('dodge'), p1(s.dodge)) + row(stat('ls'), p1(s.ls)) + row(t('Hojení / s|Regen / s'), p1(s.regen)) + row(t('Schopnosti|Abilities'), p1(s.skill * 100)) + row(t('Pošk. v čase|Dmg over time'), p1(s.dot * 100)) + row(stat('splash'), p1(s.splash * 100)) + row(t('Bossové|Bosses'), p1(s.boss * 100)) + row(stat('gold'), p1(s.gold * 100)) + row(stat('drop'), p1(s.drop * 100)) + row(t('Štěstí|Luck'), p1(s.luck * 100)) + row(t('Zkušenosti|XP'), p1(s.xp * 100))}</div>`
        : `<div>${row(t('Zabití|Kills'), f(q.kills)) + row(t('Poražení bossové|Bosses defeated'), f(q.bosses)) + row(t('Nalezené předměty|Items found'), f(q.items)) + row(t('Údery do kovadliny|Anvil strikes'), f(q.forged)) + row(t('Nejvyšší zásah|Biggest hit'), f(q.best)) + row(t('Nejvyšší patro|Highest floor'), st.bestFloor) + row(t('Porážky|Defeats'), f(q.deaths)) + row(t('Herní čas|Game time'), SK.time(q.time))}</div>`;
    sheet(`<div class="row"><div style="width:50px;height:50px;border-radius:9px;overflow:hidden;flex:none">${X.abil(X.port[st.ch.cls])}</div><div><h2>${esc(st.ch.name)}</h2><div class="dim">${t(C.name)}, ${t('úroveň|level')} ${st.lvl}</div></div></div>${mseg('spage', sp, [['ab', 'Kouzla|Spells'], ['st', 'Staty|Stats'], ['to', 'Celkem|Totals']])}<div class="fixh">${body}</div>`);
  }
  function zoneSheet(keep) {
    if (keep !== true) zp = 0; const n = Math.ceil(st.maxFloor / 10), per = 5, pages = Math.ceil(n / per); zp = Math.min(zp, pages - 1); let h = '';
    for (let i = n - zp * per; i > Math.max(0, n - (zp + 1) * per); i--) { const f0 = (i - 1) * 10 + 1, a = SK.floorInfo(f0), Z = SK.ZONES[a.zone], best = Math.min(st.maxFloor, i * 10), farm = best % 10 === 0 ? best - 1 : best; h += `<button style="--c:${Z.col}" data-act="goto" data-v="${farm}"><span><b>${t(Z.name)}</b>${a.tier ? ' · ' + SK.tierName(a.tier) : ''}<br><span class="dim small">${t('Patra|Floors')} ${f0}–${i * 10}</span></span><span class="small">${t('Jít na|Go to')} ${farm}</span></button>`; }
    const nx = SK.ZONES[SK.floorInfo(n * 10 + 1).zone]; sheet(`<h2>${t('Zóny|Zones')}</h2><p class="dim small">${t(`Další je ${t(nx.name)}, otevře ji boss na patře ${n * 10}. Návrat níž přepne na Farmení.|Next up: ${t(nx.name)}, unlocked by the boss on floor ${n * 10}. Going back switches to Farming.`)}</p><div class="zones">${h}</div>${pages > 1 ? `<div class="pgr"><button data-act="zpg" data-v="-1" class="${zp ? '' : 'cant'}" aria-label="◀">◀</button><span>${zp + 1} / ${pages}</span><button data-act="zpg" data-v="1" class="${zp < pages - 1 ? '' : 'cant'}" aria-label="▶">▶</button></div>` : ''}`);
  }
  function settings() {
    const tg = (k, n) => `<div class="stat"><span>${n}</span><button class="btn ${st.set[k] ? 'on' : ''}" data-act="set" data-v="${k}">${st.set[k] ? t('Zapnuto|On') : t('Vypnuto|Off')}</button></div>`;
    const game = `<div class="stat"><span>${t('Jazyk|Language')}</span><div class="seg"><button data-act="lang" data-v="cs" class="${SK.lang() === 'cs' ? 'on' : ''}">Čeština</button><button data-act="lang" data-v="en" class="${SK.lang() === 'en' ? 'on' : ''}">English</button></div></div>${tg('sfx', t('Zvuky|Sound'))}<div class="stat"><label for="vol">${t('Hlasitost|Volume')}</label><input id="vol" type="range" min="0" max="1" step="0.05" value="${st.set.vol}"></div>${tg('shake', t('Otřesy obrazu|Screen shake'))}${tg('fx', t('Plné částicové efekty|Full particle effects'))}<button class="btn wide gap" data-act="menu">${t('Hlavní menu|Main menu')}</button>`;
    const bak = `<p class="dim small">${SK.save.ok ? t('Hra se ukládá sama do tohoto prohlížeče.|The game saves itself in this browser.') : t('Prohlížeč ukládání blokuje.|Your browser blocks saving.')} ${t('Zálohou ji přeneseš jinam.|A backup moves it elsewhere.')}</p><textarea id="io" placeholder="${t('Sem vlož zálohu (SK1.…)|Paste a backup here (SK1.…)')}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${t('Text zálohy|Backup text')}" style="margin-top:6px"></textarea><div id="iomsg" class="small" role="status"></div><div class="two"><button class="btn" data-act="export">${t('Exportovat|Export')}</button><button class="btn" data-act="import">${t('Importovat|Import')}</button></div><p class="dim small gap">Looper ${SK.VERSION} · ${t('grafika ze hry Hordefall|art from Hordefall')}</p>`;
    sheet(`<h2>${t('Nastavení|Settings')}</h2>${mseg('setp', setp, [['g', 'Hra|Game'], ['b', 'Záloha a verze|Backup and version']])}<div class="fixh">${setp === 'g' ? game : bak}</div>`, null, () => U.save());
  }
  function ask(h, body, yes, a, v, col) { sheet(`<h2>${h}</h2><p class="gap">${body}</p><div class="two"><button class="btn" data-act="close">${t('Zpět|Back')}</button><button class="btn ${col ? 'soul' : 'pri'}" data-act="${a}" data-v="${v || ''}">${yes}</button></div>`, col); }
  U.offline = function (o) {
    const m = Object.keys(o.mats);
    sheet(`<h2>${t('Zatímco jsi byl pryč|While you were away')}</h2><p class="dim">${t(`Hrdina lovil ${SK.time(o.used)} a zabil ${f(o.kills)} nepřátel.|Your hero hunted for ${SK.time(o.used)} and slew ${f(o.kills)} enemies.`)}${o.sec > o.used + 60 ? ' ' + t('Víc se bez Hlubokého spánku nevejde.|That is the cap without Deep Sleep.') : ''}</p>
    <div class="big3"><div>${X.icon('gold')}<b>+${f(o.gold)}</b>${t('zlato|gold')}</div><div>${X.icon('dust')}<b>+${f(o.mats.dust || 0)}</b>${t('prach|dust')}</div><div>${X.icon('ore')}<b>+${f(o.mats.ore || 0)}</b>${t('ruda|ore')}</div>${o.mats.page ? `<div>${X.icon('page')}<b>+${o.mats.page}</b>${t('stránky|pages')}</div>` : ''}${o.gems ? `<div>${X.icon('g_ruby')}<b>+${o.gems}</b>${t('drahokamy|gems')}</div>` : ''}</div>${o.lvls ? `<p>${t('Nové úrovně|New levels')}: <b>+${o.lvls}</b></p>` : ''}
    ${o.items.length ? `<p class="gap">${t('Nalezené předměty|Items found')}: ${f(o.n)}</p><div class="loot">${o.items.map((i) => `<div class="it" style="--c:${SK.RAR[i.r].col}">${X.item(i)}</div>`).join('')}</div>` : ''}<button class="btn pri wide" style="min-height:54px" data-act="close">${t('Vyzvednout|Collect')}</button>`, '#f2cf7e', () => A.play('claim'));
  };

  /* ---------- akce ---------- */
  const msg = (id, m, bad) => { const e = $(id); if (e) { e.textContent = m; e.className = 'small ' + (bad ? 'bad' : 'good'); } };
  const no = (m) => { A.play('click'); U.toast(m, '#ff8f86'); }, lack = (c) => no(t('Chybí|Missing') + ': ' + Object.keys(c).filter((k) => c[k] > st[k]).map((k) => NAME()[k]).join(', '));
  function anvil(ok) { render(); const a = $('anv'); if (a) a.classList.add(ok ? 'ok' : 'no'); }
  function copy(txtv, id, ok) { const e = $(id); e.hidden = false; e.value = txtv; const man = () => { e.focus(); e.select(); ok(false); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txtv).then(() => ok(true), man); else man(); }
  const ACT = {
    close: () => U.close(), none: () => {}, zones: zoneSheet, settings, stats: statSheet,
    sk(v) { const q = S.spells()[v]; if (!q) { if (!S.slotOpen(+v)) return no(`${t('Místo na kouzlo od úrovně|Spell slot from level')} ${B.unlock[v]}`); sub.spell = 'lib'; return U.setTab('spell'); } const on = (st.set['s' + v] = !st.set['s' + v]); U.toast(`${t(q.n)}: ${on ? t('sesílá se sama|casts itself') : t('vypnuto|switched off')}`); },
    push() { S.setPush(!st.set.push); U.toast(st.set.push ? t('Po vyčištění patra jdeš dál|You move on after each floor') : t('Farmíš toto patro dokola|You farm this floor on repeat')); },
    prev() { if (S.R.rift) return no(t('Jsi v trhlině|You are in a rift')); S.gotoFloor(st.floor - 1); }, next() { if (S.R.rift) return no(t('Jsi v trhlině|You are in a rift')); if (st.floor < st.maxFloor) S.gotoFloor(st.floor + 1); else U.toast(t('Nejdřív vyčisti toto patro|Clear this floor first')); }, goto(v) { U.close(); S.gotoFloor(+v); },
    buy() { st.set.buy = { 1: 10, 10: 0, 0: 1 }[st.set.buy]; render(); }, meltopen: meltSheet, claim(v) { const r = S.claim(+v); if (r) { A.play('claim'); U.toast('+' + f(r.v) + ' ' + NAME()[r.rw], '#ffe08a'); render(); } },
    tog(v) { st.set[v] = !st.set[v]; if (v === 'autoEquip') meltSheet(); else render(); }, item(v) { itemSheet(+v); }, emptySlot(v) { no(`${t(SK.SLOT[v].name)}: ${t('zatím nic nemáš|nothing here yet')}`); },
    equip(v) { if (!S.equip(+v)) return; A.play('anvil'); U.close(); render(); }, salv(v) { const it = S.find(+v); if (!it || it.lock) return no(t('Kus je zamčený|This item is locked')); S.salvage(+v); U.close(); render(); },
    lock(v) { const it = S.find(+v); if (it) it.lock = !it.lock; itemSheet(+v); render(); }, toforge(v) { fid = +v; sub.forge = 'up'; U.close(); U.setTab('forge'); },
    best() { const n = S.equipBest(); if (n) { A.play('anvil'); U.toast(`${t('Nasazené lepší kusy|Better items equipped')}: ${n}`, '#8fe07f'); } else no(t('Nic lepšího v batohu nemáš|Nothing better in your backpack')); render(); },
    melt(v) { const r = S.salvageAll(+v); if (r.n) U.toast(`${t('Rozloženo|Salvaged')} ${r.n}: ${Object.keys(r.t).map((k) => `+${f(r.t[k])} ${NAME()[k]}`).join(', ')}`, '#d8c8ff'); else no(t('Není co rozložit|Nothing to salvage')); render(); meltSheet(); },
    filter(v) { st.set.filter = +v; meltSheet(); }, sub(v) { sub[tab] = v; render(); panel.scrollTop = 0; }, pg(v) { const [k, d] = v.split(':'); pg[k] = Math.max(0, (pg[k] || 0) + +d); render(); }, altar(v) { altar = v; render(); }, speed() { st.set.speed = st.set.speed % 3 + 1; U.toast(`${t('Rychlost hry|Game speed')} ${st.set.speed}×`, '#ffe08a'); }, spage(v) { sp = v; statSheet(); }, setp(v) { setp = v; settings(); }, zpg(v) { zp = Math.max(0, zp + +v); zoneSheet(true); }, fpick(v) { fid = +v; render(); },
    reroll(v) { const it = S.find(fid), c = S.rerollCost(it), a = S.reroll(fid, +v); if (!a) return lack(c); A.play('anvil'); if (a.q > 0.88) U.toast(`${t('Skvělý ráz! Kvalita|Great roll! Quality')} ${Math.round(a.q * 100)} %`, '#ffe08a'); anvil(true); },
    ascend() { const it = S.find(fid), c = S.ascendCost(it); if (!S.ascend(fid)) return lack(c); A.play('drop' + it.r); U.toast(`${rarN(it.r)}: ${S.itemName(it)}`, SK.RAR[it.r].col); anvil(true); },
    craft(v) { const c = S.craftCost(), it = S.craft(v); if (!it) return lack(c); A.play('anvil'); A.play('drop' + it.r); U.toast(`${rarN(it.r)}: ${S.itemName(it)}`, SK.RAR[it.r].col); render(); if (it.r >= 2) itemSheet(it.id); },
    tz(v) { TU.zoom(+v); }, tfit() { TU.fit(); }, thome() { TU.center(S.start(), 0.62); }, tstat(v) { TU.stat = TU.stat === v ? null : v; treeBar(); },
    forget(v) { if (S.forget(+v)) { A.play('salvage'); treeBar(); } else no(t('Uzel drží cestu k dalším, vrať nejdřív je|This node holds the path to others, refund those first')); },
    respec() { if (!S.tpUsed()) return no(t('Nemáš co vracet|Nothing to refund')); ask(t('Vrátit celý strom?|Reset the whole tree?'), t('Všechny body se ti vrátí zdarma a můžeš zkusit jiný build.|All points come back for free, so you can try another build.'), t('Vrátit body|Refund'), 'respec2'); }, respec2() { S.respec(); U.close(); treeBar(); },
    soul(v) { const c = { souls: S.soulCost(v) }; if (!S.buySoul(v)) return lack(c); A.play('unlock'); render(); },
    rebirth() { if (S.R.rift) return no(t('Jsi v trhlině|You are in a rift')); const g = S.soulGain(); if (!g) return no(t(`Nejdřív dosáhni patra ${B.prestigeFloor}|Reach floor ${B.prestigeFloor} first`)); ask(t('Znovuzrodit se?|Be reborn?'), `${t('Získané duše|Souls gained')}: <b style="color:var(--soul)">${g}</b>. ${t('Přijdeš o úroveň postavy, patra, zlato a trénink. Zůstane ti výbava, suroviny, celý strom, mistrovství, kouzla i sbírky.|You lose your level, floors, gold and training. You keep gear, materials, the whole tree, mastery, spells and collections.')}`, t('Znovuzrodit|Be reborn'), 'rebirth2', '', '#6ff0c4'); },
    rebirth2() { U.close(); const g = S.rebirth(); if (g) { U.toast(`${t('Získané duše|Souls gained')}: ${g}`, '#6ff0c4'); U.save(); render(); } },
    set(v) { st.set[v] = !st.set[v]; if (v === 'sfx') { A.set(st.set.sfx, st.set.vol); A.unlock(); } reSet(); }, lang(v) { SK.setLang(v); chrome(); badgeT = 0; render(); reSet(); },
    export() { copy(SK.save.export(st), 'io', (ok) => msg('iomsg', ok ? t('Záloha je ve schránce.|Backup copied to the clipboard.') : t('Označeno. Zkopíruj text ručně a ulož si ho.|Selected. Copy the text and keep it safe.'))); },
    import() { const v = $('io').value.trim(); if (!v) return msg('iomsg', t('Nejdřív vlož text zálohy do pole.|Paste a backup into the box first.'), true); let s; try { s = SK.save.import(v); } catch (e) { return msg('iomsg', e.message, true); } if (s.needChar) delete s.needChar; U.pending = s; ask(t('Nahradit tuto postavu?|Replace this hero?'), `${esc(s.ch.name)}, ${t(SK.CLASSES[s.ch.cls].name)}, ${t('úroveň|level')} ${s.lvl}, ${t('patro|floor')} ${s.bestFloor}. ${t('Současný postup téhle postavy se přepíše.|The current progress of this hero will be overwritten.')}`, t('Nahradit|Replace'), 'import2'); },
    import2() { onClose = null; if (SK.save.replace(U.pending)) location.reload(); else { U.close(); U.play(U.pending); } }, menu() { onClose = null; U.save(); SK.save.frozen = true; location.reload(); }
  };
  const reSet = settings;
  const HOLD = {
    train(v) { const ok = S.train(v); if (ok) { A.play('train'); live(); } return ok; },
    upgrade(v) { const r = S.upgrade(+v); if (!r) return false; A.play('anvil'); if (!r.ok) { A.play('fail'); U.toast(r.down ? t('Nepovedlo se, stupeň klesl|Failed, the level dropped') : t('Nepovedlo se, šance roste|Failed, your chance grows'), '#ff8f86'); } else if (r.it.plus % 5 === 0) U.toast(`${S.itemName(r.it)} +${r.it.plus}!`, '#ffe08a'); anvil(r.ok); return true; },
    learn(v) { const p = S.treePath(+v), n = S.learn(+v); if (n) { A.play('unlock'); TU.pulse(p && p.length ? p : [+v]); treeBar(); } return n > 0; }
  };
  U.save = () => { const was = SK.save.ok; if (!SK.save.write(st) && was && !SK.save.frozen) U.toast(t('Ukládání selhalo, exportuj si zálohu|Saving failed, export a backup'), '#ff8f86'); };

  /* bez zoomu, výběru textu a kontextové nabídky (platí i v menu) */
  const field = (x) => x.target.closest && x.target.closest('textarea,input');
  ['gesturestart', 'gesturechange', 'contextmenu', 'dragstart', 'selectstart'].forEach((e) => document.addEventListener(e, (x) => { if (!field(x)) x.preventDefault(); }, { passive: false }));
  document.addEventListener('dblclick', (e) => { if (!field(e)) e.preventDefault(); }, { passive: false }); document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); document.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  const K = (U.kit = { P, L, ACT, sub, segs, cost, afford, pager, cut, pg, sheet, no, lack, stat, NAME, panel, cellW, render });
  function events() {
    K.bind();
    let hb = null; const stop = () => { clearTimeout(holdT); hb = null; }; // držené tlačítko: panel se pod prstem může překreslit
    app.addEventListener('pointerdown', (e) => {
      A.unlock(); down = true; held = false; const b = e.target.closest('[data-hold]'); if (!b || e.button > 0 || b.dataset.hold === 'learn') return; const k = b.dataset.hold, v = b.dataset.v; hb = { k, v }; clearTimeout(holdT); let gap = k === 'upgrade' ? 320 : 150;
      const tick = () => { if (!hb) return; held = true; if (HOLD[k](v)) { gap = Math.max(k === 'upgrade' ? 200 : 45, gap * 0.9); holdT = setTimeout(tick, gap); } else stop(); }; holdT = setTimeout(tick, 420);
    });
    const up = () => { stop(); setTimeout(() => (down = false), 60); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', () => { stop(); down = false; });
    app.addEventListener('click', (e) => {
      if (SK.menu.on) return; if (e.target === modal) return U.close(); const h = e.target.closest('[data-hold]');
      if (h) { if (held) { held = false; return; } const k = h.dataset.hold, v = h.dataset.v; if (!HOLD[k](v)) { if (k === 'train') S.trainLeft(v) < 1 ? no(t('Už je na maximu|Already at maximum')) : lack({ gold: S.trainCost(v, S.trainN(v)) }); else if (k === 'upgrade') lack(S.upInfo(S.find(+v)).cost); else no(t('Nemáš dost bodů|Not enough points')); } return; }
      const tb = e.target.closest('#tabs [data-tab]'); if (tb) { A.play('click'); return U.setTab(tb.dataset.tab); }
      const a = e.target.closest('[data-act]'); if (!a) return; if (!['craft', 'reroll', 'equip', 'claim', 'melt', 'salv', 'best', 'soul', 'ascend'].includes(a.dataset.act)) A.play('click'); ACT[a.dataset.act](a.dataset.v);
    });
    document.addEventListener('input', (e) => { if (e.target.id === 'vol') { st.set.vol = +e.target.value; A.set(st.set.sfx, st.set.vol); A.play('coin'); } }); addEventListener('keydown', (e) => { if (e.key === 'Escape') U.close(); });
    SK.on('mastery', ({ k, l }) => U.toast(`${t('Mistrovství|Mastery')}: ${t(SK.MASTERY[k].name)} ${l}`, '#d8c8ff')); SK.on('contract', () => { A.play('drop1'); U.toast(t('Zakázka splněna!|Contract complete!'), '#ffe08a'); }); SK.on('salvage', () => A.play('salvage'));
    SK.on('level', ({ lvl }) => { if (B.unlock.includes(lvl) && lvl > 1 && lvl === st.maxLvl) U.toast(t('Nové místo na kouzlo|New spell slot'), '#ffe08a'); $('face').classList.remove('bump'); void $('face').offsetWidth; $('face').classList.add('bump'); });
    SK.on('loot', ({ it, fate }) => { if (fate === 'equip') U.toast(`${t('Nasazeno|Equipped')}: ${S.itemName(it)}`, SK.RAR[it.r].col); else if (it.r >= 2) U.toast(`${rarN(it.r)}: ${S.itemName(it)}`, SK.RAR[it.r].col); });
    SK.on('unlock', ({ floor }) => { if (floor === B.prestigeFloor && !st.rebirths) U.toast(t('Znovuzrození se otevřelo, mrkni do Duší|Rebirth is open, visit Souls'), '#6ff0c4'); });
  }
  U.boot = function (s) { st = s; fid = 0; TU.sel = null; chrome(); U.setTab('fight'); }; U.init = function (s) { events(); U.boot(s); };
})(window);
