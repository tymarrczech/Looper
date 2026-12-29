/* Looper – obrázky vypečené z modelů hry Hordefall: načítání, dobarvení kůže a vlasů, ikony pro UI. */
(function (G) {
  'use strict';
  const SK = G.SK, D = G.GFX, X = (SK.gfx = {});
  const IM = (X.im = {}), wait = {};
  X.img = (n) => wait[n] || (wait[n] = new Promise((ok) => { const i = new Image(); i.onload = () => { IM[n] = i; ok(i); }; i.onerror = () => { delete wait[n]; ok(null); }; i.src = 'gfx/' + n + '.webp'; }));
  X.core = ['body', 'helm', 'armor', 'gloves', 'boots', 'amulet', 'cape', 'weapon', 'icons', 'abil', 'misc', 'mini'];
  X.loadCore = function (cb) { let d = 0; return Promise.all(X.core.map((n) => X.img(n).then((i) => { d++; if (cb) cb(d / X.core.length); if (!i) throw new Error(n); }))); };
  X.zone = (z) => Promise.all(['en', 'boss', 'far', 'mid', 'gr'].map((n) => X.img(n + z)));
  X.zoneReady = (z) => ['en', 'boss', 'far', 'mid', 'gr'].every((n) => IM[n + z]);
  X.cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  X.mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

  /* díl těla: základ + kůže a vlasy obarvené podle vzhledu postavy */
  const tint = {};
  X.part = function (name, skin, hair) {
    const k = name + skin + hair; if (tint[k] !== undefined) return tint[k];
    const P = D.parts.body, b = P[name + '.b'] || P[name]; if (!b) return (tint[k] = null);
    const c = X.cv(b[2], b[3]), x = c.getContext('2d'); x.drawImage(IM.body, b[0], b[1], b[2], b[3], 0, 0, b[2], b[3]);
    for (const [s, col] of [['.s', skin], ['.h', hair]]) {
      const m = P[name + s]; if (!m) continue; const t = X.cv(m[2], m[3]), y = t.getContext('2d'); y.drawImage(IM.body, m[0], m[1], m[2], m[3], 0, 0, m[2], m[3]);
      y.globalCompositeOperation = 'multiply'; y.fillStyle = col; y.fillRect(0, 0, m[2], m[3]); y.globalCompositeOperation = 'destination-in'; y.drawImage(IM.body, m[0], m[1], m[2], m[3], 0, 0, m[2], m[3]);
      x.globalCompositeOperation = 'lighter'; x.drawImage(t, m[4] - b[4], m[5] - b[5]); x.globalCompositeOperation = 'source-over';
    }
    return (tint[k] = { c, x: b[4], y: b[5] });
  };
  /* ikony do HTML */
  const [IW, IH] = D.isz;
  X.icon = (n) => `<img class="ci" alt="" src="gfx/i_${n}.webp">`;
  X.item = (it) => { const p = D.icons[`${it.slot}.${it.kind}.${it.r}`] || [0, 0]; return `<i class="ii" style="background-size:${(IW / 92) * 100}% ${(IH / 92) * 100}%;background-position:${(p[0] / (IW - 92)) * 100}% ${(p[1] / (IH - 92)) * 100}%"></i>`; };
  X.abil = (i) => `<i class="ab" style="background-position:${((i % 12) / 11) * 100}% ${(Math.floor(i / 12) / 6) * 100}%"></i>`;
  X.svg = (n) => `<svg class="sv" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${D.svg[n] || ''}</svg>`;
  X.port = { paladin: 66, warrior: 69, necro: 68, hunter: 70, mage: 71, rogue: 74 };
})(window);
