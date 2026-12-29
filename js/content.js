/* Looper – kouzla, úpravy, reakce, drahokamy, mazlíčci, výpravy, trhliny, bestiář a úspěchy (jen data a texty). */
(function (G) {
  'use strict';
  const SK = G.SK, t = SK.t;

  /* ---------- živly ----------
     res = rezonance: bonus za 2, 3 a 4 kouzla stejného živlu v sestavě */
  SK.EL = {
    fire: { n: 'Oheň|Fire', col: '#ff9455', res: ['skill', 10, 24, 45] },
    ice: { n: 'Led|Ice', col: '#8fdcff', res: ['def', 5, 10, 16] },
    volt: { n: 'Blesk|Lightning', col: '#ffe45a', res: ['as', 7, 15, 26] },
    nature: { n: 'Příroda|Nature', col: '#a6f07a', res: ['dot', 20, 45, 85] },
    dark: { n: 'Stín|Shadow', col: '#c78aff', res: ['ls', 0.4, 0.9, 1.6] },
    holy: { n: 'Světlo|Light', col: '#ffeeb0', res: ['regen', 0.4, 0.9, 1.6] },
    steel: { n: 'Ocel|Steel', col: '#cfd8ea', res: ['atk', 8, 19, 34] }
  };
  SK.ELS = Object.keys(SK.EL);
  SK.HARMONY = 60; // čtyři různé živly: o tolik % silnější reakce

  /* ---------- kouzla ----------
     t: hit = zásah, dot = v čase, buff, shield, heal, summon; m = násobek útoku; all = všem; hits = počet náhodných zásahů; exec = 2× pod 30 % života
     p = cena v stránkách, own = třída, která kouzlo umí od začátku */
  const sp = (el, i, n, o) => Object.assign({ el, i, n, p: 20 }, o);
  SK.SPELLS = {
    crush: sp('steel', 30, 'Drtivý úder|Crushing Blow', { own: 'warrior', t: 'hit', m: 4, cd: 8, mp: 25 }),
    warcry: sp('steel', 55, 'Válečný řev|War Cry', { own: 'warrior', t: 'buff', b: { atk: 40 }, s: 8, cd: 24, mp: 30 }),
    ironskin: sp('steel', 61, 'Železná kůže|Iron Skin', { own: 'warrior', t: 'shield', v: 30, s: 8, cd: 22, mp: 30 }),
    wrath: sp('holy', 64, 'Svatý hněv|Holy Wrath', { own: 'paladin', t: 'hit', m: 2.4, all: 1, heal: 8, cd: 8, mp: 25 }),
    bless: sp('holy', 39, 'Požehnání|Blessing', { own: 'paladin', t: 'heal', v: 35, cd: 16, mp: 30 }),
    aegis: sp('holy', 37, 'Aegis|Aegis', { own: 'paladin', t: 'buff', b: { def: 30, atk: 15 }, s: 8, cd: 24, mp: 30 }),
    fireball: sp('fire', 14, 'Ohnivá koule|Fireball', { own: 'mage', t: 'hit', m: 2.8, all: 1, dot: 0.4, cd: 7, mp: 28 }),
    iceshield: sp('ice', 26, 'Ledový štít|Ice Shield', { own: 'mage', t: 'shield', v: 35, s: 8, cd: 20, mp: 25 }),
    overload: sp('volt', 25, 'Přetížení|Overload', { own: 'mage', t: 'buff', b: { atk: 35, crit: 15 }, s: 8, cd: 26, mp: 35 }),
    plague: sp('nature', 56, 'Mor|Plague', { own: 'necro', t: 'dot', m: 0.6, s: 6, all: 1, cd: 8, mp: 24 }),
    drain: sp('dark', 27, 'Odsátí duše|Soul Drain', { own: 'necro', t: 'hit', m: 2.6, heal: 18, cd: 12, mp: 26 }),
    skeletons: sp('dark', 53, 'Kostlivci|Skeletons', { own: 'necro', t: 'summon', m: 0.7, s: 10, cd: 24, mp: 34 }),
    backstab: sp('steel', 0, 'Bodnutí|Backstab', { own: 'rogue', t: 'hit', m: 2.6, crit: 1, cd: 7, mp: 24 }),
    venom: sp('nature', 3, 'Jedové ostří|Poison Blade', { own: 'rogue', t: 'dot', m: 0.55, s: 7, cd: 11, mp: 22 }),
    shadowstep: sp('dark', 62, 'Stínový krok|Shadowstep', { own: 'rogue', t: 'buff', b: { as: 40, dodge: 20 }, s: 7, cd: 24, mp: 30 }),
    arrows: sp('steel', 29, 'Déšť šípů|Arrow Rain', { own: 'hunter', t: 'hit', m: 2.2, all: 1, cd: 7, mp: 24 }),
    hawkeye: sp('nature', 58, 'Sokolí oko|Hawk Eye', { own: 'hunter', t: 'buff', b: { crit: 25, critd: 30 }, s: 8, cd: 24, mp: 30 }),
    trap: sp('steel', 20, 'Past|Trap', { own: 'hunter', t: 'hit', m: 2, stun: 2.5, cd: 14, mp: 24 }),
    /* volná kouzla: naučí se je kdokoli */
    ignite: sp('fire', 21, 'Vznícení|Ignite', { p: 8, t: 'dot', m: 0.85, s: 5, cd: 9, mp: 22 }),
    icelance: sp('ice', 4, 'Ledové kopí|Ice Lance', { p: 8, t: 'hit', m: 2.9, stun: 1, cd: 9, mp: 24 }),
    chain: sp('volt', 7, 'Řetězový blesk|Chain Lightning', { p: 8, t: 'hit', m: 0.95, hits: 4, cd: 7, mp: 24 }),
    gift: sp('nature', 35, 'Dar lesa|Gift of the Forest', { p: 8, t: 'heal', v: 24, cd: 11, mp: 20 }),
    sunray: sp('holy', 34, 'Sluneční paprsek|Sunray', { p: 14, t: 'hit', m: 3, heal: 4, cd: 8, mp: 24 }),
    blades: sp('steel', 18, 'Vír čepelí|Blade Storm', { p: 14, t: 'hit', m: 0.65, hits: 7, cd: 9, mp: 26 }),
    fortune: sp('nature', 45, 'Štěstěna|Fortune', { p: 14, t: 'buff', b: { gold: 60, drop: 30 }, s: 12, cd: 28, mp: 28 }),
    fireaura: sp('fire', 19, 'Ohnivá aura|Fire Aura', { p: 20, t: 'buff', b: { as: 25, atk: 20 }, s: 9, cd: 24, mp: 30 }),
    bomb: sp('fire', 28, 'Tři bomby|Triple Bomb', { p: 20, t: 'hit', m: 3, all: 1, cd: 11, mp: 32 }),
    vines: sp('nature', 57, 'Trnité liány|Thorny Vines', { p: 20, t: 'dot', m: 0.45, s: 7, all: 1, stun: 0.8, cd: 11, mp: 28 }),
    turret: sp('steel', 60, 'Automatická věž|Auto Turret', { p: 20, t: 'summon', m: 0.55, s: 14, cd: 25, mp: 32 }),
    pact: sp('dark', 52, 'Temný pakt|Dark Pact', { p: 28, t: 'buff', b: { atk: 65 }, hpc: 15, s: 8, cd: 22, mp: 15 }),
    blizzard: sp('ice', 59, 'Vánice|Blizzard', { p: 28, t: 'hit', m: 1.8, all: 1, stun: 1, cd: 12, mp: 32 }),
    reap: sp('dark', 9, 'Žnutí duší|Reap Souls', { p: 28, t: 'hit', m: 2.7, exec: 1, cd: 7, mp: 26 }),
    haste: sp('volt', 40, 'Zlom v čase|Time Warp', { p: 36, t: 'buff', b: { cd: 60 }, s: 9, cd: 28, mp: 30 }),
    golem: sp('ice', 22, 'Krystalový golem|Crystal Golem', { p: 36, t: 'summon', m: 1.05, s: 8, cd: 24, mp: 36 }),
    storm: sp('volt', 15, 'Bouře|Thunderstorm', { p: 45, t: 'hit', m: 0.75, hits: 10, cd: 14, mp: 38 }),
    judgement: sp('holy', 32, 'Boží soud|Judgement', { p: 45, t: 'hit', m: 2.6, all: 1, crit: 1, cd: 16, mp: 40 }),
    meteor: sp('fire', 65, 'Meteor|Meteor', { p: 60, t: 'hit', m: 6, all: 1, dot: 0.5, cd: 18, mp: 45 })
  };
  SK.SPELL_IDS = Object.keys(SK.SPELLS);
  SK.ownSpells = (cls) => SK.SPELL_IDS.filter((k) => SK.SPELLS[k].own === cls);
  const num = (x) => { const s = String(+x.toFixed(x < 10 ? 1 : 0)); return SK.lang && SK.lang() === 'cs' ? s.replace('.', ',') : s; }, P = (x) => num(x * 100);
  SK.spellText = function (q) {
    const o = [], all = t(q.all ? 'všem|to all' : 'cíli|to the target');
    if (q.t === 'hit') o.push(q.hits ? t(`${q.hits}× ${P(q.m)} % poškození náhodným cílům|${q.hits}× ${P(q.m)}% damage to random targets`) : `${P(q.m)} % ${t('poškození|damage')} ${all}`);
    if (q.t === 'dot') o.push(`${P(q.m)} % ${t('poškození za sekundu|damage per second')} ${all} ${t('na|for')} ${num(q.s)} s`);
    if (q.t === 'summon') o.push(`${t('Pomocník s|A helper with')} ${P(q.m)} % ${t('poškození za sekundu na|damage per second for')} ${num(q.s)} s`);
    if (q.t === 'shield') o.push(`${t('Štít za|Shield worth')} ${num(q.v)} % ${t('zdraví na|health for')} ${num(q.s)} s`);
    if (q.t === 'heal') o.push(`${t('Vyléčí|Heals')} ${num(q.v)} % ${t('zdraví|health')}`);
    if (q.t === 'buff') o.push(Object.keys(q.b).map((k) => `+${num(q.b[k])} % ${k === 'cd' ? t('rychlejší přebíjení|faster cooldowns') : t(SK.STAT[k]).toLowerCase()}`).join(', ') + ` ${t('na|for')} ${num(q.s)} s`);
    if (q.crit) o.push(t('vždy kritické|always critical')); if (q.exec) o.push(t('dvojnásobek pod 30 % života|double below 30% health'));
    if (q.stun) o.push(`${t('omráčí na|stuns for')} ${num(q.stun)} s`); if (q.dot) o.push(`${t('hoření|burning')} ${P(q.dot)} %/s ${t('na|for')} 4 s`);
    if (q.heal) o.push(`${t('vyléčí|heals')} ${num(q.heal)} %`); if (q.hpc) o.push(`${t('stojí|costs')} ${num(q.hpc)} % ${t('zdraví|health')}`); if (q.re) o.push(`${num(q.re * 100)}% ${t('šance na okamžité přebití|chance to recharge at once')}`);
    return o.join(', ');
  };
  /* úrovně kouzel rostou sesíláním */
  SK.SPELL_POW = 0.05; SK.MOD_AT = [3, 10]; // na které úrovni se otevře 1. a 2. úprava
  SK.spellNeed = (l) => Math.ceil(50 * SK.grow(1.28, l - 1));

  /* ---------- úpravy kouzel ----------
     ok = pro které typy; f mění výsledné kouzlo */
  const DMG = ['hit', 'dot', 'summon'], ALL = [...DMG, 'buff', 'shield', 'heal'];
  const boost = (q, k) => { if (q.m) q.m *= k; if (q.v) q.v *= k; if (q.b) { const b = {}; for (const x in q.b) b[x] = q.b[x] * (1 + (k - 1) * 0.7); q.b = b; } };
  SK.MODS = {
    power: { n: 'Síla|Power', d: '+30 % účinku|+30% effect', ok: ALL, f: (q) => boost(q, 1.3) },
    quick: { n: 'Spěch|Haste', d: 'Přebíjení −24 %|Cooldown −24%', ok: ALL, f: (q) => { q.cd *= 0.76; } },
    cheap: { n: 'Úspora|Thrift', d: 'Mana −55 %|Mana −55%', ok: ALL, f: (q) => { q.mp *= 0.45; } },
    echo: { n: 'Ozvěna|Echo', d: '25% šance hned přebít|25% chance to recharge', ok: ALL, f: (q) => { q.re = 0.25; } },
    blood: { n: 'Krev|Blood', d: 'Za 8 % zdraví, +25 %|Costs 8% health, +25%', ok: ALL, f: (q) => { q.mp = 0; q.hpc = (q.hpc || 0) + 8; boost(q, 1.25); } },
    long: { n: 'Výdrž|Duration', d: 'Trvá o 40 % déle|Lasts 40% longer', ok: ['dot', 'summon', 'buff', 'shield'], f: (q) => { q.s *= 1.4; } },
    leech: { n: 'Pijavice|Leech', d: 'Vyléčí 6 % zdraví|Heals 6% health', ok: [...DMG, 'buff'], f: (q) => { q.heal = (q.heal || 0) + 6; } },
    wide: { n: 'Rozptyl|Spread', d: 'Zasáhne všechny, −35 %|Hits everyone, −35%', ok: ['hit', 'dot'], no: (q) => q.all || q.hits, f: (q) => { q.all = 1; q.m *= 0.65; } },
    focus: { n: 'Soustředění|Focus', d: 'Jen jeden cíl, +70 %|One target only, +70%', ok: ['hit', 'dot'], no: (q) => !q.all, f: (q) => { q.all = 0; q.m *= 1.7; } },
    multi: { n: 'Roztříštění|Splinter', d: 'O polovinu zásahů víc|Half again as many hits', ok: ['hit'], no: (q) => !q.hits, f: (q) => { q.hits = Math.round(q.hits * 1.5); } },
    burn: { n: 'Zážeh|Burn', d: 'Hoření 35 %/s na 4 s|Burns 35%/s for 4 s', ok: ['hit'], f: (q) => { q.dot = (q.dot || 0) + 0.35; } },
    chill: { n: 'Mráz|Chill', d: 'Omráčí o 0,8 s déle|Stuns 0.8 s longer', ok: ['hit', 'dot'], f: (q) => { q.stun = (q.stun || 0) + 0.8; } },
    exec: { n: 'Kat|Headsman', d: '2× poškození pod 30 % života|2× damage below 30% health', ok: ['hit'], no: (q) => q.exec, f: (q) => { q.exec = 1; q.m *= 0.9; } }
  };
  SK.modFits = (id, m) => { const q = SK.SPELLS[id], d = SK.MODS[m]; return !!d && d.ok.includes(q.t) && !(d.no && d.no(q)); };

  /* ---------- reakce: kouzlo nabije hrdinu živlem, kouzlo jiného živlu náboj odpálí ----------
     one/all = násobek útoku, dot+s = v čase, vul = cíl dostává víc, heal/sh = % zdraví, stun */
  SK.REACT = {
    'fire+ice': ['Výbuch páry|Steam Burst', { all: 1.4 }], 'fire+volt': ['Plazma|Plasma', { one: 1.3, crit: 1 }], 'fire+nature': ['Lesní požár|Wildfire', { dot: 0.45, s: 5, all: 1 }],
    'dark+fire': ['Pekelný oheň|Hellfire', { one: 2.4 }], 'fire+holy': ['Očista|Purge', { all: 0.9, heal: 6 }], 'fire+steel': ['Žhavá ocel|Molten Steel', { vul: 25, s: 5 }],
    'ice+volt': ['Supravodič|Superconductor', { vul: 35, s: 4 }], 'ice+nature': ['Zimní spánek|Hibernation', { stun: 1.6 }], 'dark+ice': ['Mrazivý stín|Frozen Shade', { one: 1.4, stun: 0.8 }],
    'holy+ice': ['Křišťálová záře|Crystal Glow', { sh: 14 }], 'ice+steel': ['Tříštění|Shatter', { one: 2.5 }], 'nature+volt': ['Bludný výboj|Stray Charge', { all: 1, stun: 0.5 }],
    'dark+volt': ['Černý blesk|Black Lightning', { one: 1.5, crit: 1 }], 'holy+volt': ['Hromobití|Thunderclap', { all: 1.5 }], 'steel+volt': ['Magnetický pulz|Magnetic Pulse', { all: 1.1, vul: 12, s: 4 }],
    'dark+nature': ['Hniloba|Decay', { dot: 0.9, s: 5 }], 'holy+nature': ['Obroda|Renewal', { heal: 12 }], 'nature+steel': ['Otrávený hrot|Poisoned Tip', { one: 1, dot: 0.6, s: 4 }],
    'dark+holy': ['Zatmění|Eclipse', { one: 3 }], 'dark+steel': ['Krvácení|Bleeding', { dot: 0.8, s: 5, heal: 3 }], 'holy+steel': ['Posvěcená čepel|Blessed Blade', { one: 1.5, sh: 6 }]
  };
  SK.REACT_KEYS = Object.keys(SK.REACT);
  SK.reactKey = (a, b) => [a, b].sort().join('+');
  SK.reactText = function (d) {
    const o = [];
    if (d.one) o.push(`${P(d.one)} % ${t('poškození cíli|damage to the target')}`); if (d.all && !d.dot) o.push(`${P(d.all)} % ${t('poškození všem|damage to all')}`);
    if (d.dot) o.push(`${P(d.dot)} %/s ${t(d.all ? 'všem|to all' : 'cíli|to the target')} ${t('na|for')} ${d.s} s`); if (d.crit) o.push(t('vždy krit|always crits'));
    if (d.vul) o.push(`${t('cíl dostává|target takes')} +${d.vul} % ${t('na|for')} ${d.s} s`); if (d.stun) o.push(`${t('omráčení|stun')} ${num(d.stun)} s`);
    if (d.heal) o.push(`${t('vyléčí|heals')} ${d.heal} %`); if (d.sh) o.push(`${t('štít|shield')} ${d.sh} %`); return o.join(', ');
  };
  /* kdy se kouzlo sesílá */
  SK.WHEN = ['Samo podle situace|Smart', 'Pořád|Always', 'Jen elita a boss|Elites and bosses', 'Pod 50 % zdraví|Below 50% health'];

  /* ---------- drahokamy ---------- */
  SK.GEMS = {
    ruby: { n: 'Rubín|Ruby', st: 'atk', v: 3 }, emerald: { n: 'Smaragd|Emerald', st: 'hp', v: 3 }, sapphire: { n: 'Safír|Sapphire', st: 'skill', v: 3.5 },
    topaz: { n: 'Topaz|Topaz', st: 'gold', v: 5 }, amethyst: { n: 'Ametyst|Amethyst', st: 'dot', v: 4 }, diamond: { n: 'Diamant|Diamond', st: 'critd', v: 4 }
  };
  SK.GEM_IDS = Object.keys(SK.GEMS); SK.GEM_MERGE = 3;
  SK.gemVal = (id, l) => SK.GEMS[id].v * l * (1 + 0.08 * (l - 1));

  /* ---------- mazlíčci: jeden z každé zóny, a = číslo tvora v atlasu ---------- */
  SK.PETS = [
    { a: 0, n: 'Slizoun|Slimey', st: 'hp', v: 8 }, { a: 1, n: 'Duchoun|Boo', st: 'dodge', v: 1.5 }, { a: 3, n: 'Křemílek|Quartz', st: 'skill', v: 8 }, { a: 3, n: 'Štípal|Pincer', st: 'critd', v: 9 }, { a: 3, n: 'Bahňák|Muddy', st: 'dot', v: 10 },
    { a: 3, n: 'Sněhulka|Snowy', st: 'as', v: 3 }, { a: 1, n: 'Zrníčko|Cog', st: 'gold', v: 12 }, { a: 3, n: 'Uhlík|Ember', st: 'atk', v: 8 }, { a: 1, n: 'Rarášek|Impy', st: 'crit', v: 2 }, { a: 1, n: 'Okoun|Peeper', st: 'drop', v: 7 }
  ];
  SK.petStars = [1, 3, 6, 11, 18, 28, 42, 62, 90, 130]; // kolik kusů stopy je potřeba na hvězdu
  SK.petNeed = (l) => Math.ceil(60 * SK.grow(1.22, l - 1));

  /* ---------- výpravy (běží i při vypnuté hře) ---------- */
  SK.EXP = {
    mine: { n: 'Důl|Mine', d: 'prach, ruda, esence|dust, ore, essence', i: 'ore' },
    library: { n: 'Knihovna|Library', d: 'stránky kouzel|spell pages', i: 'page' },
    vault: { n: 'Hrobka|Tomb', d: 'drahokamy a klíče|gems and keys', i: 'key' },
    trail: { n: 'Stopa|Trail', d: 'stopy mazlíčků|pet tracks', i: 'track' }
  };
  SK.EXPH = [0.5, 2, 8]; SK.EXPM = [1, 3.2, 10];

  /* ---------- trhliny ---------- */
  SK.RIFT = { need: 20, time: 90, floor: (d) => 6 + 4 * d, mods: [
    { n: 'Zuřivost|Fury', d: 'nepřátelé útočí o 40 % silněji|enemies hit 40% harder', atk: 1.4 }, { n: 'Tlustá krev|Thick Blood', d: 'nepřátelé mají o 35 % víc zdraví|enemies have 35% more health', hp: 1.35 },
    { n: 'Spěch|Hurry', d: 'o 15 s méně času|15 s less time', time: -15 }, { n: 'Mlha|Fog', d: 'nepřátelé uhýbají 15 % ran|enemies dodge 15% of hits', dodge: 15 }, { n: 'Krunýř|Shell', d: 'nepřátelé mají 20 % obrany|enemies have 20% defense', def: 20 }] };
  SK.riftMod = (d) => SK.RIFT.mods[(d * 7 + 3) % 5];

  /* ---------- bestiář ---------- */
  SK.BEAST = [25, 100, 400, 1500, 5000, 15000, 50000]; SK.BEASTB = [1, 3, 8, 20, 50, 120, 300]; // bossů stačí míň
  SK.BEASTV = 0.3;
  SK.beastRank = (n, boss) => { const l = boss ? SK.BEASTB : SK.BEAST; let r = 0; while (r < l.length && n >= l[r]) r++; return r; };
  SK.beastName = (z, a) => (a === 6 ? SK.ZONES[z].boss : a === 5 ? SK.ZONES[z].elite[1] : SK.ZONES[z].mobs[a][1]);

  /* ---------- úspěchy: každý má nekonečně stupňů, stupeň = +1 % útoku a zdraví navždy ---------- */
  SK.ACH = {
    kills: { n: 'Zabití|Kills', b: 100, g: 2.2 }, bosses: { n: 'Bossové|Bosses', b: 3, g: 1.9 }, floor: { n: 'Nejvyšší patro|Highest floor', b: 10, add: 10 },
    casts: { n: 'Seslaná kouzla|Spells cast', b: 100, g: 2.2 }, reacts: { n: 'Reakce|Reactions', b: 40, g: 2.1 }, items: { n: 'Nalezená výbava|Gear found', b: 25, g: 2 },
    forged: { n: 'Údery kovadliny|Anvil strikes', b: 25, g: 2 }, rift: { n: 'Hloubka trhlin|Rift depth', b: 2, add: 2 }, gems: { n: 'Sloučené drahokamy|Gems merged', b: 5, g: 2 }, pets: { n: 'Hvězdy mazlíčků|Pet stars', b: 2, add: 3 }
  };
  SK.achNeed = (k, l) => { const d = SK.ACH[k]; return d.add ? d.b + d.add * l : Math.ceil(d.b * SK.grow(d.g, l) / (l > 2 ? 10 : 1)) * (l > 2 ? 10 : 1); };
  if (typeof module !== 'undefined') module.exports = SK;
})(typeof window !== 'undefined' ? window : globalThis);
