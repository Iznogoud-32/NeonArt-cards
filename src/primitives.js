(() => {
const P = {cyan:'#22e3ff', magenta:'#ff3ea5', green:'#2bff88', amber:'#ffb547', purple:'#b57cff', red:'#ff5a6a', blue:'#4d8bff', grey:'#7b8ba0'};
const col = c => (c && P[c]) ? P[c] : (c || P.cyan);
const uid = () => 'a' + Math.random().toString(36).slice(2, 9);
const dkey = d => { const x=new Date(d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); };
const PER = {today:[0,0], yesterday:[1,1], '7d':[0,6], '30d':[0,29], week:[0,6], month:[0,29]};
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

/* header */
.hd{display:flex;align-items:center;gap:10px;padding-bottom:4px}
.hd ha-icon.ic{--mdc-icon-size:calc(17px * var(--fs));color:var(--c)}
.hd .tx{flex:1;min-width:0}
.ttl{font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#eaf7ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{font-size:calc(10px * var(--fs));letter-spacing:.09em;color:#66809b;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill{display:flex;align-items:center;gap:6px;font-size:calc(9.5px * var(--fs));letter-spacing:.13em;text-transform:uppercase;
 padding:4px 10px;border-radius:999px;border:1px solid currentColor;white-space:nowrap}
.dot{width:7px;height:7px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor;flex:0 0 7px}
.pulse{animation:pl 2.4s ease-in-out infinite}
@keyframes pl{0%,100%{opacity:1}50%{opacity:.35}}
.rule{height:1px;margin-top:10px;background:linear-gradient(90deg,var(--c),transparent);opacity:.45}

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

/* tile */
.tl{font-size:calc(9px * var(--fs));letter-spacing:.14em;text-transform:uppercase;color:#65809c}
.tv{font-weight:700;letter-spacing:-.5px;color:var(--c);line-height:1.15;
 text-shadow:0 0 16px color-mix(in srgb,var(--c) 55%,transparent)}
.tv small{font-size:.52em;font-weight:600;opacity:.8;margin-left:2px}
.tc{font-size:calc(11px * var(--fs));font-weight:600;color:#93a9c0;margin-top:4px}
.tile-b .tv{margin-top:6px}

/* gauge */
.g{text-align:center}
.g svg{width:100%;max-width:120px;height:auto;overflow:visible}
.g text{font-family:var(--nf)}
.g text.un{font-size:calc(9px * var(--fs))}
.g .gl{font-size:calc(9px * var(--fs));letter-spacing:.12em;text-transform:uppercase;color:#65809c;margin-top:-2px}

/* graph */
.gh{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:2px}
.gn{font-size:calc(9px * var(--fs));letter-spacing:.13em;text-transform:uppercase;color:#65809c}
.gv{font-weight:700;color:var(--c);text-shadow:0 0 14px color-mix(in srgb,var(--c) 50%,transparent)}
.gv small{font-size:.53em;opacity:.75;margin-left:2px;font-weight:600}
.gsvg{width:100%;height:56px;display:block}

/* bar */
.bar{display:flex;align-items:center;gap:11px;padding:5px 0}
.bar .bn{flex:0 0 38%;max-width:165px;display:flex;align-items:center;gap:8px;font-size:calc(10.5px * var(--fs));color:#a0b6cc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar .bn ha-icon{--mdc-icon-size:calc(15px * var(--fs));color:var(--c);flex:0 0 auto}
.bar .bt{flex:1;height:9px;border-radius:5px;background:rgba(255,255,255,.07);overflow:hidden}
.bar .bf{height:100%;border-radius:5px;transition:width .55s ease;
 background:linear-gradient(90deg,color-mix(in srgb,var(--c) 38%,transparent),var(--c));box-shadow:0 0 10px var(--c)}
.bar .bv{flex:0 0 72px;text-align:right;font-weight:700;color:var(--c)}
.bar.off{opacity:.36}
.bar.off .bv{color:#7b8ba0}

/* row */
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.05)}
.row .rn{display:flex;align-items:center;gap:8px;font-size:calc(10.5px * var(--fs));letter-spacing:.05em;color:#8ba2ba;min-width:0}
.row .rn ha-icon{--mdc-icon-size:calc(15px * var(--fs));color:var(--c);opacity:.9;flex:0 0 auto}
.row .rv{font-weight:700;color:#e6f3ff;white-space:nowrap}

/* service */
.svc{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:13px;
 background:linear-gradient(160deg,rgba(255,255,255,.042),rgba(255,255,255,.012));border:1px solid rgba(255,255,255,.065)}
.svc .sq{flex:0 0 34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;
 background:color-mix(in srgb,var(--c) 16%,transparent);border:1px solid color-mix(in srgb,var(--c) 40%,transparent)}
.svc .sq ha-icon{--mdc-icon-size:calc(19px * var(--fs));color:var(--c)}
.svc .si{flex:1;min-width:0}
.svc .sn{display:flex;align-items:center;gap:7px;font-weight:700;color:#eaf6ff}
.svc .ss{font-size:calc(9.5px * var(--fs));letter-spacing:.06em;color:#647c95;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.svc .sm{display:flex;gap:14px;text-align:right}
.svc .m .mv{font-size:calc(12.5px * var(--fs));font-weight:700;color:var(--mc)}
.svc .m .ml{font-size:calc(8.5px * var(--fs));letter-spacing:.1em;text-transform:uppercase;color:#5f7690;margin-top:3px}

/* chart */
.chh{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:8px}
.chh .cl{font-size:calc(9px * var(--fs));letter-spacing:.13em;text-transform:uppercase;color:#65809c}
.chh .cm{font-size:calc(9.5px * var(--fs));color:#5f7893}
.chart{display:flex;align-items:flex-end;gap:4px;height:110px;padding-top:6px}
.cb{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;min-width:0}
.cb .cbar{width:100%;border-radius:4px 4px 2px 2px;min-height:2px;transition:height .5s ease;
 background:linear-gradient(180deg,var(--bc),color-mix(in srgb,var(--bc) 22%,transparent));
 box-shadow:0 0 9px color-mix(in srgb,var(--bc) 55%,transparent)}
.cb .cbl{font-size:calc(8px * var(--fs));color:#5b7288;margin-top:5px;white-space:nowrap}
.cb.now .cbl{color:var(--c);font-weight:700}

/* split */
.sph{display:flex;justify-content:space-between;font-size:calc(9px * var(--fs));letter-spacing:.13em;text-transform:uppercase;color:#65809c;margin-bottom:8px}
.spb{display:flex;height:9px;border-radius:5px;overflow:hidden;background:rgba(255,255,255,.06)}
.spb i{display:block;height:100%;transition:width .5s ease}
.spl{display:flex;justify-content:space-between;margin-top:9px;font-size:calc(10.5px * var(--fs))}
`;

class A extends HTMLElement {
  constructor(){ super(); this.attachShadow({mode:'open'}); this._b=false; this._id=uid(); }
  setConfig(c){ this._config=c||{}; this._b=false; this.shadowRoot.innerHTML='';
    loadFont(this._config.font_url); }
  set hass(h){ this._hass=h; if(!this._b){ this._render(); this._b=true; } this._update(); }
  st(e){ const s=e&&this._hass&&this._hass.states[e]; return s?s.state:null; }
  num(e,f){ const v=parseFloat(this.st(e)); return isNaN(v)?null:v*(f===undefined?1:f); }
  fmt(v,d){ if(v===null||v===undefined) return '—'; const dd=(d===undefined)?(Math.abs(v)>=100?0:1):d;
    return v.toLocaleString('fr-FR',{minimumFractionDigits:dd,maximumFractionDigits:dd}); }
  /* taille par defaut de la valeur principale de la carte, en px */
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
  arc(cx,cy,r,a0,a1){ const p=a=>{const t=(a-90)*Math.PI/180;return [cx+r*Math.cos(t),cy+r*Math.sin(t)];};
    const [x0,y0]=p(a0),[x1,y1]=p(a1);
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${(a1-a0)>180?1:0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`; }
  async hist(entity,hours){
    try{ const end=new Date(), start=new Date(end.getTime()-hours*3600000);
      const r=await this._hass.callWS({type:'history/history_during_period',start_time:start.toISOString(),
        end_time:end.toISOString(),entity_ids:[entity],minimal_response:true,no_attributes:true});
      return ((r&&r[entity])||[]).map(p=>parseFloat(p.s)).filter(v=>!isNaN(v));
    }catch(e){ return []; } }
  async stats(sources){
    const map={};
    try{
      const end=new Date(); const start=new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate()-32);
      const r=await this._hass.callWS({type:'recorder/statistics_during_period',start_time:start.toISOString(),
        end_time:end.toISOString(),statistic_ids:sources.map(s=>s.stat),period:'day',types:['change']});
      sources.forEach(s=>{ ((r&&r[s.stat])||[]).forEach(p=>{
        const v=parseFloat(p.change); if(isNaN(v)||v<0) return;
        const k=dkey(p.start); if(!map[k]) map[k]={kwh:0,cost:0,hp:0,hc:0};
        map[k].kwh+=v; map[k].cost+=v*(s.price||0);
        if(s.kind==='hc') map[k].hc+=v; else map[k].hp+=v; }); });
    }catch(e){}
    return map; }
  agg(data,from,to){ const o={kwh:0,cost:0,hp:0,hc:0}; const d=new Date(); d.setHours(0,0,0,0);
    for(let i=from;i<=to;i++){ const x=new Date(d); x.setDate(x.getDate()-i);
      const v=data&&data[dkey(x)]; if(v){ o.kwh+=v.kwh; o.cost+=v.cost; o.hp+=v.hp; o.hc+=v.hc; } }
    return o; }
  getCardSize(){ return 1; }
  connectedCallback(){ if(this._b && typeof this._load==='function') this._load(); }
}

/* ============ HEADER ============ */
class NHeader extends A {
  pvDefault(){ return 12.5; }
  _render(){ const c=this._config;
    this.shadowRoot.innerHTML=this.wrap(`<div class="hd">${c.icon?`<ha-icon class="ic" icon="${c.icon}"></ha-icon>`:''}
      <div class="tx"><div class="ttl pv">${c.title||''}</div>${c.subtitle?`<div class="sub">${c.subtitle}</div>`:''}</div>
      ${c.pill?`<div class="pill" data-p style="color:${P.grey}"><span class="dot pulse"></span><span data-pt>—</span></div>`:''}
      </div>${c.rule===false?'':'<div class="rule"></div>'}`); }
  _update(){ const c=this._config; if(!c.pill) return;
    const el=this.shadowRoot.querySelector('[data-p]'); if(!el) return;
    const raw=this.st(c.pill.entity);
    const oks=Array.isArray(c.pill.ok)?c.pill.ok:[c.pill.ok===undefined?'on':c.pill.ok];
    const ok=oks.map(String).indexOf(String(raw))>=0;
    el.style.color = raw===null?P.grey:(ok?P.green:P.red);
    el.querySelector('[data-pt]').textContent = ok?(c.pill.text_ok||'OK'):(c.pill.text_bad||'KO'); }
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
class NClockEditor extends HTMLElement {
  setConfig(c){ this._config = Object.assign({}, c); if(JSON.stringify(this._config) !== this._last) this._render(); }
  set hass(h){ this._hass = h; if(this._form) this._form.hass = h; }
  _render(){
    if(!this._form){
      this._form = document.createElement('ha-form');
      this._form.schema = CLOCK_SCHEMA;
      this._form.computeLabel = s => CLOCK_LABELS[s.name] || s.name;
      this._form.addEventListener('value-changed', e => {
        e.stopPropagation();
        const v = e.detail.value, c = Object.assign({}, this._config);
        Object.keys(CLOCK_LABELS).forEach(k => { const x = v[k];
          if(x === undefined || x === null || x === '' || CLOCK_DEFAULTS[k] === x) delete c[k]; else c[k] = x; });
        this._config = c; this._last = JSON.stringify(c);
        this.dispatchEvent(new CustomEvent('config-changed', {detail:{config:c}, bubbles:true, composed:true}));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.data = Object.assign({}, CLOCK_DEFAULTS, this._config);
    this._last = JSON.stringify(this._config);
  }
}
if(!customElements.get('neonart-clock-editor')) customElements.define('neonart-clock-editor', NClockEditor);

/* ============ TILE ============ */
class NTile extends A {
  pvDefault(){ return 23; }
  _render(){ const c=this._config;
    this.shadowRoot.innerHTML=this.wrap(`<div class="tl">${c.label||''}</div><div class="tv pv" data-v>—</div>
      ${c.footer?`<div class="tc" data-f>${c.footer}</div>`:''}`,'tile-b'); }
  _update(){ const c=this._config, el=this.shadowRoot.querySelector('[data-v]'); if(!el) return;
    let txt;
    if(c.parts){ const vs=c.parts.map(p=>this.fmt(this.num(p.entity,p.factor),p.decimals));
      txt=(c.format||vs.map((_,k)=>`{${k}}`).join(' / ')).replace(/\{(\d)\}/g,(m,k)=>vs[k]||'—'); }
    else if(c.text_entity){ const s=this.st(c.text_entity); txt=s===null?'—':((c.map&&c.map[s])||s); }
    else txt=this.fmt(this.num(c.entity,c.factor),c.decimals);
    el.innerHTML=txt+(c.unit?`<small>${c.unit}</small>`:''); }
  getCardSize(){ return 2; }
}

/* ============ GAUGE ============ */
class NGauge extends A {
  pvDefault(){ return 19; }
  _render(){ const c=this._config, cc=col(c.color), id=this._id;
    this.shadowRoot.innerHTML=this.wrap(`<div class="g"><svg viewBox="0 0 100 86">
      <defs><filter id="${id}" x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <path d="${this.arc(50,47,36,135,405)}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="7" stroke-linecap="round"/>
      <path data-arc d="" fill="none" stroke="${cc}" stroke-width="7" stroke-linecap="round" filter="url(#${id})"/>
      <text class="pv" data-v x="50" y="51" text-anchor="middle" fill="#eaf6ff" font-weight="700">—</text>
      <text class="un" x="50" y="65" text-anchor="middle" fill="${cc}">${c.unit||''}</text>
      </svg><div class="gl">${c.label||''}</div></div>`); }
  _update(){ const c=this._config, v=this.num(c.entity,c.factor), mn=c.min||0, mx=(c.max===undefined?100:c.max);
    const pct=v===null?0:Math.max(0,Math.min(1,(v-mn)/(mx-mn)));
    const a=this.shadowRoot.querySelector('[data-arc]');
    if(a) a.setAttribute('d', pct<=0.001?'':this.arc(50,47,36,135,135+270*pct));
    const t=this.shadowRoot.querySelector('[data-v]'); if(t) t.textContent=this.fmt(v,c.decimals); }
  getCardSize(){ return 2; }
}

/* ============ GRAPH ============ */
class NGraph extends A {
  pvDefault(){ return 19; }
  _render(){ const c=this._config, cc=col(c.color), id=this._id;
    this.shadowRoot.innerHTML=this.wrap(`<div class="gh"><span class="gn">${c.label||''}</span>
      <span class="gv pv" data-v>—</span></div>
      <svg class="gsvg" viewBox="0 0 300 56" preserveAspectRatio="none">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${cc}" stop-opacity=".38"/><stop offset="100%" stop-color="${cc}" stop-opacity="0"/></linearGradient></defs>
      <polygon data-fill points="" fill="url(#${id})"/>
      <polyline data-line points="" fill="none" stroke="${cc}" stroke-width="2.2" stroke-linejoin="round"
        stroke-linecap="round" style="filter:drop-shadow(0 0 5px ${cc})"/></svg>`);
    this._load(); }
  async _load(){ const c=this._config, vals=await this.hist(c.entity,c.hours||6);
    if(vals.length>1){
      const n=Math.min(vals.length,160), step=Math.max(1,Math.floor(vals.length/n)), d=[];
      for(let i=0;i<vals.length;i+=step) d.push(vals[i]*(c.factor===undefined?1:c.factor));
      const mn=Math.min(...d), mx=Math.max(...d), rg=(mx-mn)||1;
      const pts=d.map((v,i)=>`${(i/(d.length-1))*300},${52-((v-mn)/rg)*46}`).join(' ');
      const ln=this.shadowRoot.querySelector('[data-line]'), fl=this.shadowRoot.querySelector('[data-fill]');
      if(ln) ln.setAttribute('points',pts); if(fl) fl.setAttribute('points',`0,56 ${pts} 300,56`); }
    clearTimeout(this._t); this._t=setTimeout(()=>this._load(),300000); }
  disconnectedCallback(){ if(this._t) clearTimeout(this._t); }
  _update(){ const c=this._config, el=this.shadowRoot.querySelector('[data-v]');
    if(el) el.innerHTML=this.fmt(this.num(c.entity,c.factor),c.decimals)+(c.unit?`<small>${c.unit}</small>`:''); }
  getCardSize(){ return 2; }
}

/* ============ BAR ============ */
class NBar extends A {
  pvDefault(){ return 11.5; }
  _render(){ const c=this._config;
    this.shadowRoot.innerHTML=this.wrap(`<div class="bar" data-b>
      <div class="bn">${c.icon?`<ha-icon icon="${c.icon}"></ha-icon>`:''}<span>${c.label||''}</span></div>
      <div class="bt"><div class="bf" data-f style="width:0%"></div></div>
      <div class="bv pv" data-v>—</div></div>`); }
  _update(){ const c=this._config, v=this.num(c.entity,c.factor);
    const mx=c.max_entity?(this.num(c.max_entity)||1):(c.max===undefined?100:c.max);
    const f=this.shadowRoot.querySelector('[data-f]'), t=this.shadowRoot.querySelector('[data-v]'),
          b=this.shadowRoot.querySelector('[data-b]');
    if(f) f.style.width=(v===null?0:Math.max(0,Math.min(100,(v/mx)*100)))+'%';
    if(t) t.textContent=this.fmt(v,c.decimals)+(c.unit||'');
    if(b) b.className='bar'+((v!==null&&c.off_below!==undefined&&v<=c.off_below)?' off':''); }
}

/* ============ ROW ============ */
class NRow extends A {
  pvDefault(){ return 12; }
  _render(){ const c=this._config;
    this.shadowRoot.innerHTML=this.wrap(`<div class="row">
      <div class="rn">${c.icon?`<ha-icon icon="${c.icon}"></ha-icon>`:''}<span>${c.label||''}</span></div>
      <div class="rv pv" data-v>—</div></div>`); }
  _update(){ const c=this._config, el=this.shadowRoot.querySelector('[data-v]'); if(!el) return;
    let s=this.st(c.entity);
    if(s===null){ el.textContent='—'; return; }
    if(c.map&&c.map[s]!==undefined) s=c.map[s];
    else if(c.factor||c.decimals!==undefined) s=this.fmt(this.num(c.entity,c.factor),c.decimals);
    el.textContent=s+(c.unit?' '+c.unit:''); }
}

/* ============ SERVICE ============ */
class NService extends A {
  pvDefault(){ return 12; }
  _render(){ const c=this._config;
    const m=(c.metrics||[]).map((mm,j)=>
      `<div class="m"><div class="mv" data-m="${j}" style="--mc:${col(mm.color)}">—</div><div class="ml">${mm.label||''}</div></div>`).join('');
    this.shadowRoot.innerHTML=this.wrap(`<div class="svc">
      <div class="sq">${c.icon?`<ha-icon icon="${c.icon}"></ha-icon>`:''}</div>
      <div class="si"><div class="sn pv"><span>${c.name||''}</span><span class="dot" data-d style="color:${P.grey}"></span></div>
        <div class="ss" data-s></div></div>
      <div class="sm">${m}</div></div>`); }
  _update(){ const c=this._config, raw=this.st(c.entity);
    const oks=Array.isArray(c.ok)?c.ok:[c.ok===undefined?'running':c.ok];
    const ok=oks.map(String).indexOf(String(raw))>=0;
    const d=this.shadowRoot.querySelector('[data-d]');
    if(d){ d.style.color=raw===null?P.grey:(ok?P.green:P.red); d.className='dot'+(ok?' pulse':''); }
    const s=this.shadowRoot.querySelector('[data-s]');
    if(s){ const l=raw===null?'indisponible':((c.state_map&&c.state_map[raw])||raw);
      s.textContent=(c.subtitle?c.subtitle+' · ':'')+l; }
    (c.metrics||[]).forEach((mm,j)=>{ const el=this.shadowRoot.querySelector(`[data-m="${j}"]`);
      if(el) el.textContent=this.fmt(this.num(mm.entity,mm.factor),mm.decimals)+(mm.unit||''); }); }
  getCardSize(){ return 2; }
}

/* ============ STAT ============ */
class NStat extends A {
  pvDefault(){ return 21; }
  _render(){ const c=this._config;
    this.shadowRoot.innerHTML=this.wrap(`<div class="tl">${c.label||''}</div>
      <div class="tv pv" data-v>—<small>kWh</small></div>
      ${c.show==='kwh'?'':'<div class="tc" data-c>—</div>'}`,'tile-b');
    this._load(); }
  async _load(){ const c=this._config; this._data=await this.stats(c.sources||[]); this._paint();
    clearTimeout(this._t); this._t=setTimeout(()=>this._load(),900000); }
  disconnectedCallback(){ if(this._t) clearTimeout(this._t); }
  _paint(){ const c=this._config, r=PER[c.period||'today']||PER.today, a=this.agg(this._data,r[0],r[1]);
    const v=this.shadowRoot.querySelector('[data-v]'), k=this.shadowRoot.querySelector('[data-c]');
    if(v) v.innerHTML=(c.show==='cost'?this.fmt(a.cost,2)+`<small>${c.currency||'€'}</small>`
                                      :this.fmt(a.kwh,1)+'<small>kWh</small>');
    if(k) k.textContent=this.fmt(a.cost,2)+' '+(c.currency||'€'); }
  _update(){}
  getCardSize(){ return 2; }
}

/* ============ STAT CHART ============ */
class NStatChart extends A {
  _render(){ const c=this._config;
    this.shadowRoot.innerHTML=this.wrap(`<div class="chh"><span class="cl">${c.label||'Consommation quotidienne'}</span>
      <span class="cm" data-max>—</span></div><div class="chart" data-chart></div>`);
    this._load(); }
  async _load(){ this._data=await this.stats(this._config.sources||[]); this._paint();
    clearTimeout(this._t); this._t=setTimeout(()=>this._load(),900000); }
  disconnectedCallback(){ if(this._t) clearTimeout(this._t); }
  _paint(){ const c=this._config, days=c.days||14, arr=[], t0=new Date(); t0.setHours(0,0,0,0);
    for(let i=days-1;i>=0;i--){ const x=new Date(t0); x.setDate(x.getDate()-i);
      arr.push({d:x,v:((this._data||{})[dkey(x)]||{kwh:0}).kwh}); }
    const mx=Math.max(...arr.map(a=>a.v),0.001), cc=col(c.color), hc=col(c.color_today||'amber');
    const ch=this.shadowRoot.querySelector('[data-chart]');
    if(ch) ch.innerHTML=arr.map((a,i)=>{ const now=(i===arr.length-1);
      return `<div class="cb ${now?'now':''}" style="--bc:${now?hc:cc}" title="${a.d.toLocaleDateString('fr-FR')} : ${this.fmt(a.v,1)} kWh">
        <div class="cbar" style="height:${Math.max(2,(a.v/mx)*100)}%"></div>
        <div class="cbl">${a.d.getDate()}</div></div>`; }).join('');
    const m=this.shadowRoot.querySelector('[data-max]'); if(m) m.textContent='max '+this.fmt(mx,1)+' kWh'; }
  _update(){}
  getCardSize(){ return 4; }
}

/* ============ SPLIT HP/HC ============ */
class NSplit extends A {
  _render(){ const c=this._config;
    this.shadowRoot.innerHTML=this.wrap(`<div class="sph"><span>${c.label||'Répartition HP / HC'}</span><span data-t>—</span></div>
      <div class="spb"><i data-hp style="background:linear-gradient(90deg,#ff3ea5,#ff7ac2);box-shadow:0 0 10px #ff3ea5;width:50%"></i>
      <i data-hc style="background:linear-gradient(90deg,#22e3ff,#7ef0ff);box-shadow:0 0 10px #22e3ff;width:50%"></i></div>
      <div class="spl"><span style="color:#ff3ea5">■ <b data-l1>—</b></span><span style="color:#22e3ff"><b data-l2>—</b> ■</span></div>`);
    this._load(); }
  async _load(){ this._data=await this.stats(this._config.sources||[]); this._paint();
    clearTimeout(this._t); this._t=setTimeout(()=>this._load(),900000); }
  disconnectedCallback(){ if(this._t) clearTimeout(this._t); }
  _paint(){ const c=this._config, r=PER[c.period||'30d']||PER['30d'], a=this.agg(this._data,r[0],r[1]);
    const tt=(a.hp+a.hc)||1, ph=(a.hp/tt)*100;
    const hp=this.shadowRoot.querySelector('[data-hp]'), hc=this.shadowRoot.querySelector('[data-hc]');
    if(hp) hp.style.width=ph+'%'; if(hc) hc.style.width=(100-ph)+'%';
    const l1=this.shadowRoot.querySelector('[data-l1]'), l2=this.shadowRoot.querySelector('[data-l2]'),
          t=this.shadowRoot.querySelector('[data-t]');
    if(l1) l1.textContent='HP '+this.fmt(a.hp,0)+' kWh · '+Math.round(ph)+'%';
    if(l2) l2.textContent=Math.round(100-ph)+'% · '+this.fmt(a.hc,0)+' kWh HC';
    if(t) t.textContent=this.fmt(a.cost,2)+' '+(c.currency||'€'); }
  _update(){}
  getCardSize(){ return 2; }
}

const R=[['neonart-header',NHeader,'En-tête de panneau'],['neonart-clock',NClock,'Bandeau titre + horloge'],
 ['neonart-tile',NTile,'Tuile KPI'],['neonart-gauge',NGauge,'Jauge circulaire'],['neonart-graph',NGraph,'Courbe sparkline'],
 ['neonart-bar',NBar,'Barre de progression'],['neonart-row',NRow,'Ligne clé / valeur'],['neonart-service',NService,'Ligne de service'],
 ['neonart-stat',NStat,'Tuile de statistique énergie'],['neonart-stat-chart',NStatChart,'Histogramme quotidien'],
 ['neonart-split',NSplit,'Répartition HP / HC']];
window.customCards=window.customCards||[];
R.forEach(([n,k,d])=>{ if(!customElements.get(n)){ customElements.define(n,k); window.customCards.push({type:n,name:n,description:d}); } });
})();