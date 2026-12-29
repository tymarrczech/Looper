# Looper

Nekonečné grind RPG na výšku pro mobil, česky i anglicky. Sesterská hra k [Hordefall](https://github.com/tymarrczech/Hordefall), ze které pochází grafika. Čisté HTML, CSS a JavaScript, bez serveru, knihoven a sestavování.

*An endless portrait idle grind RPG for mobile, in Czech and English. Sister game to [Hordefall](https://github.com/tymarrczech/Hordefall), which its art comes from. Plain HTML, CSS and JavaScript, no server, libraries or build step.*

- 6 tříd, vlastní vzhled a tři postavy vedle sebe
- hrdina bojuje sám a sám sesílá kouzla
- 37 kouzel sedmi živlů pro všechny třídy, 13 úprav, 21 reakcí mezi živly, bonusy za sladěnou sestavu a tři uložené sestavy
- časované trhliny, 10 mazlíčků, výpravy i při vypnuté hře, bestiář se 70 tvory, drahokamy a nekonečné úspěchy
- 10 zón s bossy, patra i úrovně bez konce
- 8 druhů výbavy v 5 raritách, všechno je vidět na postavě
- kovárna: vylepšování, přerážení, povyšování rarity, výroba a rozklad na suroviny
- strom s 1 465 uzly, 30 klíčovými schopnostmi a 6 nekonečnými uzly
- trénink 12 vlastností, rychlost hry 1×, 2× a 3×
- znovuzrození, zakázky, mistrovství, offline odměny

## Zveřejnění na GitHub Pages

1. V repozitáři otevři **Settings → Pages**.
2. V části *Build and deployment* nastav **Source: Deploy from a branch**, větev `main`, složku `/ (root)` a ulož.
3. Za minutu dvě poběží na `https://tymarrczech.github.io/Looper/`. Každý další push se zveřejní sám.

Kdo chce radši GitHub Actions: nastav **Source: GitHub Actions** a spusť **Actions → Deploy to GitHub Pages → Run workflow**.

## Struktura

| Soubor | Obsah |
| --- | --- |
| `js/config.js` | Data a vyvážení: třídy, zóny, výbava, duše, konstanty `BAL` |
| `js/content.js` | Kouzla, úpravy, reakce, drahokamy, mazlíčci, výpravy, trhliny, bestiář, úspěchy |
| `js/tree.js` | Strom dovedností (skládá se vždy stejně) |
| `js/systems.js` | Herní logika bez DOM |
| `js/save.js` | Tři pozice, migrace, export a import |
| `js/renderer.js`, `js/assets.js`, `js/gfxdata.js` | Aréna, skládání postavy z kloubů a výbavy, polohy v atlasech |
| `js/treeui.js`, `js/ui.js`, `js/ui2.js`, `js/menu.js` | Plátno stromu, panely, Kouzla a Svět, hlavní menu |
| `js/i18n.js` | Jazyky |
| `gfx/` | Obrázky vykreslené z 3D modelů Hordefallu |

## Úpravy

- **Tempo:** `SK.BAL` v `js/config.js`. Nejvíc mění `mobHpGrow` (růst života nepřátel), `perFloor` (nepřátel na patro) a `dropBase` (kořist). Potřebné zkušenosti počítá `S.xpNeed` v `js/systems.js`.
- **Texty:** píšou se přímo v kódu jako `'česky|English'`, správnou půlku vybere `SK.t`.
- **Formát uložené hry:** zvyš `SK.SCHEMA` a přidej krok do `MIGRATIONS` v `js/save.js`.
- **Změna stromu:** nové uzly přidávej až na konec, čísla starších pak platí dál. Když změníš stávající, zvyš `V` v `js/tree.js` a hráčům se body vrátí.
- **Nová verze:** přepiš číslo v `SK.VERSION` a v `CACHE` v `sw.js`. Nový soubor přidej i do `FILES` v `sw.js`.

Postup je v `localStorage` prohlížeče. Jinam ho přeneseš přes *Nastavení → Exportovat / Importovat*.

Písma Baloo 2 a Titan One: SIL Open Font License.
