/* Looper – hlavní menu se třemi postavami a tvorba postavy. */
(function (G) {
  'use strict';
  const SK = G.SK, X = SK.gfx, V = SK.view, t = SK.t, A = SK.audio;
  const M = (SK.menu = { on: true }), el = document.getElementById('menu');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  let slots = [], sel = 1, mode = 'load', ch = null, tm = 0, start = null, legacy = null, ask = 0, prevEq = null;

  M.progress = (p) => { const i = el.querySelector('.mbar i'); if (i) i.style.width = Math.round(p * 100) + '%'; };
  M.loading = (err) => { el.innerHTML = `<div class="mn"><div class="logo"><h1>Looper</h1><p>${t('Ze světa Hordefall|From the world of Hordefall')}</p></div>${err ? `<p style="margin:auto;text-align:center">${t('Nepodařilo se načíst grafiku. Zkontroluj připojení.|The graphics could not be loaded. Check your connection.')}<br><br><button class="btn pri" data-m="reload">${t('Zkusit znovu|Try again')}</button></p>` : '<div class="mbar"><i></i></div>'}</div>`; };
  M.open = function (onStart) {
    start = onStart; slots = [1, 2, 3].map((n) => SK.save.load(n)); sel = SK.save.lastSlot(); if (!slots[sel - 1].state) { const i = slots.findIndex((s) => s.state); sel = i < 0 ? 1 : i + 1; }
    main();
  };
  const bg = () => { const c = el.querySelector('.bgc'); if (c) V.scene(c, mode === 'new' ? 1 : 0).catch(() => {}); };
  function main() {
    mode = 'main'; ask = 0; const any = slots.some((s) => s.state);
    el.innerHTML = `<canvas class="bgc"></canvas><div class="mn"><div class="row sp"><div class="seg"><button data-m="lang" data-v="cs" class="${SK.lang() === 'cs' ? 'on' : ''}">Čeština</button><button data-m="lang" data-v="en" class="${SK.lang() === 'en' ? 'on' : ''}">English</button></div></div>
    <div class="logo"><h1>Looper</h1><p>${t('Ze světa|From the world of')} <a href="https://tymarrczech.github.io/Hordefall/" target="_blank" rel="noopener">Hordefall</a></p></div><div class="hero"><canvas class="pv"></canvas></div>
    <div class="svs">${slots.map((s, i) => { const q = s.state; if (!q) return `<button class="sv1 new" data-m="new" data-v="${i + 1}">+ ${t('Nová postava|New hero')}</button>`; const c = SK.CLASSES[q.ch.cls]; return `<button class="sv1 ${sel === i + 1 ? 'sel' : ''}" data-m="pick" data-v="${i + 1}"><span class="pic">${X.abil(X.port[q.ch.cls])}</span><span class="t"><b>${esc(q.ch.name)}</b><span class="dim small">${t(c.name)} · ${t('úroveň|level')} ${q.lvl} · ${t('patro|floor')} ${q.bestFloor}</span></span>${sel === i + 1 ? `<span class="bad small" data-m="del" data-v="${i + 1}" style="padding:12px 4px">${t('Smazat|Delete')}</span>` : ''}</button>`; }).join('')}</div>
    ${any ? `<button class="btn pri play" data-m="play">${t('Hrát|Play')}</button>` : `<button class="btn pri play" data-m="new" data-v="1">${t('Vytvořit postavu|Create a hero')}</button>`}</div>`; bg();
  }
  function eqFor(cls) { const e = {}; SK.SLOTS.forEach((s) => (e[s] = null)); e.weapon = { slot: 'weapon', kind: SK.CLASSES[cls].weapons[0], r: 0, plus: 0 }; return e; }
  function create(keep) {
    mode = 'new'; if (!keep) ch = { name: '', cls: 'warrior', skin: 0, hair: 0, hc: 1 }; prevEq = eqFor(ch.cls);
    const nm = keep ? (document.getElementById('nm') || { value: ch.name }).value : '', c = SK.CLASSES[ch.cls], own = SK.ownSpells(ch.cls).map((k) => SK.SPELLS[k]), L = SK.LOOK, r = (k, lab, val) => `<div>${lab}<div class="r"><button data-m="look" data-v="${k}:-1" aria-label="◀">◀</button><span>${val}</span><button data-m="look" data-v="${k}:1" aria-label="▶">▶</button></div></div>`;
    if (!keep || !el.querySelector('.cg')) { el.innerHTML = '<canvas class="bgc"></canvas><div class="mn cg"><div class="hd"></div><div class="hero"><canvas class="pv"></canvas></div><div class="ft"></div></div>'; bg(); }
    el.querySelector('.hd').innerHTML = `<div class="row"><button class="btn" data-m="back" aria-label="${t('Zpět|Back')}">◀</button><h2 style="font-size:23px">${legacy ? t('Obnov svou postavu|Remake your hero') : t('Nová postava|New hero')}</h2></div>${legacy ? `<p class="small" style="margin-top:6px">${t('Hra prošla velkou přestavbou. Za starý postup dostaneš duše a suroviny do začátku.|The game was rebuilt. Your old progress turns into souls and materials for a head start.')}</p>` : ''}`;
    el.querySelector('.ft').innerHTML = `<div class="cls">${SK.CLS.map((k) => `<button data-m="cls" data-v="${k}" class="${ch.cls === k ? 'on' : ''}" aria-label="${t(SK.CLASSES[k].name)}">${X.abil(X.port[k])}</button>`).join('')}</div>
    <div class="info"><h2 style="color:${c.col}">${t(c.name)}</h2><p class="small">${t(c.text)}</p><div class="row" style="margin-top:4px">${own.map((s) => `<span style="width:38px;height:38px;border-radius:7px;overflow:hidden" title="${t(s.n)}">${X.abil(s.i)}</span>`).join('')}<span class="small dim">${own.map((s) => t(s.n)).join(', ')}</span></div></div>
    <div class="lk1">${r('hair', t('Účes|Hair'), t(L.hair[ch.hair]))}${r('hc', t('Barva vlasů|Hair color'), `<i style="background:${L.hc[ch.hc]}"></i>`)}${r('skin', t('Pleť|Skin'), `<i style="background:${L.skin[ch.skin]}"></i>`)}</div>
    <input type="text" id="nm" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" style="margin-top:10px" placeholder="${t('Jméno hrdiny|Hero name')}" aria-label="${t('Jméno hrdiny|Hero name')}">
    <button class="btn pri play wide" data-m="make">${t('Do boje|Into battle')}</button>`; document.getElementById('nm').value = nm;
  }
  const ACT = {
    reload: () => location.reload(),
    lang(v) { SK.setLang(v); main(); },
    pick(v) { sel = +v; main(); },
    play() { const s = slots[sel - 1]; if (!s.state) return; SK.save.slot = sel; if (s.state.needChar) { legacy = s.state; return create(); } go(s.state, s.status); },
    new(v) { sel = +v; legacy = null; create(); }, back() { legacy = null; main(); },
    del(v, b) { if (ask !== +v) { ask = +v; b.textContent = t('Opravdu? Nejde vrátit|Really? No undo'); return; } SK.save.wipe(+v); slots[v - 1] = { state: null, status: 'empty' }; const i = slots.findIndex((s) => s.state); sel = i < 0 ? 1 : i + 1; main(); },
    cls(v) { ch.cls = v; create(true); },
    look(v) { const [k, d] = v.split(':'), n = SK.LOOK[k].length; ch[k] = (ch[k] + +d + n) % n; create(true); },
    make() {
      ch.name = SK.save.cleanName(document.getElementById('nm').value) || t(SK.CLASSES[ch.cls].name); const s = SK.save.fresh(ch); SK.save.slot = sel;
      if (legacy) { s.souls = s.soulsTotal = legacy.souls; s.dust = legacy.dust; s.ore = legacy.ore; legacy = null; } go(s, 'new');
    }
  };
  function go(s, status) { A.play('unlock'); M.on = false; el.hidden = true; el.innerHTML = ''; start(s, status); }
  el.addEventListener('click', (e) => { A.unlock(); const b = e.target.closest('[data-m]'); if (!b) return; A.play('click'); ACT[b.dataset.m](b.dataset.v, b); });
  M.frame = function (dt) {
    if (!M.on || mode === 'load') return; tm += dt; const c = el.querySelector('.pv'); if (!c) return;
    const s = slots[sel - 1] && slots[sel - 1].state; if (mode === 'new') V.preview(c, ch, prevEq, tm, 1, 0.96); else if (s) V.preview(c, s.ch, s.eq, tm, 1, 0.96); else V.preview(c, { cls: 'warrior', skin: 0, hair: 5, hc: 3 }, DEMO, tm, 1, 0.96);
  };
  const DEMO = {}; SK.SLOTS.forEach((s) => (DEMO[s] = { slot: s, kind: { weapon: 5, helm: 3, armor: 5, cape: 4 }[s] || 4, r: 3, plus: 10 }));
})(window);
