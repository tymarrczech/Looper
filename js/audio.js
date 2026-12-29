/* Looper – zvuky syntetizované přes Web Audio API, bez souborů. */
(function (G) {
  'use strict';
  const SK = G.SK;
  const A = (SK.audio = { on: true, vol: 0.6 });
  let ctx = null, out = null, noiseBuf = null;
  const last = {};

  A.unlock = function () { // volat z gesta uživatele (podmínka iOS i Chrome)
    if (!A.on) return;
    try {
      if (!ctx) {
        const C = G.AudioContext || G.webkitAudioContext; if (!C) return;
        ctx = new C();
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6;
        out = ctx.createGain(); out.gain.value = A.vol * 0.7; out.connect(comp); comp.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state !== 'running') { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
    } catch (e) { ctx = null; }
  };
  A.suspend = function () { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); };
  A.set = function (on, vol) { A.on = on; A.vol = vol; if (out) out.gain.value = vol * 0.7; if (!on) A.suspend(); };

  function env(t, a, d, v) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(out); return g;
  }
  function tone(type, f0, f1, dur, v, dl, a) {
    const t = ctx.currentTime + (dl || 0), o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    o.connect(env(t, a || 0.004, dur, v)); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(type, f0, f1, dur, v, dl, q) {
    const t = ctx.currentTime + (dl || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    s.connect(f); f.connect(env(t, 0.003, dur, v)); s.start(t, Math.random() * 0.2); s.stop(t + dur + 0.05);
  }
  const r = (a, b) => a + Math.random() * (b - a);
  const arp = (n, type, step, dur, v) => n.forEach((f, i) => tone(type, f, f, dur, v, i * step));

  const FX = {
    hit: [60, () => { noise('bandpass', r(900, 1400), 300, 0.07, 0.16); tone('triangle', r(150, 190), 70, 0.08, 0.16); }],
    crit: [80, () => { noise('highpass', 2600, 900, 0.12, 0.16); tone('square', r(500, 560), 120, 0.14, 0.09); tone('triangle', 130, 45, 0.2, 0.28); }],
    hurt: [140, () => { tone('sawtooth', 130, 60, 0.12, 0.08); noise('lowpass', 500, 120, 0.12, 0.16); }],
    kill: [70, () => { noise('lowpass', 1800, 150, 0.16, 0.15); }],
    coin: [90, () => { const f = r(1500, 1750); tone('square', f, f, 0.04, 0.025); tone('square', f * 1.5, f * 1.5, 0.09, 0.025, 0.045); }],
    drop0: [120, () => tone('triangle', 520, 700, 0.1, 0.09)],
    drop1: [120, () => arp([587, 880], 'triangle', 0.06, 0.14, 0.11)],
    drop2: [120, () => arp([587, 740, 1109], 'triangle', 0.07, 0.24, 0.13)],
    drop3: [120, () => { arp([523, 659, 784, 1047, 1319], 'triangle', 0.075, 0.4, 0.15); tone('sine', 131, 131, 0.8, 0.18); }],
    drop4: [120, () => { arp([440, 554, 659, 880, 1109, 1319, 1760], 'sawtooth', 0.07, 0.5, 0.07); tone('sine', 110, 55, 1.2, 0.3); }],
    level: [300, () => { arp([392, 523, 659, 784], 'square', 0.07, 0.2, 0.05); tone('sine', 196, 392, 0.4, 0.13); }],
    anvil: [60, () => { [2090, 3170, 4410].forEach((f, i) => tone('sine', f * r(0.99, 1.01), f, 0.5 - i * 0.12, 0.09 - i * 0.02)); noise('highpass', 5000, 3000, 0.04, 0.2); tone('triangle', 210, 90, 0.08, 0.25); }],
    fail: [100, () => { tone('sawtooth', 220, 70, 0.32, 0.09, 0.07); noise('lowpass', 900, 100, 0.25, 0.2, 0.07); }],
    burst: [100, () => { noise('bandpass', 300, 3200, 0.22, 0.32, 0, 0.8); tone('sawtooth', 90, 340, 0.2, 0.1); tone('sine', 120, 35, 0.4, 0.4, 0.06); }],
    heal: [100, () => arp([523, 659, 988], 'sine', 0.07, 0.35, 0.11)],
    rage: [100, () => { tone('sawtooth', 70, 210, 0.5, 0.14); noise('lowpass', 200, 1400, 0.5, 0.18); }],
    dot: [100, () => { noise('lowpass', 700, 200, 0.35, 0.2); tone('sine', 180, 90, 0.35, 0.16); }],
    boss: [300, () => { tone('sawtooth', 73, 55, 1.1, 0.17); tone('sawtooth', 77, 52, 1.1, 0.13); noise('lowpass', 300, 80, 1, 0.22); }],
    defeat: [300, () => { [330, 262, 196, 131].forEach((f, i) => tone('triangle', f, f * 0.94, 0.32, 0.13, i * 0.14)); }],
    unlock: [300, () => arp([392, 587, 784, 1175], 'triangle', 0.09, 0.45, 0.12)],
    salvage: [90, () => { noise('bandpass', 2400, 700, 0.16, 0.2, 0, 2); tone('triangle', 330, 160, 0.12, 0.1); }],
    click: [30, () => tone('triangle', 420, 300, 0.035, 0.07)],
    train: [35, () => { const f = r(640, 700); tone('triangle', f, f * 1.35, 0.07, 0.1); }],
    claim: [100, () => arp([659, 880, 1319], 'square', 0.055, 0.12, 0.04)],
    rebirth: [500, () => { arp([131, 196, 262, 392, 523, 784, 1047], 'sine', 0.13, 1.1, 0.13); noise('bandpass', 200, 4000, 1.6, 0.14, 0, 0.6); }]
  };
  A.play = function (n) {
    if (!A.on || !ctx || ctx.state !== 'running' || (G.document && document.hidden)) return;
    const f = FX[n]; if (!f) return;
    const now = performance.now(); if (now - (last[n] || -1e9) < f[0]) return; // brzda proti kulometu
    last[n] = now; try { f[1](); } catch (e) { /* zvuk nesmí shodit hru */ }
  };
})(window);
