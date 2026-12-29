/* Looper – hra funguje i bez připojení. Nejdřív síť (nová verze se projeví hned), jinak mezipaměť. */
const PREFIX = 'looper:' + self.registration.scope + ':';
const CACHE = PREFIX + '1.0.2';
const FILES = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'fonts/baloo-2-latin-600-normal.woff2', 'fonts/baloo-2-latin-800-normal.woff2', 'fonts/baloo-2-latin-ext-600-normal.woff2', 'fonts/baloo-2-latin-ext-800-normal.woff2', 'fonts/titan-one-latin-400-normal.woff2', 'fonts/titan-one-latin-ext-400-normal.woff2', 'gfx/abil.webp', 'gfx/amulet.webp', 'gfx/armor.webp', 'gfx/body.webp', 'gfx/boots.webp', 'gfx/boss0.webp', 'gfx/boss1.webp', 'gfx/boss2.webp', 'gfx/boss3.webp', 'gfx/boss4.webp', 'gfx/boss5.webp', 'gfx/boss6.webp', 'gfx/boss7.webp', 'gfx/boss8.webp', 'gfx/boss9.webp', 'gfx/cape.webp', 'gfx/en0.webp', 'gfx/en1.webp', 'gfx/en2.webp', 'gfx/en3.webp', 'gfx/en4.webp', 'gfx/en5.webp', 'gfx/en6.webp', 'gfx/en7.webp', 'gfx/en8.webp', 'gfx/en9.webp', 'gfx/far0.webp', 'gfx/far1.webp', 'gfx/far2.webp', 'gfx/far3.webp', 'gfx/far4.webp', 'gfx/far5.webp', 'gfx/far6.webp', 'gfx/far7.webp', 'gfx/far8.webp', 'gfx/far9.webp', 'gfx/gloves.webp', 'gfx/gr0.webp', 'gfx/gr1.webp', 'gfx/gr2.webp', 'gfx/gr3.webp', 'gfx/gr4.webp', 'gfx/gr5.webp', 'gfx/gr6.webp', 'gfx/gr7.webp', 'gfx/gr8.webp', 'gfx/gr9.webp', 'gfx/helm.webp', 'gfx/i_dust.webp', 'gfx/i_ess.webp', 'gfx/i_gold.webp', 'gfx/i_ore.webp', 'gfx/i_rune.webp', 'gfx/i_soul.webp', 'gfx/i_page.webp', 'gfx/i_track.webp', 'gfx/i_key.webp', 'gfx/i_g_ruby.webp', 'gfx/i_g_emerald.webp', 'gfx/i_g_sapphire.webp', 'gfx/i_g_topaz.webp', 'gfx/i_g_amethyst.webp', 'gfx/i_g_diamond.webp', 'gfx/mini.webp', 'gfx/icons.webp', 'gfx/mid0.webp', 'gfx/mid1.webp', 'gfx/mid2.webp', 'gfx/mid3.webp', 'gfx/mid4.webp', 'gfx/mid5.webp', 'gfx/mid6.webp', 'gfx/mid7.webp', 'gfx/mid8.webp', 'gfx/mid9.webp', 'gfx/misc.webp', 'gfx/weapon.webp', 'icons/icon-192.png', 'icons/icon-512.png', 'js/assets.js', 'js/audio.js', 'js/config.js', 'js/content.js', 'js/gfxdata.js', 'js/i18n.js', 'js/main.js', 'js/menu.js', 'js/renderer.js', 'js/save.js', 'js/systems.js', 'js/tree.js', 'js/treeui.js', 'js/ui.js', 'js/ui2.js'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
// maže jen vlastní staré mezipaměti, na github.io může běžet víc projektů
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(r).then((x) => { if (x.ok) cache.put(r, x.clone()); return x; });
    const hit = await cache.match(r, { ignoreSearch: true });
    if (!hit) return net.catch(async () => (r.mode === 'navigate' ? (await cache.match('./')) || Response.error() : Response.error()));
    const slow = new Promise((ok) => setTimeout(() => ok(hit), 2500)); // slabý signál: po 2,5 s mezipaměť
    return Promise.race([net.catch(() => hit), slow]);
  })());
});
