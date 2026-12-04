(() => {
const P = {cyan:'#22e3ff', magenta:'#ff3ea5', green:'#2bff88', amber:'#ffb547', purple:'#b57cff', red:'#ff5a6a', blue:'#4d8bff', grey:'#7b8ba0'};
const col = c => (c && P[c]) ? P[c] : (c || P.cyan);
const uid = () => 'a' + Math.random().toString(36).slice(2, 9);
/* Apostrophes simples obligatoires : cette valeur est injectee dans un
   attribut style="..." delimite par des guillemets doubles. */
const DEFAULT_FONT = "ui-monospace,SFMono-Regular,'JetBrains Mono',Menlo,Consolas,monospace";
const sz = v => (v===undefined||v===null) ? null : (typeof v==='number' ? v+'px' : String(v));
/* Idem pour une police fournie par l'utilisateur, et on retire ; et } qui
   permettraient de sortir de la declaration. */
const safeCss = v => String(v).replace(/"/g,"'").replace(/[;}<>]/g,'');

/* Charge une police web une seule fois par URL. Les @font-face declarees
   dans le document s'appliquent aussi a l'interieur des shadow DOM. */
const loadFont = url => { if(!url) return;
  const id='neonfont-'+String(url).replace(/[^a-z0-9]/gi,'').slice(-24);
  if(document.getElementById(id)) return;
  const l=document.createElement('link'); l.id=id; l.rel='stylesheet'; l.href=url;
  document.head.appendChild(l); };

const CSS = `
:host{display:block}
*{box-sizing:border-box}
ha-card.nc{background:none;border:0;box-shadow:none;padding:0;overflow:visible;
 font-family:var(--nf);color:#dce9f6}
ha-card.nc.framed{position:relative;overflow:hidden;padding:13px 15px;border-radius:16px;
 background:linear-gradient(158deg,rgba(15,21,36,.97),rgba(7,10,18,.99));
 border:1px solid rgba(120,190,255,.16);box-shadow:0 10px 30px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.04)}
.acc{position:absolute;left:0;top:0;bottom:0;width:2px;background:var(--c);box-shadow:0 0 12px var(--c)}
.pv{font-size:var(--pv)}


/* brand + clock */
.brand{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.brand .bt{font-size:calc(16px * var(--fs));font-weight:800;letter-spacing:.22em;color:#eaf9ff;
 text-shadow:0 0 18px color-mix(in srgb,var(--c) 55%,transparent)}
.brand .bs{font-size:calc(10px * var(--fs));letter-spacing:.13em;color:#5f7893;margin-top:4px}
.tag{font-size:calc(9px * var(--fs));letter-spacing:.16em;text-transform:uppercase;color:var(--c);
 border:1px solid color-mix(in srgb,var(--c) 40%,transparent);padding:3px 9px;border-radius:6px;margin-left:12px;vertical-align:middle}
.clk{text-align:right}
.clk .t{font-weight:700;color:#eaf9ff;letter-spacing:1px}
.clk .d{font-size:calc(9.5px * var(--fs));letter-spacing:.1em;color:#5f7893;margin-top:3px}
`;

class A extends HTMLElement {
  constructor(){ super(); this.attachShadow({mode:'open'}); this._b=false; this._id=uid(); }
  setConfig(c){ this._config=c||{}; this._b=false; this.shadowRoot.innerHTML='';
    loadFont(this._config.font_url); }
  set hass(h){ this._hass=h; if(!this._b){ this._render(); this._b=true; } this._update(); }
  pvDefault(){ return 16; }
  wrap(inner,cls){ const c=this._config;
    const fs=(c.scale===undefined||c.scale===null)?1:(Number(c.scale)||1);
    const pv=safeCss(sz(c.font_size)||`calc(${this.pvDefault()}px * var(--fs))`);
    const fam=safeCss(c.font||DEFAULT_FONT);
    /* --c en premier : si une valeur suivante etait malformee, la couleur
       d'accent resterait definie. */
    const vars=`--c:${col(c.color)};--fs:${fs};--pv:${pv};--nf:${fam}`;
    return `<style>${CSS}</style><ha-card class="nc ${c.frame?'framed':''} ${cls||''}" style="${vars}">`
      + (c.frame&&c.accent_bar!==false?'<span class="acc"></span>':'') + inner + `</ha-card>`; }
  getCardSize(){ return 1; }
}

/* ============ CLOCK / BRAND ============ */
class NClock extends A {
  pvDefault(){ return 19; }
  _render(){ const c=this._config;
    this.shadowRoot.innerHTML=this.wrap(`<div class="brand">
      <div><div class="bt">${c.brand||''}${c.tag?`<span class="tag">${c.tag}</span>`:''}</div>
      ${c.subtitle?`<div class="bs">${c.subtitle}</div>`:''}</div>
      ${c.clock===false?'':`<div class="clk"><div class="t pv" data-t>--:--:--</div><div class="d" data-d></div></div>`}</div>`);
    if(c.clock!==false){ this._tick(); this._startClock(); } }
  _startClock(){ if(this._iv) clearInterval(this._iv); this._iv=setInterval(()=>this._tick(),1000); }
  connectedCallback(){ if(this._b && this._config && this._config.clock!==false){ this._tick(); this._startClock(); } }
  _tick(){ const t=this.shadowRoot.querySelector('[data-t]'); if(!t) return; const n=new Date();
    t.textContent=n.toLocaleTimeString('fr-FR');
    const d=this.shadowRoot.querySelector('[data-d]');
    if(d) d.textContent=n.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'long',year:'numeric'}); }
  disconnectedCallback(){ if(this._iv){ clearInterval(this._iv); this._iv=null; } }
  _update(){}
  static getConfigElement(){ return document.createElement('neonart-clock-editor'); }
  static getStubConfig(){ return {brand:'MAISON', subtitle:'Tableau de bord', tag:'HESTIA', color:'cyan', frame:true}; }
}

/* Éditeur visuel du bandeau titre + horloge : les clés inconnues (card_mod, grid_options…) sont conservées. */
const CLOCK_SCHEMA = [
  {name:'brand', selector:{text:{}}},
  {name:'subtitle', selector:{text:{}}},
  {type:'grid', name:'', schema:[
    {name:'tag', selector:{text:{}}},
    {name:'color', selector:{select:{mode:'dropdown', options:[['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']].map(([value,label])=>({value,label}))}}}]},
  {type:'grid', name:'', schema:[
    {name:'clock', selector:{boolean:{}}},
    {name:'frame', selector:{boolean:{}}},
    {name:'accent_bar', selector:{boolean:{}}}]},
  {type:'grid', name:'', schema:[
    {name:'scale', selector:{number:{min:0.5, max:2.5, step:0.05, mode:'box'}}},
    {name:'font_size', selector:{number:{min:8, max:60, step:1, mode:'box', unit_of_measurement:'px'}}}]},
  {name:'font', selector:{text:{}}},
  {name:'font_url', selector:{text:{}}}
];
const CLOCK_LABELS = {brand:'Titre', subtitle:'Sous-titre', tag:'Étiquette', color:'Couleur d’accent', clock:'Afficher l’horloge', frame:'Cadre', accent_bar:'Barre d’accent (avec cadre)', scale:'Échelle', font_size:'Taille de l’heure', font:'Police (famille CSS)', font_url:'URL d’une police web'};
const CLOCK_DEFAULTS = {color:'cyan', clock:true, frame:false, accent_bar:true, scale:1};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
/* tailles de police augmentées de deux crans (+2 px) */
const FS = s => String(s).replace(/font-size:\s*(\d+(?:\.\d+)?)px/g, (m, v) => 'font-size:' + (+v + 2) + 'px');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
const EDITOR_CSS = `.hx-up{display:flex;align-items:center;gap:10px;margin:0 0 12px}.hx-up button{cursor:pointer;border:1px solid var(--primary-color);background:transparent;color:var(--primary-color);border-radius:8px;padding:8px 12px;font:inherit}.hx-up span{font-size:12px;color:var(--secondary-text-color)}.hx-ed{display:block}.hx-ed ha-form{display:block;margin-bottom:6px}`;
/* @include core/app-base.js */
class NClockEditor extends NeonAppEditor {}
NClockEditor.S = {schema: CLOCK_SCHEMA, labels: CLOCK_LABELS, dflt: CLOCK_DEFAULTS, truedef: []};
if(!customElements.get('neonart-clock-editor')) customElements.define('neonart-clock-editor', NClockEditor);

window.customCards=window.customCards||[];
if(!customElements.get('neonart-clock')){ customElements.define('neonart-clock',NClock); window.customCards.push({type:'neonart-clock',name:'neonart-clock',description:'Bandeau titre + horloge'}); }
})();
