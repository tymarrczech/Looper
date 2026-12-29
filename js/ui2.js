/* Looper – panely Kouzla a Svět, drahokamy v kovárně, úspěchy. Rozšiřuje SK.ui. */
(function (G) {
  'use strict';
  const SK = G.SK, X = SK.gfx, S = SK.sys, A = SK.audio, B = SK.BAL, U = SK.ui, K = U.kit, t = SK.t, f = SK.fmt;
  const { P, L, ACT, sub, segs, cost, afford, pager, cut, pg, sheet, no, lack, stat } = K, render = () => K.render(), st = () => S.st;
  let slot = 0, gs = 'weapon', pet = 0, depth = 0, bz = -1, ek = 'mine';
  const el = (k) => `<i class="eld" style="background:${SK.EL[k].col}"></i>`, elN = (k) => `<span style="color:${SK.EL[k].col}">${t(SK.EL[k].n)}</span>`;
  const mini = (z, a) => `<i class="mi" style="background-position:${(a / 6) * 100}% ${(z / 9) * 100}%"></i>`, stars = (n) => `<span class="sts">${n > 5 ? '★' + n : '★'.repeat(n) || '–'}</span>`;
  const gemN = (g) => { const [i, l] = g.split('.'); return `${t(SK.GEMS[i].n)} ${l}`; }, gemT = (g) => { const [i, l] = g.split('.'); return `+${SK.gemVal(i, +l).toFixed(1)} % ${stat(SK.GEMS[i].st).toLowerCase()}`; };
  const gem = (g, o) => `<button class="it gm ${o.sel ? 'sel' : ''}" style="--c:#6272c4" data-act="${o.act}" data-v="${o.v}" aria-label="${g ? gemN(g) : ''}">${g ? `<img alt="" src="gfx/i_g_${g.split('.')[0]}.webp"><span class="pl">${g.split('.')[1]}</span>` : '<span class="plus">+</span>'}${o.n > 1 ? `<span class="ct">×${o.n}</span>` : ''}</button>`;
  const pw = (v) => (v >= 100 ? f(v) : +v.toFixed(1)), bonus = (i) => `+${pw(S.petVal(i))} % ${stat(SK.PETS[i].st).toLowerCase()}`;
  const spTile = (id, o) => `<button class="spt ${o.sel ? 'sel' : ''} ${o.dim ? 'dimd' : ''}" style="--c:${SK.EL[SK.SPELLS[id].el].col}" data-act="${o.act}" data-v="${o.v}" aria-label="${t(SK.SPELLS[id].n)}"><span class="pc">${X.abil(SK.SPELLS[id].i)}</span>${o.tag || ''}</button>`;

  /* ---------- kouzla ---------- */
  P.spell = function () {
    const s = st(), seg = segs('spell', [['set', 'Sestava|Loadout'], ['lib', 'Kniha|Spellbook'], ['rea', 'Reakce|Reactions']]), set = S.set();
    if (sub.spell === 'lib') {
      const ids = SK.SPELL_IDS.slice().sort((a, b) => SK.ELS.indexOf(SK.SPELLS[a].el) - SK.ELS.indexOf(SK.SPELLS[b].el)), per = 6 * Math.max(2, Math.floor((K.panel.clientHeight - 16 - 42 - 44 - 28) / (K.cellW() + 6))), p = pager('lib', ids.length, per);
      return seg + `<div class="row sp hd"><b>${X.icon('page')} ${f(s.page)}</b><span class="dim small">${t('Umíš|Known')} ${Object.keys(s.book.sp).length} / ${ids.length}</span>${p}</div><div class="grid">${cut('lib', ids, per).map((id) => { const k = s.book.sp[id], on = set.some((e) => e && e.id === id); return spTile(id, { act: 'spell', v: id, dim: !k, sel: on, tag: k ? `<span class="pl">${k.l}</span>` : `<span class="pr ${s.page >= S.spellCost(id) ? 'good' : ''}">${S.spellCost(id)}</span>` }); }).join('')}</div><p class="dim small ctr">${t('Každou třídou můžeš hrát jakékoli kouzlo.|Any class can use any spell.')}</p>`;
    }
    if (sub.spell === 'rea') {
      const per = Math.max(3, Math.floor((K.panel.clientHeight - 16 - 42 - 70 - 14) / 46)), n = SK.REACT_KEYS.filter((k) => s.react[k]).length, p = pager('rea', SK.REACT_KEYS.length, per);
      return seg + `<div class="row sp hd"><span class="small dim">${t('Střídej živly a spustíš reakci|Alternate elements to react')} · ${n}/21</span>${p}</div><div class="fillv gap0">${cut('rea', SK.REACT_KEYS, per).map((k) => { const [a, b] = k.split('+'), r = SK.REACT[k]; return `<div class="rea"><span class="els">${el(a)}${el(b)}</span><div style="flex:1"><b>${t(r[0])}</b> <span class="dim small">${elN(a)} + ${elN(b)}</span><div class="small one">${SK.reactText(r[1])}</div></div><span class="small ${s.react[k] ? 'dim' : 'good'}">${s.react[k] ? f(s.react[k]) + '×' : `+2 ${X.icon('page')}`}</span></div>`; }).join('')}</div>`;
    }
    const tiles = [0, 1, 2, 3].map((i) => { const e = set[i], open = S.slotOpen(i); return !open ? `<button class="spt lock" data-act="spslot" data-v="${i}">${X.svg('lock')}<span class="small">${t('Úr.|Lv.')} ${B.unlock[i]}</span></button>` : e ? spTile(e.id, { act: 'spslot', v: i, sel: i === slot, tag: `<span class="pl">${s.book.sp[e.id].l}</span>` }) : `<button class="spt lock ${i === slot ? 'sel' : ''}" data-act="spslot" data-v="${i}"><span class="plus">+</span></button>`; }).join('');
    const e = set[slot], rs = S.reson(), r = rs.length ? rs.map((x) => `${elN(x.el)} ×${x.n}: +${x.v} % ${stat(x.st).toLowerCase()}`).join('<br>') : S.harmony ? `<span class="good">${t(`Harmonie čtyř živlů: reakce +${SK.HARMONY} %|Harmony of four elements: reactions +${SK.HARMONY}%`)}</span>` : `<span class="dim">${t('2 a víc kouzel jednoho živlu dá bonus, 4 různé živly zesílí reakce.|2+ spells of one element give a bonus, 4 different elements boost reactions.')}</span>`;
    let box = `<div class="fillc"><button class="btn pri" data-act="splib">${t('Vybrat kouzlo|Pick a spell')}</button></div>`;
    if (!S.slotOpen(slot)) box = `<p class="dim fillc">${t(`Čtvrté místo se otevře na úrovni ${B.unlock[slot]}.|This slot opens at level ${B.unlock[slot]}.`)}</p>`;
    else if (e) {
      const q = S.spell(e.id, e.m), k = s.book.sp[e.id], md = (n) => { const o = k.l >= SK.MOD_AT[n], m = e.m[n]; return `<button class="btn mdb ${o ? '' : 'cant'}" data-act="mods" data-v="${n}"><span class="dim">${t('Úprava|Mod')} ${n + 1}</span><b class="one">${o ? (m ? t(SK.MODS[m].n) : t('vybrat|choose')) : t(`od úr. ${SK.MOD_AT[n]}|at lv. ${SK.MOD_AT[n]}`)}</b></button>`; };
      box = `<div class="spb"><div class="row sp"><h3 class="one">${t(q.n)} <span class="small">${elN(q.el)}</span></h3><span class="small dim" style="flex:none">${Math.round(S.skillCost(q))} ${t('many|mana')} · ${(q.cd * S.stats.cdr).toFixed(1)} s</span></div><p class="small">${SK.spellText(q)}</p><div class="meter"><i data-sx="${e.id}"></i><span>${t('Úroveň|Level')} ${k.l} · <span data-l="sx:${e.id}"></span> ${t('seslání|casts')}</span></div></div>
      <div class="four m4">${md(0)}${md(1)}<button class="btn mdb" data-act="when"><span class="dim">${t('Kdy|When')}</span><b>${t(['Samo|Smart', 'Pořád|Always', 'Bossové|Bosses', '< 50 % HP|< 50% HP'][e.w])}</b></button><button class="btn mdb pri" data-act="splib"><b>${t('Vyměnit|Swap')}</b></button></div>`;
    }
    return seg + `<div class="four sps">${tiles}</div>${box}<div class="row sp rsn"><div class="seg">${[0, 1, 2].map((i) => `<button data-act="book" data-v="${i}" class="${s.book.cur === i ? 'on' : ''}">${'I'.repeat(i + 1)}</button>`).join('')}</div><span class="small" style="flex:1">${r}</span></div>`;
  };
  function spellSheet(id) {
    const s = st(), k = s.book.sp[id], d = SK.SPELLS[id], q = S.spell(id), set = S.set(), own = d.own ? t(SK.CLASSES[d.own].name) : t('volné kouzlo|free spell');
    sheet(`<div class="row"><div class="pic64">${X.abil(d.i)}</div><div><h2>${t(d.n)}</h2><div class="dim small">${elN(d.el)} · ${own}${k ? ` · ${t('úroveň|level')} ${k.l}` : ''}</div></div></div><p class="gap">${SK.spellText(q)}</p><p class="dim small">${Math.round(S.skillCost(q))} ${t('many|mana')} · ${t('přebíjení|cooldown')} ${(q.cd * S.stats.cdr).toFixed(1)} s · ${t('sesláním sílí o 5 % za úroveň|grows 5% per level by casting')}</p>
    ${k ? `<h3 class="gap">${t('Dát na místo|Put into slot')}</h3><div class="four sps" style="margin-top:6px">${[0, 1, 2, 3].map((i) => (S.slotOpen(i) ? set[i] ? spTile(set[i].id, { act: 'put', v: i + ':' + id, sel: set[i].id === id }) : `<button class="spt lock" data-act="put" data-v="${i}:${id}"><span class="plus">+</span></button>` : `<button class="spt lock cant" data-act="spslot" data-v="${i}">${X.svg('lock')}</button>`)).join('')}</div>`
      : `<button class="btn pri wide gap" data-act="learnsp" data-v="${id}">${t('Naučit se|Learn')}<br>${cost({ page: S.spellCost(id) })}</button><p class="dim small gap">${t(`Stránek máš ${s.page}. Nosí je elita, bossové, trhliny, výpravy a úspěchy.|You have ${s.page} pages. Elites, bosses, rifts, expeditions and achievements give them.`)}</p>`}`, SK.EL[d.el].col);
  }
  function modSheet(n) {
    const e = S.set()[slot]; if (!e) return; const l = Object.keys(SK.MODS).filter((m) => SK.modFits(e.id, m));
    sheet(`<h2>${t('Úprava|Mod')} ${n + 1}: ${t(SK.SPELLS[e.id].n)}</h2><div class="two mds">${l.map((m) => `<button class="btn ${e.m[n] === m ? 'on' : e.m[1 - n] === m ? 'cant' : ''}" data-act="mod" data-v="${n}:${m}"><b>${t(SK.MODS[m].n)}</b><span class="small">${t(SK.MODS[m].d)}</span></button>`).join('')}</div>${e.m[n] ? `<button class="btn wide gap" data-act="mod" data-v="${n}:">${t('Bez úpravy|No mod')}</button>` : ''}`);
  }

  /* ---------- svět ---------- */
  P.world = function () {
    const s = st(), seg = segs('world', [['rift', 'Trhliny|Rifts'], ['pets', 'Mazlíčci|Pets'], ['exp', 'Výpravy|Trips'], ['beast', 'Bestiář|Bestiary']]);
    if (sub.world === 'pets') {
      const st5 = S.petStar(pet), d = SK.PETS[pet], p = s.pets[pet], nx = SK.petStars[st5];
      return seg + `<div class="five">${SK.PETS.map((q, i) => `<button class="pt ${i === pet ? 'sel' : ''} ${s.pets[i].c ? '' : 'dimd'} ${s.pet === i ? 'on' : ''}" data-act="pet" data-v="${i}" aria-label="${t(q.n)}">${mini(i, q.a)}${stars(S.petStar(i))}</button>`).join('')}</div>
      <div class="spb"><div class="row sp"><h3>${t(d.n)} <span class="small dim">${t(SK.ZONES[pet].name)}</span></h3>${p.c ? `<span class="small dim">${t('úroveň|level')} ${p.l}</span>` : ''}</div>${p.c ? `<p class="small"><b class="good">${bonus(pet)}</b> ${t('po tvém boku, jinak pětina.|by your side, one fifth otherwise.')} ${t('Útočí s tebou.|Fights along.')}</p><div class="meter"><i style="width:${(p.x / SK.petNeed(p.l)) * 100}%"></i><span>${nx ? `${t('Stopy na další hvězdu|Tracks to next star')} ${p.c} / ${nx}` : '★ Max'}</span></div>` : `<p class="small dim">${t('Jeho stopy najdeš u elit a bossů v téhle zóně nebo na výpravě Stopa.|Elites and bosses of this zone drop its tracks, so does the Trail trip.')}</p>`}</div>
      <button class="btn ${s.pet === pet ? 'on' : 'pri'} wide ${p.c ? '' : 'cant'}" data-act="petgo" data-v="${pet}">${s.pet === pet ? t('Jde s tebou|By your side') : t('Vzít s sebou|Take along')}</button>`;
    }
    if (sub.world === 'exp') {
      const n = S.expSlots(); return seg + `<div class="fillv">${[0, 1, 2].map((i) => { const e = s.exp[i]; if (i >= n) return `<div class="ex dimd">${X.svg('lock')}<span style="flex:1">${t(`Otevře se na patře ${S.EXPF[i]}|Opens on floor ${S.EXPF[i]}`)}</span></div>`; if (!e) return `<div class="ex"><span style="flex:1"><b>${t('Volná parta|Free party')}</b><br><span class="small dim">${t('Pracuje, i když máš hru vypnutou|Works even while the game is closed')}</span></span><button class="btn pri" data-act="exopen" data-v="${i}">${t('Vyslat|Send')}</button></div>`; const d = SK.EXP[e.k]; return `<div class="ex">${X.icon(d.i)}<span style="flex:1"><b>${t(d.n)}</b> <span class="small dim" data-l="ex:${i}"></span><span class="q"><i data-ew="${i}"></i></span></span><button class="btn soul" data-act="extake" data-v="${i}" data-xr="${i}">${t('Vyzvednout|Collect')}</button></div>`; }).join('')}<p class="dim small">${t('Každá hvězda mazlíčka přidá výpravám +4 % kořisti.|Every pet star adds +4% to trip rewards.')}</p></div>`;
    }
    if (sub.world === 'beast') {
      if (bz < 0) bz = S.here().zone; const Z = SK.ZONES[bz];
      return seg + `<div class="row sp hd"><b style="color:${Z.col}">${t(Z.name)}</b><div class="pgr"><button data-act="bz" data-v="-1" aria-label="◀">◀</button><span>${bz + 1} / 10</span><button data-act="bz" data-v="1" aria-label="▶">▶</button></div></div><div class="four bst">${[0, 1, 2, 3, 4, 5, 6].map((a) => { const n = s.beast[bz + '.' + a] || 0, l = a === 6 ? SK.BEASTB : SK.BEAST, r = SK.beastRank(n, a === 6); return `<div class="pt ${n ? '' : 'dimd'}">${mini(bz, a)}<b class="one">${n ? t(SK.beastName(bz, a)) : '???'}</b><span class="small">${stars(r)} <span class="dim">${f(n)}${l[r] ? '/' + f(l[r]) : ''}</span></span></div>`; }).join('')}<div class="pt tot"><b class="good">+${pw(S.beastStars() * SK.BEASTV)} %</b><span class="small">${t('útok a zdraví|attack, health')}</span></div></div>`;
    }
    const R = S.R.rift; if (R) return seg + `<div class="fillv"><div class="soulbox rf"><div>${t('Trhlina|Rift')} ${R.d}</div><div class="n" data-l="rt:0"></div><div class="small">${t(SK.riftMod(R.d).n)}: ${t(SK.riftMod(R.d).d)}</div></div><button class="btn wide" data-act="rleave">${t('Odejít (klíč propadne)|Leave (the key is lost)')}</button></div>`;
    const mx = s.rift.best + 1; if (!depth || depth > mx) depth = mx; const w = S.riftReward(depth), m = SK.riftMod(depth);
    return seg + `<div class="fillv"><div class="row sp hd"><b>${X.icon('key')} ${t('Klíče|Keys')}: ${s.key}</b><div class="pgr"><button data-act="dep" data-v="-1" class="${depth > 1 ? '' : 'cant'}" aria-label="◀">◀</button><span>${t('Hloubka|Depth')} ${depth}</span><button data-act="dep" data-v="1" class="${depth < mx ? '' : 'cant'}" aria-label="▶">▶</button></div></div>
    <div class="spb rf"><p class="small">${t(`Zabij 20 nepřátel do ${SK.RIFT.time + (m.time || 0)} s. Síla jako patro ${SK.RIFT.floor(depth)}.|Slay 20 enemies within ${SK.RIFT.time + (m.time || 0)} s. As strong as floor ${SK.RIFT.floor(depth)}.`)}</p><p class="small"><b style="color:#ffb08a">${t(m.n)}</b>: ${t(m.d)}</p><div class="cost" style="justify-content:flex-start;margin-top:3px"><b class="dim small">${t('Odměna|Reward')}</b><span>${X.icon('g_ruby')}${t('st.|lv.')} ${w.gem}</span><span>${X.icon('page')}${w.page}</span><span>${X.icon('dust')}${w.dust}</span><span>${X.icon('ore')}${w.ore}</span>${w.ess ? `<span>${X.icon('ess')}${w.ess}</span>` : ''}</div>${depth === mx ? `<p class="small good">${t('Nová hloubka: +1 % útoku a zdraví navždy|New depth: +1% attack and health forever')}</p>` : ''}</div>
    <button class="btn pri wide ${s.key ? '' : 'cant'}" data-act="rift">${t('Vstoupit|Enter')} · 1 ${X.icon('key')}</button><p class="dim small ctr">${t('Klíče nosí bossové, elita a výprava Hrobka.|Bosses, elites and the Tomb trip give keys.')}</p></div>`;
  };
  function expSheet(i) {
    sheet(`<h2>${t('Kam vyrazí?|Where to?')}</h2><div class="two mds">${Object.keys(SK.EXP).map((k) => `<button class="btn ${ek === k ? 'on' : ''}" data-act="exk" data-v="${i}:${k}"><b>${X.icon(SK.EXP[k].i)} ${t(SK.EXP[k].n)}</b><span class="small">${t(SK.EXP[k].d)}</span></button>`).join('')}</div><h3 class="gap">${t('Na jak dlouho?|For how long?')}</h3>${SK.EXPH.map((h, n) => { const w = S.expReward(ek, n); return `<button class="btn wide exh" data-act="exgo" data-v="${i}:${n}"><b>${h < 1 ? '30 min' : h + ' h'}</b><span class="cost">${Object.keys(w).filter((k) => w[k]).map((k) => `<span>${X.icon({ gem: 'g_ruby' }[k] || k)}${w[k]}</span>`).join('')}</span></button>`; }).join('')}`);
  }

  /* ---------- drahokamy ---------- */
  K.gems = function () {
    const s = st(), l = S.gemList(), per = 6 * Math.max(1, Math.floor((K.panel.clientHeight - 16 - 42 - 44 - 46 - 34 - 50) / (K.cellW() + 6))), p = pager('gem', l.length, per), g = s.sock[gs];
    return `<div class="slots">${SK.SLOTS.map((k) => gem(s.sock[k], { act: 'gsl', v: k, sel: k === gs })).join('')}</div><div class="row sp"><span class="small" style="flex:1"><b>${t(SK.SLOT[gs].name)}</b>: ${g ? `${gemN(g)} <span class="good">${gemT(g)}</span>` : `<span class="dim">${t('prázdné, vyber kámen níž|empty, pick a gem below')}</span>`}</span>${g ? `<button class="btn sm" data-act="gout">${t('Vyjmout|Remove')}</button>` : ''}<button class="btn sm ${S.mergeable() ? 'pri' : 'cant'}" data-act="gmerge">${t('Sloučit 3→1|Merge 3→1')}</button></div>
    ${l.length ? `<div class="grid">${cut('gem', l, per).map((k) => gem(k, { act: 'gin', v: k, n: s.gems[k] })).join('')}</div>` : `<p class="dim fillc small">${t('Drahokamy padají z nepřátel, nejvíc z bossů a trhlin. Kámen patří k místu, takže zůstane i po výměně výbavy.|Gems drop from enemies, mostly bosses and rifts. A gem belongs to the slot, so it stays when you swap gear.')}</p>`}${p ? `<div class="row" style="justify-content:center;margin-top:auto">${p}</div>` : ''}`;
  };
  /* ---------- úspěchy ---------- */
  K.ach = function () {
    const ks = Object.keys(SK.ACH).sort((a, b) => S.achDone(b) - S.achDone(a));
    return `<div class="ach">${cut('ach', ks, 6).map((k) => { const v = S.achVal(k), n = SK.achNeed(k, st().ach[k]), d = v >= n; return `<button class="${d ? 'done' : ''}" data-act="ach" data-v="${k}"><span class="row sp"><b class="one">${t(SK.ACH[k].n)}</b><span class="dim small">${d ? '' : st().ach[k] + '★'}</span></span><span class="small">${d ? `${t('Vyzvedni|Collect')} +${S.achPage(k)} ${X.icon('page')} +1 %` : `${f(v)} / ${f(n)}`}</span><span class="q"><i style="transform:scaleX(${Math.min(1, v / n)})"></i></span></button>`; }).join('')}</div>`;
  };

  /* ---------- živé hodnoty ---------- */
  L.sx = (id) => { const k = st().book.sp[id]; return f(k.x) + ' / ' + f(SK.spellNeed(k.l)); };
  L.ex = (i) => { const l = S.expLeft(i); return l > 0 ? SK.time(l) : t('hotovo|done'); };
  L.rt = () => { const r = S.R.rift; return r ? `${r.p} / ${S.R.need} · ${Math.ceil(r.t)} s` : ''; };
  K.live = function (p) {
    p.querySelectorAll('[data-sx]').forEach((e) => { const k = st().book.sp[e.dataset.sx]; e.style.width = (k.x / SK.spellNeed(k.l)) * 100 + '%'; });
    p.querySelectorAll('[data-ew]').forEach((e) => { const i = e.dataset.ew, x = st().exp[i]; if (x) e.style.transform = `scaleX(${1 - S.expLeft(i) / (SK.EXPH[x.h] * 3600)})`; });
    p.querySelectorAll('[data-xr]').forEach((e) => { e.hidden = S.expLeft(+e.dataset.xr) > 0; });
  };
  K.dots = (s) => ({ spell: SK.SPELL_IDS.some((k) => !s.book.sp[k] && s.page >= S.spellCost(k)) || S.set().some((e, i) => e && S.slotOpen(i) && SK.MOD_AT.some((l, n) => s.book.sp[e.id].l >= l && !e.m[n])) || S.set().some((e, i) => !e && S.slotOpen(i)), world: s.exp.some((e, i) => (i < S.expSlots() && !e) || (e && S.expLeft(i) <= 0)) || (s.key > 0 && !S.R.rift), ach: Object.keys(SK.ACH).some(S.achDone) });

  /* ---------- akce ---------- */
  Object.assign(ACT, {
    spslot(v) { if (!S.slotOpen(+v)) return no(`${t('Úroveň|Level')} ${B.unlock[v]}`); if (slot === +v && !S.set()[slot]) return ACT.splib(); slot = +v; render(); }, splib() { sub.spell = 'lib'; render(); }, spell: spellSheet,
    learnsp(v) { if (!S.learnSpell(v)) return lack({ page: S.spellCost(v) }); A.play('unlock'); U.toast(`${t('Nové kouzlo|New spell')}: ${t(SK.SPELLS[v].n)}`, SK.EL[SK.SPELLS[v].el].col); render(); spellSheet(v); },
    put(v) { const [i, id] = v.split(':'); if (S.putSpell(+i, id)) { slot = +i; A.play('anvil'); U.close(); sub.spell = 'set'; render(); } },
    mods(v) { const e = S.set()[slot]; if (st().book.sp[e.id].l < SK.MOD_AT[v]) return no(t(`Kouzlo musí mít úroveň ${SK.MOD_AT[v]}, sílí sesíláním|The spell needs level ${SK.MOD_AT[v]}, it grows by casting`)); modSheet(+v); },
    mod(v) { const [n, m] = v.split(':'); if (S.setMod(slot, +n, m || null)) { A.play('anvil'); U.close(); render(); } }, when() { const e = S.set()[slot]; S.setWhen(slot, (e.w + 1) % SK.WHEN.length); U.toast(t(SK.WHEN[e.w])); render(); },
    book(v) { if (S.useSet(+v)) { slot = 0; render(); } else no(t('V trhlině sestavu nezměníš|You cannot switch inside a rift')); },
    pet(v) { pet = +v; render(); }, petgo(v) { if (!S.usePet(+v)) return no(t('Tohoto mazlíčka ještě nemáš|You do not have this pet yet')); render(); }, bz(v) { bz = (bz + +v + 10) % 10; render(); },
    dep(v) { depth = SK.clamp(depth + +v, 1, st().rift.best + 1); render(); }, rift() { if (!S.enterRift(depth)) return st().key ? no(t('Teď to nejde|Not right now')) : lack({ key: 1 }); render(); }, rleave() { S.leaveRift(); render(); },
    exopen: (v) => expSheet(+v), exk(v) { const [i, k] = v.split(':'); ek = k; expSheet(+i); }, exgo(v) { const [i, h] = v.split(':'); if (S.expGo(+i, ek, +h)) { A.play('unlock'); U.close(); U.save(); render(); } },
    extake(v) { const o = S.expTake(+v); if (!o) return; A.play('claim'); U.toast(Object.keys(o).map((k) => `+${o[k]} ${K.NAME()[k]}`).join(', '), '#ffe08a'); U.save(); render(); },
    gsl(v) { gs = v; render(); }, gin(v) { if (S.socket(gs, v)) { A.play('anvil'); render(); } }, gout() { S.socket(gs, null); A.play('salvage'); render(); }, gmerge() { const n = S.mergeGems(); if (!n) return no(t('Potřebuješ tři stejné kameny|You need three identical gems')); A.play('unlock'); U.toast(`${t('Sloučeno|Merged')}: ${n}`, '#d8c8ff'); render(); },
    ach(v) { const p = S.achTake(v); if (!p) return no(`${t(SK.ACH[v].n)}: ${f(S.achVal(v))} / ${f(SK.achNeed(v, st().ach[v]))}`); A.play('claim'); U.toast(t(`+${p} stránek, +1 % útoku a zdraví|+${p} pages, +1% attack and health`), '#ffe08a'); render(); }
  });
  K.bind = function () {
    const on = SK.on;
    on('spellup', ({ id, l }) => { if (l % 5 === 0 || SK.MOD_AT.includes(l)) U.toast(`${t(SK.SPELLS[id].n)}: ${t('úroveň|level')} ${l}${SK.MOD_AT.includes(l) ? t(', nová úprava|, new mod slot') : ''}`, '#ffe08a'); });
    on('react', ({ key, first }) => { if (first) { A.play('unlock'); U.toast(`${t('Objevená reakce|Reaction found')}: ${t(SK.REACT[key][0])}`, '#ffe08a'); } });
    on('pet', ({ z, star, fresh }) => { A.play('drop3'); U.toast(`${fresh ? t('Nový mazlíček|New pet') : '★' + star}: ${t(SK.PETS[z].n)}`, '#8fe07f'); });
    on('beast', ({ z, a, r }) => { if (r > 1 || a > 4) U.toast(`${t('Bestiář|Bestiary')}: ${t(SK.beastName(z, a))} ${'★'.repeat(Math.min(r, 7))}`, '#d8c8ff'); });
    on('riftend', (o) => { if (o.win) { A.play('drop3'); depth = st().rift.best + 1; } const w = Object.keys(o.got);
      sheet(`<h2>${o.win ? t('Trhlina zavřená|Rift closed') : t('Trhlina tě vyvrhla|The rift threw you out')} · ${t('hloubka|depth')} ${o.d}</h2>${o.first ? `<p class="good">${t('Nová hloubka: +1 % útoku a zdraví navždy|New depth: +1% attack and health forever')}</p>` : ''}${!o.win && !w.length ? `<p class="dim">${t('Zesil a zkus to znovu.|Get stronger and try again.')}</p>` : ''}<div class="big3">${o.gem ? `<div>${X.icon('g_' + o.gem.split('.')[0])}<b>${gemN(o.gem)}</b></div>` : ''}${w.map((k) => `<div>${X.icon(k)}<b>+${f(o.got[k])}</b>${K.NAME()[k]}</div>`).join('')}</div><button class="btn pri wide" data-act="close">${t('Pokračovat|Continue')}</button>`, '#c78aff'); U.save(); });
  };
})(window);
