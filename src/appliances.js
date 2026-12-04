/* NeonArt Appliance Cards — lave-vaisselle, lave-linge, aspirateur robot — MIT */
(() => {
if (customElements.get('neonart-dishwasher-card')) return;
const P = {cyan:'#22e3ff', magenta:'#ff3ea5', green:'#2bff88', amber:'#ffb547', purple:'#b57cff', red:'#ff5a6a', blue:'#4d8bff', grey:'#7b8ba0'};
const col = c => (c && P[c]) ? P[c] : (c || P.cyan);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fr = (v, d) => (v === null || v === undefined || isNaN(v)) ? '—' : Number(v).toLocaleString('fr-FR', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* tailles de police augmentées de deux crans (+2 px) */
const FS = s => String(s).replace(/font-size:\s*(\d+(?:\.\d+)?)px/g, (m, v) => 'font-size:' + (+v + 2) + 'px');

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

.empty{padding:20px;text-align:center;color:#7b8ba0;font-size:12px}
`;


const CSS2 = `
.col .more{display:none}
.col:not(.sic) .ph{display:none}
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
.ph{height:var(--ph,120px);border-radius:12px;display:grid;place-items:center;overflow:hidden;background:radial-gradient(90% 120% at 50% 0%,color-mix(in srgb,var(--acc) 10%,transparent),transparent 70%),linear-gradient(180deg,#141b2a,#0b1019);border:1px solid rgba(255,255,255,.07);box-shadow:inset 0 -8px 18px rgba(0,0,0,.3)}
.ph.lt{background:linear-gradient(180deg,#f6f9fc,#dde5ee)}
.ph img{max-width:94%;max-height:92%;object-fit:contain}
.ph.lt img{mix-blend-mode:multiply}
.btns{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:8px}
.bt2{display:flex;align-items:center;justify-content:center;gap:6px;height:38px;padding:0 8px;border-radius:11px;font-size:11px;font-weight:700;color:var(--c);background:rgba(255,255,255,.04);border:1px solid color-mix(in srgb,var(--c) 28%,transparent);transition:background .15s,transform .1s;white-space:nowrap}
.bt2:hover{background:color-mix(in srgb,var(--c) 16%,transparent)}.bt2:active{transform:scale(.96)}
.bt2.on{background:color-mix(in srgb,var(--c) 20%,transparent);border-color:color-mix(in srgb,var(--c) 60%,transparent)}
.bt2[disabled]{opacity:.35;cursor:default}
.bt2 ha-icon{--mdc-icon-size:17px}
.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px}
.tl{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 6px 10px;border-radius:11px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);cursor:pointer;min-width:0;transition:border-color .2s}
.tl:hover{border-color:color-mix(in srgb,var(--c) 55%,transparent)}
.tl small{display:flex;align-items:center;gap:4px;max-width:100%;font-size:10px;color:#93a9c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tl small ha-icon{--mdc-icon-size:12px;color:var(--c)}
.tl b{font-size:16px;font-weight:700;color:var(--c);text-shadow:0 0 10px color-mix(in srgb,var(--c) 40%,transparent);white-space:nowrap}
.tl b em{font-style:normal;font-size:10px;font-weight:600;color:#7b8ba0;margin-left:2px}
`;
const EDITOR_CSS = `.hx-up{display:flex;align-items:center;gap:10px;margin:0 0 12px}.hx-up button{cursor:pointer;border:1px solid var(--primary-color);background:transparent;color:var(--primary-color);border-radius:8px;padding:8px 12px;font:inherit}.hx-up span{font-size:12px;color:var(--secondary-text-color)}.hx-ed{display:block}.hx-ed ha-form{display:block;margin-bottom:6px}`;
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
const APP_CSS = `
.hd{padding:12px 14px 18px}
.run{display:flex;flex-direction:column;gap:8px}
.rt1{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}
.rt1 .big{font-size:24px;font-weight:800;line-height:1;color:var(--c);text-shadow:0 0 14px color-mix(in srgb,var(--c) 50%,transparent);white-space:nowrap}
.rt1 .big small{font-size:11px;font-weight:600;color:#93a9c0;margin-left:5px;text-shadow:none}
.rt1 .lbl{display:flex;flex-direction:column;align-items:flex-end;gap:3px;font-size:10.5px;color:#93a9c0;text-align:right;min-width:0}
.rt1 .lbl b{font-size:12.5px;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.pb{display:block;height:7px;border-radius:4px;background:rgba(255,255,255,.07);overflow:hidden}
.pb i{display:block;height:100%;border-radius:4px;background:var(--c);box-shadow:0 0 8px var(--c);transition:width .6s ease}
.pb.ind i{width:30% !important;animation:ind 1.8s ease-in-out infinite}
@keyframes ind{0%{margin-left:-30%}100%{margin-left:100%}}
@media (prefers-reduced-motion:reduce){.pb.ind i{animation:none}}
.idle{display:flex;align-items:center;gap:8px;font-size:12px;color:#93a9c0}
.idle ha-icon{--mdc-icon-size:16px;color:var(--c)}
.idle b{color:#e6f2ff;font-weight:600}
.alerts{display:flex;flex-direction:column;gap:6px}
.al{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;font-size:12px;font-weight:600;color:var(--c);background:color-mix(in srgb,var(--c) 10%,transparent);border:1px solid color-mix(in srgb,var(--c) 30%,transparent);cursor:pointer}
.al ha-icon{--mdc-icon-size:16px}
.map{border-radius:12px;overflow:hidden;background:#0b1019;border:1px solid rgba(255,255,255,.07);cursor:pointer}
.map img{display:block;width:100%;height:auto}
.g4{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px}
.mt[data-e]{cursor:pointer}
.pill[data-e]{cursor:pointer}
`;
const sok = s => !!s && s.state !== 'unavailable' && s.state !== 'unknown';
const num = s => sok(s) ? parseFloat(s.state) : NaN;
const dur = m => { if (isNaN(m)) return '—'; const t = Math.round(m); return t >= 60 ? Math.floor(t / 60) + ' h ' + String(t % 60).padStart(2, '0') : t + ' min'; };
const hhmm = t => new Date(t).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});
/* entités d'un appareil, indexées par clé de traduction */
const devEnts = (hass, did, plat) => {
  const E = hass.entities || {}, T = {}, all = [];
  Object.keys(E).forEach(id => { const e = E[id]; if (e.device_id !== did || (plat && e.platform !== plat)) return; all.push(id); if (e.translation_key && !T[e.translation_key]) T[e.translation_key] = id; });
  return {T, all};
};
const devName = (hass, did) => { const d = (hass.devices || {})[did] || {}; return d.name_by_user || d.name || ''; };

/* base commune : en-tête, image, repli, actions */
class NeonAppBase extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); }
  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({collapsible: true}, this.constructor.DEF || {}, config);
    this._built = false; this._objs = null; this._dk = ''; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      const r = this._discover(h, this._c), key = JSON.stringify(r);
      this._r = r;
      if (!this._built || key !== this._dk) { this._dk = key; this._build(); this._built = true; this._objs = null; }
      if (!r) { this._empty(); return; }
      const st = h.states || {}, objs = r.all.map(i => st[i]);
      if (this._objs && objs.length === this._objs.length && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error(this.localName + ':', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">' + this.localName + ' : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); }
  getCardSize() { return 5; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }
  _s(k) { const id = this._r && this._r.T[k]; return id ? this._hass.states[id] : undefined; }
  _f(s) { if (!s) return '—'; try { return this._hass.formatEntityState ? this._hass.formatEntityState(s) : s.state; } catch (e) { return s.state; } }
  _empty() { const m = this.shadowRoot.querySelector('[data-main]'); if (m) m.innerHTML = `<div class="empty">${esc(this.constructor.EMPTY || 'Appareil introuvable : choisis une entité dans l’éditeur.')}</div>`; }
  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2 + SLZB_CSS + APP_CSS)}</style><ha-card style="--acc:${col(c.accent)}">
      <div class="hd${c.collapsible ? ' clk' : ''}" data-hero><div class="ib"><ha-icon icon="${esc(c.icon || this.constructor.ICON)}"></ha-icon></div>
        <div class="tx"><div class="ttl">${esc(c.name || (this._r && this._r.name) || this.constructor.TITLE)}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      <div class="body cp">${c.product_image ? `<div class="ph${c.photo_bg === 'light' ? ' lt' : ''}" style="--ph:${Number(c.product_height) || 120}px"><img data-prod alt=""></div>` : ''}
        <div data-main style="display:flex;flex-direction:column;gap:10px"></div></div></ha-card>`;
    if (c.product_image) loadImg(this, c.product_image, u => { const i = R.querySelector('[data-prod]'); if (i) i.src = u; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = this.constructor.KEY + ':' + (c.name || ''); let cl = c.default_state !== 'expanded';
      try { const v = localStorage.getItem(key); if (v !== null) cl = v === '1'; } catch (e) {}
      card.classList.toggle('col', cl); card.classList.toggle('sic', !!c.show_image_collapsed);
      R.querySelector('[data-hero]').addEventListener('click', () => { const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {} });
    }
    if (!this._lis) this._lis = true, R.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('[data-a]');
      if (a) { if (!a.disabled) { const q = a.dataset.q; if (!q || confirm(q)) this._act(a.dataset.a); } return; }
      const u = e.target.closest && e.target.closest('[data-e]'); if (u) moreInfo(this, u.dataset.e);
    });
  }
  _act(a) {}
  _press(k) { const id = this._r.T[k]; if (id) this._hass.callService('button', 'press', {entity_id: id}); }
  _pill(icon, label, val, color, e) {
    return `<span class="pill" style="--c:${color}"${e ? ` data-e="${esc(e)}"` : ''}><ha-icon icon="${icon}"></ha-icon>${label ? `<small>${esc(label)}</small>` : ''}<b>${val}</b></span>`;
  }
  _btn(a, icon, label, color, dis, q) {
    return `<button class="bt2" data-a="${a}" style="--c:${color}"${dis ? ' disabled' : ''}${q ? ` data-q="${esc(q)}"` : ''}><ha-icon icon="${icon}"></ha-icon>${esc(label)}</button>`;
  }
  _tile(icon, label, val, unit, color, e) {
    return `<div class="tl" style="--c:${color}"${e ? ` data-e="${esc(e)}"` : ''}><small><ha-icon icon="${icon}"></ha-icon>${esc(label)}</small><b>${val}${unit ? `<em>${esc(unit)}</em>` : ''}</b></div>`;
  }
  _al(icon, txt, color, e) { return `<div class="al" style="--c:${color}"${e ? ` data-e="${esc(e)}"` : ''}><ha-icon icon="${icon}"></ha-icon>${esc(txt)}</div>`; }
  _st(txt, color) { const el = this.shadowRoot.querySelector('[data-st]'), h = `<span class="st2" style="--c:${color}">${esc(txt)}</span>`; if (el && el.innerHTML !== h) el.innerHTML = h; }
  _main(html) { const el = this.shadowRoot.querySelector('[data-main]'); if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; }
  /* bloc « en cours » : grande valeur + libellé + barre de progression (p : 0..1, NaN = indéterminée) */
  _runBlock(big, unit, lblTop, lblBot, p, color) {
    return `<div class="nodep run" style="--c:${color}"><div class="rt1"><div class="big">${big}${unit ? `<small>${esc(unit)}</small>` : ''}</div><div class="lbl">${lblTop ? `<span>${esc(lblTop)}</span>` : ''}<b>${esc(lblBot || '')}</b></div></div><span class="pb${isNaN(p) ? ' ind' : ''}"><i style="width:${isNaN(p) ? 0 : clamp(p * 100, 0, 100).toFixed(1)}%"></i></span></div>`;
  }
  /* nom d'une entité sans le nom de l'appareil */
  _short(id) {
    const s = this._hass.states[id], fn = String((s && s.attributes.friendly_name) || id), dn = String(this._r.name || '');
    return (dn && fn.toLowerCase().indexOf(dn.toLowerCase()) === 0 ? fn.slice(dn.length).trim() : fn) || fn;
  }
}

/* éditeur commun : schéma fourni par la classe (static S) */
const TXT = {text:{}};
const SEL = a2 => ({select:{mode:'dropdown', options:a2.map(a => ({value:a[0], label:a[1]}))}});
const ACCENTS = SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']]);
const BASE_LABELS = {name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', entity:'Une entité de l’appareil (auto si vide)', product_image:'Image / photo (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée', collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial'};
const baseSchema = (entSel, extra) => [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT}, {name:'accent', selector:ACCENTS}, {name:'entity', selector:{entity:entSel}},
  {name:'product_image', selector:TXT}
].concat([
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {type:'grid', name:'', schema:[{name:'show_image_collapsed', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}
], extra || []);
const keysOf = sc => { const o = []; sc.forEach(x => x.type === 'grid' ? x.schema.forEach(y => o.push(y.name)) : o.push(x.name)); return o; };
class NeonAppEditor extends HTMLElement {
  setConfig(c) { const same = JSON.stringify(c) === this._last; this._config = c; if (!same || !this._rendered) this._render(); }
  set hass(h) { this._hass = h; this.querySelectorAll('ha-form').forEach(f => { f.hass = h; }); if (this._config && !this._rendered) this._render(); }
  _fire(c) { this._config = c; this._last = JSON.stringify(c); this.dispatchEvent(new CustomEvent('config-changed', {detail:{config:c}, bubbles:true, composed:true})); }
  _data() {
    const S = this.constructor.S, c = this._config, d = {};
    keysOf(S.schema).forEach(k => { if (c[k] !== undefined) d[k] = c[k]; });
    Object.keys(S.dflt).forEach(k => { if (d[k] === undefined) d[k] = S.dflt[k]; });
    S.truedef.forEach(k => { if (d[k] === undefined) d[k] = true; });
    return d;
  }
  _changed(v) {
    const S = this.constructor.S, c = Object.assign({}, this._config);
    keysOf(S.schema).forEach(k => {
      const x = v[k];
      if (x === undefined || x === null || x === '' || (S.truedef.indexOf(k) >= 0 && x) || (k in S.dflt && x === S.dflt[k])) delete c[k]; else c[k] = x;
    });
    this._fire(c);
  }
  _render() {
    if (!this._config) return;
    const S = this.constructor.S;
    this._rendered = true; this.innerHTML = '';
    const root = document.createElement('div'); root.className = 'hx-ed';
    const st = document.createElement('style'); st.textContent = EDITOR_CSS; root.appendChild(st);
    const mk = sc => {
      const f = document.createElement('ha-form');
      f.hass = this._hass; f.data = this._data(); f.schema = sc;
      f.computeLabel = s => S.labels[s.name] || BASE_LABELS[s.name] || s.name;
      const ks = keysOf(sc);
      f.addEventListener('value-changed', e => { e.stopPropagation(); const v = this._data(); ks.forEach(k => { v[k] = e.detail.value[k]; }); this._changed(v); });
      return f;
    };
    /* le bouton d'envoi se place juste sous le champ « image » */
    const i = S.schema.findIndex(x => x.name === 'product_image');
    root.appendChild(mk(i >= 0 ? S.schema.slice(0, i + 1) : S.schema));
    if (i >= 0) {
      root.appendChild(uploadRow(this, 'Envoyer l’image…', id => { this._changed(Object.assign(this._data(), {product_image: id})); this._render(); }));
      if (i + 1 < S.schema.length) root.appendChild(mk(S.schema.slice(i + 1)));
    }
    this.appendChild(root);
  }
}
const APP_DFLT = {photo_bg:'dark', product_height:120, default_state:'collapsed', show_image_collapsed:false};
/* lave-vaisselle ConnectLife (Gorenje / Hisense / ASKO) */
const DW_REFILL = ['fill_salt','rinse_aid_refill','auto_dose_refill'];
const DW_MAINT = ['alarm_clean_the_filters','alarm_run_selfcleaning'];
class NeonDishwasherCard extends NeonAppBase {
  static getStubConfig() { return {name: 'Lave-vaisselle'}; }
  static getConfigElement() { return document.createElement('neonart-dishwasher-card-editor'); }
  _discover(h, c) {
    const E = h.entities || {}, plat = c.platform || 'connectlife';
    let did = c.entity && E[c.entity] ? E[c.entity].device_id : '';
    if (!did) Object.keys(E).some(id => E[id].platform === plat && E[id].translation_key === 'device_status' && (did = E[id].device_id));
    if (!did) return null;
    const {T, all} = devEnts(h, did, plat);
    if (!T.device_status) return null;
    const errs = Object.keys(T).filter(k => /^error_f\d+/.test(k)).sort();
    return {did, name: devName(h, did) || 'Lave-vaisselle', T, all, errs};
  }
  _update() {
    const r = this._r, T = r.T, ds = this._s('device_status'), st = sok(ds) ? String(ds.state).toLowerCase() : '';
    const rem = num(this._s('curent_program_remaining_time')), tot = num(this._s('curent_program_duration'));
    const delay = sok(this._s('delay_start')) && this._s('delay_start').state === 'on';
    const errs = r.errs.filter(k => { const s = this._s(k); return s && s.state === 'on'; });
    const run = /run|progress|busy|wash|dry|rins/.test(st), pause = /pause/.test(st), done = /finish|end|complete|done/.test(st), off = !st || /off|standby|disconnect/.test(st);
    let stT, stC;
    if (errs.length) { stT = 'Erreur'; stC = P.red; }
    else if (run) { stT = 'En cours'; stC = P.cyan; }
    else if (pause) { stT = 'En pause'; stC = P.amber; }
    else if (delay) { stT = 'Départ différé'; stC = P.purple; }
    else if (done) { stT = 'Terminé'; stC = P.green; }
    else if (!sok(ds)) { stT = 'Hors ligne'; stC = P.grey; }
    else { stT = this._f(ds); stC = off ? P.grey : P.green; }
    this._st(stT, stC);
    /* badges */
    const pg = this._s('selected_program_id_status'), md = this._s('selected_program_mode'), dr = this._s('door_status');
    let env = '';
    if (sok(pg)) env += this._pill('mdi:dishwasher', 'Programme', esc(this._f(pg)), P.cyan, T.selected_program_id_status);
    if (sok(md)) env += this._pill('mdi:tune-variant', 'Mode', esc(this._f(md)), P.purple, T.selected_program_mode);
    if (sok(dr)) env += this._pill(dr.state === 'on' ? 'mdi:door-open' : 'mdi:door-closed', 'Porte', dr.state === 'on' ? 'Ouverte' : 'Fermée', dr.state === 'on' ? P.amber : P.green, T.door_status);
    let html = env ? `<div class="env">${env}</div>` : '';
    /* cycle */
    if (run || pause || delay) {
      const p = !isNaN(rem) && tot > 0 ? (tot - rem) / tot : NaN;
      const end = !isNaN(rem) ? 'fin vers ' + hhmm(Date.now() + rem * 60000) : '';
      html += this._runBlock(isNaN(rem) ? '—' : dur(rem), 'restant', end, this._f(this._s('current_program_phase')), p, pause ? P.amber : delay ? P.purple : P.cyan);
    } else {
      const last = num(this._s('curent_program_duration'));
      html += `<div class="idle" style="--c:${stC}"><ha-icon icon="${done ? 'mdi:check-circle-outline' : 'mdi:dishwasher'}"></ha-icon>${done ? 'Cycle terminé' : 'Prêt'}${!isNaN(last) && last > 0 ? ` · durée prévue <b>${dur(last)}</b>` : ''}</div>`;
    }
    /* alertes */
    let al = errs.map(k => this._al('mdi:alert-circle-outline', this._short(T[k]), P.red, T[k])).join('');
    DW_REFILL.concat(DW_MAINT).forEach(k => { const s = this._s(k); if (s && s.state === 'on') al += this._al(DW_MAINT.indexOf(k) >= 0 ? 'mdi:wrench-outline' : 'mdi:water-alert-outline', this._short(T[k]), P.amber, T[k]); });
    if (al) html += `<div class="alerts">${al}</div>`;
    /* commandes */
    const sb = this._s('start'), pb = this._s('stop');
    if (sb || pb) html += `<div class="btns">${sb ? this._btn('start', 'mdi:play', 'Démarrer', P.green, sb.state === 'unavailable' || run) : ''}${pb ? this._btn('stop', 'mdi:stop', 'Arrêter', P.red, !(run || pause || delay), 'Arrêter le programme en cours ?') : ''}</div>`;
    /* statistiques */
    const t = [];
    const add = (k, icon, label, unit, color, d) => { const s = this._s(k); if (sok(s)) t.push(this._tile(icon, label, fr(parseFloat(s.state), d || 0), unit, color, T[k])); };
    add('total_number_of_cycles', 'mdi:counter', 'Cycles', '', P.cyan);
    add('total_energy_consumption', 'mdi:lightning-bolt', 'Énergie', 'kWh', P.amber);
    add('total_water_consumption', 'mdi:water', 'Eau', 'L', P.blue);
    add('total_run_time', 'mdi:timer-outline', 'Fonctionnement', 'h', P.purple);
    add('energy_consumption_in_running_program', 'mdi:flash', 'Énergie cycle', 'kWh', P.amber, 1);
    add('water_consumption_in_running_program', 'mdi:water-outline', 'Eau cycle', 'L', P.blue);
    if (t.length) html += `<div class="more"><div class="sect">Consommation</div><div class="tiles">${t.join('')}</div></div>`;
    this._main(html);
  }
  _act(a) { if (a === 'start') this._press('start'); else if (a === 'stop') this._press('stop'); }
}
NeonDishwasherCard.DEF = {accent: 'cyan'};
NeonDishwasherCard.ICON = 'mdi:dishwasher'; NeonDishwasherCard.TITLE = 'Lave-vaisselle'; NeonDishwasherCard.KEY = 'ndw';
NeonDishwasherCard.EMPTY = 'Lave-vaisselle introuvable : choisis une entité de l’intégration ConnectLife dans l’éditeur.';
class NeonDishwasherCardEditor extends NeonAppEditor {}
NeonDishwasherCardEditor.S = {schema: baseSchema({integration: 'connectlife'}), labels: {}, dflt: Object.assign({accent: 'cyan'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-dishwasher-card', NeonDishwasherCard);
customElements.define('neonart-dishwasher-card-editor', NeonDishwasherCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-dishwasher-card', name: 'NeonArt Dishwasher Card', description: 'Lave-vaisselle : cycle, temps restant, alertes sel / rinçage, consommation'});
/* lave-linge Haier / Candy (intégration hOn) : entités repérées par la fin de leur identifiant */
const WM_KEYS = ['program_name','mode','temperature','start_time','end_time','remaining_time','dry_level','program_code','program_phase','mean_water_consumption','total_electricity_used','total_wash_cycle','total_water_used','estimated_weight','current_water_used','error','current_electricity_used','spin_speed','paused','status','door_status','door_lock','child_lock','remote_control','detergent_level','softener_weight','detergent_weight','remaining_rinse_iterations','steam','night_wash','energy_saving','total_programs','current_wash_cycle'];
class NeonWasherCard extends NeonAppBase {
  static getStubConfig() { return {name: 'Lave-linge'}; }
  static getConfigElement() { return document.createElement('neonart-washer-card-editor'); }
  _discover(h, c) {
    const E = h.entities || {}, plat = c.platform || 'hon';
    let did = c.entity && E[c.entity] ? E[c.entity].device_id : '';
    if (!did) Object.keys(E).some(id => E[id].platform === plat && /_remaining_time$/.test(id) && (did = E[id].device_id));
    if (!did) return null;
    const {all} = devEnts(h, did, plat), T = {};
    all.forEach(id => {
      const oid = id.split('.')[1]; let best = '';
      WM_KEYS.forEach(k => { if ((oid === k || oid.endsWith('_' + k)) && k.length > best.length) best = k; });
      if (best && !T[best]) T[best] = id;
    });
    if (!T.remaining_time && !T.program_phase) return null;
    return {did, name: devName(h, did) || 'Lave-linge', T, all};
  }
  _update() {
    const T = this._r.T, on = k => { const s = this._s(k); return !!s && s.state === 'on'; };
    const rem = num(this._s('remaining_time')), ph = num(this._s('program_phase')), es = this._s('error');
    const err = sok(es) && !/^0*$/.test(String(es.state)) && !/no.?error|none/i.test(es.state);
    const run = rem > 0, pause = run && on('paused'), door = on('door_status');
    if (run) this._tot = Math.max(this._tot || 0, rem); else this._tot = 0;
    const online = sok(this._s('remaining_time')) || sok(this._s('program_phase'));
    let stT, stC;
    if (err) { stT = 'Erreur'; stC = P.red; }
    else if (pause) { stT = 'En pause'; stC = P.amber; }
    else if (run) { stT = 'En cours'; stC = P.cyan; }
    else if (!online) { stT = 'Hors ligne'; stC = P.grey; }
    else if (door) { stT = 'Porte ouverte'; stC = P.amber; }
    else { stT = on('status') ? 'Allumé' : 'Arrêté'; stC = on('status') ? P.green : P.grey; }
    this._st(stT, stC);
    /* badges */
    const pg = this._s('program_name'), pgOk = sok(pg) && !/^no.?program$/i.test(pg.state);
    let env = '';
    if (pgOk) env += this._pill('mdi:washing-machine', 'Programme', esc(this._f(pg)), P.cyan, T.program_name);
    const tp = num(this._s('temperature')); if (!isNaN(tp) && (run || pgOk)) env += this._pill('mdi:thermometer', '', fr(tp, 0) + ' °C', P.amber, T.temperature);
    const sp = num(this._s('spin_speed')); if (sp > 0) env += this._pill('mdi:rotate-right', 'Essorage', fr(sp, 0) + ' tr/min', P.purple, T.spin_speed);
    if (this._s('door_status')) env += this._pill(door ? 'mdi:door-open' : 'mdi:door-closed', 'Porte', door ? 'Ouverte' : on('door_lock') ? 'Verrouillée' : 'Fermée', door ? P.amber : P.green, T.door_status);
    const dl = num(this._s('detergent_level')); if (!isNaN(dl)) env += this._pill('mdi:bottle-tonic-outline', 'Lessive', fr(dl, 0) + ' %', dl < 20 ? P.red : dl < 40 ? P.amber : P.green, T.detergent_level);
    let html = env ? `<div class="env">${env}</div>` : '';
    /* cycle */
    if (run) {
      const t0 = Date.parse((this._s('start_time') || {}).state), t1 = Date.parse((this._s('end_time') || {}).state);
      const p = !isNaN(t0) && !isNaN(t1) && t1 > t0 ? (Date.now() - t0) / (t1 - t0) : this._tot > rem ? 1 - rem / this._tot : NaN;
      const end = 'fin vers ' + hhmm(!isNaN(t1) && t1 > Date.now() ? t1 : Date.now() + rem * 60000);
      html += this._runBlock(dur(rem), 'restant', end, sok(this._s('program_phase')) ? this._f(this._s('program_phase')) : '', p, pause ? P.amber : P.cyan);
    } else html += `<div class="idle" style="--c:${stC}"><ha-icon icon="mdi:washing-machine"></ha-icon>${online ? 'Aucun cycle en cours' : 'Lave-linge injoignable'}${!isNaN(ph) && ph > 0 ? ' · ' + esc(this._f(this._s('program_phase'))) : ''}</div>`;
    /* alertes */
    let al = '';
    if (err) al += this._al('mdi:alert-circle-outline', 'Erreur ' + this._f(es), P.red, T.error);
    if (!isNaN(dl) && dl < 20) al += this._al('mdi:bottle-tonic-outline', 'Lessive presque vide (' + fr(dl, 0) + ' %)', P.amber, T.detergent_level);
    if (al) html += `<div class="alerts">${al}</div>`;
    /* cycle en cours + statistiques */
    const t = [], add = (k, icon, label, unit, color, d) => { const s = this._s(k); if (sok(s)) t.push(this._tile(icon, label, fr(parseFloat(s.state), d || 0), unit, color, T[k])); };
    if (run) { add('current_electricity_used', 'mdi:flash', 'Énergie cycle', 'kWh', P.amber, 2); add('current_water_used', 'mdi:water-outline', 'Eau cycle', 'L', P.blue, 1); add('estimated_weight', 'mdi:weight-kilogram', 'Charge', 'kg', P.purple, 1); }
    add('total_wash_cycle', 'mdi:counter', 'Cycles', '', P.cyan);
    add('total_electricity_used', 'mdi:lightning-bolt', 'Énergie', 'kWh', P.amber);
    add('total_water_used', 'mdi:water', 'Eau', 'L', P.blue);
    add('mean_water_consumption', 'mdi:water-percent', 'Eau / cycle', 'L', P.blue, 1);
    if (t.length) html += `<div class="more"><div class="sect">Consommation</div><div class="tiles">${t.join('')}</div></div>`;
    this._main(html);
  }
}
NeonWasherCard.DEF = {accent: 'blue'};
NeonWasherCard.ICON = 'mdi:washing-machine'; NeonWasherCard.TITLE = 'Lave-linge'; NeonWasherCard.KEY = 'nwm';
NeonWasherCard.EMPTY = 'Lave-linge introuvable : choisis une entité de l’intégration hOn dans l’éditeur.';
class NeonWasherCardEditor extends NeonAppEditor {}
NeonWasherCardEditor.S = {schema: baseSchema({integration: 'hon'}), labels: {}, dflt: Object.assign({accent: 'blue'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-washer-card', NeonWasherCard);
customElements.define('neonart-washer-card-editor', NeonWasherCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-washer-card', name: 'NeonArt Washer Card', description: 'Lave-linge : cycle, temps restant, porte, lessive, consommation'});
/* aspirateur robot (Dreame, et entité vacuum générique) */
const VC_CONS = [['main_brush_left','main_brush_time_left','Brosse principale','mdi:brush'],['side_brush_left','side_brush_time_left','Brosse latérale','mdi:pinwheel-outline'],['filter_left','filter_time_left','Filtre','mdi:air-filter'],['sensor_dirty_left','sensor_dirty_time_left','Capteurs','mdi:eye-outline']];
const VC_TANKS = [['clean_water_tank_status','Réservoir d’eau propre'],['dirty_water_tank_status','Réservoir d’eau sale'],['dust_bag_status','Sac à poussière'],['detergent_status','Détergent'],['mop_pad','Serpillières']];
/* fenêtre d'options avant le démarrage (pièces, type, aspiration, serpillière, parcours, passages) */
const VC_DLG_CSS = `
.ov{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,6,12,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font-family:var(--primary-font-family,system-ui,sans-serif)}
.dlg{width:min(560px,100%);max-height:92vh;overflow:auto;padding:16px 18px 18px;border-radius:18px;color:#dce9f6;background:linear-gradient(158deg,rgba(15,21,36,.98),rgba(7,10,18,.99));border:1px solid rgba(120,190,255,.2);box-shadow:0 20px 60px rgba(0,0,0,.7);display:flex;flex-direction:column;gap:14px}
.dh{display:flex;align-items:center;justify-content:space-between;gap:10px}
.dt{font-size:14px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#f1f9ff}
.x{cursor:pointer;width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#cfe3f5;font-size:14px;flex:0 0 auto}
.gp{display:flex;flex-direction:column;gap:8px}
.gl{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#7b8ba0}
.gl button{cursor:pointer;font:inherit;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--acc);background:none;border:0;padding:0}
.ch{display:flex;flex-wrap:wrap;gap:6px}
.ch button{display:inline-flex;align-items:center;gap:6px;cursor:pointer;padding:7px 12px;border-radius:18px;font:inherit;font-size:12px;font-weight:600;color:#93a9c0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);transition:background .15s,border-color .15s,color .15s}
.ch button ha-icon{--mdc-icon-size:15px}
.ch button.on{color:var(--acc);border-color:color-mix(in srgb,var(--acc) 60%,transparent);background:color-mix(in srgb,var(--acc) 14%,transparent);box-shadow:0 0 10px color-mix(in srgb,var(--acc) 25%,transparent)}
.hint{font-size:11px;color:#7b8ba0}
.hint.w{color:${P.amber}}
.ft{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.ft button{cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 18px;border-radius:12px;font:inherit;font-size:12px;font-weight:700}
.ft button ha-icon{--mdc-icon-size:17px}
.ft .cn{color:#cfe3f5;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}
.ft .go{color:#06110b;background:${P.green};border:0;box-shadow:0 0 16px color-mix(in srgb,${P.green} 45%,transparent)}
.ft .go[disabled]{opacity:.45;cursor:default}
.er{font-size:12px;color:${P.red}}
`;
const VC_GROUPS = [['cleaning_mode', 'Type de nettoyage'], ['suction_level', 'Puissance d’aspiration'], ['mop_pad_humidity', 'Humidité de la serpillière'], ['cleaning_route', 'Parcours']];
const vcStartDialog = card => {
  const h = card._hass, T = card._r.T, vac = T.vacuum, va = (h.states[vac] || {}).attributes || {};
  const canSeg = !!(h.services && h.services.dreame_vacuum && h.services.dreame_vacuum.vacuum_clean_segment);
  const rmap = va.rooms || {}, raw = (rmap[va.selected_map] || Object.keys(rmap).map(k => rmap[k])[0] || []).slice();
  const cnt = {}, seen = {};
  raw.forEach(r => { cnt[r.name] = (cnt[r.name] || 0) + 1; });
  const rooms = canSeg ? raw.map(r => { seen[r.name] = (seen[r.name] || 0) + 1; return {id: r.id, icon: r.icon || 'mdi:floor-plan', name: cnt[r.name] > 1 ? r.name + ' ' + seen[r.name] : r.name}; }) : [];
  const groups = VC_GROUPS.map(g => { const s = card._s(g[0]); return sok(s) && Array.isArray(s.attributes.options) ? {k: g[0], label: g[1], id: T[g[0]], s, opts: s.attributes.options} : null; }).filter(Boolean);
  const key = 'nvc-last:' + vac; let last = {};
  try { last = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
  const st = {rooms: new Set((last.rooms || []).filter(id => rooms.some(r => r.id === id))), rep: last.rep || 1, v: {}, busy: false, err: ''};
  groups.forEach(g => { st.v[g.k] = g.s.state; });
  const lab = (g, o) => { try { return h.formatEntityState ? h.formatEntityState(g.s, o) : o; } catch (e) { return o; } };
  const cust = card._s('customized_cleaning'), custOn = !!cust && cust.state === 'on';
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
  const root = host.attachShadow({mode: 'open'});
  const onKey = e => { if (e.key === 'Escape') close(); };
  const close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
  const chip = (attr, on, txt, icon) => `<button ${attr} class="${on ? 'on' : ''}">${icon ? `<ha-icon icon="${esc(icon)}"></ha-icon>` : ''}${esc(txt)}</button>`;
  const render = () => {
    const mode = st.v.cleaning_mode || '', mop = /mop/.test(mode), vacOnly = /^mopping$/.test(mode), n = st.rooms.size;
    let b = '';
    if (rooms.length) {
      b += `<div class="gp"><div class="gl"><span>Pièces</span><button data-all>${n === rooms.length ? 'Aucune' : 'Toutes'}</button></div><div class="ch">${rooms.map(r => chip(`data-r="${r.id}"`, st.rooms.has(r.id), r.name, r.icon)).join('')}</div>
        <div class="hint">${n ? n + ' pièce' + (n > 1 ? 's' : '') + ' sélectionnée' + (n > 1 ? 's' : '') : 'Aucune pièce sélectionnée : toute la maison.'}</div></div>`;
      if (n) b += `<div class="gp"><div class="gl"><span>Passages</span></div><div class="ch">${[1, 2, 3].map(x => chip(`data-rep="${x}"`, st.rep === x, x + '×')).join('')}</div></div>`;
    }
    groups.forEach(g => {
      if (g.k === 'mop_pad_humidity' && !mop) return;
      if (g.k === 'suction_level' && vacOnly) return;
      b += `<div class="gp"><div class="gl"><span>${esc(g.label)}</span></div><div class="ch">${g.opts.map(o => chip(`data-g="${g.k}" data-o="${esc(o)}"`, st.v[g.k] === o, lab(g, o))).join('')}</div></div>`;
    });
    if (custOn) b += `<div class="hint w">Le nettoyage personnalisé par pièce est actif : les réglages propres à chaque pièce peuvent remplacer ceux-ci.</div>`;
    if (st.err) b += `<div class="er">${esc(st.err)}</div>`;
    root.innerHTML = `<style>${FS(VC_DLG_CSS)}</style><div class="ov"><div class="dlg" style="--acc:${col(card._c.accent)}">
      <div class="dh"><div class="dt">${esc(card._c.name || card._r.name)} · Nettoyage</div><button class="x" data-close aria-label="Fermer">✕</button></div>${b}
      <div class="ft"><button class="cn" data-close>Annuler</button><button class="go" data-go${st.busy ? ' disabled' : ''}><ha-icon icon="mdi:play"></ha-icon>${st.busy ? 'Lancement…' : n ? 'Lancer · ' + n + ' pièce' + (n > 1 ? 's' : '') : 'Lancer · toute la maison'}</button></div></div></div>`;
  };
  const go = async () => {
    st.busy = true; st.err = ''; render();
    try {
      const mop = /mop/.test(st.v.cleaning_mode || '');
      for (const g of groups) {
        if (st.v[g.k] === g.s.state || (g.k === 'mop_pad_humidity' && !mop)) continue;
        await h.callService('select', 'select_option', {entity_id: g.id, option: st.v[g.k]});
      }
      if (st.rooms.size) await h.callService('dreame_vacuum', 'vacuum_clean_segment', {entity_id: vac, segments: rooms.filter(r => st.rooms.has(r.id)).map(r => r.id), repeats: st.rep});
      else await h.callService('vacuum', 'start', {entity_id: vac});
      try { localStorage.setItem(key, JSON.stringify({rooms: Array.from(st.rooms), rep: st.rep})); } catch (e) {}
      close();
    } catch (e) { st.busy = false; st.err = 'Échec du lancement : ' + (e && e.message || e); render(); }
  };
  root.addEventListener('click', e => {
    const t = e.target.closest ? e.target.closest('button') : null;
    if (!t) { if (e.target.classList && e.target.classList.contains('ov')) close(); return; }
    if (t.hasAttribute('data-close')) { close(); return; }
    if (t.hasAttribute('data-go')) { if (!st.busy) go(); return; }
    if (t.hasAttribute('data-all')) { if (st.rooms.size === rooms.length) st.rooms.clear(); else rooms.forEach(r => st.rooms.add(r.id)); }
    else if (t.dataset.r) { const id = +t.dataset.r; if (st.rooms.has(id)) st.rooms.delete(id); else st.rooms.add(id); }
    else if (t.dataset.rep) st.rep = +t.dataset.rep;
    else if (t.dataset.g) st.v[t.dataset.g] = t.dataset.o;
    render();
  });
  document.addEventListener('keydown', onKey);
  render(); document.body.appendChild(host);
};
class NeonVacuumCard extends NeonAppBase {
  static getStubConfig() { return {name: 'Aspirateur'}; }
  static getConfigElement() { return document.createElement('neonart-vacuum-card-editor'); }
  _discover(h, c) {
    const E = h.entities || {}, S = h.states || {};
    let vac = c.entity && c.entity.split('.')[0] === 'vacuum' ? c.entity : '';
    let did = c.entity && E[c.entity] ? E[c.entity].device_id : '';
    if (!vac && did) vac = Object.keys(E).find(id => E[id].device_id === did && id.split('.')[0] === 'vacuum') || '';
    if (!vac) vac = Object.keys(S).find(id => id.split('.')[0] === 'vacuum') || '';
    if (!vac) return null;
    did = (E[vac] || {}).device_id || '';
    const {T, all} = did ? devEnts(h, did, (E[vac] || {}).platform) : {T: {}, all: []};
    T.vacuum = vac; if (all.indexOf(vac) < 0) all.push(vac);
    const wb = all.find(id => id.split('.')[0] === 'button' && (E[id] || {}).translation_key === 'self_clean'); if (wb) T.wash = wb;
    const map = c.show_map === false ? '' : (c.map_entity || T.map || '');
    return {did, name: (did && devName(h, did)) || 'Aspirateur', T, all, map};
  }
  _update() {
    const T = this._r.T, c = this._c, v = this._s('vacuum'), vs = sok(v) ? v.state : '';
    const clean = vs === 'cleaning', back = vs === 'returning', pause = vs === 'paused', erS = this._s('error');
    const err = vs === 'error' || (sok(erS) && !/no.?error|none|^0$/i.test(erS.state));
    let stT, stC;
    if (err) { stT = 'Erreur'; stC = P.red; }
    else if (clean) { stT = 'Nettoyage'; stC = P.cyan; }
    else if (back) { stT = 'Retour à la base'; stC = P.purple; }
    else if (pause) { stT = 'En pause'; stC = P.amber; }
    else if (!sok(v)) { stT = 'Hors ligne'; stC = P.grey; }
    else { stT = this._f(v); stC = vs === 'docked' ? P.green : P.blue; }
    this._st(stT, stC);
    /* badges */
    const bat = num(this._s('battery_level')), chg = this._s('charging_status');
    let env = '';
    if (!isNaN(bat)) env += this._pill(sok(chg) && /charging$/.test(chg.state) ? 'mdi:battery-charging' : 'mdi:battery', 'Batterie', fr(bat, 0) + ' %', bat < 20 ? P.red : bat < 50 ? P.amber : P.green, T.battery_level);
    const md = this._s('cleaning_mode'), su = this._s('suction_level');
    if (sok(md)) env += this._pill('mdi:robot-vacuum-variant', '', esc(this._f(md)), P.cyan, T.cleaning_mode);
    if (sok(su)) env += this._pill('mdi:fan', 'Aspiration', esc(this._f(su)), P.purple, T.suction_level);
    const room = this._s('current_room'); if ((clean || pause) && sok(room)) env += this._pill('mdi:floor-plan', 'Pièce', esc(room.state), P.blue, T.current_room);
    let html = env ? `<div class="env">${env}</div>` : '';
    /* nettoyage en cours / dernier nettoyage */
    const area = num(this._s('cleaned_area')), tm = num(this._s('cleaning_time'));
    if (clean || pause || back) {
      html += this._runBlock(isNaN(area) ? '—' : fr(area, 0), 'm²', isNaN(tm) ? '' : dur(tm), sok(this._s('status')) ? this._f(this._s('status')) : stT, NaN, pause ? P.amber : back ? P.purple : P.cyan);
    } else {
      const st2 = this._s('self_wash_base_status'), ae = this._s('auto_empty_status');
      const base = [ae, st2].filter(s => sok(s) && !/idle|^off$/i.test(s.state)).map(s => this._f(s)).join(' · ');
      html += `<div class="idle" style="--c:${stC}"><ha-icon icon="mdi:robot-vacuum"></ha-icon>${base ? `<b>${esc(base)}</b>` : 'Dernier nettoyage'}${!base && area > 0 ? ` · <b>${fr(area, 0)} m²</b>` : ''}${!base && !isNaN(tm) ? ` en <b>${dur(tm)}</b>` : ''}</div>`;
    }
    /* alertes */
    let al = '';
    if (err) al += this._al('mdi:alert-circle-outline', sok(erS) ? this._f(erS) : 'Erreur', P.red, T.error || T.vacuum);
    const lw = this._s('low_water_warning'); if (sok(lw) && !/no.?warning|none/i.test(lw.state)) al += this._al('mdi:water-alert-outline', this._f(lw), P.amber, T.low_water_warning);
    VC_TANKS.forEach(x => { const s = this._s(x[0]); if (sok(s) && !/installed|^ok$/i.test(s.state)) al += this._al('mdi:alert-outline', x[1] + ' : ' + this._f(s), P.amber, T[x[0]]); });
    const low = Number(c.consumable_threshold) || 10;
    VC_CONS.forEach(x => { const p = num(this._s(x[0])); if (!isNaN(p) && p < low) al += this._al('mdi:wrench-outline', x[2] + ' à remplacer (' + fr(p, 0) + ' %)', P.amber, T[x[0]]); });
    if (al) html += `<div class="alerts">${al}</div>`;
    /* commandes */
    if (sok(v)) html += `<div class="btns">${clean ? this._btn('pause', 'mdi:pause', 'Pause', P.amber) : this._btn('start', 'mdi:play', pause ? 'Reprendre' : 'Démarrer', P.green)}${this._btn('stop', 'mdi:stop', 'Arrêter', P.red, !(clean || pause || back))}${this._btn('dock', 'mdi:home-import-outline', 'Base', P.purple, vs === 'docked' || back)}${T.start_auto_empty ? this._btn('empty', 'mdi:delete-empty-outline', 'Vider', P.cyan, vs !== 'docked') : ''}${T.wash ? this._btn('wash', 'mdi:water-sync', 'Laver', P.blue, vs !== 'docked') : ''}</div>`;
    /* détails : carte, consommables, statistiques */
    let more = '';
    const mp = this._r.map && this._hass.states[this._r.map];
    if (mp && mp.attributes.entity_picture) more += `<div class="map" data-e="${esc(this._r.map)}"><img src="${esc(mp.attributes.entity_picture)}" alt=""></div>`;
    const cons = VC_CONS.filter(x => this._s(x[0])).map(x => {
      const p = num(this._s(x[0])), h = num(this._s(x[1])), cc = isNaN(p) ? P.grey : p < low ? P.red : p < 30 ? P.amber : P.green;
      return `<div class="mt" style="--c:${cc}" data-e="${esc(T[x[0]])}"><div class="h"><span>${esc(x[2])}</span><b>${isNaN(p) ? '—' : fr(p, 0) + ' %'}</b></div><s><i style="width:${isNaN(p) ? 0 : clamp(p, 0, 100)}%"></i></s>${isNaN(h) ? '' : `<small>${fr(h, 0)} h restantes</small>`}</div>`;
    }).join('');
    if (cons) more += `<div class="sect">Consommables</div><div class="nodep"><div class="g4">${cons}</div></div>`;
    const t = [], add = (k, icon, label, unit, color, f) => { const s = this._s(k); if (sok(s)) t.push(this._tile(icon, label, f ? f(parseFloat(s.state)) : fr(parseFloat(s.state), 0), unit, color, T[k])); };
    add('cleaning_count', 'mdi:counter', 'Nettoyages', '', P.cyan);
    add('total_cleaned_area', 'mdi:texture-box', 'Surface totale', 'm²', P.green);
    add('total_cleaning_time', 'mdi:timer-outline', 'Temps total', 'h', P.purple, m => fr(m / 60, 0));
    if (t.length) more += `<div class="sect">Statistiques</div><div class="tiles">${t.join('')}</div>`;
    if (more) html += `<div class="more">${more}</div>`;
    this._main(html);
  }
  _act(a) {
    const vac = this._r.T.vacuum, sv = (s) => this._hass.callService('vacuum', s, {entity_id: vac});
    if (a === 'start') { const v = this._s('vacuum'); if (this._c.start_dialog !== false && !(v && v.state === 'paused')) vcStartDialog(this); else sv('start'); } else if (a === 'pause') sv('pause'); else if (a === 'stop') sv('stop'); else if (a === 'dock') sv('return_to_base');
    else if (a === 'empty') this._press('start_auto_empty'); else if (a === 'wash') this._press('wash');
  }
}
NeonVacuumCard.DEF = {accent: 'green', show_map: true, start_dialog: true, consumable_threshold: 10};
NeonVacuumCard.ICON = 'mdi:robot-vacuum'; NeonVacuumCard.TITLE = 'Aspirateur'; NeonVacuumCard.KEY = 'nvc';
NeonVacuumCard.EMPTY = 'Aspirateur introuvable : choisis l’entité vacuum dans l’éditeur.';
class NeonVacuumCardEditor extends NeonAppEditor {}
NeonVacuumCardEditor.S = {schema: baseSchema({domain: 'vacuum'}, [
  {type:'grid', name:'', schema:[{name:'show_map', selector:{boolean:{}}}, {name:'consumable_threshold', selector:{number:{min:1, max:50, step:1, mode:'box', unit_of_measurement:'%'}}}]},
  {name:'map_entity', selector:{entity:{domain:'camera'}}},
  {name:'start_dialog', selector:{boolean:{}}}
]), labels: {start_dialog:'Demander les options (pièces, mode…) avant de démarrer', entity:'Aspirateur (entité vacuum, auto si vide)', show_map:'Afficher la carte', consumable_threshold:'Seuil consommables (%)', map_entity:'Caméra de la carte (auto si vide)'}, dflt: Object.assign({accent: 'green', consumable_threshold: 10}, APP_DFLT), truedef: ['collapsible','show_map','start_dialog']};
customElements.define('neonart-vacuum-card', NeonVacuumCard);
customElements.define('neonart-vacuum-card-editor', NeonVacuumCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-vacuum-card', name: 'NeonArt Vacuum Card', description: 'Aspirateur robot : état, batterie, nettoyage, base, consommables, carte'});
})();
