/* Looper – konfigurace, data a pomocné funkce (bez DOM, běží i v Node). */
(function (G) {
  'use strict';
  const SK = (G.SK = G.SK || {});
  if (!SK.t) SK.t = (x) => String(x).split('|')[0];
  const t = SK.t;

  SK.VERSION = '1.0.1';
  SK.SCHEMA = 2;                       // verze formátu uložené hry (viz save.js)
  SK.SAVE_KEY = 'looper.save';       // localStorage je společný pro celý účet github.io, proto vlastní prefix

  /* ---------- pomocné funkce ---------- */
  const SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  SK.fmt = function (n) {
    if (!isFinite(n)) return n > 0 ? '∞' : '0';
    const neg = n < 0 ? '-' : '';
    n = Math.abs(n);
    if (n < 1000) return neg + (n < 10 && n % 1 > 0.049 ? n.toFixed(1) : String(Math.floor(n)));
    let e = Math.floor(Math.log10(n) / 3 + 1e-9);
    let v = n / Math.pow(1000, e);
    if (v >= 999.5) { v = 1; e++; }
    if (e >= SUFFIX.length) return neg + n.toExponential(2).replace('e+', 'e');
    const s = v < 100 ? (Math.floor(v * 10) / 10).toFixed(1) : String(Math.floor(v));
    return neg + s + SUFFIX[e];
  };
  SK.pct = (n) => (n >= 1000 ? SK.fmt(n) : n % 1 && n < 100 ? n.toFixed(1) : String(Math.round(n))) + ' %';
  SK.time = function (s) {
    s = Math.max(0, Math.floor(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return h >= 48 ? Math.floor(h / 24) + ' d ' + (h % 24) + ' h' : h ? h + ' h ' + m + ' min' : m ? m + ' min' : s + ' s';
  };
  SK.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  SK.rnd = (a, b) => a + Math.random() * (b - a);
  SK.irnd = (a, b) => Math.floor(SK.rnd(a, b + 1));
  SK.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  SK.weighted = function (w) {
    let t = 0; for (const x of w) t += x;
    let r = Math.random() * t;
    for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; }
    return 0;
  };

  /* jednoduchá sběrnice událostí: systémy → vykreslování, zvuk, UI */
  const subs = {};
  SK.on = (ev, fn) => (subs[ev] = subs[ev] || []).push(fn);
  SK.emit = (ev, d) => { const l = subs[ev]; if (l) for (const f of l) f(d || {}); };

  /* ---------- vyvážení ---------- */
  SK.BAL = {
    floorsPerZone: 10, zonesPerTier: 10, perFloor: 24,
    mobHp: 20, mobHpGrow: 1.115, mobAtk: 2.4, mobAtkGrow: 1.1,
    eliteHp: 4, eliteAtk: 1.5, bossHp: 9, bossAtk: 1.8, bossTime: 45,
    gold: 3, goldGrow: 1.08, xp: 6, xpGrow: 1.07,
    gearGrow: 1.05, dropBase: 0.05, invBase: 40,
    trainCostGrow: 1.13,
    offlineMin: 10, offlineCapH: 8,
    maxAs: 5, prestigeFloor: 30, unlock: [1, 5, 12]
  };
  /* Nekonečná patra: od patra 500 se růst postupně zpomaluje, takže čísla nikdy nepřetečou. */
  SK.soft = (n) => (n <= 500 ? n : 500 * (1 + Math.log(n / 500)));
  SK.grow = (g, n) => Math.pow(g, SK.soft(n));

  /* ---------- zóny ---------- */
  SK.ZONES = [ // mobs: [číslo spritu, jméno]
    { name: "Šeptající les|Whispering Forest", col: '#8fd06a', mobs: [[0, "Sliz|Slime"], [1, "Netopýr|Bat"], [2, "Houbař|Mushroomer"], [3, "Šedý vlk|Grey wolf"], [4, "Dryáda|Dryad"]], elite: [5, "Lesní troll|Forest troll"], boss: "Prastarý ent|Ancient Ent" },
    { name: "Zapomenutý hřbitov|Forgotten Graveyard", col: '#a8b8e0', mobs: [[0, "Kostlivec|Skeleton"], [1, "Duch|Ghost"], [2, "Zombie|Zombie"], [3, "Ghúl|Ghoul"], [4, "Nekromant|Necromancer"]], elite: [5, "Hrobník|Gravedigger"], boss: "Lich|Lich" },
    { name: "Krystalové jeskyně|Crystal Caves", col: '#c792ff', mobs: [[0, "Drahokamový sliz|Gem slime"], [1, "Jeskynní netopýr|Cave bat"], [2, "Krystalová bytost|Crystal being"], [3, "Krystalový pavouk|Crystal spider"], [4, "Věštkyně|Seeress"]], elite: [5, "Krystalový golem|Crystal golem"], boss: "Krystalová královna|Crystal Queen" },
    { name: "Spalující poušť|Scorching Desert", col: '#f0c060', mobs: [[0, "Písečný sliz|Sand slime"], [1, "Sup|Vulture"], [2, "Mumie|Mummy"], [3, "Štír|Scorpion"], [4, "Písečná čarodějka|Sand witch"]], elite: [5, "Pískový golem|Sand golem"], boss: "Král štírů|Scorpion King" },
    { name: "Jedovatá bažina|Toxic Swamp", col: '#a8d860', mobs: [[0, "Ropucha|Toad"], [1, "Komár|Mosquito"], [2, "Utopenec|Drowned one"], [3, "Pijavice|Leech"], [4, "Bažinná ježibaba|Swamp hag"]], elite: [5, "Bahenní obr|Swamp giant"], boss: "Hydra|Hydra" },
    { name: "Mrazivé pláně|Frozen Plains", col: '#a8dcff', mobs: [[0, "Ledový sliz|Ice slime"], [1, "Ledová víla|Ice fairy"], [2, "Sněhový skřet|Snow goblin"], [3, "Mrazivý vlk|Frost wolf"], [4, "Ledová čarodějka|Ice witch"]], elite: [5, "Yetti|Yeti"], boss: "Mrazivý obr|Frost Giant" },
    { name: "Mosazné město|Brass City", col: '#e8b860', mobs: [[0, "Mosazný brouk|Brass beetle"], [1, "Parní dron|Steam drone"], [2, "Automat|Automaton"], [3, "Mechanický pes|Mechanical Dog"], [4, "Hodinář|Clockmaker"]], elite: [5, "Parní kolos|Steam colossus"], boss: "Hodinový titán|Clockwork Titan" },
    { name: "Sopečná kovárna|Volcanic Forge", col: '#ff8a4a', mobs: [[0, "Magmový sliz|Magma slime"], [1, "Ohnivý netopýr|Fire Bat"], [2, "Ohnivý skřet|Fire goblin"], [3, "Salamandr|Salamander"], [4, "Ohnivý šaman|Fire shaman"]], elite: [5, "Lávový golem|Lava Golem"], boss: "Magmový golem|Magma Golem" },
    { name: "Pekelná brána|Hell Gate", col: '#ff5f4a', mobs: [[0, "Pekelný sliz|Hell slime"], [1, "Ďáblík|Imp"], [2, "Démon|Demon"], [3, "Pekelný pes|Hellhound"], [4, "Kultista|Cultist"]], elite: [5, "Pekelný kolos|Hell colossus"], boss: "Démonický pán|Demon Lord" },
    { name: "Prázdnota|The Void", col: '#d07aff', mobs: [[0, "Prázdnotný sliz|Void slime"], [1, "Oko prázdnoty|Eye of the void"], [2, "Stín|Shadow"], [3, "Požírač|Devourer"], [4, "Kultista|Cultist"]], elite: [5, "Hrůza|Dread"], boss: "Pán prázdnoty|Lord of the Void" }
  ];
  SK.TIERS = ['', 'Noční můra|Nightmare', 'Peklo|Hell', 'Agónie|Agony', 'Zatracení|Damnation', 'Nicota|Oblivion'];
  SK.floorInfo = function (f) {
    const B = SK.BAL, per = B.floorsPerZone * B.zonesPerTier;
    const tier = Math.floor((f - 1) / per);
    const zone = Math.floor((f - 1) / B.floorsPerZone) % B.zonesPerTier;
    const local = ((f - 1) % B.floorsPerZone) + 1;
    return { tier, zone, local, type: local === 10 ? 'boss' : local === 5 ? 'elite' : 'mob' };
  };
  SK.tierName = (n) => (n <= 0 ? '' : n < SK.TIERS.length ? t(SK.TIERS[n]) : t('Nicota|Oblivion') + ' ' + (n - SK.TIERS.length + 2));

  /* ---------- statistiky ---------- */
  SK.STAT = {
    atk: 'Útok|Attack', hp: 'Zdraví|Health', crit: 'Šance na krit|Crit chance', critd: 'Síla kritu|Crit damage', as: 'Rychlost útoku|Attack speed', def: 'Obrana|Defense', dodge: 'Úhyb|Dodge', ls: 'Vysávání života|Life steal',
    regen: 'Obnova zdraví|Health regen', skill: 'Síla schopností|Ability power', cdr: 'Rychlejší přebíjení|Cooldown speed', mp: 'Obnova many|Mana regen', dot: 'Poškození v čase|Damage over time', splash: 'Rozsek|Cleave', boss: 'Poškození bossům|Boss damage',
    gold: 'Zlato|Gold', drop: 'Kořist|Loot', luck: 'Štěstí na raritu|Rarity luck', xp: 'Zkušenosti|Experience'
  };
  /* číslo ikony v atlasu gfx/abil.webp */
  SK.STATI = { atk: 36, hp: 38, crit: 58, critd: 12, as: 51, def: 61, dodge: 41, ls: 27, regen: 39, skill: 16, cdr: 40, mp: 3, dot: 21, splash: 30, boss: 53, gold: 44, drop: 46, luck: 45, xp: 47 };

  /* ---------- třídy ----------
     typ schopnosti: hit = zásah, buff, shield = štít, heal, dot = poškození v čase, summon = přisluhovači */
  SK.CLASSES = {
    warrior: { name: 'Válečník|Warrior', col: '#e8865a', cloth: '#7a3a34', weapons: [4, 8, 10, 5, 9, 11], text: 'Tvrdý boj zblízka. Vydrží nejvíc a drtí jednotlivé cíle.|Brutal melee. The toughest class, crushes single targets.',
      base: { atkM: 1, hpM: 1.2, as: 0.8, crit: 5, def: 10 }, skills: [
        { i: 30, n: 'Drtivý úder|Crushing Blow', t: 'hit', m: 4, cd: 8, mp: 25, d: '400 % poškození jednomu cíli|400% damage to one target' },
        { i: 55, n: 'Válečný řev|War Cry', t: 'buff', b: { atk: 40 }, s: 8, cd: 24, mp: 30, d: '+40 % poškození na 8 s|+40% damage for 8 s' },
        { i: 61, n: 'Železná kůže|Iron Skin', t: 'shield', v: 30, s: 8, cd: 22, mp: 30, d: 'Štít za 30 % zdraví na 8 s|Shield worth 30% health for 8 s' }] },
    paladin: { name: 'Paladin|Paladin', col: '#ffd36a', cloth: '#8a7440', weapons: [10, 5, 16, 11, 17], text: 'Svatý bojovník. Léčí se a skoro nepadne.|Holy knight. Heals himself and hardly ever falls.',
      base: { atkM: 0.92, hpM: 1.15, as: 0.8, crit: 5, def: 8, regen: 0.4 }, skills: [
        { i: 64, n: 'Svatý hněv|Holy Wrath', t: 'hit', m: 2.4, all: 1, heal: 8, cd: 8, mp: 25, d: '240 % poškození všem a vyléčí 8 % zdraví|240% damage to all and heals 8% health' },
        { i: 39, n: 'Požehnání|Blessing', t: 'heal', v: 35, cd: 16, mp: 30, d: 'Vyléčí 35 % zdraví|Heals 35% health' },
        { i: 37, n: 'Aegis|Aegis', t: 'buff', b: { def: 30, atk: 15 }, s: 8, cd: 24, mp: 30, d: '+30 % obrany a +15 % poškození na 8 s|+30% defense and +15% damage for 8 s' }] },
    mage: { name: 'Mág|Mage', col: '#7fd0ff', cloth: '#34508a', weapons: [12, 14, 13, 15], text: 'Ničivá kouzla na celou skupinu, ale křehké tělo.|Devastating spells for whole packs, but a fragile body.',
      base: { atkM: 1.25, hpM: 0.85, as: 0.7, crit: 5, skill: 25 }, skills: [
        { i: 14, n: 'Ohnivá koule|Fireball', t: 'hit', m: 2.8, all: 1, dot: 0.4, cd: 7, mp: 28, d: '280 % poškození všem a zapálení na 4 s|280% damage to all and burning for 4 s' },
        { i: 26, n: 'Ledový štít|Ice Shield', t: 'shield', v: 35, s: 8, cd: 20, mp: 25, d: 'Štít za 35 % zdraví na 8 s|Shield worth 35% health for 8 s' },
        { i: 25, n: 'Přetížení|Overload', t: 'buff', b: { atk: 35, crit: 15 }, s: 8, cd: 26, mp: 35, d: '+35 % poškození a +15 % šance na krit na 8 s|+35% damage and +15% crit chance for 8 s' }] },
    necro: { name: 'Černokněžník|Warlock', col: '#b06aff', cloth: '#2f5a48', weapons: [14, 12, 13, 6], text: 'Mor, kostlivci a vysávání života. Zabíjí pomalu a jistě.|Plague, skeletons and life drain. Kills slowly but surely.',
      base: { atkM: 1.05, hpM: 0.95, as: 0.72, crit: 5, dot: 25, ls: 0.6 }, skills: [
        { i: 56, n: 'Mor|Plague', t: 'dot', m: 0.6, s: 6, all: 1, cd: 8, mp: 24, d: '60 % poškození za sekundu všem na 6 s|60% damage per second to all for 6 s' },
        { i: 27, n: 'Odsátí duše|Soul Drain', t: 'hit', m: 2.6, heal: 18, cd: 12, mp: 26, d: '260 % poškození a vyléčí 18 % zdraví|260% damage and heals 18% health' },
        { i: 53, n: 'Kostlivci|Skeletons', t: 'summon', m: 0.7, s: 10, cd: 24, mp: 34, d: 'Přisluhovači 10 s způsobují 70 % poškození za sekundu|Minions deal 70% damage per second for 10 s' }] },
    rogue: { name: 'Zloděj|Rogue', col: '#ff7a8c', cloth: '#4a3066', weapons: [6, 18, 7, 19, 4], text: 'Rychlé dýky, kritické zásahy a úhyby.|Fast daggers, critical hits and dodging.',
      base: { atkM: 0.92, hpM: 0.92, as: 1.05, crit: 11, dodge: 6 }, skills: [
        { i: 0, n: 'Bodnutí|Backstab', t: 'hit', m: 2.6, crit: 1, cd: 7, mp: 24, d: '260 % poškození, vždy kritické|260% damage, always critical' },
        { i: 3, n: 'Jedové ostří|Poison Blade', t: 'dot', m: 0.55, s: 7, cd: 11, mp: 22, d: '55 % poškození za sekundu na 7 s|55% damage per second for 7 s' },
        { i: 62, n: 'Stínový krok|Shadowstep', t: 'buff', b: { as: 40, dodge: 20 }, s: 7, cd: 24, mp: 30, d: '+40 % rychlosti a +20 % úhybu na 7 s|+40% speed and +20% dodge for 7 s' }] },
    hunter: { name: 'Lovec|Hunter', col: '#a8d86a', cloth: '#4f6434', weapons: [0, 2, 1, 3], text: 'Střílí zdálky, kosí skupiny a nosí víc kořisti.|Shoots from afar, mows down packs and finds more loot.',
      base: { atkM: 0.96, hpM: 0.95, as: 0.95, crit: 8, drop: 10 }, skills: [
        { i: 29, n: 'Déšť šípů|Arrow Rain', t: 'hit', m: 2.2, all: 1, cd: 7, mp: 24, d: '220 % poškození všem|220% damage to all' },
        { i: 58, n: 'Sokolí oko|Hawk Eye', t: 'buff', b: { crit: 25, critd: 30 }, s: 8, cd: 24, mp: 30, d: '+25 % šance a +30 % síly kritu na 8 s|+25% crit chance and +30% crit damage for 8 s' },
        { i: 20, n: 'Past|Trap', t: 'hit', m: 2, stun: 2.5, cd: 14, mp: 24, d: '200 % poškození a omráčení na 2,5 s|200% damage and stuns for 2.5 s' }] }
  };
  SK.CLS = Object.keys(SK.CLASSES);
  SK.LOOK = {
    skin: ['#f0c8a0', '#d9a077', '#a86f48', '#6e4630', '#a9c49a', '#b8b4d0'],
    hair: ['Krátké|Short', 'Dlouhé|Long', 'Culík|Ponytail', 'Ježek|Spiky', 'Holá hlava|Bald', 'Krátké a vousy|Short and beard', 'Holá hlava a vousy|Bald and beard', 'Drdol|Bun'],
    hc: ['#2c2028', '#6b4028', '#c98a3c', '#a83a2c', '#e6e0d8', '#4a6cc0', '#8a3fa8']
  };

  /* ---------- výbava ---------- */
  SK.RAR = [
    { id: 'common', name: 'Běžný|Common', col: '#c3ccce', mult: 1, affix: 1, w: 80, mat: { dust: 1 } },
    { id: 'rare', name: 'Vzácný|Rare', col: '#52aaff', mult: 1.22, affix: 2, w: 17, mat: { dust: 2, ore: 1 } },
    { id: 'epic', name: 'Epický|Epic', col: '#bb82ff', mult: 1.5, affix: 3, w: 2.8, mat: { dust: 6, ore: 4, ess: 1 } },
    { id: 'legendary', name: 'Legendární|Legendary', col: '#ffab3a', mult: 1.95, affix: 4, w: 0.12, mat: { ore: 12, ess: 6, rune: 3 } },
    { id: 'mythic', name: 'Mýtický|Mythic', col: '#ff5470', mult: 2.6, affix: 5, w: 0.006, mat: { ess: 25, rune: 15 } }
  ];
  SK.MAT = { dust: 'Prach|Dust', ore: 'Ruda|Ore', ess: 'Esence|Essence', rune: 'Runy|Runes' };
  SK.SLOTS = ['weapon', 'helm', 'armor', 'cape', 'gloves', 'boots', 'ring', 'amulet'];
  SK.SLOT = {
    weapon: { name: 'Zbraň|Weapon', main: 'atk', base: 6, kinds: ["Krátký luk|Short bow", "Dlouhý luk|Longbow", "Lehká kuše|Light crossbow", "Těžká kuše|Heavy crossbow", "Krátký meč|Short sword", "Rytířský meč|Knight's sword", "Dýka|Dagger", "Zakřivená dýka|Curved dagger", "Dřevorubecká sekera|Woodcutter's axe", "Dvoubřitá sekera|Double-bladed axe", "Válečné kladivo|War hammer", "Kovářské kladivo|Smith's hammer", "Dubová hůl|Oak staff", "Runová hůl|Rune staff", "Vrbová hůlka|Willow wand", "Krystalová hůlka|Crystal wand", "Lovecké kopí|Hunting spear", "Válečné kopí|War spear", "Ocelové drápy|Steel claws", "Kované pěsti|Forged fists"] },
    helm: { name: 'Helma|Helmet', main: 'hp', base: 14, kinds: ["Železná přilba|Iron Kettle Helm", "Normanská přilba|Norman Helm", "Velká přilba|Great Helm", "Rohatá přilba|Horned Helm", "Okřídlená přilba|Winged Helm", "Saladová přilba|Sallet", "Korunní přilba|Crowned Helm", "Rytířská přilba s chocholem|Plumed Knight Helm"] },
    armor: { name: 'Zbroj|Armor', main: 'hp', base: 30, kinds: ["Kožená zbroj|Leather Armor", "Kroužková košile|Chainmail Shirt", "Prošívanice|Gambeson", "Brigantina|Brigandine", "Šupinová zbroj|Scale Armor", "Plátová zbroj|Plate Armor", "Paladinská zbroj|Paladin Plate", "Dračí zbroj|Dragon Armor"] },
    cape: { name: 'Plášť|Cloak', main: 'hp', base: 9, kinds: ["Cestovní plášť|Traveler Cloak", "Vlčí kožešina|Wolf Pelt", "Stínový plášť|Shadow Cloak", "Péřový plášť|Feather Cloak", "Královský plášť|Royal Mantle", "Plášť z uhlíků|Ember Cloak", "Zimní plášť|Winter Cloak", "Hvězdný plášť|Star Cloak"] },
    gloves: { name: 'Rukavice|Gloves', main: 'atk', base: 1.6, kinds: ["Kožené chrániče|Leather Bracers", "Kroužkové rukavice|Mail Gloves", "Lovecké nátepníky|Hunter's Vambraces", "Runové nátepníky|Rune Vambraces", "Plátové rukavice|Plate Gauntlets", "Drápové rukavice|Claw Gauntlets", "Štítová rukavice|Shield Gauntlet", "Ostnaté pěsti|Spiked Fists"] },
    boots: { name: 'Boty|Boots', main: 'hp', base: 9, kinds: ["Kožené boty|Leather Boots", "Okované holínky|Iron-shod Boots", "Lehké holeně|Light Greaves", "Jezdecké škorně|Riding Boots", "Okřídlené holeně|Winged Greaves", "Plátové holeně|Plate Greaves", "Ostnaté holeně|Spiked Greaves", "Dračí spáry|Dragon Talons"] },
    ring: { name: 'Prsten|Ring', main: 'atk', base: 1.6, kinds: ["Zlatý prsten|Gold Ring", "Rubínový prsten|Ruby Ring", "Safírový prsten|Sapphire Ring", "Smaragdový prsten|Emerald Ring", "Kostěný prsten|Bone Ring", "Hadí prsten|Serpent Ring", "Pečetní prsten|Signet Ring", "Prsten dvou měsíců|Ring of Two Moons"] },
    amulet: { name: 'Amulet|Amulet', main: 'atk', base: 1.6, kinds: ["Křišťálový přívěsek|Crystal pendant", "Měděný medailon|Copper medallion", "Kostěný talisman|Bone talisman", "Hvězdný amulet|Star amulet", "Plátový nákrčník|Plate Gorget", "Perlový náhrdelník|Pearl necklace", "Totem|Totem", "Oko|Eye"] }
  };
  SK.EPITHET = ['popela|of Ash', 'vlčí krve|of Wolf Blood', 'hlubin|of the Depths', 'tiché hrůzy|of Silent Dread', 'bouře|of the Storm', 'krkavců|of Ravens', 'staré krve|of Old Blood', 'pustiny|of the Wastes', 'půlnoci|of Midnight', 'padlých|of the Fallen', 'zimy|of Winter', 'hladu|of Hunger', 'přísahy|of the Oath', 'zapomnění|of Oblivion'];
  /* min/max v procentech při kvalitě 0–1; scale = roste s úrovní předmětu */
  SK.AFFIX = {
    atk: { min: 4, max: 10, scale: true }, hp: { min: 4, max: 10, scale: true },
    crit: { min: 0.8, max: 2.2 }, critd: { min: 5, max: 14, scale: true }, as: { min: 1, max: 3 },
    def: { min: 0.8, max: 2.2 }, dodge: { min: 0.4, max: 1.2 }, ls: { min: 0.1, max: 0.3 },
    skill: { min: 4, max: 11, scale: true }, boss: { min: 3, max: 9, scale: true },
    gold: { min: 4, max: 12, scale: true }, drop: { min: 2, max: 7 }, xp: { min: 2, max: 6 }
  };
  SK.AFFIX_KEYS = Object.keys(SK.AFFIX);

  /* ---------- trénink za zlato ---------- */
  /* st = statistika v %, v = přírůstek za úroveň, max = strop (bez něj jde trénovat donekonečna) */
  SK.TRAIN = {
    atk: { name: 'Útok|Attack', cost: 14, mult: true }, hp: { name: 'Zdraví|Health', cost: 14, mult: true },
    skill: { name: 'Schopnosti|Abilities', cost: 60, st: 'skill', v: 1.5 }, critd: { name: 'Síla kritu|Crit dmg', cost: 90, st: 'critd', v: 3 },
    regen: { name: 'Hojení|Regen', cost: 100, st: 'regen', v: 0.02, max: 100 }, gold: { name: 'Zlato|Gold', cost: 120, gold: true, v: 5 },
    boss: { name: 'Bossové|Boss dmg', cost: 150, st: 'boss', v: 1.5 }, def: { name: 'Obrana|Defense', cost: 180, st: 'def', v: 0.15, max: 100 },
    crit: { name: 'Šance kritu|Crit', cost: 220, st: 'crit', v: 0.15, max: 100 }, as: { name: 'Rychlost|Speed', cost: 260, st: 'as', v: 0.3, max: 100 },
    drop: { name: 'Kořist|Loot', cost: 400, st: 'drop', v: 0.5, max: 100 }, xp: { name: 'Zkušenosti|XP', cost: 400, st: 'xp', v: 0.5, max: 100 }
  };

  /* ---------- mistrovství (roste používáním, zůstává navždy) ---------- */
  SK.MASTERY = {
    kill: { name: 'Zabiják|Slayer', how: 'za každé zabití|for every kill', base: 120, desc: (l) => t(`+${l} % útoku|+${l}% attack`) },
    crit: { name: 'Popravčí|Executioner', how: 'za každý krit|for every crit', base: 150, desc: (l) => t(`+${2 * l} % síly kritu|+${2 * l}% crit damage`) },
    loot: { name: 'Sběrač|Collector', how: 'za každý nalezený předmět|for every item found', base: 12, desc: (l) => t(`+${l} % kořisti|+${l}% loot`) },
    forge: { name: 'Kovář|Smith', how: 'za každý úder do kovadliny|for every strike of the anvil', base: 8, desc: (l) => t(`+${(0.5 * Math.min(l, 30)).toFixed(1)} % šance na vylepšení (max 15 %)|+${(0.5 * Math.min(l, 30)).toFixed(1)}% upgrade chance (max 15%)`) },
    boss: { name: 'Lovec bossů|Boss Hunter', how: 'za každého bosse|for every boss', base: 3, desc: (l) => t(`+${2 * l} % poškození bossům|+${2 * l}% boss damage`) }
  };

  /* ---------- duše (prestige) ---------- */
  SK.SOUL = {
    might: { name: 'Duše síly|Soul of Might', cost: 1, grow: 1.3, max: Infinity, desc: (l) => t(`+${15 * l} % útoku|+${15 * l}% attack`) },
    life: { name: 'Duše života|Soul of Life', cost: 1, grow: 1.3, max: Infinity, desc: (l) => t(`+${15 * l} % zdraví|+${15 * l}% health`) },
    greed: { name: 'Duše hojnosti|Soul of Plenty', cost: 2, grow: 1.35, max: Infinity, desc: (l) => t(`+${20 * l} % zlata|+${20 * l}% gold`) },
    wisdom: { name: 'Duše poznání|Soul of Wisdom', cost: 2, grow: 1.4, max: Infinity, desc: (l) => t(`+${10 * l} % zkušeností|+${10 * l}% experience`) },
    path: { name: 'Paměť cesty|Memory of the Path', cost: 4, grow: 1.8, max: 20, desc: (l) => t(`Znovuzrození začíná na patře ${1 + 5 * l} (nejvýš v půlce rekordu)|Rebirth starts on floor ${1 + 5 * l} (at most half your record)`) },
    sleep: { name: 'Hluboký spánek|Deep Sleep', cost: 4, grow: 1.8, max: 8, desc: (l) => t(`Offline odměny až za ${8 + 2 * l} h|Offline rewards for up to ${8 + 2 * l} h`) },
    craft: { name: 'Žhavé jádro|Burning Core', cost: 4, grow: 1.7, max: 10, desc: (l) => t(`−${3 * l} % surovin na vylepšení, přeražení, výrobu i povýšení|−${3 * l}% materials for upgrading, rerolling, crafting and ascending`) }
  };
  SK.MILES = [
    { r: 1, text: 'Automatické nasazování lepší výbavy|Better gear equips itself' },
    { r: 2, text: 'Automatický trénink za zlato|Automatic gold training' },
    { r: 3, text: 'Rozklad dává o polovinu víc surovin|Salvaging gives 50% more materials' },
    { r: 5, text: 'Bossové nechávají o předmět víc|Bosses drop one more item' },
    { r: 10, text: 'Dvojnásobná šance na mýtickou raritu|Double chance for Mythic items' }
  ];

  /* ---------- zakázky ---------- */
  SK.CONTRACT = {
    kill: { text: (n) => t(`Zabij ${n} nepřátel|Slay ${n} enemies`), n: [60, 160] }, crit: { text: (n) => t(`Zasaď ${n} kritů|Land ${n} crits`), n: [20, 60] },
    loot: { text: (n) => t(`Najdi předměty: ${n}|Find items: ${n}`), n: [2, 6] }, salvage: { text: (n) => t(`Rozlož předměty: ${n}|Salvage items: ${n}`), n: [3, 8] },
    forge: { text: (n) => t(`Udeř ${n}× do kovadliny|Strike the anvil ${n}×`), n: [1, 4] }, train: { text: (n) => t(`Trénuj ${n}×|Train ${n}×`), n: [4, 12] },
    floor: { text: (n) => t(`Vyčisti patra: ${n}|Clear floors: ${n}`), n: [2, 5] }, skill: { text: (n) => t(`Sešli schopnosti: ${n}|Cast abilities: ${n}`), n: [25, 60] }
  };

  if (typeof module !== 'undefined') module.exports = SK;
})(typeof window !== 'undefined' ? window : globalThis);
