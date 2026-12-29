(() => {
if (customElements.get('neonart-room-card')) return;
const P = {cyan:'#22e3ff', magenta:'#ff3ea5', green:'#2bff88', amber:'#ffb547', purple:'#b57cff', red:'#ff5a6a', blue:'#4d8bff', grey:'#7b8ba0'};
/* tailles de police augmentées de deux crans (+2 px) */
const FS = s => String(s).replace(/font-size:\s*(\d+(?:\.\d+)?)px/g, (m, v) => 'font-size:' + (+v + 2) + 'px');
const col = c => (c && P[c]) ? P[c] : (c || P.cyan);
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
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const ent = e => (typeof e === 'string') ? {entity: e} : Object.assign({}, e || {});
const fr = (v, d) => (v === null || v === undefined || isNaN(v)) ? '—' : Number(v).toLocaleString('fr-FR', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0});
const uniq = a => { const s = new Set(); return a.filter(o => o.entity && !s.has(o.entity) && s.add(o.entity)); };

/* chauffage : préréglages (fil pilote) et modes */
const CL_PRE = [['comfort', 'Confort', 'mdi:fire', P.magenta], ['eco', 'Éco', 'mdi:leaf', P.cyan], ['away', 'Hors-gel', 'mdi:snowflake', P.blue], ['boost', 'Boost', 'mdi:rocket-launch', P.red]];
const CL_PRE_N = {comfort: 'Confort', eco: 'Éco', away: 'Hors-gel', boost: 'Boost', 'Comfort 1': 'Confort −1', 'Comfort 2': 'Confort −2', vacation: 'Vacances', Vacation: 'Vacances', home: 'Présence', sleep: 'Nuit', none: '—'};
const CL_PRE_C = {comfort: P.magenta, eco: P.cyan, away: P.blue, boost: P.red, 'Comfort 1': P.magenta, 'Comfort 2': P.magenta, Vacation: P.blue, vacation: P.blue};
const CL_PRE_I = {comfort: 'mdi:fire', eco: 'mdi:leaf', away: 'mdi:snowflake', boost: 'mdi:rocket-launch', 'Comfort 1': 'mdi:fire', 'Comfort 2': 'mdi:fire', Vacation: 'mdi:beach', vacation: 'mdi:beach'};
const LV = [{k:'Bon', c:P.green}, {k:'Moyen', c:P.amber}, {k:'Médiocre', c:P.magenta}, {k:'Mauvais', c:P.red}];
const AQ = {
  pm25:{label:'PM2.5', unit:'µg/m³', t:[10,25,50],    max:75,   icon:'mdi:blur'},
  pm10:{label:'PM10',  unit:'µg/m³', t:[20,50,100],   max:150,  icon:'mdi:blur-linear'},
  voc: {label:'COV',   unit:'',      t:[100,200,300], max:400,  icon:'mdi:molecule'},
  co2: {label:'CO₂',   unit:'ppm',   t:[800,1000,1500], max:2000, icon:'mdi:molecule-co2'},
  hcho:{label:'HCHO',  unit:'µg/m³', t:[30,60,100],   max:150,  icon:'mdi:flask-outline'}
};
const lvl = (v, t) => v <= t[0] ? 0 : v <= t[1] ? 1 : v <= t[2] ? 2 : 3;
const PANEL = {
  disarmed:['Désarmée', P.grey, 'mdi:shield-off-outline'], armed_away:['Armée', P.green, 'mdi:shield-lock'],
  armed_home:['Armée (présent)', P.green, 'mdi:shield-home'], armed_night:['Armée (nuit)', P.green, 'mdi:shield-moon'],
  arming:['Armement…', P.amber, 'mdi:shield-sync'], pending:['En attente', P.amber, 'mdi:shield-sync'],
  triggered:['DÉCLENCHÉE', P.red, 'mdi:shield-alert']
};
const COVER_ST = {open:'Ouvert', closed:'Fermé', opening:'Ouverture…', closing:'Fermeture…', unavailable:'Indisponible'};
const batIcon = p => p >= 95 ? 'mdi:battery' : p < 5 ? 'mdi:battery-outline' : 'mdi:battery-' + (Math.round(p / 10) * 10);

const openIcon = (o, st, open) => {
  if (o.icon) return o.icon;
  const dc = o.type || (st && st.attributes && st.attributes.device_class);
  if (dc === 'door') return open ? 'mdi:door-open' : 'mdi:door-closed';
  if (dc === 'garage_door' || dc === 'garage') return open ? 'mdi:garage-open-variant' : 'mdi:garage-variant';
  return open ? 'mdi:window-open-variant' : 'mdi:window-closed-variant';
};
const alarmIcon = (o, st, on) => {
  if (o.icon) return o.icon;
  const dc = st && st.attributes && st.attributes.device_class;
  if (dc === 'motion' || dc === 'occupancy' || dc === 'presence') return on ? 'mdi:motion-sensor' : 'mdi:motion-sensor-off';
  if (dc === 'smoke') return 'mdi:smoke-detector-variant';
  if (dc === 'carbon_monoxide' || dc === 'gas') return 'mdi:molecule-co';
  if (dc === 'moisture') return 'mdi:water-alert-outline';
  if (dc === 'vibration') return 'mdi:vibrate';
  return on ? 'mdi:shield-alert' : 'mdi:shield-check-outline';
};

const CSS = `
:host{display:block}
*{box-sizing:border-box}
ha-card{position:relative;overflow:hidden;color:#dce9f6;border:1px solid rgba(120,190,255,.14);
 border-radius:var(--hx-radius-ctl,18px);box-shadow:0 8px 28px rgba(0,0,0,.45);
 background:var(--hx-panel-bg,linear-gradient(158deg,rgba(15,21,36,.97),rgba(7,10,18,.99)));
 font-family:var(--primary-font-family,system-ui,sans-serif);-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
ha-icon{--mdc-icon-size:18px;display:inline-flex}

/* ---------- hero ---------- */
.hero{position:relative;height:var(--hh,150px);padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
.hero.clk{cursor:pointer}
.bg{position:absolute;inset:0;background-size:cover;background-position:var(--ip,50% 50%);transform:scale(1.03);transition:filter .7s ease}
.bg.np{background:radial-gradient(120% 120% at 0% 0%,color-mix(in srgb,var(--acc) 30%,transparent),transparent 62%),linear-gradient(160deg,#141c2e,#0a0f1a)}
.bg.on{filter:saturate(1.1) brightness(.92)}
.bg.off{filter:grayscale(1) brightness(.5)}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,9,16,.6) 0%,rgba(6,9,16,.08) 40%,rgba(6,9,16,.82) 100%)}
.top,.env{position:relative;display:flex;align-items:center;gap:10px}
.ib{flex:0 0 38px;height:38px;border-radius:12px;display:grid;place-items:center;color:var(--acc);
 background:rgba(8,12,22,.55);border:1px solid color-mix(in srgb,var(--acc) 40%,transparent);
 backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 0 16px color-mix(in srgb,var(--acc) 28%,transparent)}
.ib ha-icon{--mdc-icon-size:21px}
.tx{flex:1;min-width:0}
.ttl{font-size:14px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#f1f9ff;text-shadow:0 1px 8px rgba(0,0,0,.7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{font-size:11px;letter-spacing:.05em;color:#b9cde0;margin-top:2px;text-shadow:0 1px 6px rgba(0,0,0,.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.al{display:flex;gap:6px;flex-shrink:0}
.ac{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border-radius:20px;font-size:10.5px;font-weight:700;letter-spacing:.04em;
 color:var(--c);background:rgba(8,12,22,.62);border:1px solid color-mix(in srgb,var(--c) 55%,transparent);box-shadow:0 0 12px color-mix(in srgb,var(--c) 30%,transparent)}
.ac ha-icon{--mdc-icon-size:14px}
.ac.pulse{animation:pl 1.3s ease-in-out infinite}
@keyframes pl{50%{box-shadow:0 0 20px var(--c);opacity:.78}}
.chev{color:#cfe3f5;transition:transform .25s ease}
.col .chev{transform:rotate(-90deg)}
.env{flex-wrap:wrap;gap:7px}
.pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:20px;font-size:12px;font-weight:600;
 background:rgba(8,12,22,.58);border:1px solid rgba(255,255,255,.13);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.pill ha-icon{--mdc-icon-size:15px;color:var(--c,var(--acc))}
.pill b{font-weight:700;color:var(--c,#fff);text-shadow:0 0 12px color-mix(in srgb,var(--c,transparent) 55%,transparent)}
.pill small{font-size:10px;opacity:.8}

/* ---------- body ---------- */
.quick{display:none;flex-wrap:wrap;gap:7px;padding:10px 14px 12px}
.col .quick{display:flex}
.qb{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:6px 11px;border-radius:11px;font:inherit;font-size:11.5px;font-weight:600;cursor:pointer;color:#93a9c0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);transition:all .2s ease}
.qb ha-icon{--mdc-icon-size:18px}
.qb span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qb.on{color:var(--qc);border-color:color-mix(in srgb,var(--qc) 55%,transparent);background:color-mix(in srgb,var(--qc) 13%,transparent);box-shadow:0 0 14px color-mix(in srgb,var(--qc) 25%,transparent)}
.qb.on ha-icon{filter:drop-shadow(0 0 5px var(--qc))}
.qb.un{opacity:.4}
.qb:active{transform:scale(.96)}
.col .quick.bar{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;padding:10px 12px 12px}
.bar .qb{justify-content:center;height:48px;padding:0;border-radius:12px;background:rgba(255,255,255,.05)}
.bar .qb ha-icon{--mdc-icon-size:26px}
.bar .qb span{display:none}
.body{padding:4px 14px 14px;display:flex;flex-direction:column;gap:2px}
.col .body{display:none}
.sec{margin-top:12px}
.clr{display:flex;align-items:center;gap:12px;margin-bottom:8px}
.clr .cv2{font-size:22px;font-weight:800;color:var(--c);text-shadow:0 0 12px color-mix(in srgb,var(--c) 45%,transparent);cursor:pointer}
.clr .cv2 small{font-size:11px;color:#93a9c0;font-weight:600;margin-left:2px;text-shadow:none}
.clr .ci{flex:1;min-width:0;font-size:11px;color:#93a9c0;line-height:1.35}
.clr .ci b{color:#e6f2ff}
.clb{display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:6px}
.clb button{display:flex;flex-direction:column;align-items:center;gap:3px;padding:8px 4px;border-radius:11px;font:inherit;font-size:10.5px;font-weight:600;cursor:pointer;color:#93a9c0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);transition:all .2s ease}
.clb button ha-icon{--mdc-icon-size:20px}
.clb button.on{color:var(--c);border-color:color-mix(in srgb,var(--c) 60%,transparent);background:color-mix(in srgb,var(--c) 14%,transparent);box-shadow:0 0 14px color-mix(in srgb,var(--c) 28%,transparent)}
.clb button.on ha-icon{filter:drop-shadow(0 0 5px var(--c))}
.clb button:active{transform:scale(.96)}
.sh{display:flex;align-items:center;gap:9px;font-size:9.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#6a86a3;margin-bottom:8px}
.sh i{flex:1;height:1px;background:linear-gradient(90deg,color-mix(in srgb,var(--acc) 35%,transparent),transparent)}
.sh b{font-weight:700;color:var(--acc);letter-spacing:.08em}

.chips{display:flex;flex-wrap:wrap;gap:7px}
.chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:11px;font-size:11.5px;font-weight:600;cursor:pointer;
 color:var(--c);background:linear-gradient(160deg,rgba(255,255,255,.05),rgba(255,255,255,.012));
 border:1px solid color-mix(in srgb,var(--c) 38%,transparent);transition:all .3s ease}
.chip ha-icon{--mdc-icon-size:16px}
.chip.idle{--c:#7b8ba0;border-color:rgba(255,255,255,.07)}
.chip.ok ha-icon{color:var(--cg)}
.chip.hot{background:color-mix(in srgb,var(--c) 14%,transparent);box-shadow:0 0 16px color-mix(in srgb,var(--c) 30%,transparent)}
.chip.hot.pulse{animation:pl 1.3s ease-in-out infinite}
.chip.un{opacity:.4}

/* ---------- lights ---------- */
.lts{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(136px,1fr))}
.lt{position:relative;padding:10px 11px 8px;border-radius:14px;cursor:pointer;user-select:none;-webkit-user-select:none;
 background:linear-gradient(160deg,rgba(255,255,255,.045),rgba(255,255,255,.01));border:1px solid rgba(255,255,255,.07);transition:all .3s ease}
.lt.on{border-color:color-mix(in srgb,var(--lc) 55%,transparent);box-shadow:0 0 20px color-mix(in srgb,var(--lc) 22%,transparent),inset 0 0 22px color-mix(in srgb,var(--lc) 8%,transparent)}
.lt.un{opacity:.4}
.lt-h{display:flex;align-items:center;justify-content:space-between;color:#6f85a0}
.lt.on .lt-h{color:var(--lc)}
.lt.on .lt-h ha-icon{filter:drop-shadow(0 0 6px var(--lc))}
.lt-h ha-icon{--mdc-icon-size:22px}
.lt-st{font-size:11px;font-weight:700;letter-spacing:.04em}
.lt-n{font-size:11.5px;font-weight:600;margin:5px 0 2px;color:#c3d4e6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lt:not(.on) .sl{opacity:.35;pointer-events:none}

/* ---------- covers ---------- */
.cvs{display:flex;flex-direction:column;gap:8px}
.cv{padding:10px 12px 6px;border-radius:14px;background:linear-gradient(160deg,rgba(255,255,255,.045),rgba(255,255,255,.01));border:1px solid rgba(255,255,255,.07)}
.cv.un{opacity:.4}
.cv-h{display:flex;align-items:center;gap:10px}
.cv-h>ha-icon{color:var(--cc);--mdc-icon-size:21px}
.cv-t{flex:1;min-width:0;cursor:pointer}
.cv-n{font-size:12px;font-weight:600;color:#d3e2f1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cv-s{font-size:10.5px;color:var(--cc);font-weight:600;letter-spacing:.03em}
.bt{display:flex;gap:5px}
.bt button{width:32px;height:30px;border-radius:9px;display:grid;place-items:center;color:#a9bfd6;
 background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);transition:all .2s ease}
.bt button:active{transform:scale(.92)}
.bt button.act{color:var(--cc);border-color:color-mix(in srgb,var(--cc) 60%,transparent);box-shadow:0 0 12px color-mix(in srgb,var(--cc) 35%,transparent)}
.bt ha-icon{--mdc-icon-size:18px}

/* ---------- range ---------- */
input.sl{-webkit-appearance:none;appearance:none;display:block;width:100%;height:22px;margin:2px 0 0;background:transparent;cursor:pointer;--p:0%;--sc:var(--acc);touch-action:pan-y}
input.sl:focus{outline:none}
input.sl::-webkit-slider-runnable-track{height:7px;border-radius:6px;background:linear-gradient(90deg,var(--sc) var(--p),rgba(255,255,255,.09) var(--p));box-shadow:0 0 10px color-mix(in srgb,var(--sc) 30%,transparent)}
input.sl::-moz-range-track{height:7px;border-radius:6px;background:linear-gradient(90deg,var(--sc) var(--p),rgba(255,255,255,.09) var(--p))}
input.sl::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;margin-top:-4px;border-radius:50%;background:#fff;border:0;box-shadow:0 0 0 3px color-mix(in srgb,var(--sc) 45%,transparent),0 0 10px var(--sc)}
input.sl::-moz-range-thumb{width:15px;height:15px;border-radius:50%;background:#fff;border:0;box-shadow:0 0 0 3px color-mix(in srgb,var(--sc) 45%,transparent)}

/* ---------- air ---------- */
.aqs{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(104px,1fr))}
.aq{position:relative;padding:10px 12px 11px;border-radius:14px;overflow:hidden;background:linear-gradient(160deg,rgba(255,255,255,.045),rgba(255,255,255,.012));border:1px solid rgba(255,255,255,.07)}
.aq::before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:var(--c);box-shadow:0 0 12px var(--c)}
.aq-l{font-size:9px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#6a86a3}
.aq-v{font-size:19px;font-weight:700;color:var(--c);margin-top:4px;line-height:1.1;text-shadow:0 0 14px color-mix(in srgb,var(--c) 45%,transparent)}
.aq-v small{font-size:10px;font-weight:600;opacity:.75;margin-left:3px}
.aq-k{font-size:10.5px;font-weight:600;color:#93a9c0;margin-top:2px}
.aq-b{height:5px;border-radius:4px;margin-top:8px;overflow:hidden;background:rgba(255,255,255,.07)}
.aq-b i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 30%,transparent),var(--c));box-shadow:0 0 8px var(--c);transition:width .6s ease}
.pill[data-k]{cursor:pointer;transition:border-color .2s ease,transform .15s ease}
.pill[data-k]:hover{border-color:color-mix(in srgb,var(--c,var(--acc)) 70%,transparent)}
.pill[data-k]:active{transform:scale(.96)}
.aq{cursor:pointer}
.bat{display:inline-flex;align-items:center;gap:1px;margin-left:2px;font-style:normal;font-size:10px;font-weight:700;color:var(--bc)}
.chip .bat ha-icon{--mdc-icon-size:15px;color:var(--bc)}
`;
const DLG_CSS = `
.ov{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,6,12,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font-family:var(--primary-font-family,system-ui,sans-serif)}
.dlg{width:min(680px,100%);max-height:92vh;overflow:auto;padding:16px 18px 18px;border-radius:18px;color:#dce9f6;background:linear-gradient(158deg,rgba(15,21,36,.98),rgba(7,10,18,.99));border:1px solid rgba(120,190,255,.2);box-shadow:0 20px 60px rgba(0,0,0,.7)}
.dh{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.dt{font-size:13px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#eaf7ff}
.x{cursor:pointer;width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#cfe3f5;font-size:14px}
.tabs,.rng{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.rng{justify-content:flex-end}
.tabs button,.rng button{cursor:pointer;padding:5px 12px;border-radius:16px;font:inherit;font-size:11.5px;font-weight:600;color:#93a9c0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09)}
.tabs button.on,.rng button.on{color:var(--acc);border-color:color-mix(in srgb,var(--acc) 60%,transparent);background:color-mix(in srgb,var(--acc) 12%,transparent)}
.cur{min-height:22px;font-size:13px;font-weight:700;margin:4px 2px}
.chart svg{display:block;width:100%;height:auto;touch-action:none}
.msg{padding:50px 0;text-align:center;color:#6a86a3;font-size:12px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
.st{padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07)}
.st b{display:block;font-size:15px;color:var(--c,#fff)}
.st span{font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:#6a86a3}
`;

const moreInfo = (el, entityId) => { if (entityId) el.dispatchEvent(new CustomEvent('hass-more-info', {bubbles: true, composed: true, detail: {entityId}})); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* @include core/app-base.js */

class HestiaRoomCard extends NeonAppBase {

  static getStubConfig() { return {name: 'Pièce', icon: 'mdi:sofa', lights: [], covers: [], openings: [], alarm_sensors: []}; }
  static getConfigElement() { return document.createElement('neonart-room-card-editor'); }

  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    const L = (config.lights || []).map(ent), C = (config.covers || []).map(ent);
    (config.controls || []).forEach(x => {   // compat oneline-room-card
      const o = ent(x), d = String(o.entity || '').split('.')[0];
      if (d === 'light') L.push(o); else if (d === 'cover') C.push(o);
    });
    const air = [];
    Object.keys(config.air || {}).forEach(k => {
      const o = ent(config.air[k]), base = AQ[k];
      if (!o.entity || (!base && !(o.t && o.max))) return;
      air.push(Object.assign({key: k}, base || {label: k.toUpperCase(), unit: '', icon: 'mdi:air-filter'}, o.name ? {label: o.name} : {},
        o.unit !== undefined ? {unit: o.unit} : {}, o.t ? {t: o.t} : {}, o.max ? {max: o.max} : {}, {entity: o.entity}));
    });
    super.setConfig(Object.assign({}, config, {
      lights: uniq(L), covers: uniq(C), air,
      openings: uniq([].concat(config.openings || [], config.window_sensors || []).map(ent)),
      alarms: uniq((config.alarm_sensors || []).map(ent))
    }));
    this._tracked = [].concat(this._c.lights, this._c.covers, this._c.openings, this._c.alarms, air)
      .map(o => o.entity).concat([config.temp_sensor, config.humid_sensor, config.image_entity, config.alarm_panel, config.climate].filter(Boolean));
    this._batMap = null;
    if (this._hass) this.hass = this._hass;
  }

  /* construction unique ; mise à jour quand une entité suivie (ou une pile) change */
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      if (!this._built) { this._build(); this._built = true; }
      if (!this._batMap) this._resolveBatteries();
      const objs = this._tracked.concat(this._batList || []).map(e => h.states[e]);
      if (this._objs && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs;
      this._update();
    } catch (err) { this._fail(err); }
  }
  getCardSize() { return 4; }
  _css() { return CSS; }

  /* pile : explicite (battery: entity), désactivée (battery: false) ou auto-détectée sur le même appareil */
  _resolveBatteries() {
    const h = this._hass, c = this._c, map = {}, list = [];
    [].concat(c.openings, c.alarms).forEach(o => {
      let b = null;
      if (o.battery === false) b = null;
      else if (o.battery) b = o.battery;
      else if (h.entities && h.entities[o.entity] && h.entities[o.entity].device_id) {
        const dev = h.entities[o.entity].device_id, cand = [];
        Object.keys(h.entities).forEach(id => {
          const e = h.entities[id], s = h.states[id];
          if (id !== o.entity && e.device_id === dev && s && s.attributes && s.attributes.device_class === 'battery') cand.push(id);
        });
        b = cand.find(id => id.indexOf('sensor.') === 0) || cand[0] || null;
      }
      if (b) { map[o.entity] = b; list.push(b); }
    });
    this._batMap = map; this._batList = list;
  }

  /* graphique historique */
  _chartSeries() {
    const c = this._c, h = this._hass, out = [];
    const unit = (e, d) => { const s = h.states[e]; return (s && s.attributes.unit_of_measurement) || d; };
    if (c.temp_sensor) out.push({key:'t', entity:c.temp_sensor, label:'Température', unit:unit(c.temp_sensor, '°C'), color:P.amber});
    if (c.humid_sensor) out.push({key:'h', entity:c.humid_sensor, label:'Humidité', unit:unit(c.humid_sensor, '%'), color:P.cyan});
    c.air.forEach((o, i) => out.push({key:'air' + i, entity:o.entity, label:o.label, unit:o.unit, t:o.t, max:o.max}));
    return out;
  }
  _chart(key) {
    const list = this._chartSeries(); if (!list.length) return;
    if (key === 'aq') key = 'air' + (this._worstIdx || 0);
    let idx = list.findIndex(s => s.key === key); if (idx < 0) idx = 0;
    const st = {idx, hours: 24, req: 0};
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
    const root = host.attachShadow({mode: 'open'});
    root.innerHTML = `<style>${FS(DLG_CSS)}</style><div class="ov"><div class="dlg" style="--acc:${col(this._c.accent)}">
      <div class="dh"><div class="dt">${esc(this._c.name || '')}</div><button class="x" aria-label="Fermer">✕</button></div>
      <div class="tabs"></div><div class="rng">${[[6, '6 h'], [24, '24 h'], [168, '7 j']].map(r => `<button data-h="${r[0]}">${r[1]}</button>`).join('')}</div>
      <div class="cur"></div><div class="chart"></div><div class="stats"></div></div></div>`;
    const onKey = e => { if (e.key === 'Escape') close(); };
    const close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('.x').addEventListener('click', close);
    root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
    const tabs = root.querySelector('.tabs');
    tabs.innerHTML = list.map((s, i) => `<button data-i="${i}">${esc(s.label)}</button>`).join('');
    if (list.length < 2) tabs.style.display = 'none';
    const load = async () => {
      const s = list[st.idx], req = ++st.req;
      tabs.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === st.idx));
      root.querySelectorAll('.rng button').forEach(b => b.classList.toggle('on', +b.dataset.h === st.hours));
      const ch = root.querySelector('.chart'); ch.innerHTML = '<div class="msg">Chargement…</div>';
      root.querySelector('.stats').innerHTML = ''; root.querySelector('.cur').textContent = '';
      let pts = null;
      try { pts = await this._history(s.entity, st.hours); } catch (e) { pts = null; }
      if (req !== st.req) return;
      if (!pts || pts.length < 2) { ch.innerHTML = '<div class="msg">Historique indisponible pour cette période.</div>'; return; }
      this._drawChart(root, s, pts, st.hours);
    };
    tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.idx = +b.dataset.i; load(); } });
    root.querySelector('.rng').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.hours = +b.dataset.h; load(); } });
    document.body.appendChild(host);
    load();
  }
  async _history(entity, hours) {
    const end = new Date(), start = new Date(end.getTime() - hours * 3600e3);
    const r = await this._hass.callWS({type:'history/history_during_period', start_time:start.toISOString(), end_time:end.toISOString(),
      entity_ids:[entity], minimal_response:true, no_attributes:true, significant_changes_only:false});
    const arr = (r && r[entity]) || [];
    let pts = [];
    arr.forEach(x => {
      const t = x.lu != null ? x.lu * 1000 : (x.lc != null ? x.lc * 1000 : Date.parse(x.last_updated || x.last_changed));
      const v = parseFloat(x.s !== undefined ? x.s : x.state);
      if (!isNaN(t) && !isNaN(v)) pts.push({t: Math.max(t, start.getTime()), v});
    });
    const cur = this._hass.states[entity], cv = cur ? parseFloat(cur.state) : NaN;
    pts.sort((a, b) => a.t - b.t);
    const N = 320;
    if (pts.length > N) {
      const w = (end - start) / N, out = []; let i = 0;
      for (let b = 0; b < N; b++) {
        const tb = start.getTime() + (b + 1) * w; let sum = 0, n = 0, tt = 0;
        while (i < pts.length && pts[i].t <= tb) { sum += pts[i].v; tt += pts[i].t; n++; i++; }
        if (n) out.push({t: tt / n, v: sum / n});
      }
      pts = out;
    }
    if (!isNaN(cv)) pts.push({t: end.getTime(), v: cv});
    return pts;
  }
  _drawChart(root, s, pts, hours) {
    const W = 600, H = 230, L = 46, RR = 12, T = 12, B = 26, pw = W - L - RR, ph = H - T - B;
    const fv = v => fr(v, (Math.abs(v) < 100 && Math.abs(v % 1) > 1e-9) ? 1 : 0), f1 = n => n.toFixed(1);
    const t0 = pts[0].t, t1 = pts[pts.length - 1].t, vs = pts.map(p => p.v);
    const mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs), avg = vs.reduce((a, b) => a + b, 0) / vs.length, last = vs[vs.length - 1];
    let lo = s.t ? 0 : mn, hi = mx;
    if (s.t) hi = Math.max(hi, s.t[0] * 1.15);
    if (hi - lo < 1e-6) hi = lo + 1;
    const pad = (hi - lo) * (s.t ? .06 : .12); if (!s.t) lo -= pad; hi += pad;
    const X = t => L + (t - t0) / ((t1 - t0) || 1) * pw, Y = v => T + (1 - (v - lo) / (hi - lo)) * ph;
    const line = pts.map((p, i) => (i ? 'L' : 'M') + f1(X(p.t)) + ' ' + f1(Y(p.v))).join('');
    const area = line + 'L' + f1(X(t1)) + ' ' + (T + ph) + 'L' + f1(X(t0)) + ' ' + (T + ph) + 'Z';
    const og = v => Math.max(0, Math.min(1, (Y(v) - T) / ph)), base = s.color || P.cyan;
    let defs, bands = '';
    if (s.t) {
      const c4 = [P.green, P.amber, P.magenta, P.red], edges = [lo].concat(s.t, [hi]);
      for (let i = 0; i < 4; i++) {
        const yt = Y(Math.min(edges[i + 1], hi)), yb = Y(Math.max(edges[i], lo));
        if (yb > yt) bands += `<rect x="${L}" y="${f1(yt)}" width="${pw}" height="${f1(yb - yt)}" fill="${c4[i]}" opacity=".07"/>`;
      }
      const o0 = og(s.t[0]), o1 = og(s.t[1]), o2 = og(s.t[2]);
      defs = `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="${T}" x2="0" y2="${T + ph}"><stop offset="0" stop-color="${P.red}"/><stop offset="${o2}" stop-color="${P.red}"/><stop offset="${o2}" stop-color="${P.magenta}"/><stop offset="${o1}" stop-color="${P.magenta}"/><stop offset="${o1}" stop-color="${P.amber}"/><stop offset="${o0}" stop-color="${P.amber}"/><stop offset="${o0}" stop-color="${P.green}"/><stop offset="1" stop-color="${P.green}"/></linearGradient>`;
    } else defs = `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="${base}" stop-opacity=".15"/></linearGradient>`;
    let grid = '';
    for (let k = 0; k <= 4; k++) {
      const v = lo + (hi - lo) * k / 4, y = Y(v);
      grid += `<line x1="${L}" x2="${W - RR}" y1="${f1(y)}" y2="${f1(y)}" stroke="rgba(255,255,255,.07)"/><text x="${L - 6}" y="${f1(y + 3.5)}" text-anchor="end" fill="#6a86a3" font-size="10">${fv(v)}</text>`;
    }
    const tf = t => hours <= 24 ? new Date(t).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}) : new Date(t).toLocaleDateString('fr-FR', {weekday: 'short', day: 'numeric'});
    const tfull = t => new Date(t).toLocaleString('fr-FR', {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
    for (let k = 0; k <= 4; k++) {
      const t = t0 + (t1 - t0) * k / 4;
      grid += `<text x="${f1(X(t))}" y="${H - 8}" text-anchor="${k === 0 ? 'start' : k === 4 ? 'end' : 'middle'}" fill="#6a86a3" font-size="10">${tf(t)}</text>`;
    }
    const unit = s.unit ? ' ' + s.unit : '', lcol = s.t ? LV[lvl(last, s.t)].c : base;
    root.querySelector('.chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${bands}${grid}<path d="${area}" fill="url(#g)" opacity="${s.t ? .16 : .4}"/><path d="${line}" fill="none" stroke="${s.t ? 'url(#g)' : base}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><line class="vl" y1="${T}" y2="${T + ph}" stroke="#fff" stroke-opacity=".3" display="none"/><circle class="dot" r="4.5" fill="#fff" stroke="${lcol}" stroke-width="2" display="none"/></svg>`;
    const cur = root.querySelector('.cur');
    const show = (p, live) => {
      const lv = s.t ? LV[lvl(p.v, s.t)] : null;
      cur.style.color = lv ? lv.c : base;
      cur.textContent = fv(p.v) + unit + (lv ? ' · ' + lv.k : '') + ' · ' + (live ? 'maintenant' : tfull(p.t));
    };
    const svg = root.querySelector('svg'), vl = svg.querySelector('.vl'), dot = svg.querySelector('.dot');
    const near = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width || 1) * W; let b = pts[0], d = Infinity; pts.forEach(p => { const dd = Math.abs(X(p.t) - x); if (dd < d) { d = dd; b = p; } }); return b; };
    const move = e => { const p = near(e), x = X(p.t); vl.setAttribute('x1', x); vl.setAttribute('x2', x); vl.setAttribute('display', 'inline'); dot.setAttribute('cx', x); dot.setAttribute('cy', Y(p.v)); dot.setAttribute('display', 'inline'); show(p, false); };
    const reset = () => { vl.setAttribute('display', 'none'); dot.setAttribute('display', 'none'); show(pts[pts.length - 1], true); };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); svg.addEventListener('pointerleave', reset);
    reset();
    const tile = (l, v) => `<div class="st" style="--c:${s.t ? LV[lvl(v, s.t)].c : base}"><span>${l}</span><b>${fv(v)}${unit}</b></div>`;
    root.querySelector('.stats').innerHTML = tile('Min', mn) + tile('Moyenne', avg) + tile('Max', mx) + tile('Actuel', last);
  }

  _more(entityId) { this.dispatchEvent(new CustomEvent('hass-more-info', {bubbles: true, composed: true, detail: {entityId}})); }
  _svc(d, s, data) { this._hass.callService(d, s, data); }
  _press(el, onTap, onHold) {
    let t = null, held = false;
    el.addEventListener('pointerdown', e => { if (e.target.closest('input,button')) return; held = false; t = setTimeout(() => { held = true; t = null; onHold(); }, 500); });
    const end = () => { if (t) { clearTimeout(t); t = null; } };
    el.addEventListener('pointerup', e => { if (e.target.closest('input,button')) return; const was = t !== null; end(); if (was && !held) onTap(); });
    el.addEventListener('pointerleave', end); el.addEventListener('pointercancel', end);
  }
  _slider(sl, onCommit) {
    sl._drag = false;
    sl.addEventListener('pointerdown', () => { sl._drag = true; });
    ['pointerup', 'pointercancel'].forEach(ev => sl.addEventListener(ev, () => { setTimeout(() => { sl._drag = false; }, 150); }));
    sl.addEventListener('input', () => sl.style.setProperty('--p', ((sl.value - sl.min) / (sl.max - sl.min) * 100) + '%'));
    sl.addEventListener('change', () => onCommit(Number(sl.value)));
    sl.addEventListener('click', e => e.stopPropagation());
  }

  _build() {
    const c = this._c, R = this.shadowRoot;
    const sec = (id, title, inner) => `<section class="sec"><div class="sh"><span>${title}</span><i></i><b data-r="${id}"></b></div>${inner}</section>`;
    let body = '';
    if (c.openings.length) body += sec('op', 'Ouvrants', `<div class="chips">${c.openings.map((o, i) => `<div class="chip idle" data-op="${i}"><ha-icon></ha-icon><span></span><em class="bat" style="display:none"><ha-icon></ha-icon><b></b></em></div>`).join('')}</div>`);
    if (c.alarms.length || c.alarm_panel) body += sec('al', 'Alarme', `<div class="chips">${c.alarm_panel ? `<div class="chip idle" data-pn><ha-icon></ha-icon><span></span></div>` : ''}${c.alarms.map((o, i) => `<div class="chip idle" data-al="${i}"><ha-icon></ha-icon><span></span><em class="bat" style="display:none"><ha-icon></ha-icon><b></b></em></div>`).join('')}</div>`);
    if (c.climate) body += sec('ch', 'Chauffage', `<div class="clr" data-cl><div class="cv2" data-clt>—</div><div class="ci" data-cli></div></div><div class="clb" data-clb></div>`);
    if (c.lights.length) body += sec('lt', 'Éclairage', `<div class="lts">${c.lights.map((o, i) => `<div class="lt" data-lt="${i}"><div class="lt-h"><ha-icon></ha-icon><span class="lt-st"></span></div><div class="lt-n"></div><input class="sl" type="range" min="1" max="100" step="1"></div>`).join('')}</div>`);
    if (c.covers.length) body += sec('cv', 'Volets', `<div class="cvs">${c.covers.map((o, i) => `<div class="cv" data-cv="${i}"><div class="cv-h"><ha-icon icon="mdi:window-shutter"></ha-icon><div class="cv-t"><div class="cv-n"></div><div class="cv-s"></div></div><div class="bt"><button data-a="open_cover" title="Ouvrir"><ha-icon icon="mdi:arrow-up"></ha-icon></button><button data-a="stop_cover" title="Stop"><ha-icon icon="mdi:stop"></ha-icon></button><button data-a="close_cover" title="Fermer"><ha-icon icon="mdi:arrow-down"></ha-icon></button></div></div><input class="sl" type="range" min="0" max="100" step="1"></div>`).join('')}</div>`);
    if (c.air.length) body += sec('aq', 'Qualité de l’air', `<div class="aqs">${c.air.map((o, i) => `<div class="aq" data-aq="${i}"><div class="aq-l">${esc(o.label)}</div><div class="aq-v">—</div><div class="aq-k"></div><div class="aq-b"><i style="width:0"></i></div></div>`).join('')}</div>`);

    const qb = (k, i, ic) => `<button class="qb" data-q${k}="${i}"><ha-icon icon="${ic}"></ha-icon><span></span></button>`;
    const quick = c.collapsible && ((c.quick_lights && c.lights.length) || (c.quick_covers && c.covers.length) || (c.quick_climate && c.climate))
      ? `<div class="quick${c.quick_style === 'bar' ? ' bar' : ''}">${c.quick_lights ? c.lights.map((o, i) => qb('l', i, 'mdi:lightbulb-outline')).join('') : ''}${c.quick_covers ? c.covers.map((o, i) => qb('c', i, 'mdi:window-shutter')).join('') : ''}${c.quick_climate && c.climate ? qb('h', 0, 'mdi:radiator') : ''}</div>` : '';
    R.innerHTML = `<style>${FS(this._css())}</style><ha-card style="--acc:${col(c.accent)};--hh:${Number(c.image_height) || 150}px;--ip:${esc(c.image_position || '50% 50%')}">
      <div class="hero${c.collapsible ? ' clk' : ''}" data-hero><div class="bg ${c.image ? 'on' : 'np'}" data-bg></div><div class="shade"></div>
        <div class="top"><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:home-outline')}"></ha-icon></div>
          <div class="tx"><div class="ttl">${esc(this._title())}</div><div class="sub" data-sub></div></div>
          <div class="al" data-al-top></div>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
        <div class="env" data-env></div></div>
      ${quick}<div class="body">${body}</div></ha-card>`;

    if (c.image) loadImg(this, c.image, u => { R.querySelector('[data-bg]').style.backgroundImage = `url("${String(u).replace(/"/g, '%22')}")`; });
    if (c.collapsible) this._collapse(R.querySelector('ha-card'), R.querySelector('[data-hero]'));
    c.openings.forEach((o, i) => R.querySelector(`[data-op="${i}"]`).addEventListener('click', () => this._more(o.entity)));
    R.querySelector('[data-env]').addEventListener('click', e => { const p = e.target.closest('[data-k]'); if (p) { e.stopPropagation(); if (p.dataset.k === 'cl') this._more(c.climate); else this._chart(p.dataset.k); } });
    if (c.climate) {
      R.querySelector('[data-cl]').addEventListener('click', () => this._more(c.climate));
      R.querySelector('[data-clb]').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
        if (b.dataset.m) this._svc('climate', 'set_hvac_mode', {entity_id: c.climate, hvac_mode: b.dataset.m});
        else this._svc('climate', 'set_preset_mode', {entity_id: c.climate, preset_mode: b.dataset.p}); });
    }
    c.air.forEach((o, i) => R.querySelector(`[data-aq="${i}"]`).addEventListener('click', e => { e.stopPropagation(); this._chart('air' + i); }));
    c.alarms.forEach((o, i) => R.querySelector(`[data-al="${i}"]`).addEventListener('click', () => this._more(o.entity)));
    if (c.alarm_panel) R.querySelector('[data-pn]').addEventListener('click', () => this._more(c.alarm_panel));
    c.lights.forEach((o, i) => {
      const el = R.querySelector(`[data-lt="${i}"]`);
      this._press(el, () => this._svc('light', 'toggle', {entity_id: o.entity}), () => this._more(o.entity));
      this._slider(el.querySelector('input'), v => this._svc('light', 'turn_on', {entity_id: o.entity, brightness_pct: v}));
    });
    if (quick) {
      c.quick_lights && c.lights.forEach((o, i) => R.querySelector(`[data-ql="${i}"]`).addEventListener('click', e => { e.stopPropagation(); this._svc('light', 'toggle', {entity_id: o.entity}); }));
      c.quick_covers && c.covers.forEach((o, i) => R.querySelector(`[data-qc="${i}"]`).addEventListener('click', e => { e.stopPropagation(); this._svc('cover', 'toggle', {entity_id: o.entity}); }));
      if (c.quick_climate && c.climate) R.querySelector('[data-qh="0"]').addEventListener('click', e => { e.stopPropagation(); this._more(c.climate); });
    }
    c.covers.forEach((o, i) => {
      const el = R.querySelector(`[data-cv="${i}"]`);
      el.querySelector('.cv-t').addEventListener('click', () => this._more(o.entity));
      el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => this._svc('cover', b.dataset.a, {entity_id: o.entity})));
      this._slider(el.querySelector('input'), v => this._svc('cover', 'set_cover_position', {entity_id: o.entity, position: v}));
    });
  }

  _update() {
    const h = this._hass, c = this._c, R = this.shadowRoot, S = e => (e ? h.states[e] : undefined);
    const un = s => !s || s.state === 'unavailable' || s.state === 'unknown';
    const nm = (o, s) => o.name || (s && s.attributes.friendly_name) || o.entity;
    const set = (el, p, v) => { if (el && el[p] !== v) el[p] = v; };
    const lowAt = c.battery_low || 20;
    const bat = (o, el) => {
      const e = el.querySelector('.bat'), bid = this._batMap && this._batMap[o.entity], bs = bid && S(bid);
      if (!bs || un(bs)) { e.style.display = 'none'; return 0; }
      const v = parseFloat(bs.state), num = !isNaN(v); let low, icon, txt, cc;
      if (num) { low = v <= lowAt; icon = batIcon(v); txt = Math.round(v) + '%'; cc = low ? P.red : v <= 40 ? P.amber : P.green; }
      else { low = bs.state === 'on'; icon = low ? 'mdi:battery-alert' : 'mdi:battery'; txt = low ? 'faible' : ''; cc = low ? P.red : P.green; }
      e.style.display = ''; e.style.setProperty('--bc', cc); e.title = 'Pile : ' + (num ? txt : (low ? 'faible' : 'OK'));
      e.querySelector('ha-icon').setAttribute('icon', icon); set(e.querySelector('b'), 'textContent', txt);
      return low ? 1 : 0;
    };

    // photo (niveaux de gris quand l'entité d'éclairage est éteinte)
    const bg = R.querySelector('[data-bg]');
    if (c.image && bg) { const ie = S(c.image_entity); bg.classList.toggle('off', !!c.image_entity && ie && ie.state === 'off'); bg.classList.toggle('on', !(c.image_entity && ie && ie.state === 'off')); }

    // ouvrants
    let nOpen = 0, nLow = 0;
    c.openings.forEach((o, i) => {
      const s = S(o.entity), el = R.querySelector(`[data-op="${i}"]`), open = !!s && ['on', 'open', 'opening'].includes(s.state);
      if (open) nOpen++;
      el.className = 'chip ' + (un(s) ? 'idle un' : open ? 'hot' : 'idle'); el.style.setProperty('--c', open ? P.amber : P.grey);
      el.querySelector('ha-icon').setAttribute('icon', openIcon(o, s, open));
      set(el.querySelector('span'), 'textContent', nm(o, s) + (open ? ' · ouvert' : ''));
      nLow += bat(o, el);
    });
    set(R.querySelector('[data-r="op"]'), 'textContent', c.openings.length ? (nOpen ? nOpen + ' ouvert' + (nOpen > 1 ? 's' : '') : 'tout fermé') : '');

    // alarme
    let nAl = 0;
    c.alarms.forEach((o, i) => {
      const s = S(o.entity), el = R.querySelector(`[data-al="${i}"]`), on = !!s && ['on', 'triggered', 'detected'].includes(s.state);
      if (on) nAl++;
      el.className = 'chip ' + (un(s) ? 'idle un' : on ? 'hot pulse' : 'ok idle'); el.style.setProperty('--c', on ? P.red : P.grey); el.style.setProperty('--cg', P.green);
      el.querySelector('ha-icon').setAttribute('icon', alarmIcon(o, s, on));
      set(el.querySelector('span'), 'textContent', nm(o, s));
      nLow += bat(o, el);
    });
    if (c.alarm_panel) {
      const s = S(c.alarm_panel), el = R.querySelector('[data-pn]'), d = (s && PANEL[s.state]) || ['Indisponible', P.grey, 'mdi:shield-off-outline'];
      el.className = 'chip hot' + (s && s.state === 'triggered' ? ' pulse' : ''); el.style.setProperty('--c', d[1]);
      el.querySelector('ha-icon').setAttribute('icon', d[2]); set(el.querySelector('span'), 'textContent', (c.alarm_panel_name || 'Alarme') + ' · ' + d[0]);
      if (s && s.state === 'triggered') nAl++;
    }
    set(R.querySelector('[data-r="al"]'), 'textContent', nAl ? nAl + ' alerte' + (nAl > 1 ? 's' : '') : (c.alarms.length ? 'RAS' : ''));

    // lumières
    let nOn = 0;
    c.lights.forEach((o, i) => {
      const s = S(o.entity), el = R.querySelector(`[data-lt="${i}"]`), on = !!s && s.state === 'on', a = (s && s.attributes) || {};
      if (on) nOn++;
      const pct = on && a.brightness != null ? Math.max(1, Math.round(a.brightness / 2.55)) : (on ? 100 : 0);
      const rgb = on && Array.isArray(a.rgb_color) && a.color_mode !== 'color_temp' ? `rgb(${a.rgb_color.join(',')})` : P.amber;
      el.className = 'lt' + (on ? ' on' : '') + (un(s) ? ' un' : ''); el.style.setProperty('--lc', rgb);
      el.querySelector('ha-icon').setAttribute('icon', o.icon || (on ? 'mdi:lightbulb-on' : 'mdi:lightbulb-outline'));
      set(el.querySelector('.lt-st'), 'textContent', un(s) ? '—' : on ? (a.brightness != null ? pct + ' %' : 'ON') : 'OFF');
      set(el.querySelector('.lt-n'), 'textContent', nm(o, s));
      const sl = el.querySelector('input'); sl.style.setProperty('--sc', rgb); sl.style.display = (a.brightness == null && on) ? 'none' : '';
      if (!sl._drag) { sl.value = pct || 1; sl.style.setProperty('--p', (pct || 0) + '%'); }
      const q = R.querySelector(`[data-ql="${i}"]`);
      if (q) { q.className = 'qb' + (on ? ' on' : '') + (un(s) ? ' un' : ''); q.style.setProperty('--qc', rgb); q.title = nm(o, s) + (on ? ' : allumé' : ' : éteint');
        q.querySelector('ha-icon').setAttribute('icon', o.icon || (on ? 'mdi:lightbulb-on' : 'mdi:lightbulb-outline')); set(q.querySelector('span'), 'textContent', nm(o, s)); }
    });
    set(R.querySelector('[data-r="lt"]'), 'textContent', c.lights.length ? nOn + '/' + c.lights.length : '');

    // volets
    const pos = [];
    c.covers.forEach((o, i) => {
      const s = S(o.entity), el = R.querySelector(`[data-cv="${i}"]`), a = (s && s.attributes) || {}, st = s ? s.state : 'unavailable';
      let p = a.current_position; if (p === undefined || p === null) p = st === 'open' ? 100 : st === 'closed' ? 0 : null;
      if (p !== null) pos.push(p);
      const moving = st === 'opening' || st === 'closing', cc = moving ? P.cyan : p === 0 ? P.grey : P.blue;
      el.className = 'cv' + (un(s) ? ' un' : ''); el.style.setProperty('--cc', cc);
      set(el.querySelector('.cv-n'), 'textContent', nm(o, s));
      set(el.querySelector('.cv-s'), 'textContent', moving ? COVER_ST[st] : (p === null ? (COVER_ST[st] || st) : p === 0 ? 'Fermé' : p === 100 ? 'Ouvert' : fr(p) + ' % ouvert'));
      el.querySelectorAll('button').forEach(b => b.classList.toggle('act', (b.dataset.a === 'open_cover' && st === 'opening') || (b.dataset.a === 'close_cover' && st === 'closing')));
      const sl = el.querySelector('input'); sl.style.setProperty('--sc', cc); sl.style.display = (a.current_position === undefined) ? 'none' : '';
      if (!sl._drag && p !== null) { sl.value = p; sl.style.setProperty('--p', p + '%'); }
      const q = R.querySelector(`[data-qc="${i}"]`);
      if (q) { const open = p === null ? st === 'open' : p > 0; q.className = 'qb' + (open || moving ? ' on' : '') + (un(s) ? ' un' : ''); q.style.setProperty('--qc', moving ? P.cyan : P.blue);
        q.title = nm(o, s) + ' : ' + (moving ? COVER_ST[st] : open ? 'ouvert' : 'fermé');
        q.querySelector('ha-icon').setAttribute('icon', moving ? (st === 'opening' ? 'mdi:arrow-up' : 'mdi:arrow-down') : open ? 'mdi:window-shutter-open' : 'mdi:window-shutter'); set(q.querySelector('span'), 'textContent', nm(o, s)); }
    });
    set(R.querySelector('[data-r="cv"]'), 'textContent', pos.length ? (pos.every(p => p === 100) ? 'tous ouverts' : pos.every(p => p === 0) ? 'tous fermés' : 'moy. ' + fr(pos.reduce((x, y) => x + y, 0) / pos.length) + ' %') : '');

    // air
    let worst = -1; this._worstIdx = 0;
    c.air.forEach((o, i) => {
      const s = S(o.entity), el = R.querySelector(`[data-aq="${i}"]`), v = s ? parseFloat(s.state) : NaN;
      if (isNaN(v)) { el.style.setProperty('--c', P.grey); el.querySelector('.aq-v').innerHTML = '—'; el.querySelector('.aq-k').textContent = ''; el.querySelector('i').style.width = '0'; return; }
      const L = lvl(v, o.t); if (L > worst) { worst = L; this._worstIdx = i; }
      el.style.setProperty('--c', LV[L].c);
      el.querySelector('.aq-v').innerHTML = fr(v, v % 1 ? 1 : 0) + (o.unit ? `<small>${esc(o.unit)}</small>` : '');
      set(el.querySelector('.aq-k'), 'textContent', LV[L].k);
      el.querySelector('i').style.width = Math.max(4, Math.min(100, v / o.max * 100)) + '%';
    });
    set(R.querySelector('[data-r="aq"]'), 'textContent', worst >= 0 ? LV[worst].k : '');

    // bandeau d'environnement (sur la photo)
    const env = [], T = S(c.temp_sensor), H = S(c.humid_sensor), CL = c.climate ? S(c.climate) : null, ca = (CL && CL.attributes) || {};
    /* chauffage */
    let clTxt = '';
    if (c.climate) {
      const off = !CL || un(CL) || CL.state === 'off', pr = ca.preset_mode, pc = off ? P.grey : (CL_PRE_C[pr] || P.magenta), heat = ca.hvac_action === 'heating';
      clTxt = !CL || un(CL) ? '' : off ? 'Chauffage arrêté' : (CL.state === 'auto' ? 'Programme · ' : '') + (CL_PRE_N[pr] || pr || 'Chauffe');
      const tE = R.querySelector('[data-clt]'), cur = parseFloat(ca.current_temperature), hum = parseFloat(ca.current_humidity);
      tE.style.setProperty('--c', pc); R.querySelector('[data-cl]').style.setProperty('--c', pc);
      set(tE, 'innerHTML', isNaN(cur) ? '—' : fr(cur, 1) + '<small>°C</small>');
      const lo = ca.target_temp_low, hi = ca.target_temp_high, tgt = ca.temperature;
      set(R.querySelector('[data-cli]'), 'innerHTML', `<b>${esc(clTxt || 'Indisponible')}</b>${heat ? ' · chauffe' : ''}<br>${isNaN(hum) ? '' : fr(hum, 0) + ' % d’humidité'}${tgt != null ? ' · consigne ' + fr(tgt, 1) + ' °C' : lo != null && hi != null ? ' · confort ' + fr(hi, 1) + ' °C / éco ' + fr(lo, 1) + ' °C' : ''}`);
      set(R.querySelector('[data-r="ch"]'), 'textContent', clTxt);
      const pm = ca.preset_modes || [], hm = ca.hvac_modes || [];
      let bt = CL_PRE.filter(p => pm.indexOf(p[0]) >= 0).map(p => `<button data-p="${p[0]}" class="${!off && pr === p[0] ? 'on' : ''}" style="--c:${p[3]}"><ha-icon icon="${p[2]}"></ha-icon>${p[1]}</button>`).join('');
      if (hm.indexOf('auto') >= 0) bt += `<button data-m="auto" class="${CL && CL.state === 'auto' ? 'on' : ''}" style="--c:${P.purple}"><ha-icon icon="mdi:calendar-clock"></ha-icon>Programme</button>`;
      if (hm.indexOf('off') >= 0) bt += `<button data-m="off" class="${off && CL && !un(CL) ? 'on' : ''}" style="--c:${P.grey}"><ha-icon icon="mdi:power"></ha-icon>Arrêt</button>`;
      const bE = R.querySelector('[data-clb]'); if (bE.innerHTML !== bt) bE.innerHTML = bt;
      const q = R.querySelector('[data-qh="0"]');
      if (q) { q.className = 'qb' + (!off ? ' on' : '') + (!CL || un(CL) ? ' un' : ''); q.style.setProperty('--qc', pc); q.querySelector('ha-icon').setAttribute('icon', off ? 'mdi:radiator-off' : (CL_PRE_I[pr] || 'mdi:radiator')); set(q.querySelector('span'), 'textContent', clTxt); q.title = (CL && CL.attributes.friendly_name || 'Chauffage') + ' : ' + clTxt; }
    }
    if (T && !un(T)) { const t = parseFloat(T.state), cc = t < 17 ? P.blue : t <= 25 ? P.green : t <= 28 ? P.amber : P.red; env.push(`<span class="pill" data-k="t" style="--c:${cc}"><ha-icon icon="mdi:thermometer"></ha-icon><b>${fr(t, 1)}</b><small>${esc(T.attributes.unit_of_measurement || '°C')}</small></span>`); }
    if (H && !un(H)) { const x = parseFloat(H.state), cc = (x < 30 || x > 70) ? P.red : (x < 40 || x > 60) ? P.amber : P.cyan; env.push(`<span class="pill" data-k="h" style="--c:${cc}"><ha-icon icon="mdi:water-percent"></ha-icon><b>${fr(x, 0)}</b><small>%</small></span>`); }
    if ((!T || un(T)) && CL && !un(CL) && !isNaN(parseFloat(ca.current_temperature))) { const t = parseFloat(ca.current_temperature), cc = t < 17 ? P.blue : t <= 25 ? P.green : t <= 28 ? P.amber : P.red; env.push(`<span class="pill" data-k="cl" style="--c:${cc}"><ha-icon icon="mdi:thermometer"></ha-icon><b>${fr(t, 1)}</b><small>°C</small></span>`); }
    if ((!H || un(H)) && CL && !un(CL) && !isNaN(parseFloat(ca.current_humidity))) { const x = parseFloat(ca.current_humidity), cc = (x < 30 || x > 70) ? P.red : (x < 40 || x > 60) ? P.amber : P.cyan; env.push(`<span class="pill" data-k="cl" style="--c:${cc}"><ha-icon icon="mdi:water-percent"></ha-icon><b>${fr(x, 0)}</b><small>%</small></span>`); }
    if (worst >= 0) env.push(`<span class="pill" data-k="aq" style="--c:${LV[worst].c}"><ha-icon icon="mdi:air-filter"></ha-icon><b>${LV[worst].k}</b></span>`);
    const envEl = R.querySelector('[data-env]'), html = env.join(''); if (envEl.innerHTML !== html) envEl.innerHTML = html;

    // pastilles d'alerte + sous-titre
    const tops = [];
    if (nAl) tops.push(`<span class="ac pulse" style="--c:${P.red}"><ha-icon icon="mdi:shield-alert"></ha-icon>${nAl}</span>`);
    if (nLow) tops.push(`<span class="ac" style="--c:${P.red}" title="Pile faible"><ha-icon icon="mdi:battery-alert"></ha-icon>${nLow}</span>`);
    if (nOpen) tops.push(`<span class="ac" style="--c:${P.amber}"><ha-icon icon="mdi:window-open-variant"></ha-icon>${nOpen}</span>`);
    const topEl = R.querySelector('[data-al-top]'), th = tops.join(''); if (topEl.innerHTML !== th) topEl.innerHTML = th;
    const sub = [];
    if (c.lights.length) sub.push(nOn ? nOn + ' lumière' + (nOn > 1 ? 's' : '') + ' allumée' + (nOn > 1 ? 's' : '') : 'Éteint');
    if (pos.length) sub.push(pos.every(p => p === 0) ? 'Volet' + (pos.length > 1 ? 's' : '') + ' fermé' + (pos.length > 1 ? 's' : '') : pos.every(p => p === 100) ? 'Volet' + (pos.length > 1 ? 's' : '') + ' ouvert' + (pos.length > 1 ? 's' : '') : 'Volet ' + fr(pos.reduce((x, y) => x + y, 0) / pos.length) + ' %');
    if (clTxt) sub.push(clTxt);
    set(R.querySelector('[data-sub]'), 'textContent', c.subtitle || sub.join(' · '));
  }
}

/* ===================== ÉDITEUR VISUEL ===================== */
const LABELS = {
  name:'Nom', icon:'Icône', subtitle:'Sous-titre (sinon automatique)', image:'Photo de la pièce (chemin /local/…, URL ou média)',
  image_entity:'Entité de la photo (N&B quand éteinte)', accent:"Couleur d'accent", image_height:'Hauteur de la photo',
  image_position:'Position de la photo (ex. 50% 40%)', temp_sensor:'Capteur de température', humid_sensor:"Capteur d'humidité", climate:'Chauffage / thermostat (sa température et son humidité servent si aucun capteur)', quick_climate:'Bouton rapide chauffage (carte repliée)',
  alarm_panel:"Panneau d'alarme", collapsible:'Carte repliable', quick_lights:'Repliée : garder les lumières (bouton)', quick_covers:'Repliée : garder les volets (bouton)', quick_style:'Style des boutons repliés', default_state:'État initial', air:"Qualité de l'air",
  pm25:'PM2.5', pm10:'PM10', voc:'COV (indice VOC)', co2:'CO₂', hcho:'HCHO', entity:'Entité', type:'Type',
  battery:'Pile (auto-détectée si vide)', battery_low:'Seuil de pile faible'
};
const AIR_KEYS = ['pm25','pm10','voc','co2','hcho'];
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'image', selector:TXT},
  {type:'grid', name:'', schema:[
    {name:'image_entity', selector:{entity:{domain:['light','switch','input_boolean']}}},
    {name:'accent', selector:{select:{mode:'dropdown', options:[['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']].map(a => ({value:a[0], label:a[1]}))}}}]},
  {type:'grid', name:'', schema:[
    {name:'image_height', selector:{number:{min:80, max:320, step:10, mode:'box', unit_of_measurement:'px'}}},
    {name:'image_position', selector:TXT}]},
  {type:'grid', name:'', schema:[
    {name:'temp_sensor', selector:{entity:{domain:'sensor', device_class:'temperature'}}},
    {name:'humid_sensor', selector:{entity:{domain:'sensor', device_class:'humidity'}}}]},
  {name:'climate', selector:{entity:{domain:'climate'}}},
  {name:'alarm_panel', selector:{entity:{domain:'alarm_control_panel'}}},
  {name:'battery_low', selector:{number:{min:5, max:50, step:5, mode:'box', unit_of_measurement:'%'}}},
  {type:'grid', name:'', schema:[
    {name:'collapsible', selector:{boolean:{}}},
    {name:'default_state', selector:{select:{mode:'dropdown', options:[{value:'expanded', label:'Déplié'}, {value:'collapsed', label:'Replié'}]}}}]},
  {type:'grid', name:'', schema:[
    {name:'quick_lights', selector:{boolean:{}}},
    {name:'quick_covers', selector:{boolean:{}}}]},
  {name:'quick_climate', selector:{boolean:{}}},
  {name:'quick_style', selector:{select:{mode:'dropdown', options:[{value:'chips', label:'Pastilles (icône + nom)'}, {value:'bar', label:'Barre pleine largeur (icônes)'}]}}},
  {type:'expandable', name:'air', title:"Qualité de l'air", schema:AIR_KEYS.map(k => ({name:k, selector:{entity:{domain:'sensor'}}}))}
];
const LISTS = [
  {key:'lights', title:'Éclairage', icon:'mdi:lightbulb-group-outline', domain:'light'},
  {key:'covers', title:'Volets', icon:'mdi:window-shutter', domain:'cover'},
  {key:'openings', title:'Ouvrants (fenêtres / portes)', icon:'mdi:window-open-variant', domain:'binary_sensor', typ:true, bat:true},
  {key:'alarm_sensors', title:"Capteurs d'alarme", icon:'mdi:shield-check-outline', domain:'binary_sensor', bat:true}
];
const rowSchema = L => [
  {name:'entity', selector:{entity:{domain:L.domain}}},
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}].concat(L.typ
    ? [{name:'type', selector:{select:{mode:'dropdown', options:[{value:'window', label:'Fenêtre'}, {value:'door', label:'Porte'}, {value:'garage_door', label:'Garage'}]}}}] : [])}
].concat(L.bat ? [{name:'battery', selector:{entity:{domain:['sensor','binary_sensor'], device_class:'battery'}}}] : []);
const clean = o => {
  const r = {};
  Object.keys(o).forEach(k => { const v = o[k];
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length)) return;
    r[k] = v; });
  return r;
};
const compact = o => { const k = Object.keys(o); return (k.length === 1 && k[0] === 'entity') ? o.entity : o; };
const EDITOR_CSS = `.hx-up{display:flex;align-items:center;gap:10px;margin:0 0 12px}.hx-up button{cursor:pointer;border:1px solid var(--primary-color);background:transparent;color:var(--primary-color);border-radius:8px;padding:8px 12px;font:inherit}.hx-up span{font-size:12px;color:var(--secondary-text-color)}.hx-ed{display:block}.hx-ed ha-form{display:block;margin-bottom:6px}`;
/* règles propres à l’éditeur de pièce (listes d’entités) */
const ROOM_ED_CSS = `
.hx-sec{margin:16px 0 4px;padding:10px 12px;border:1px solid var(--divider-color,rgba(127,127,127,.3));border-radius:12px}
.hx-hd{display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:8px}.hx-hd span{flex:1}.hx-hd small{opacity:.6;font-weight:400}
.hx-row{display:flex;align-items:flex-start;gap:6px;padding:8px 0;border-top:1px solid var(--divider-color,rgba(127,127,127,.2))}
.hx-row ha-form{flex:1;min-width:0;margin:0}
.hx-ctl{display:flex;flex-direction:column;gap:2px}
.hx-b{cursor:pointer;border:1px solid var(--divider-color,rgba(127,127,127,.4));background:transparent;color:var(--primary-text-color);border-radius:8px;min-width:32px;height:32px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;font:inherit}
.hx-b:hover{background:rgba(127,127,127,.15)}.hx-b[disabled]{opacity:.3;cursor:default}
.hx-add{margin-top:6px;width:100%}
.hx-mig{padding:10px 12px;margin-bottom:10px;border-radius:12px;background:rgba(255,181,71,.14);border:1px solid rgba(255,181,71,.5);display:flex;align-items:center;gap:10px}.hx-mig span{flex:1}
`;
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
Object.assign(HestiaRoomCard, {DEF: {accent: 'cyan', image_height: 150}, KEY: 'hrc', ICON: 'mdi:home-outline', TITLE: ''});

class HestiaRoomCardEditor extends NeonAppEditor {
  /* qualité de l’air : section repliable « air », une entité par mesure (réglages fins conservés) */
  _data() {
    const d = super._data(), c = this._config; d.air = {};
    Object.keys(c.air || {}).forEach(k => { const v = c.air[k]; d.air[k] = (v && typeof v === 'object') ? v.entity : v; });
    return d;
  }
  _post(v, c) {
    const prev = this._config.air || {}, out = {}, va = v.air || {};
    Object.keys(prev).forEach(k => { if (AIR_KEYS.indexOf(k) < 0) out[k] = prev[k]; });
    AIR_KEYS.forEach(k => { const e = va[k]; if (!e) return; const p = prev[k]; out[k] = (p && typeof p === 'object') ? Object.assign({}, p, {entity:e}) : e; });
    if (Object.keys(out).length) c.air = out; else delete c.air;
  }
  _items(key) { return (this._config[key] || []).map(x => typeof x === 'string' ? {entity:x} : Object.assign({}, x)); }
  _setItems(key, items, rerender) {
    const c = Object.assign({}, this._config);
    if (items.length) c[key] = items.map(compact); else delete c[key];
    this._fire(c); if (rerender) this._render();
  }
  _migrate() {
    const c = Object.assign({}, this._config), L = this._items('lights'), C = this._items('covers'), O = this._items('openings');
    (c.controls || []).forEach(x => {
      const o = typeof x === 'string' ? {entity:x} : x, d = String(o.entity || '').split('.')[0], it = clean({entity:o.entity, name:o.name, icon:o.icon});
      if (d === 'light') L.push(it); else if (d === 'cover') C.push(it);
    });
    (c.window_sensors || []).forEach(x => O.push(typeof x === 'string' ? {entity:x} : clean({entity:x.entity, name:x.name, icon:x.icon})));
    delete c.controls; delete c.window_sensors; delete c.window_labels;
    this._config = c;
    this._setItems('lights', L); this._setItems('covers', C); this._setItems('openings', O, true);
  }
  _rowForm(schema, data, onChange) {
    const f = document.createElement('ha-form');
    f.hass = this._hass; f.data = data; f.schema = schema;
    f.computeLabel = s => LABELS[s.name] || s.name;
    f.addEventListener('value-changed', e => { e.stopPropagation(); onChange(e.detail.value); });
    return f;
  }
  _btn(txt, icon, onClick, disabled) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hx-b'; b.disabled = !!disabled;
    if (icon) { const i = document.createElement('ha-icon'); i.setAttribute('icon', icon); b.appendChild(i); }
    if (txt) b.appendChild(document.createTextNode(txt));
    b.addEventListener('click', onClick); return b;
  }
  _render() {
    if (!this._config) return;
    const root = this._root(ROOM_ED_CSS), c = this._config;
    if ((c.controls && c.controls.length) || (c.window_sensors && c.window_sensors.length)) {
      const m = document.createElement('div'); m.className = 'hx-mig';
      const s = document.createElement('span'); s.textContent = 'Clés OneLine détectées (controls / window_sensors) : les migrer vers les listes ci-dessous ?'; m.appendChild(s);
      m.appendChild(this._btn('Migrer', 'mdi:swap-horizontal', () => this._migrate())); root.appendChild(m);
    }
    const iImg = MAIN.findIndex(x => x.name === 'image');
    root.appendChild(this._form(MAIN.slice(0, iImg + 1)));
    root.appendChild(this._upload('Envoyer la photo de la pièce…', 'image'));
    root.appendChild(this._form(MAIN.slice(iImg + 1)));
    LISTS.forEach(L => {
      const items = this._items(L.key), sec = document.createElement('div'); sec.className = 'hx-sec';
      const hd = document.createElement('div'); hd.className = 'hx-hd';
      const ic = document.createElement('ha-icon'); ic.setAttribute('icon', L.icon); hd.appendChild(ic);
      const t = document.createElement('span'); t.textContent = L.title; hd.appendChild(t);
      const n = document.createElement('small'); n.textContent = items.length; hd.appendChild(n); sec.appendChild(hd);
      items.forEach((it, i) => {
        const row = document.createElement('div'); row.className = 'hx-row';
        row.appendChild(this._rowForm(rowSchema(L), it, v => { const a = this._items(L.key); a[i] = clean(v); this._setItems(L.key, a, false); }));
        const ctl = document.createElement('div'); ctl.className = 'hx-ctl';
        const swap = d => { const a = this._items(L.key), j = i + d, x = a[i]; a[i] = a[j]; a[j] = x; this._setItems(L.key, a, true); };
        ctl.appendChild(this._btn('', 'mdi:chevron-up', () => swap(-1), i === 0));
        ctl.appendChild(this._btn('', 'mdi:chevron-down', () => swap(1), i === items.length - 1));
        ctl.appendChild(this._btn('', 'mdi:delete-outline', () => { const a = this._items(L.key); a.splice(i, 1); this._setItems(L.key, a, true); }));
        row.appendChild(ctl); sec.appendChild(row);
      });
      const add = this._btn('Ajouter', 'mdi:plus', () => { const a = this._items(L.key); a.push({}); this._setItems(L.key, a, true); });
      add.classList.add('hx-add'); sec.appendChild(add); root.appendChild(sec);
    });
    this.appendChild(root);
  }
}

HestiaRoomCardEditor.S = {schema: MAIN, labels: LABELS, dflt: {accent: 'cyan', image_height: 150, default_state: 'collapsed', battery_low: 20, quick_lights: false, quick_covers: false, quick_climate: false}, truedef: ['collapsible']};
customElements.define('neonart-room-card', HestiaRoomCard);
customElements.define('neonart-room-card-editor', HestiaRoomCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-room-card', name: 'NeonArt Room Card', description: 'Carte pièce néon : photo, éclairage, volets, ouvrants, alarme, température, humidité, qualité de l’air'});
})();
