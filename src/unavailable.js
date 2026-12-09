/* NeonArt Unavailable Card — appareils domotiques indisponibles — MIT */
(() => {
if (customElements.get('neonart-unavailable-card')) return;
const P = {cyan:'#22e3ff', magenta:'#ff3ea5', green:'#2bff88', amber:'#ffb547', purple:'#b57cff', red:'#ff5a6a', blue:'#4d8bff', grey:'#7b8ba0'};
const col = c => (c && P[c]) ? P[c] : (c || P.cyan);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fr = (v, d) => (v === null || v === undefined || isNaN(v)) ? '—' : Number(v).toLocaleString('fr-FR', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* tailles de police augmentées de deux crans (+2 px) */
const FS = s => String(s).replace(/font-size:\s*(\d+(?:\.\d+)?)px/g, (m, v) => 'font-size:' + (+v + 2) + 'px');

const moreInfo = (el, entityId) => { if (entityId) el.dispatchEvent(new CustomEvent('hass-more-info', {bubbles: true, composed: true, detail: {entityId}})); };

const CSS = `
:host{display:block}
*{box-sizing:border-box}
ha-card{position:relative;overflow:hidden;color:#dce9f6;border:1px solid rgba(120,190,255,.14);
 border-radius:var(--hx-radius-ctl,18px);box-shadow:0 8px 28px rgba(0,0,0,.45);
 background:var(--hx-panel-bg,linear-gradient(158deg,rgba(15,21,36,.97),rgba(7,10,18,.99)));
 font-family:var(--primary-font-family,system-ui,sans-serif);-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
ha-icon{--mdc-icon-size:18px;display:inline-flex}
.top,.env{position:relative;display:flex;align-items:center;gap:10px}
.ib{flex:0 0 38px;height:38px;border-radius:12px;display:grid;place-items:center;color:var(--acc);background:rgba(8,12,22,.55);border:1px solid color-mix(in srgb,var(--acc) 40%,transparent);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 0 16px color-mix(in srgb,var(--acc) 28%,transparent)}
.ib ha-icon{--mdc-icon-size:21px}
.tx{flex:1;min-width:0}
.ttl{font-size:14px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#f1f9ff;text-shadow:0 1px 8px rgba(0,0,0,.7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{font-size:11px;letter-spacing:.05em;color:#b9cde0;margin-top:2px;text-shadow:0 1px 6px rgba(0,0,0,.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.env{flex-wrap:wrap;gap:7px}
.pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:20px;font-size:12px;font-weight:600;background:rgba(8,12,22,.58);border:1px solid rgba(255,255,255,.13);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.pill ha-icon{--mdc-icon-size:15px;color:var(--c,var(--acc))}
.pill b{font-weight:700;color:var(--c,#fff);text-shadow:0 0 12px color-mix(in srgb,var(--c,transparent) 55%,transparent)}
.pill small{font-size:10px;opacity:.8}
.body{padding:12px 12px 14px;display:flex;flex-direction:column;gap:12px}
.hero.clk{cursor:pointer}
.chev{color:#cfe3f5;transition:transform .25s ease;flex:0 0 auto}
.col .chev{transform:rotate(-90deg)}

.d{--c:${P.cyan}}.u{--c:${P.magenta}}
.empty{padding:20px;text-align:center;color:#7b8ba0;font-size:12px}
`;


const CSS2 = `
.col .more{display:none}
.more{display:flex;flex-direction:column;gap:10px}
.pill[data-k]{cursor:pointer;transition:border-color .2s ease,transform .15s ease}
.pill[data-k]:hover{border-color:color-mix(in srgb,var(--c,var(--acc)) 70%,transparent)}
.pill[data-k]:active{transform:scale(.96)}
.mt[data-h]{cursor:pointer}.mt[data-h]:hover .h b{filter:brightness(1.25)}
.sect{display:flex;align-items:center;gap:8px;margin:0 2px;font-size:10px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#7b8ba0}
.sect:after{content:"";flex:1;height:1px;background:rgba(255,255,255,.07)}
.nodep{padding:12px;border-radius:12px;background:linear-gradient(180deg,#1a2233,#0d121c);border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.05),inset 0 -8px 18px rgba(0,0,0,.35);display:flex;flex-direction:column;gap:10px}
.mt{display:flex;flex-direction:column;gap:4px;min-width:0}
.mt .h{display:flex;align-items:baseline;justify-content:space-between;gap:6px;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#7b8ba0}
.mt .h b{font-size:13px;letter-spacing:0;color:var(--c);text-shadow:0 0 10px color-mix(in srgb,var(--c) 45%,transparent)}
.mt s{display:block;height:5px;border-radius:3px;background:rgba(255,255,255,.07);overflow:hidden;text-decoration:none}
.mt s i{display:block;height:100%;border-radius:3px;background:var(--c);box-shadow:0 0 7px var(--c);transition:width .6s ease}
.mt small{font-size:10.5px;color:#93a9c0}
.kv{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:11.5px;color:#93a9c0}
.kv span{display:inline-flex;align-items:center;gap:5px}
.kv ha-icon{--mdc-icon-size:14px}
.kv b{color:var(--c,#e6f2ff);font-weight:700}
`;
const SLZB_CSS = `
.hd{display:flex;align-items:center;gap:10px;padding:12px 14px}
.hd.clk{cursor:pointer}
.hd .tx{flex:1;min-width:0}
.st2{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:14px;font-size:11px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);border:1px solid color-mix(in srgb,var(--c) 35%,transparent);white-space:nowrap}
.cp{padding:0 12px 12px;gap:10px}
`;
const EDITOR_CSS = `.hx-up{display:flex;align-items:center;gap:10px;margin:0 0 12px}.hx-up button{cursor:pointer;border:1px solid var(--primary-color);background:transparent;color:var(--primary-color);border-radius:8px;padding:8px 12px;font:inherit}.hx-up span{font-size:12px;color:var(--secondary-text-color)}.hx-ed{display:block}.hx-ed ha-form{display:block;margin-bottom:6px}`;
const UNA_CSS = `
.hd{padding:12px 14px 18px}
.ul{display:flex;flex-direction:column;gap:2px}
.ur{display:grid;grid-template-columns:18px minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px;border-radius:10px;cursor:pointer;transition:background .15s}
.ur:hover{background:rgba(255,255,255,.04)}
.ur+.ur{border-top:1px solid rgba(255,255,255,.05)}
.ur>ha-icon{--mdc-icon-size:17px;color:var(--c)}
.ur .n{display:flex;flex-direction:column;gap:2px;min-width:0}
.ur .n b{font-size:12.5px;font-weight:700;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ur .n small{font-size:10.5px;color:#7b8ba0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ur .r{display:flex;flex-direction:column;align-items:flex-end;gap:3px}
.ur .r em{font-style:normal;font-size:10px;color:#93a9c0;white-space:nowrap}
.okm{display:flex;align-items:center;justify-content:center;gap:8px;padding:14px;border-radius:12px;font-size:12px;font-weight:600;color:${P.green};background:color-mix(in srgb,${P.green} 8%,transparent);border:1px solid color-mix(in srgb,${P.green} 25%,transparent)}
.okm ha-icon{--mdc-icon-size:18px}
.bdg{font-style:normal;font-size:9.5px;font-weight:700;letter-spacing:.06em;padding:2px 6px;border-radius:6px;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);white-space:nowrap}
.ur .ents{grid-column:2/4;display:flex;flex-wrap:wrap;gap:4px}
.ur .en{font-size:10.5px;color:#c9d6e4;padding:2px 7px;border-radius:6px;background:rgba(255,255,255,.05);border:1px solid color-mix(in srgb,var(--c) 30%,transparent);cursor:pointer;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ur .en:hover{background:color-mix(in srgb,var(--c) 16%,transparent);color:#fff}
.col .ul,.col .ulh{display:none}
`;
const DEF_PLAT = ['matter','mqtt','sonoff','shelly','meross_lan','tuya_local','nest_protect','nest_legacy','smlight'];
const PLAT_NAMES = {matter:'Matter', mqtt:'MQTT', zha:'ZHA', sonoff:'Sonoff', shelly:'Shelly', meross_lan:'Meross', tuya_local:'Tuya', nest_protect:'Nest', nest_legacy:'Nest', smlight:'SMLIGHT', tapo_control:'Tapo', ring:'Ring', aarlo:'Arlo', hue:'Hue', esphome:'ESPHome', tplink:'TP-Link', switchbot:'SwitchBot'};
const arr = v => v == null || v === '' ? [] : (Array.isArray(v) ? v : String(v).split(',').map(x => x.trim()).filter(Boolean));
const reOf = v => { if (!v) return null; try { return new RegExp(v, 'i'); } catch (e) { return null; } };
const ago = t => {
  if (isNaN(t)) return '';
  const m = Math.max(0, (Date.now() - t) / 60000);
  return m < 60 ? 'depuis ' + fr(m, 0) + ' min' : m < 1440 ? 'depuis ' + fr(m / 60, 0) + ' h' : 'depuis ' + fr(m / 1440, 0) + ' j';
};
/* appareils des intégrations surveillées, avec leurs entités indisponibles */
const scanUna = (hass, c) => {
  const E = hass.entities || {}, D = hass.devices || {}, S = hass.states || {};
  const plat = arr(c.platforms).length ? arr(c.platforms) : DEF_PLAT, ex = arr(c.exclude).map(reOf).filter(Boolean);
  const diag = c.include_diagnostic !== false, devs = {};
  Object.keys(E).forEach(id => {
    const e = E[id];
    if (e.hidden || plat.indexOf(e.platform) < 0) return;
    if (!diag && e.entity_category) return;
    const d = D[e.device_id] || {}, dn = d.name_by_user || d.name || id;
    if (ex.some(r => r.test(id) || r.test(dn))) return;
    const k = e.device_id || id, s = S[id];
    const x = devs[k] = devs[k] || {did: e.device_id || '', name: String(dn).replace(/\s+/g, ' ').trim(), model: [d.manufacturer, d.model].filter(Boolean).join(' '), platform: e.platform, n: 0, ids: [], since: NaN};
    x.n++;
    if (!s || s.state === 'unavailable') {
      x.ids.push(id);
      const t = s ? Date.parse(s.last_changed) : NaN;
      if (!isNaN(t) && (isNaN(x.since) || t < x.since)) x.since = t;
    }
  });
  const all = Object.keys(devs).map(k => devs[k]);
  return {total: all.length, plat, bad: all.filter(x => x.ids.length).sort((a, b) => (b.ids.length === b.n) - (a.ids.length === a.n) || a.name.localeCompare(b.name, 'fr'))};
};

/* image : chemin /local/…, URL, ou média Home Assistant (media-source://…, URL signée renouvelée) */
const loadImg = (card, v, cb) => {
  if (!v) return;
  if (!/^media-source:\/\//.test(v)) { cb(v); return; }
  v = v.replace(/^(media-source:\/\/[^/]+\/[^/]+)\/{2,}/, '$1/');
  card._imgU = card._imgU || {};
  if (card._imgU[v]) cb(card._imgU[v]);
  const go = n => {
    n = n || 0;
    if (!card._hass || !card.isConnected) { if (n < 20) setTimeout(() => go(n + 1), 500); return; }
    card._hass.callWS({type: 'media_source/resolve_media', media_content_id: v, expires: 86400}).then(r => { if (r && r.url) { card._imgU[v] = r.url; cb(r.url); } }).catch(() => { if (n < 5) setTimeout(() => go(n + 1), 3000); });
  };
  go(); clearInterval(card._imgT); card._imgT = setInterval(() => go(), 20 * 3600 * 1000);
};
const uploadRow = (ed, label, onDone) => {
  const w = document.createElement('div'); w.className = 'hx-up';
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
  const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none';
  const s = document.createElement('span');
  b.addEventListener('click', () => i.click());
  i.addEventListener('change', async () => {
    const f = i.files && i.files[0]; if (!f) return; s.textContent = 'Envoi…';
    try {
      const fd = new FormData(); fd.append('media_content_id', 'media-source://media_source/local/'); fd.append('file', f);
      const r = await ed._hass.fetchWithAuth('/api/media_source/local_source/upload', {method: 'POST', body: fd});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json(); s.textContent = '✓ ' + f.name; onDone(String(j.media_content_id).replace(/^(media-source:\/\/[^/]+\/[^/]+)\/{2,}/, '$1/'));
    } catch (e) { s.textContent = 'Échec de l’envoi (' + (e.message || e) + ')'; }
  });
  w.append(b, i, s); return w;
};
/* @include core/app-base.js */

class NeonUnavailableCard extends NeonAppBase {
  static getStubConfig() { return {name: 'Capteurs indisponibles'}; }
  static getConfigElement() { return document.createElement('neonart-unavailable-card-editor'); }
  getCardSize() { return 3; }
  _discover(h, c) { return scanUna(h, c); }
  _css() { return CSS + CSS2 + SLZB_CSS + UNA_CSS; }
  setConfig(config) { super.setConfig(config); this._k = ''; }
  /* pas de reconstruction : la liste est recalculée au plus une fois par minute ou à chaque changement */
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      if (!this._built) { this._build(); this._built = true; }
      const r = scanUna(h, this._c), k = JSON.stringify(r) + '|' + Math.floor(Date.now() / 60000);
      if (k === this._k) return;
      this._k = k; this._r = r; this._update();
    } catch (err) { this._fail(err); }
  }
  _title() { return this._c.name || 'Capteurs indisponibles'; }
  _click(e) {
    if (e.target.closest && e.target.closest('[data-en]')) return false; /* entité : fiche de l’entité */
    const u = e.target.closest && e.target.closest('[data-d]');
    if (u && u.dataset.d) { history.pushState(null, '', '/config/devices/device/' + u.dataset.d); window.dispatchEvent(new CustomEvent('location-changed', {detail: {replace: false}})); return true; }
    return false;
  }
  _pill(icon, label, val, color) {
    return `<span class="pill" style="--c:${color}"><ha-icon icon="${icon}"></ha-icon>${label ? `<small>${esc(label)}</small>` : ''}<b>${val}</b></span>`;
  }
  /* entités indisponibles d’un appareil, nommées sans le nom de l’appareil */
  _ents(x) {
    const S = this._hass.states, dn = x.name.toLowerCase();
    return x.ids.map(id => {
      const s = S[id], fn = String((s && s.attributes && s.attributes.friendly_name) || id).replace(/\s+/g, ' ').trim();
      const nm = fn.toLowerCase().indexOf(dn) === 0 && fn.length > dn.length ? fn.slice(dn.length).replace(/^[\s:·-]+/, '') : fn;
      return {id, name: nm.charAt(0).toUpperCase() + nm.slice(1)};
    }).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }
  _update() {
    const R = this.shadowRoot, r = this._r, set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    const off = r.bad.filter(x => x.ids.length === x.n).length, part = r.bad.length - off, nEnt = r.bad.reduce((a, x) => a + x.ids.length, 0);
    set(R.querySelector('[data-st]'), `<span class="st2" style="--c:${r.bad.length ? (off ? P.red : P.amber) : P.green}">${r.bad.length ? r.bad.length + ' appareil' + (r.bad.length > 1 ? 's' : '') : 'Tout en ligne'}</span>`);
    let env = this._pill('mdi:devices', 'Appareils suivis', r.total, P.blue);
    env += this._pill('mdi:lan-disconnect', 'Hors ligne', off, off ? P.red : P.green);
    if (part) env += this._pill('mdi:alert-outline', 'Partiels', part, P.amber);
    env += this._pill('mdi:shape-outline', 'Entités en panne', nEnt, nEnt ? P.amber : P.green);
    let html = `<div class="env">${env}</div>`;
    if (!r.bad.length) html += `<div class="okm ulh"><ha-icon icon="mdi:check-circle-outline"></ha-icon>Tous les capteurs domotiques répondent</div>`;
    else html += `<div class="sect ulh">Indisponibles</div><div class="ul">` + r.bad.map(x => {
      const full = x.ids.length === x.n, cc = full ? P.red : P.amber;
      return `<div class="ur" style="--c:${cc}" data-d="${esc(x.did)}" data-e="${esc(x.ids[0])}" title="${esc(x.ids.join('\n'))}"><ha-icon icon="${full ? 'mdi:lan-disconnect' : 'mdi:alert-outline'}"></ha-icon>
        <div class="n"><b>${esc(x.name)}</b><small>${esc([PLAT_NAMES[x.platform] || x.platform, x.model].filter(Boolean).join(' · '))}</small></div>
        <div class="r"><span class="bdg" style="--c:${cc}">${full ? 'Hors ligne' : x.ids.length + ' / ' + x.n}</span><em>${esc(ago(x.since))}</em></div>
        <div class="ents">${this._ents(x).map(o => `<span class="en" data-en data-e="${esc(o.id)}" title="${esc(o.id)}">${esc(o.name)}</span>`).join('')}</div></div>`;
    }).join('') + `</div>`;
    set(R.querySelector('[data-main]'), html);
  }
}
Object.assign(NeonUnavailableCard, {DEF: {accent: 'magenta', include_diagnostic: true}, KEY: 'nuna', KEYN: 'una', ICON: 'mdi:lan-disconnect', TITLE: 'Capteurs indisponibles'});

const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent',
  platforms:'Intégrations surveillées (vide = Matter, MQTT, Sonoff, Shelly, Meross, Tuya, Nest, SMLIGHT)', exclude:'À exclure (expressions régulières sur entité ou appareil)',
  include_diagnostic:'Compter aussi les entités de diagnostic / configuration', collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'platforms', selector:{select:{multiple:true, custom_value:true, options:Object.keys(PLAT_NAMES).map(k => ({value:k, label:PLAT_NAMES[k]}))}}},
  {name:'exclude', selector:{select:{multiple:true, custom_value:true, options:[]}}},
  {name:'include_diagnostic', selector:{boolean:{}}},
  {type:'grid', name:'', schema:[{name:'collapsible', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}
];
const DFLT = {accent:'magenta', default_state:'collapsed'};
const TRUEDEF = ['collapsible','include_diagnostic'];

class NeonUnavailableCardEditor extends NeonAppEditor {
  /* listes saisies en texte dans d’anciennes configurations */
  _data() {
    const d = super._data();
    if (d.platforms && !Array.isArray(d.platforms)) d.platforms = arr(d.platforms);
    if (d.exclude && !Array.isArray(d.exclude)) d.exclude = arr(d.exclude);
    return d;
  }
}
NeonUnavailableCardEditor.S = {schema: MAIN, labels: LABELS, dflt: DFLT, truedef: TRUEDEF};
customElements.define('neonart-unavailable-card', NeonUnavailableCard);
customElements.define('neonart-unavailable-card-editor', NeonUnavailableCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-unavailable-card', name: 'NeonArt Unavailable Card', description: 'Appareils domotiques indisponibles, par intégration'});
})();
