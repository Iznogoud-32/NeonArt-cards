/* NeonArt School Cards — Pronote : emploi du temps, notes et vie scolaire — MIT */
(() => {
if (customElements.get('neonart-timetable-card')) return;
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

/* ---------- Pronote : un élève = un appareil de l’intégration ---------- */
const PRN_KEYS = ['today_s_timetable', 'tomorrow_s_timetable', 'next_day_s_timetable', 'grades', 'averages', 'overall_average', 'absences', 'delays', 'punishments',
  'discussions', 'information_and_surveys', 'homework', 'class', 'current_period', 'evaluations', 'server_status'];
const pronote = (h, c) => {
  const E = h.entities || {}, D = h.devices || {};
  let did = c.device || (c.entity && E[c.entity] ? E[c.entity].device_id : '');
  if (!did) Object.keys(E).sort().some(id => E[id].platform === 'pronote' && /_today_s_timetable$/.test(id) && (did = E[id].device_id));
  if (!did) return null;
  const T = {};
  Object.keys(E).forEach(id => {
    const e = E[id]; if (e.device_id !== did || id.indexOf('sensor.') !== 0) return;
    PRN_KEYS.forEach(k => { if (!T[k] && (e.translation_key === k || id.endsWith('_' + k))) T[k] = id; });
  });
  if (!T.today_s_timetable && !T.grades) return null;
  const st = h.states[T.class || T.today_s_timetable] || {}, a = st.attributes || {}, dv = D[did] || {};
  const who = c.student || a.nickname || String(a.full_name || dv.name || '').replace(/^Pronote\s*-\s*/i, '');
  return {did, T, who, all: Object.keys(T).map(k => T[k])};
};
const pd = v => { if (!v) return NaN; const t = Date.parse(String(v).replace(' ', 'T')); return t; };
const dayLbl = t => { const d = new Date(t), n = new Date(); const k = x => x.toDateString(); const tm = new Date(n.getTime() + 864e5);
  return k(d) === k(n) ? 'Aujourd’hui' : k(d) === k(tm) ? 'Demain' : d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}); };
const hm = t => new Date(t).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}).replace(':', 'h');
const cap = s => { s = String(s || '').toLowerCase(); return s.replace(/(^|[\s\-'’&])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase()); };
const SCH_CSS = `
.hd{padding:12px 14px 18px}
.now{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--c) 9%,transparent);border:1px solid color-mix(in srgb,var(--c) 35%,transparent)}
.now ha-icon{--mdc-icon-size:22px;color:var(--c)}
.now .t{flex:1;min-width:0}
.now .t b{display:block;font-size:14px;color:#f1f9ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.now .t span{font-size:11px;color:#93a9c0}
.now .h{font-size:18px;font-weight:800;color:var(--c);text-shadow:0 0 12px color-mix(in srgb,var(--c) 45%,transparent);white-space:nowrap}
.dl{font-size:10px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#7b8ba0;margin:0 2px}
.ls{display:flex;flex-direction:column;gap:5px}
.le{display:grid;grid-template-columns:52px 4px 1fr auto;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06)}
.le .tm{font-size:11px;font-weight:700;color:#cfe3f5;line-height:1.25}
.le .tm small{display:block;font-weight:500;color:#7b8ba0}
.le i{display:block;width:4px;height:100%;min-height:28px;border-radius:2px;background:var(--lc);box-shadow:0 0 8px var(--lc)}
.le .sj{min-width:0}
.le .sj b{display:block;font-size:12.5px;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.le .sj span{font-size:10.5px;color:#93a9c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.le .tg{font-size:10px;font-weight:700;letter-spacing:.06em;padding:3px 7px;border-radius:7px;color:var(--c);background:color-mix(in srgb,var(--c) 12%,transparent);border:1px solid color-mix(in srgb,var(--c) 40%,transparent);white-space:nowrap}
.le.cur{border-color:color-mix(in srgb,var(--acc) 60%,transparent);background:color-mix(in srgb,var(--acc) 9%,transparent);box-shadow:0 0 12px color-mix(in srgb,var(--acc) 20%,transparent)}
.le.past{opacity:.5}
.le.cx .sj b{text-decoration:line-through;color:#93a9c0}
.lunch{display:flex;align-items:center;gap:8px;font-size:10.5px;color:#7b8ba0;padding:2px 12px}
.lunch:before,.lunch:after{content:"";flex:1;height:1px;background:rgba(255,255,255,.07)}
.hw{display:flex;flex-direction:column;gap:5px}
.hw div{font-size:11.5px;color:#cfe3f5;padding:6px 10px;border-radius:9px;background:rgba(255,255,255,.03);border-left:3px solid var(--lc)}
.hw div b{color:#f1f9ff;margin-right:6px}
.hw div.ok{opacity:.5;text-decoration:line-through}
.avg{display:flex;align-items:center;gap:14px}
.avg .big{font-size:30px;font-weight:800;color:var(--c);text-shadow:0 0 14px color-mix(in srgb,var(--c) 50%,transparent);line-height:1}
.avg .big small{font-size:12px;color:#93a9c0;font-weight:600;margin-left:3px;text-shadow:none}
.avg .lb{font-size:11px;color:#93a9c0;line-height:1.4}
.avg .lb b{color:#e6f2ff}
.gr{display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 10px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06)}
.gr .sj{font-size:12px;font-weight:600;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gr .cm{font-size:10.5px;color:#93a9c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gr .v{grid-row:1/3;grid-column:2;text-align:right;font-size:16px;font-weight:800;color:var(--c);white-space:nowrap}
.gr .v small{display:block;font-size:10px;font-weight:600;color:#7b8ba0}
.sa{display:grid;grid-template-columns:minmax(0,1fr) 120px 40px;align-items:center;gap:8px;font-size:11.5px;color:#cfe3f5}
.sa span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sa .bar{position:relative;height:7px;border-radius:4px;background:rgba(255,255,255,.07)}
.sa .bar i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--c);box-shadow:0 0 6px var(--c)}
.sa .bar u{position:absolute;top:-3px;bottom:-3px;width:2px;background:#e6f2ff;opacity:.7}
.sa b{text-align:right;color:var(--c)}
.ev{font-size:11.5px;color:#cfe3f5;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06)}
.ev b{color:#f1f9ff}
.ev .aq{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.ev .aq span{font-size:10px;font-weight:700;padding:2px 7px;border-radius:7px;color:var(--c);background:color-mix(in srgb,var(--c) 12%,transparent)}
.lst{display:flex;flex-direction:column;gap:4px}
.lst div{font-size:11.5px;color:#cfe3f5;padding:5px 10px;border-radius:9px;background:rgba(255,255,255,.03)}
.lst div b{color:var(--c);margin-right:6px}
.empty2{font-size:12px;color:#7b8ba0;padding:4px 2px}
`;
const gcol = (v, out) => { const r = v / (out || 20); return isNaN(r) ? P.grey : r < .5 ? P.red : r < .65 ? P.amber : r < .8 ? P.cyan : P.green; };
const pn = v => parseFloat(String(v == null ? '' : v).replace(',', '.'));
const LVC = {'4': P.green, '3': P.cyan, '2': P.amber, '1': P.red, 'A': P.green, 'B': P.cyan, 'C': P.amber, 'D': P.red};

/* @include core/app-base.js */
class SchBase extends NeonAppBase {
  _css() { return CSS + CSS2 + SLZB_CSS + SCH_CSS; }
  _discover(h, c) { return pronote(h, c); }
  _a(k, a) { const s = this._s(k); return s && s.attributes ? s.attributes[a] : undefined; }
  _title() { return this._c.name || this.constructor.TITLE + (this._r && this._r.who ? ' · ' + cap(this._r.who.split(' ')[0]) : ''); }
}

/* ---------- emploi du temps du jour (ou du prochain jour de cours) ---------- */
class NeonTimetableCard extends SchBase {
  static getStubConfig() { return {}; }
  static getConfigElement() { return document.createElement('neonart-timetable-card-editor'); }
  set hass(h) { super.hass = h; if (this._c && !this._tick) this._tick = setInterval(() => { try { if (this._built && this._r) this._update(); } catch (e) {} }, 60000); }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._tick); this._tick = null; }
  /* jour affiché : aujourd’hui tant que les cours ne sont pas finis, sinon le prochain jour de cours */
  _day() {
    const now = Date.now(), c = this._c, keys = c.day === 'today' ? ['today_s_timetable'] : c.day === 'next' ? ['next_day_s_timetable'] : ['today_s_timetable', 'tomorrow_s_timetable', 'next_day_s_timetable'];
    for (const k of keys) {
      const L = this._a(k, 'lessons') || [];
      if (!L.length) continue;
      const end = Math.max.apply(null, L.map(x => pd(x.end_at)));
      if (k !== 'today_s_timetable' || c.day === 'today' || end > now) return {k, L: L.slice().sort((a, b) => pd(a.start_at) - pd(b.start_at))};
    }
    return {k: '', L: []};
  }
  _update() {
    const {k, L} = this._day(), now = Date.now(), T = this._r.T;
    if (!L.length) { this._st('Pas de cours', P.grey); this._main(`<div class="idle" style="--c:${P.grey}"><ha-icon icon="mdi:calendar-blank"></ha-icon>Aucun cours prévu</div>`); return; }
    const t0 = pd(L[0].start_at), act = L.filter(x => !x.canceled);
    const cur = act.find(x => pd(x.start_at) <= now && now < pd(x.end_at)), nxt = act.find(x => pd(x.start_at) > now);
    const last = act.length ? Math.max.apply(null, act.map(x => pd(x.end_at))) : t0, ncx = L.filter(x => x.canceled).length;
    const day = dayLbl(t0);
    let stT, stC;
    if (cur) { stT = 'En cours'; stC = P.green; } else if (nxt && day === 'Aujourd’hui') { stT = 'Prochain ' + hm(pd(nxt.start_at)); stC = P.cyan; } else if (day === 'Aujourd’hui') { stT = 'Fini'; stC = P.grey; } else { stT = day; stC = P.purple; }
    this._st(stT, stC);
    const sj = x => esc(cap(x.lesson || '—')), sub = x => esc([x.teacher_name, x.classroom].filter(Boolean).join(' · '));
    let html = '';
    const f = cur || nxt;
    if (f && day === 'Aujourd’hui') {
      const c = cur ? P.green : P.cyan, rest = cur ? Math.max(0, Math.round((pd(cur.end_at) - now) / 60000)) : 0;
      html += `<div class="now" style="--c:${c}"><ha-icon icon="${cur ? 'mdi:school' : 'mdi:clock-outline'}"></ha-icon><div class="t"><b>${sj(f)}</b><span>${cur ? 'en cours · encore ' + rest + ' min' : 'à ' + hm(pd(f.start_at))}${sub(f) ? ' · ' + sub(f) : ''}</span></div><div class="h">${hm(pd(f.start_at))}</div></div>`;
    } else html += `<div class="now" style="--c:${P.purple}"><ha-icon icon="mdi:calendar-arrow-right"></ha-icon><div class="t"><b>${esc(day.charAt(0).toUpperCase() + day.slice(1))}</b><span>${act.length} cours · ${hm(t0)} – ${hm(last)}${ncx ? ' · ' + ncx + ' annulé' + (ncx > 1 ? 's' : '') : ''}</span></div><div class="h">${hm(t0)}</div></div>`;
    let env = this._pill('mdi:clock-start', 'Début', hm(t0), P.cyan, T[k]) + this._pill('mdi:clock-end', 'Fin', hm(last), P.purple, T[k]);
    if (ncx) env += this._pill('mdi:cancel', 'Annulés', ncx, P.red, T[k]);
    const tests = L.filter(x => x.test && !x.canceled).length; if (tests) env += this._pill('mdi:file-document-edit-outline', 'Contrôles', tests, P.amber, T[k]);
    html += `<div class="env">${env}</div>`;
    /* liste complète */
    const ls0 = this._a(k, 'lunch_break_start_at'), ls1 = this._a(k, 'lunch_break_end_at');
    let rows = '', lunchDone = !ls0;
    L.forEach(x => {
      const a = pd(x.start_at), b = pd(x.end_at);
      if (!lunchDone && a >= pd(ls0)) { rows += `<div class="lunch">Pause déjeuner ${hm(pd(ls0))} – ${hm(pd(ls1))}</div>`; lunchDone = true; }
      let tg = ''; if (x.canceled) tg = `<span class="tg" style="--c:${P.red}">${esc(x.status || 'Annulé')}</span>`; else if (x.test) tg = `<span class="tg" style="--c:${P.amber}">Contrôle</span>`; else if (x.status) tg = `<span class="tg" style="--c:${P.cyan}">${esc(x.status)}</span>`; else if (x.outing) tg = `<span class="tg" style="--c:${P.purple}">Sortie</span>`;
      const cls = 'le' + (x.canceled ? ' cx' : '') + (x === cur ? ' cur' : '') + (b <= now && day === 'Aujourd’hui' ? ' past' : '');
      rows += `<div class="${cls}" style="--lc:${esc(x.background_color || P.cyan)}"><div class="tm">${hm(a)}<small>${hm(b)}</small></div><i></i><div class="sj"><b>${sj(x)}</b><span>${sub(x)}${x.memo ? ' · ' + esc(x.memo) : ''}</span></div>${tg}</div>`;
    });
    let more = `<div class="sect">${esc(day.charAt(0).toUpperCase() + day.slice(1))}</div><div class="ls">${rows}</div>`;
    /* devoirs à rendre pour ce jour */
    if (this._c.show_homework !== false) {
      const d0 = new Date(t0).toDateString(), hw = (this._a('homework', 'homework') || []).filter(x => new Date(pd(x.date)).toDateString() === d0);
      if (hw.length) more += `<div class="sect">Devoirs pour ce jour</div><div class="hw">${hw.map(x => `<div class="${x.done ? 'ok' : ''}" style="--lc:${esc(x.background_color || P.cyan)}"><b>${esc(cap(x.subject))}</b>${esc(String(x.description || '').slice(0, 180))}</div>`).join('')}</div>`;
    }
    html += `<div class="more">${more}</div>`;
    this._main(html);
  }
}
Object.assign(NeonTimetableCard, {DEF: {accent: 'cyan', day: 'auto', show_homework: true}, KEY: 'ntt', ICON: 'mdi:timetable', TITLE: 'Emploi du temps',
  EMPTY: 'Élève introuvable : choisis l’appareil Pronote de l’élève dans l’éditeur.'});

/* ---------- notes et vie scolaire ---------- */
class NeonGradesCard extends SchBase {
  static getStubConfig() { return {}; }
  static getConfigElement() { return document.createElement('neonart-grades-card-editor'); }
  _update() {
    const T = this._r.T, c = this._c, n = Number(c.max_grades) || 6;
    const av = this._s('overall_average'), avg = av ? pn(av.state) : NaN, per = this._s('current_period');
    const G = (this._a('grades', 'grades') || []).slice().sort((a, b) => pd(b.date) - pd(a.date));
    const abs = this._a('absences', 'absences') || [], dl = this._a('delays', 'delays') || [], pu = this._a('punishments', 'punishments') || [];
    const msg = Number(this._a('discussions', 'unread_count')) || 0, inf = Number(this._a('information_and_surveys', 'unread_count')) || 0;
    const gc = gcol(avg, 20);
    this._st(isNaN(avg) ? (sok(per) ? per.state : '—') : fr(avg, 2) + ' / 20', gc);
    let html = `<div class="avg" style="--c:${gc}"${T.overall_average ? ` data-e="${esc(T.overall_average)}"` : ''}><div class="big">${isNaN(avg) ? '—' : fr(avg, 2)}<small>/ 20</small></div><div class="lb">Moyenne générale<br><b>${esc(sok(per) ? per.state : '')}</b>${G.length ? ' · ' + G.length + ' note' + (G.length > 1 ? 's' : '') : ''}</div></div>`;
    let env = this._pill('mdi:account-off-outline', 'Absences', abs.length, abs.length ? P.amber : P.green, T.absences) + this._pill('mdi:clock-alert-outline', 'Retards', dl.length, dl.length ? P.amber : P.green, T.delays);
    if (pu.length) env += this._pill('mdi:gavel', 'Punitions', pu.length, P.red, T.punishments);
    if (msg) env += this._pill('mdi:message-text-outline', 'Messages', msg, P.magenta, T.discussions);
    if (inf) env += this._pill('mdi:information-outline', 'Infos', inf, P.cyan, T.information_and_surveys);
    html += `<div class="env">${env}</div>`;
    /* dernières notes */
    const gRow = x => { const v = pn(x.grade), o = pn(x.out_of) || 20, cc = gcol(v, o), ca = pn(x.class_average);
      return `<div class="gr" style="--c:${cc}"${T.grades ? ` data-e="${esc(T.grades)}"` : ''}><div class="sj">${esc(cap(x.subject))}</div><div class="v">${isNaN(v) ? esc(x.grade) : fr(v, 1)}<small>/ ${fr(o, 0)}</small></div><div class="cm">${esc(new Date(pd(x.date)).toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'}))}${x.comment ? ' · ' + esc(x.comment) : ''}${isNaN(ca) ? '' : ' · classe ' + fr(ca, 1)}${x.coefficient && x.coefficient !== '1,0' && x.coefficient !== '1' ? ' · coef ' + esc(x.coefficient) : ''}</div></div>`; };
    html += G.length ? `<div class="ls">${G.slice(0, n).map(gRow).join('')}</div>` : '<div class="empty2">Pas encore de note sur cette période.</div>';
    /* alertes de vie scolaire */
    let al = '';
    pu.forEach(x => { al += this._al('mdi:gavel', [x.nature || x.reason || 'Punition', x.reasons && x.reasons.join(', '), x.date && new Date(pd(x.date)).toLocaleDateString('fr-FR')].filter(Boolean).join(' · '), P.red, T.punishments); });
    if (msg) al += this._al('mdi:message-alert-outline', msg + ' message' + (msg > 1 ? 's' : '') + ' non lu' + (msg > 1 ? 's' : '') + ' dans Pronote', P.magenta, T.discussions);
    if (inf) al += this._al('mdi:information-outline', inf + ' information' + (inf > 1 ? 's' : '') + ' non lue' + (inf > 1 ? 's' : ''), P.cyan, T.information_and_surveys);
    if (al) html += `<div class="alerts">${al}</div>`;
    /* détails : moyennes par matière, compétences, absences et retards, messages */
    let more = '';
    const A = this._a('averages', 'averages') || [];
    if (A.length) more += `<div class="sect">Moyennes par matière</div><div class="ls">${A.map(x => { const v = pn(x.average), o = pn(x.out_of) || 20, ca = pn(x.class), cc = gcol(v, o);
      return `<div class="sa" style="--c:${cc}"><span>${esc(cap(x.subject))}</span><div class="bar"><i style="width:${isNaN(v) ? 0 : clamp(v / o * 100, 0, 100)}%"></i>${isNaN(ca) ? '' : `<u style="left:${clamp(ca / o * 100, 0, 100)}%" title="Classe ${fr(ca, 1)}"></u>`}</div><b>${isNaN(v) ? esc(x.average) : fr(v, 1)}</b></div>`; }).join('')}</div>`;
    const EV = (this._a('evaluations', 'evaluations') || []).slice().sort((a, b) => pd(b.date) - pd(a.date)).slice(0, 4);
    if (EV.length) more += `<div class="sect">Compétences</div>${EV.map(x => `<div class="ev"><b>${esc(cap(x.subject))}</b> · ${esc(x.description || x.name || '')}<div class="aq">${(x.acquisitions || []).map(q => `<span style="--c:${LVC[q.abbreviation] || P.cyan}">${esc(q.level || q.abbreviation)}${q.domain ? ' · ' + esc(q.domain) : ''}</span>`).join('')}</div></div>`).join('')}`;
    const VS = abs.map(x => [P.amber, 'Absence', [x.from && new Date(pd(x.from)).toLocaleDateString('fr-FR'), x.reason || (x.justified ? 'justifiée' : 'non justifiée')]])
      .concat(dl.map(x => [P.amber, 'Retard', [x.date && new Date(pd(x.date)).toLocaleDateString('fr-FR'), x.minutes ? x.minutes + ' min' : '', x.reasons && x.reasons.join(', ')]]));
    if (VS.length) more += `<div class="sect">Vie scolaire</div><div class="lst">${VS.map(v => `<div style="--c:${v[0]}"><b>${v[1]}</b>${esc(v[2].filter(Boolean).join(' · '))}</div>`).join('')}</div>`;
    const DS = (this._a('discussions', 'discussions') || []).slice(0, 4);
    if (DS.length) more += `<div class="sect">Messages</div><div class="lst">${DS.map(x => `<div style="--c:${x.unread ? P.magenta : P.grey}"><b>${esc(x.creator || '')}</b>${esc(x.subject || '')}${x.unread ? ' · ' + x.unread + ' non lu' + (x.unread > 1 ? 's' : '') : ''}</div>`).join('')}</div>`;
    if (more) html += `<div class="more">${more}</div>`;
    this._main(html);
  }
}
Object.assign(NeonGradesCard, {DEF: {accent: 'purple', max_grades: 6}, KEY: 'ngr', ICON: 'mdi:school-outline', TITLE: 'Notes',
  EMPTY: 'Élève introuvable : choisis l’appareil Pronote de l’élève dans l’éditeur.'});

/* ---------- éditeurs ---------- */
const SCH_BASE = () => [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT}, {name:'accent', selector:ACCENTS}, {name:'device', selector:{device:{integration:'pronote'}}}, {name:'student', selector:TXT}];
const SCH_END = [{type:'grid', name:'', schema:[{name:'collapsible', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}];
class NeonTimetableCardEditor extends NeonAppEditor {}
NeonTimetableCardEditor.S = {schema: SCH_BASE().concat([
  {type:'grid', name:'', schema:[{name:'day', selector:SEL([['auto','Aujourd’hui, puis le prochain jour de cours'],['today','Aujourd’hui seulement'],['next','Prochain jour de cours']])}, {name:'show_homework', selector:{boolean:{}}}]}
], SCH_END), labels: {device:'Élève (appareil Pronote ; vide = le premier)', student:'Prénom affiché (facultatif)', day:'Jour affiché', show_homework:'Devoirs à rendre ce jour-là'},
  dflt: {accent:'cyan', day:'auto', default_state:'collapsed'}, truedef: ['collapsible', 'show_homework']};
class NeonGradesCardEditor extends NeonAppEditor {}
NeonGradesCardEditor.S = {schema: SCH_BASE().concat([{name:'max_grades', selector:{number:{min:1, max:20, mode:'box'}}}], SCH_END),
  labels: {device:'Élève (appareil Pronote ; vide = le premier)', student:'Prénom affiché (facultatif)', max_grades:'Nombre de dernières notes'},
  dflt: {accent:'purple', max_grades:6, default_state:'collapsed'}, truedef: ['collapsible']};

customElements.define('neonart-timetable-card', NeonTimetableCard);
customElements.define('neonart-timetable-card-editor', NeonTimetableCardEditor);
customElements.define('neonart-grades-card', NeonGradesCard);
customElements.define('neonart-grades-card-editor', NeonGradesCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-timetable-card', name: 'NeonArt Timetable Card', description: 'Pronote : emploi du temps du jour (ou du prochain jour de cours), cours en cours, devoirs'});
window.customCards.push({type: 'neonart-grades-card', name: 'NeonArt Grades Card', description: 'Pronote : moyenne, dernières notes, absences, retards, punitions, messages'});
})();
