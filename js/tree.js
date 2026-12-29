/* Looper – strom dovedností. Skládá se vždy stejně, bez náhody, takže čísla uzlů v uložené hře platí. */
(function (G) {
  'use strict';
  const SK = G.SK;
  const T = (SK.tree = { V: 1, nodes: [], links: [], start: {}, adj: [] });
  /* hodnota malého uzlu v procentech */
  const VAL = { atk: 4, hp: 5, crit: 0.7, critd: 5, as: 1.4, gold: 5, drop: 2.5, ls: 0.1, def: 1, dodge: 0.6, skill: 5, dot: 6, xp: 2, splash: 2.5, boss: 4, luck: 3, regen: 0.12, cdr: 1, mp: 5 };
  T.VAL = VAL;
  /* pořadí po kruhu; roads = uzly na cestách; clusters = [význačný uzel, hlavní stat, vedlejší stat] */
  const SEC = [
    { c: 'warrior', roads: ['atk', 'hp', 'def', 'atk'], cl: [['Hrubá síla|Brute Force', 'atk', 'hp'], ['Tlustá kůže|Thick Skin', 'def', 'hp'], ['Drtič lebek|Skull Crusher', 'critd', 'atk'], ['Bitevní vřava|Fray of Battle', 'splash', 'atk'], ['Srdce medvěda|Heart of the Bear', 'hp', 'regen'], ['Krev a železo|Blood and Iron', 'atk', 'ls'], ['Zabiják obrů|Giant Slayer', 'boss', 'atk'], ['Neúnavný|Tireless', 'as', 'hp'], ['Pevnost|Fortress', 'def', 'def']],
      key: [['berserk', 'Berserk|Berserker', 'Čím méně zdraví, tím víc poškození (až +60 %). Maximum zdraví −15 %.|The less health, the more damage (up to +60%). Maximum health −15%.'], ['colossus', 'Kolos|Colossus', 'K útoku se přičte 4 % tvého maximálního zdraví.|Adds 4% of your maximum health to attack.'], ['titan', 'Titán|Titan', '+40 % zdraví, −15 % rychlosti útoku.|+40% health, −15% attack speed.']] },
    { c: 'paladin', roads: ['hp', 'def', 'regen', 'atk'], cl: [['Štít víry|Shield of Faith', 'def', 'hp'], ['Posvátná voda|Holy Water', 'regen', 'hp'], ['Kladivo spravedlnosti|Hammer of Justice', 'atk', 'def'], ['Světlo v temnotě|Light in the Dark', 'skill', 'regen'], ['Přísaha|The Oath', 'hp', 'boss'], ['Mučednictví|Martyrdom', 'hp', 'ls'], ['Trest hříšníků|Smite the Wicked', 'boss', 'skill'], ['Klid mysli|Peace of Mind', 'mp', 'cdr'], ['Nezlomná vůle|Unbreakable Will', 'hp', 'hp']],
      key: [['retri', 'Odplata|Retribution', 'Každý přijatý zásah vrátí útočníkovi 60 % tvého útoku.|Every hit you take returns 60% of your attack to the attacker.'], ['halo', 'Svatozář|Halo', 'Přebytečné léčení se mění ve štít, až do 30 % zdraví.|Excess healing becomes a shield, up to 30% of health.'], ['steadfast', 'Neochvějný|Steadfast', '+15 % obrany a strop obrany 85 %. Síla kritu −20 %.|+15% defense and the defense cap is 85%. Crit damage −20%.']] },
    { c: 'mage', roads: ['skill', 'mp', 'atk', 'cdr'], cl: [['Jiskra|Spark', 'skill', 'atk'], ['Hluboká studna|Deep Well', 'mp', 'skill'], ['Žár|Blaze', 'dot', 'skill'], ['Proud času|Flow of Time', 'cdr', 'mp'], ['Praskající vzduch|Crackling Air', 'splash', 'skill'], ['Zaostření|Focus', 'crit', 'skill'], ['Tajné písmo|Secret Script', 'xp', 'skill'], ['Bouřková koruna|Storm Crown', 'critd', 'skill'], ['Živelná zloba|Elemental Malice', 'atk', 'atk']],
      key: [['endless', 'Nekonečná mana|Endless Mana', 'Schopnosti nestojí manu, přebíjejí se o 35 % déle.|Abilities cost no mana but take 35% longer to recharge.'], ['glass', 'Skleněné dělo|Glass Cannon', '+60 % útoku, −40 % zdraví.|+60% attack, −40% health.'], ['archmage', 'Arcimág|Archmage', '+80 % síly schopností, obyčejné útoky −25 %.|+80% ability power, basic attacks −25%.']] },
    { c: 'necro', roads: ['dot', 'ls', 'hp', 'skill'], cl: [['Nákaza|Contagion', 'dot', 'skill'], ['Upíří stisk|Vampiric Grip', 'ls', 'atk'], ['Hniloba|Rot', 'dot', 'dot'], ['Pánev kostí|Bone Basin', 'hp', 'def'], ['Šepot mrtvých|Whisper of the Dead', 'skill', 'mp'], ['Sklizeň|Harvest', 'luck', 'gold'], ['Černá krev|Black Blood', 'ls', 'hp'], ['Kletba|Curse', 'boss', 'dot'], ['Věčný hlad|Eternal Hunger', 'xp', 'dot']],
      key: [['pact', 'Krvavá dohoda|Blood Pact', 'Vysávání života je dvojnásobné, zdraví se samo neobnovuje.|Life steal is doubled, health no longer regenerates.'], ['plague', 'Pán moru|Plague Lord', 'Poškození v čase +100 %, síla kritu −40 %.|Damage over time +100%, crit damage −40%.'], ['undeath', 'Druhá smrt|Second Death', 'Smrtelný zásah přežiješ s polovinou zdraví, jednou za 120 s.|Survive a fatal hit with half health, once every 120 s.']] },
    { c: 'rogue', roads: ['crit', 'as', 'dodge', 'critd'], cl: [['Slabina|Weak Spot', 'crit', 'critd'], ['Hbité prsty|Nimble Fingers', 'as', 'gold'], ['Kočičí krok|Cat Step', 'dodge', 'as'], ['Hluboký řez|Deep Cut', 'critd', 'dot'], ['Kapsář|Pickpocket', 'gold', 'drop'], ['Tanec čepelí|Blade Dance', 'as', 'splash'], ['Stínová clona|Shadow Veil', 'dodge', 'hp'], ['Ledová krev|Cold Blood', 'critd', 'critd'], ['Lovec hlav|Headhunter', 'boss', 'crit']],
      key: [['gambler', 'Hazardér|Gambler', 'Každý zásah způsobí náhodně 30–210 % poškození.|Every hit deals a random 30–210% of its damage.'], ['execute', 'Popravčí|Executioner', 'Nepřátelé pod 15 % života zemřou hned. Bossové pod 30 % dostávají +40 %.|Enemies below 15% health die at once. Bosses below 30% take +40% damage.'], ['shadow', 'Stínové tělo|Shadow Body', '+18 % úhybu, −20 % zdraví.|+18% dodge, −20% health.']] },
    { c: 'hunter', roads: ['as', 'crit', 'atk', 'drop'], cl: [['Pevná ruka|Steady Hand', 'crit', 'atk'], ['Rychlý toulec|Quick Quiver', 'as', 'atk'], ['Stopař|Tracker', 'drop', 'xp'], ['Průrazný šíp|Piercing Arrow', 'splash', 'crit'], ['Oko dravce|Predator Eye', 'critd', 'crit'], ['Lovecké štěstí|Hunter\'s Luck', 'luck', 'drop'], ['Divočina|Wilderness', 'hp', 'dodge'], ['Velká kořist|Big Game', 'boss', 'critd'], ['Vítr v zádech|Tailwind', 'as', 'as']],
      key: [['double', 'Dvojitý výstřel|Double Shot', '22% šance zaútočit dvakrát.|22% chance to attack twice.'], ['sniper', 'Ostrostřelec|Sharpshooter', '+70 % síly kritu, −18 % rychlosti útoku.|+70% crit damage, −18% attack speed.'], ['pack', 'Smečka|Wolfpack', '+45 % rozseku: každý úder zraní i ostatní nepřátele.|+45% cleave: every strike also hurts the other enemies.']] }
  ];
  /* vnější kruhy (1.0.1): přidávají se až za původní uzly, aby čísla ve starších uložených hrách platila dál */
  const OUT = {
    warrior: { cl: [["Železná vůle|Iron Will", "hp", "def"], ["Válečná mašina|War Machine", "atk", "as"], ["Zemětřesení|Earthquake", "splash", "critd"], ["Krvavá hostina|Blood Feast", "ls", "hp"], ["Přesila|Overpower", "boss", "critd"], ["Ocelové nervy|Nerves of Steel", "def", "regen"], ["Titánská páž|Titan Arm", "atk", "critd"], ["Bitevní zpěv|Battle Hymn", "skill", "atk"], ["Nezničitelný|Indestructible", "hp", "hp"], ["Smršť čepelí|Blade Storm", "as", "splash"], ["Pán bojiště|Lord of the Field", "xp", "atk"], ["Konec králů|Kingsbane", "boss", "boss"]],
      key: [["rampage", "Řádění|Rampage", "Každé zabití přidá +3 % poškození, až +30 %. Vydrží 8 s.|Each kill adds +3% damage, up to +30%. Lasts 8 s."], ["bulwark", "Živá hradba|Living Wall", "Každé 1 % obrany dává i +1 % útoku.|Every 1% defense also grants +1% attack."]] },
    paladin: { cl: [["Aura odvahy|Aura of Courage", "atk", "hp"], ["Svěcená ocel|Consecrated Steel", "skill", "def"], ["Milosrdenství|Mercy", "regen", "regen"], ["Strážce brány|Gatekeeper", "def", "boss"], ["Hlas zvonů|Voice of the Bells", "splash", "skill"], ["Poutník|Pilgrim", "xp", "gold"], ["Zlatá zbroj|Golden Armor", "def", "def"], ["Plamen víry|Flame of Faith", "dot", "skill"], ["Požehnaná krev|Blessed Blood", "hp", "regen"], ["Rozsudek|Verdict", "critd", "boss"], ["Modlitba|Prayer", "mp", "regen"], ["Věčná stráž|Eternal Watch", "hp", "def"]],
      key: [["zeal", "Zápal|Zeal", "Dokud máš přes 95 % zdraví, způsobuješ +30 % poškození.|While above 95% health you deal +30% damage."], ["bastion", "Bašta|Bastion", "Boj s elitou i bossem začínáš se štítem za 40 % zdraví.|You start elite and boss fights with a shield worth 40% health."]] },
    mage: { cl: [["Ohnivé srdce|Heart of Fire", "dot", "atk"], ["Mrazivá mysl|Frozen Mind", "mp", "def"], ["Řetězový blesk|Chain Lightning", "splash", "crit"], ["Runový kruh|Rune Circle", "skill", "cdr"], ["Astrální tělo|Astral Body", "dodge", "mp"], ["Prastaré vědění|Ancient Lore", "xp", "skill"], ["Meteorický roj|Meteor Swarm", "skill", "splash"], ["Zrcadla|Mirrors", "dodge", "skill"], ["Pohlcení|Absorption", "ls", "mp"], ["Kritické jádro|Critical Mass", "crit", "critd"], ["Časová smyčka|Time Loop", "cdr", "cdr"], ["Vládce živlů|Lord of Elements", "skill", "skill"]],
      key: [["echo", "Ozvěna|Echo", "25% šance, že se seslaná schopnost hned přebije.|25% chance that a cast ability recharges at once."], ["cataclysm", "Kataklyzma|Cataclysm", "Schopnosti mají +30 % šance na krit.|Abilities have +30% crit chance."]] },
    necro: { cl: [["Hniloba kostí|Bone Rot", "dot", "boss"], ["Temná smlouva|Dark Deal", "atk", "ls"], ["Pohřební rubáš|Burial Shroud", "def", "hp"], ["Morové hejno|Plague Swarm", "dot", "splash"], ["Zloděj duší|Soul Thief", "ls", "skill"], ["Hrobové zlato|Grave Gold", "gold", "luck"], ["Popel mrtvých|Ashes of the Dead", "hp", "dot"], ["Šílenství|Madness", "skill", "critd"], ["Krvavý měsíc|Blood Moon", "ls", "ls"], ["Prokletá čepel|Cursed Blade", "atk", "dot"], ["Brána stínů|Gate of Shadows", "cdr", "dot"], ["Konec světa|End of the World", "dot", "dot"]],
      key: [["reaper", "Žnec|Reaper", "Každé zabití vyléčí 4 % zdraví.|Every kill heals 4% health."], ["epidemic", "Epidemie|Epidemic", "Když nemocný nepřítel zemře, nákaza přeskočí na ostatní.|When an afflicted enemy dies, its effects jump to the others."]] },
    rogue: { cl: [["Tichý krok|Silent Step", "dodge", "crit"], ["Otrávené ostny|Poisoned Barbs", "dot", "as"], ["Rychlá smrt|Quick Death", "as", "critd"], ["Lupičský instinkt|Thief Instinct", "drop", "gold"], ["Pouliční rváč|Street Brawler", "atk", "dodge"], ["Krvácející rány|Bleeding Wounds", "dot", "crit"], ["Dvojí tvář|Two Faces", "luck", "crit"], ["Přízrak|Phantom", "dodge", "dodge"], ["Vražedný tanec|Murder Dance", "as", "as"], ["Černý trh|Black Market", "gold", "gold"], ["Slabé místo obra|Giant's Weakness", "boss", "critd"], ["Bezcitný|Heartless", "crit", "critd"]],
      key: [["assassin", "Úkladný vrah|Assassin", "První zásah do každého nepřítele je vždy kritický.|Your first hit on every enemy is always critical."], ["fingers", "Zlaté prsty|Golden Fingers", "+60 % zlata, +25 % kořisti, −10 % útoku.|+60% gold, +25% loot, −10% attack."]] },
    hunter: { cl: [["Vlčí instinkt|Wolf Instinct", "atk", "as"], ["Ocelové hroty|Steel Tips", "critd", "atk"], ["Sokolí letka|Falcon Wing", "splash", "as"], ["Lesní duch|Forest Spirit", "regen", "dodge"], ["Lovecká kronika|Hunting Chronicle", "xp", "boss"], ["Skryté stezky|Hidden Trails", "drop", "luck"], ["Déšť hrotů|Rain of Tips", "splash", "splash"], ["Trpělivé oko|Patient Eye", "crit", "boss"], ["Medvědí kožich|Bear Hide", "hp", "def"], ["Jedovaté šípy|Venom Arrows", "dot", "critd"], ["Trofeje|Trophies", "gold", "drop"], ["Král lovců|King of Hunters", "atk", "critd"]],
      key: [["volley", "Salva|Volley", "Každý pátý útok zasáhne všechny nepřátele za 160 %.|Every fifth attack hits all enemies for 160%."], ["patience", "Trpělivost|Patience", "Za každou vteřinu boje s nepřítelem +3 % poškození, až +40 %.|+3% damage for every second you fight an enemy, up to +40%."]] }
  };
  T.SEC = SEC;
  const N = T.nodes;
  const pos = (r, deg) => ({ x: Math.round(Math.sin(deg * Math.PI / 180) * r), y: Math.round(-Math.cos(deg * Math.PI / 180) * r) });
  function add(t, r, deg, sec, o) { const n = Object.assign({ id: N.length, t, sec, s: {} }, pos(r, deg), o); N.push(n); T.adj.push([]); return n; }
  function link(a, b) { if (a === b || T.adj[a.id].includes(b.id)) return; T.adj[a.id].push(b.id); T.adj[b.id].push(a.id); T.links.push([a.id, b.id]); }
  const small = (k, m) => ({ [k]: +(VAL[k] * (m || 1)).toFixed(2) });
  const near = (list, n) => list.reduce((b, x) => ((x.x - n.x) ** 2 + (x.y - n.y) ** 2 < (b.x - n.x) ** 2 + (b.y - n.y) ** 2 ? x : b));

  const hub = add('n', 0, 0, 0, { name: 'Jádro stínu|Shadow Core', s: { atk: 8, hp: 8, xp: 4 } });
  const ring = (r, per) => { const l = []; for (let s = 0; s < 6; s++) for (let i = 0; i < per; i++) l.push(add('s', r, s * 60 - 30 + (i + 0.5) * (60 / per), s, { s: small(SEC[s].roads[i % 4]) })); l.forEach((n, i) => link(n, l[(i + 1) % l.length])); return l; };
  const starts = SEC.map((d, s) => { const st = add('c', 190, s * 60, s, { cls: d.c }); T.start[d.c] = st.id; const sp = add('s', 95, s * 60, s, { s: small('hp') }); link(hub, sp); link(sp, st); return st; });
  const r0 = ring(300, 4), r1 = ring(630, 8), r2 = ring(960, 12);
  SEC.forEach((d, s) => {
    const A = s * 60; link(starts[s], r0[s * 4 + 1]); link(starts[s], r0[s * 4 + 2]);
    const trunk = (from, to, a, r) => { const l = r.map((q, i) => add('s', q, A + a, s, { s: small(d.roads[(i + (a > 0 ? 1 : 2)) % 4]) })); link(near(from, l[0]), l[0]); l.reduce((p, n) => (link(p, n), n)); link(l[l.length - 1], near(to, l[l.length - 1])); return l; };
    const t0 = trunk(r0, r1, 0, [385, 465, 545]), t1 = [...trunk(r1, r2, -10, [715, 795, 875]), ...trunk(r1, r2, 10, [715, 795, 875])];
    const cluster = (i, r, a, inner, outer) => {
      const [name, k1, k2] = d.cl[i], c = add('n', r, A + a, s, { name, k1, s: k1 === k2 ? small(k1, 5.5) : Object.assign(small(k1, 3.5), small(k2, 2.5)) }), l = [];
      for (let q = 0; q < 6; q++) { const g = q * Math.PI / 3 + (A + a) * Math.PI / 180, n = add('s', 0, 0, s, { x: Math.round(c.x + Math.sin(g) * 52), y: Math.round(c.y - Math.cos(g) * 52), s: small(q % 2 ? k2 : k1) }); l.push(n); }
      l.forEach((n, q) => link(n, l[(q + 1) % 6])); link(l[0], c); link(l[3], c); // k význačnému uzlu se jde přes kruh
      const e = near(l, near(inner, c)); link(e, near(inner, c));
      if (outer) link(near(l, near(outer, c)), near(outer, c));
      return l;
    };
    cluster(0, 465, -17, t0, r1); cluster(1, 465, 17, t0, r1);
    cluster(2, 795, -21, t1, r2); cluster(3, 795, 0, t1, r2); cluster(4, 795, 21, t1, r2);
    const o = [cluster(5, 1110, -23, r2), cluster(6, 1110, -8, r2), cluster(7, 1110, 8, r2), cluster(8, 1110, 23, r2)];
    const key = (i, r, a, from) => { const [k, name, desc] = d.key[i], n = add('k', r, A + a, s, { k, name, desc }); link(near(from, n), n); };
    key(0, 530, 30, r1); key(1, 1255, -15.5, [...o[0], ...o[1]]); key(2, 1255, 15.5, [...o[2], ...o[3]]);
    let p = near(r2, pos(1050, A + 30)); for (const r of [1045, 1135, 1225]) { const n = add('s', r, A + 30, s, { s: small(d.roads[r % 4]) }); link(p, n); p = n; }
    const inf = add('i', 1325, A + 30, s, { name: ['Věčná síla|Eternal Might', 'Věčný život|Eternal Life', 'Věčná moc|Eternal Power', 'Věčný mor|Eternal Plague', 'Věčná smrtelnost|Eternal Lethality', 'Věčný lov|Eternal Hunt'][s], s: small(['atk', 'hp', 'skill', 'dot', 'critd', 'atk'][s]) }); link(p, inf);
  });

  const r3 = ring(1500, 18), r4 = ring(1860, 22);
  SEC.forEach((d, s) => {
    const A = s * 60, o = OUT[d.c], keys = N.filter((n) => n.t === 'k' && n.sec === s), inf = N.find((n) => n.t === 'i' && n.sec === s);
    const chain = (from, to, pts) => { let p = from; for (const [r, a] of pts) { const n = add('s', r, A + a, s, { s: small(d.roads[Math.round(r + a + 99) % 4]) }); link(p, n); p = n; } link(p, near(to, p)); };
    chain(keys[1], r3, [[1345, -15.5], [1425, -15.5]]); chain(keys[2], r3, [[1345, 15.5], [1425, 15.5]]); chain(inf, r3, [[1412, 30]]); // z kraje původního stromu ven
    chain(near(r3, pos(1500, A)), r4, [[1590, 0], [1680, 0], [1770, 0]]); chain(near(r3, pos(1500, A + 30)), r4, [[1590, 30], [1680, 30], [1770, 30]]);
    [-24.5, -15, -6.5, 6.5, 15, 24.5].forEach((a, i) => { cluster2(o.cl[i], 1680, a, r3, r4); cluster2(o.cl[i + 6], 2035, a, r4); });
    o.key.forEach(([k, name, desc], i) => { const n = add('k', 2215, A + (i ? 11 : -11), s, { k, name, desc }), b = add('s', 2130, A + (i ? 11 : -11), s, { s: small(d.roads[0]) }); link(near(N.filter((q) => q.sec === s && q.t === 's' && Math.hypot(q.x, q.y) > 2050 && q !== b), b), b); link(b, n); });
    function cluster2([name, k1, k2], r, a, inner, outer) {
      const c = add('n', r, A + a, s, { name, k1, s: k1 === k2 ? small(k1, 7) : Object.assign(small(k1, 4.5), small(k2, 3.2)) }), l = [];
      for (let q = 0; q < 6; q++) { const g = q * Math.PI / 3 + (A + a) * Math.PI / 180; l.push(add('s', 0, 0, s, { x: Math.round(c.x + Math.sin(g) * 52), y: Math.round(c.y - Math.cos(g) * 52), s: small(q % 2 ? k2 : k1, 1.2) })); }
      l.forEach((n, q) => link(n, l[(q + 1) % 6])); link(l[0], c); link(l[3], c); link(near(l, near(inner, c)), near(inner, c)); if (outer) link(near(l, near(outer, c)), near(outer, c));
    }
  });

  /* nejkratší cesta od získaných uzlů k cíli (bez cizích startů) */
  T.path = function (own, start, goal) {
    if (own.has(goal)) return [];
    const from = new Map(), q = [start, ...own]; q.forEach((i) => from.set(i, -1));
    for (let h = 0; h < q.length; h++) {
      const i = q[h]; if (i === goal) break;
      for (const j of T.adj[i]) if (!from.has(j) && (N[j].t !== 'c')) { from.set(j, i); q.push(j); }
    }
    if (!from.has(goal)) return null;
    const p = []; for (let i = goal; i !== -1 && !own.has(i) && i !== start; i = from.get(i)) p.push(i);
    return p.reverse();
  };
  T.connected = function (own, start) {
    const seen = new Set([start]), q = [start];
    for (let h = 0; h < q.length; h++) for (const j of T.adj[q[h]]) if (own.has(j) && !seen.has(j)) { seen.add(j); q.push(j); }
    return [...own].every((i) => seen.has(i));
  };
})(typeof window !== 'undefined' ? window : globalThis);
