/* Looper – start, menu, herní smyčka, automatické ukládání, návrat do hry. */
(function (G) {
  'use strict';
  const SK = G.SK, S = SK.sys, U = SK.ui, V = SK.view, M = SK.menu, t = SK.t;
  document.documentElement.lang = SK.lang();
  let run = false, prev = performance.now(), saveT = 0, hidden = 0, reported = false;

  U.play = function (st) { // první spuštění i výměna stavu za běhu
    S.init(st); SK.audio.set(st.set.sfx, st.set.vol);
    if (!run) { V.init(document.getElementById('cv')); SK.treeui.init(document.getElementById('treeCv')); U.init(st); run = true; } else U.boot(st);
  };
  function begin(st, status) {
    const away = status === 'ok' || status === 'backup' ? (Date.now() - st.last) / 1000 : 0;
    U.play(st); SK.audio.unlock(); U.save(); if (away) welcomeBack(away);
    if (status === 'new') setTimeout(() => U.toast(t('Hrdina bojuje sám. Ty se starej o jeho sílu.|Your hero fights alone. You take care of the power.'), '#ffe08a'), 1500);
    if (status === 'backup') U.toast(t('Uložená hra byla poškozená, načtena záloha|The save was damaged, a backup was loaded'), '#ff8f86');
    if (!SK.save.ok) U.toast(t('Prohlížeč blokuje ukládání, použij export|Your browser blocks saving, use export'), '#ff8f86');
  }
  function welcomeBack(sec) {
    if (sec < 10) return; const o = S.offline(sec); if (!o) return;
    if (sec >= 60) U.offline(o); else U.toast('+' + SK.fmt(o.gold) + t(' zlata za dobu pryč| gold while you were away'), '#ffe08a'); U.save();
  }
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, Math.max(0, (now - prev) / 1000)); prev = now;
    try {
      if (M.on) return M.frame(dt); if (!run) return;
      S.update(dt); V.frame(dt); U.update(dt); saveT += dt; if (saveT > 10) { saveT = 0; U.save(); }
    } catch (e) { if (!reported) { reported = true; console.error(e); } } // jedna chyba nesmí zastavit smyčku
  }
  M.loading(); Promise.all([SK.gfx.loadCore(M.progress), SK.gfx.zone(0), document.fonts ? Promise.race([Promise.all(['400 20px "Titan One"', '600 15px "Baloo 2"', '800 15px "Baloo 2"'].map((f) => document.fonts.load(f, 'Aá0ěř'))), new Promise((r) => setTimeout(r, 3000))]).catch(() => {}) : 0]).then(() => { M.open(begin); requestAnimationFrame(frame); }, () => M.loading(true));

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hidden = Date.now(); if (run) U.save(); SK.audio.suspend(); }
    else if (hidden) { const s = (Date.now() - hidden) / 1000; hidden = 0; prev = performance.now(); if (run) { SK.audio.unlock(); if (!S.R.duel) welcomeBack(s); } }
  });
  addEventListener('pagehide', () => { if (run && !hidden) U.save(); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {}); // relativní cesta, funguje i v podadresáři
})(window);
