/* Looper – jazyky. Texty jsou psané přímo v kódu jako 'česky|English'; SK.t vybere tu správnou půlku. */
(function (G) {
  'use strict';
  const SK = (G.SK = G.SK || {});
  let lang = 'en';
  try { const s = G.localStorage && localStorage.getItem('looper.lang'); lang = s === 'cs' || s === 'en' ? s : /^(cs|sk)/i.test((G.navigator && navigator.language) || '') ? 'cs' : 'en'; } catch (e) { /* bez úložiště rozhodne jazyk prohlížeče */ }
  SK.lang = () => lang;
  SK.setLang = (l) => { lang = l; try { localStorage.setItem('looper.lang', l); } catch (e) { /* nic */ } if (G.document) document.documentElement.lang = l; };
  SK.t = (s) => { s = String(s); const i = s.indexOf('|'); return i < 0 ? s : lang === 'cs' ? s.slice(0, i) : s.slice(i + 1); };
})(typeof window !== 'undefined' ? window : globalThis);
