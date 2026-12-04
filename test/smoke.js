/* Vérifie que dist/neonart-cards.js se charge sans erreur et déclare toutes les cartes. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const file = path.join(__dirname, '..', 'dist', process.argv[2] || 'neonart-cards.js');
const defined = new Map(), errors = [];
class El { attachShadow() { return {innerHTML: '', querySelector: () => null, querySelectorAll: () => [], addEventListener() {}}; } addEventListener() {} dispatchEvent() {} }
const ctx = {console: {log() {}, warn() {}, error: (...a) => errors.push(a.join(' '))}, HTMLElement: El, CustomEvent: class {}, setTimeout, clearTimeout, setInterval, clearInterval,
  customElements: {get: n => defined.get(n), define: (n, k) => { if (defined.has(n)) throw new Error('déjà défini : ' + n); defined.set(n, k); }},
  document: {createElement: () => new El(), querySelector: () => null}, localStorage: {getItem: () => null, setItem() {}}, location: {pathname: '/'}, history: {pushState() {}}, navigator: {}};
ctx.window = ctx; ctx.globalThis = ctx;
vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx, {filename: file});
const cards = (ctx.customCards || []).map(c => c.type);
const missing = cards.filter(n => !defined.has(n));
/* chaque carte sur la base commune doit déclarer ses valeurs par défaut (DEF), sinon setConfig les perd */
const noDef = cards.filter(n => n !== 'neonart-clock' && defined.has(n) && !defined.get(n).DEF);
missing.push(...noDef.map(n => n + ' (DEF manquant)'));
console.log(`${path.basename(file)} : ${defined.size} éléments déclarés, ${cards.length} cartes, ${errors.length} erreur(s)`);
if (errors.length || missing.length || cards.length < 37) { console.error(errors.concat(missing.map(n => 'non déclarée : ' + n)).join('\n')); process.exit(1); }
