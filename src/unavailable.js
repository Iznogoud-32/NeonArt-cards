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
.col .ul,.col .ulh{display:none}
`;
const DEF_PLAT = ['matter','mqtt','sonoff','shelly','meross_lan','tuya_local','nest_protect','smlight'];
const PLAT_NAMES = {matter:'Matter', mqtt:'MQTT', zha:'ZHA', sonoff:'Sonoff', shelly:'Shelly', meross_lan:'Meross', tuya_local:'Tuya', nest_protect:'Nest', smlight:'SMLIGHT', tapo_control:'Tapo', ring:'Ring', aarlo:'Arlo', hue:'Hue', esphome:'ESPHome', tplink:'TP-Link', switchbot:'SwitchBot'};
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

class NeonUnavailableCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); }
  static getStubConfig() { return {name: 'Capteurs indisponibles'}; }
  static getConfigElement() { return document.createElement('neonart-unavailable-card-editor'); }
  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'magenta', collapsible: true, include_diagnostic: true}, config);
    this._built = false; this._k = ''; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      if (!this._built) { this._build(); this._built = true; }
      const r = scanUna(h, this._c), k = JSON.stringify(r) + '|' + Math.floor(Date.now() / 60000);
      if (k === this._k) return;
      this._k = k; this._r = r; this._update();
    } catch (err) {
      console.error('neonart-unavailable-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-unavailable-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  getCardSize() { return 3; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }
  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2 + SLZB_CSS + UNA_CSS)}</style><ha-card style="--acc:${col(c.accent)}">
      <div class="hd${c.collapsible ? ' clk' : ''}" data-hero><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:lan-disconnect')}"></ha-icon></div>
        <div class="tx"><div class="ttl">${esc(c.name || 'Capteurs indisponibles')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      <div class="body cp"><div data-main style="display:flex;flex-direction:column;gap:10px"></div></div></ha-card>`;
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'nuna:' + (c.name || 'una'); let cl = c.default_state === 'collapsed';
      try { const v = localStorage.getItem(key); if (v !== null) cl = v === '1'; } catch (e) {}
      card.classList.toggle('col', cl);
      R.querySelector('[data-hero]').addEventListener('click', () => { const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {} });
    }
    R.addEventListener('click', e => {
      const u = e.target.closest && e.target.closest('[data-d]'); if (!u) return;
      if (u.dataset.d) { history.pushState(null, '', '/config/devices/device/' + u.dataset.d); window.dispatchEvent(new CustomEvent('location-changed', {detail: {replace: false}})); }
      else if (u.dataset.e) moreInfo(this, u.dataset.e);
    });
  }
  _pill(icon, label, val, color) {
    return `<span class="pill" style="--c:${color}"><ha-icon icon="${icon}"></ha-icon>${label ? `<small>${esc(label)}</small>` : ''}<b>${val}</b></span>`;
  }
  _update() {
    const R = this.shadowRoot, r = this._r, set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    const off = r.bad.filter(x => x.ids.length === x.n).length, part = r.bad.length - off, nEnt = r.bad.reduce((a, x) => a + x.ids.length, 0);
    set(R.querySelector('[data-st]'), `<span class="st2" style="--c:${r.bad.length ? (off ? P.red : P.amber) : P.green}">${r.bad.length ? r.bad.length + ' appareil' + (r.bad.length > 1 ? 's' : '') : 'Tout en ligne'}</span>`);
    let env = this._pill('mdi:devices', 'Surveillés', r.total, P.blue);
    env += this._pill('mdi:lan-disconnect', 'Hors ligne', off, off ? P.red : P.green);
    if (part) env += this._pill('mdi:alert-outline', 'Partiels', part, P.amber);
    env += this._pill('mdi:shape-outline', 'Entités', nEnt, nEnt ? P.amber : P.green);
    let html = `<div class="env">${env}</div>`;
    if (!r.bad.length) html += `<div class="okm ulh"><ha-icon icon="mdi:check-circle-outline"></ha-icon>Tous les capteurs domotiques répondent</div>`;
    else html += `<div class="sect ulh">Indisponibles</div><div class="ul">` + r.bad.map(x => {
      const full = x.ids.length === x.n, cc = full ? P.red : P.amber;
      return `<div class="ur" style="--c:${cc}" data-d="${esc(x.did)}" data-e="${esc(x.ids[0])}" title="${esc(x.ids.join('\n'))}"><ha-icon icon="${full ? 'mdi:lan-disconnect' : 'mdi:alert-outline'}"></ha-icon>
        <div class="n"><b>${esc(x.name)}</b><small>${esc([PLAT_NAMES[x.platform] || x.platform, x.model].filter(Boolean).join(' · '))}</small></div>
        <div class="r"><span class="bdg" style="--c:${cc}">${full ? 'Hors ligne' : x.ids.length + ' / ' + x.n}</span><em>${esc(ago(x.since))}</em></div></div>`;
    }).join('') + `</div>`;
    set(R.querySelector('[data-main]'), html);
  }
}

const TXT = {text:{}};
const SEL = a2 => ({select:{mode:'dropdown', options:a2.map(a => ({value:a[0], label:a[1]}))}});
const MAIN_KEYS = ['name','icon','subtitle','accent','platforms','exclude','include_diagnostic','collapsible','default_state'];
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
const DFLT = {accent:'magenta', default_state:'expanded'};
const TRUEDEF = ['collapsible','include_diagnostic'];

class NeonUnavailableCardEditor extends HTMLElement {
  setConfig(c) { const same = JSON.stringify(c) === this._last; this._config = c; if (!same || !this._rendered) this._render(); }
  set hass(h) { this._hass = h; this.querySelectorAll('ha-form').forEach(f => { f.hass = h; }); if (this._config && !this._rendered) this._render(); }
  _fire(c) { this._config = c; this._last = JSON.stringify(c); this.dispatchEvent(new CustomEvent('config-changed', {detail:{config:c}, bubbles:true, composed:true})); }
  _data() {
    const c = this._config, d = {};
    MAIN_KEYS.forEach(k => { if (c[k] !== undefined) d[k] = c[k]; });
    Object.keys(DFLT).forEach(k => { if (d[k] === undefined) d[k] = DFLT[k]; });
    TRUEDEF.forEach(k => { if (d[k] === undefined) d[k] = true; });
    if (d.platforms && !Array.isArray(d.platforms)) d.platforms = arr(d.platforms);
    if (d.exclude && !Array.isArray(d.exclude)) d.exclude = arr(d.exclude);
    return d;
  }
  _changed(v) {
    const c = Object.assign({}, this._config);
    MAIN_KEYS.forEach(k => {
      const x = v[k];
      if (x === undefined || x === null || x === '' || (Array.isArray(x) && !x.length) || (TRUEDEF.indexOf(k) >= 0 && x) || (k in DFLT && x === DFLT[k])) delete c[k]; else c[k] = x;
    });
    this._fire(c);
  }
  _render() {
    if (!this._config) return;
    this._rendered = true; this.innerHTML = '';
    const root = document.createElement('div'); root.className = 'hx-ed';
    const st = document.createElement('style'); st.textContent = EDITOR_CSS; root.appendChild(st);
    const f = document.createElement('ha-form');
    f.hass = this._hass; f.data = this._data(); f.schema = MAIN;
    f.computeLabel = s => LABELS[s.name] || s.name;
    f.addEventListener('value-changed', e => { e.stopPropagation(); this._changed(Object.assign(this._data(), e.detail.value)); });
    root.appendChild(f);
    this.appendChild(root);
  }
}
customElements.define('neonart-unavailable-card', NeonUnavailableCard);
customElements.define('neonart-unavailable-card-editor', NeonUnavailableCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-unavailable-card', name: 'NeonArt Unavailable Card', description: 'Appareils domotiques indisponibles, par intégration'});
})();
