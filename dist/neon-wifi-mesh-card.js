/* Neon Wi-Fi Mesh Card — monitoring réseau Wi-Fi mesh TP-Link Deco — MIT */
(() => {
if (customElements.get('neon-wifi-mesh-card')) return;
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
/* ---------- historique (dialogue partagé) ---------- */
const HIST_CSS = `
.ov{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,6,12,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font-family:var(--primary-font-family,system-ui,sans-serif)}
.dlg{width:min(680px,100%);max-height:92vh;overflow:auto;padding:16px 18px 18px;border-radius:18px;color:#dce9f6;background:linear-gradient(158deg,rgba(15,21,36,.98),rgba(7,10,18,.99));border:1px solid rgba(120,190,255,.2);box-shadow:0 20px 60px rgba(0,0,0,.7)}
.dh{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:10px}
.dt{font-size:13px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#eaf7ff;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.x{cursor:pointer;width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#cfe3f5;font-size:14px;flex:0 0 auto}
.tabs,.rng{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}
.tabs button,.rng button{cursor:pointer;padding:5px 12px;border-radius:16px;font:inherit;font-size:11.5px;font-weight:600;color:#93a9c0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09)}
.tabs button.on,.rng button.on{color:var(--acc);border-color:color-mix(in srgb,var(--acc) 60%,transparent);background:color-mix(in srgb,var(--acc) 12%,transparent)}
.cur{min-height:22px;font-size:13px;font-weight:700;margin:4px 2px}
.chart svg{display:block;width:100%;height:auto;touch-action:none}
.msg{padding:50px 0;text-align:center;color:#6a86a3;font-size:12px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
.st{padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07)}
.st b{display:block;font-size:14px;color:var(--c,#fff)}
.st span{font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:#6a86a3}
`;
/* spec : {entities:[…], conv:(state, entity) => nombre, agg:'sum'|'avg'} */
const histSeries = async (hass, spec, hours) => {
  const end = Date.now(), start = end - hours * 3600e3, N = 240, w = (end - start) / N, out = new Array(N).fill(0); let n = 0;
  const r = await hass.callWS({type:'history/history_during_period', start_time:new Date(start).toISOString(), end_time:new Date(end).toISOString(),
    entity_ids:spec.entities, minimal_response:true, no_attributes:true, significant_changes_only:false});
  spec.entities.forEach(e => {
    const raw = [];
    ((r && r[e]) || []).forEach(x => {
      const t = x.lu != null ? x.lu * 1000 : (x.lc != null ? x.lc * 1000 : Date.parse(x.last_updated || x.last_changed));
      const v = spec.conv(String(x.s !== undefined ? x.s : x.state), e);
      if (!isNaN(t) && !isNaN(v)) raw.push({t, v});
    });
    if (!raw.length) return;
    raw.sort((a, b) => a.t - b.t); n++;
    let i = 0, prev = raw[0].v;
    while (i < raw.length && raw[i].t <= start) { prev = raw[i].v; i++; }
    for (let b = 0; b < N; b++) {
      const tb = start + (b + 1) * w; let s = 0, k = 0;
      while (i < raw.length && raw[i].t <= tb) { s += raw[i].v; k++; prev = raw[i].v; i++; }
      out[b] += k ? s / k : prev;
    }
  });
  if (!n) return null;
  return out.map((v, b) => ({t: start + (b + .5) * w, v: spec.agg === 'avg' ? v / n : v}));
};
/* tabs : [{label, color, fmt:(v)=>texte, spec}] */
const histDialog = (card, title, tabs, idx) => {
  const accent = col(card._c && card._c.accent), st = {idx: idx || 0, hours: 24, req: 0};
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
  const root = host.attachShadow({mode: 'open'});
  root.innerHTML = `<style>${FS(HIST_CSS)}</style><div class="ov"><div class="dlg" style="--acc:${accent}">
    <div class="dh"><div class="dt">${esc(title)}</div><button class="x" aria-label="Fermer">✕</button></div>
    <div class="tabs">${tabs.map((t, i) => `<button data-i="${i}">${esc(t.label)}</button>`).join('')}</div>
    <div class="rng">${[[1, '1 h'], [6, '6 h'], [24, '24 h'], [168, '7 j']].map(r => `<button data-h="${r[0]}">${r[1]}</button>`).join('')}</div>
    <div class="cur"></div><div class="chart"></div><div class="stats"></div></div></div>`;
  const onKey = e => { if (e.key === 'Escape') close(); };
  const close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
  document.addEventListener('keydown', onKey);
  root.querySelector('.x').addEventListener('click', close);
  root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
  if (tabs.length < 2) root.querySelector('.tabs').style.display = 'none';
  const load = async () => {
    const tb = tabs[st.idx], req = ++st.req;
    root.querySelectorAll('.tabs button').forEach((b, i) => b.classList.toggle('on', i === st.idx));
    root.querySelectorAll('.rng button').forEach(b => b.classList.toggle('on', +b.dataset.h === st.hours));
    const ch = root.querySelector('.chart'); ch.innerHTML = '<div class="msg">Chargement…</div>';
    root.querySelector('.stats').innerHTML = ''; root.querySelector('.cur').textContent = '';
    let pts = null;
    try { pts = await histSeries(card._hass, tb.spec, st.hours); } catch (e) { pts = null; }
    if (req !== st.req) return;
    if (!pts) { ch.innerHTML = '<div class="msg">Historique indisponible pour cette période.</div>'; return; }
    draw(root, tb, pts, st.hours);
  };
  root.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.idx = +b.dataset.i; load(); } });
  root.querySelector('.rng').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.hours = +b.dataset.h; load(); } });
  document.body.appendChild(host); load();
};
const draw = (root, tb, pts, hours) => {
  const W = 600, H = 220, L = 78, RR = 12, T = 12, B = 26, pw = W - L - RR, ph = H - T - B, N = pts.length, f1 = x => x.toFixed(1), base = tb.color || P.cyan;
  const vs = pts.map(p => p.v), mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs), avg = vs.reduce((a, b) => a + b, 0) / N, last = vs[N - 1];
  const lo = mn >= 0 ? 0 : mn, hi = (mx - lo) < 1e-9 ? lo + 1 : lo + (mx - lo) * 1.1;
  const t0 = pts[0].t, t1 = pts[N - 1].t, X = i => L + i / (N - 1) * pw, Y = v => T + (1 - (v - lo) / (hi - lo)) * ph;
  const line = pts.map((p, i) => (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(p.v))).join('');
  const area = line + 'L' + f1(X(N - 1)) + ' ' + (T + ph) + 'L' + f1(X(0)) + ' ' + (T + ph) + 'Z';
  const tf = t => hours <= 24 ? new Date(t).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}) : new Date(t).toLocaleDateString('fr-FR', {weekday: 'short', day: 'numeric'});
  let grid = '';
  for (let k = 0; k <= 4; k++) {
    const v = lo + (hi - lo) * k / 4, y = Y(v);
    grid += `<line x1="${L}" x2="${W - RR}" y1="${f1(y)}" y2="${f1(y)}" stroke="rgba(255,255,255,.07)"/><text x="${L - 6}" y="${f1(y + 3.5)}" text-anchor="end" fill="#6a86a3" font-size="10">${esc(tb.fmt(v))}</text>`;
    grid += `<text x="${f1(L + pw * k / 4)}" y="${H - 8}" text-anchor="${k === 0 ? 'start' : k === 4 ? 'end' : 'middle'}" fill="#6a86a3" font-size="10">${tf(t0 + (t1 - t0) * k / 4)}</text>`;
  }
  root.querySelector('.chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}"><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${base}" stop-opacity=".35"/><stop offset="1" stop-color="${base}" stop-opacity="0"/></linearGradient></defs>${grid}
    <path d="${area}" fill="url(#hg)"/><path d="${line}" fill="none" stroke="${base}" stroke-width="2" stroke-linejoin="round"/><line class="vl" y1="${T}" y2="${T + ph}" stroke="#fff" stroke-opacity=".3" display="none"/></svg>`;
  const cur = root.querySelector('.cur');
  const show = (i, live) => { cur.style.color = base; cur.textContent = tb.fmt(vs[i]) + ' · ' + (live ? 'maintenant' : new Date(pts[i].t).toLocaleString('fr-FR', {weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})); };
  const svg = root.querySelector('svg'), vl = svg.querySelector('.vl');
  const idx = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width || 1) * W; return clamp(Math.round((x - L) / pw * (N - 1)), 0, N - 1); };
  const move = e => { const i = idx(e), x = X(i); vl.setAttribute('x1', x); vl.setAttribute('x2', x); vl.setAttribute('display', 'inline'); show(i, false); };
  const reset = () => { vl.setAttribute('display', 'none'); show(N - 1, true); };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); svg.addEventListener('pointerleave', reset); reset();
  const tile = (l, v) => `<div class="st" style="--c:${base}"><span>${l}</span><b>${esc(tb.fmt(v))}</b></div>`;
  root.querySelector('.stats').innerHTML = tile('Min', mn) + tile('Moyenne', avg) + tile('Max', mx) + tile('Actuel', last);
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
.ib{flex:0 0 38px;height:38px;border-radius:12px;display:grid;place-items:center;color:var(--acc);background:rgba(8,12,22,.55);border:1px solid color-mix(in srgb,var(--acc) 40%,transparent);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);box-shadow:0 0 16px color-mix(in srgb,var(--acc) 28%,transparent)}
.ib ha-icon{--mdc-icon-size:21px}
.tx{flex:1;min-width:0}
.ttl{font-size:14px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#f1f9ff;text-shadow:0 1px 8px rgba(0,0,0,.7);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sub{font-size:11px;letter-spacing:.05em;color:#b9cde0;margin-top:2px;text-shadow:0 1px 6px rgba(0,0,0,.8);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.body{padding:12px 12px 14px;display:flex;flex-direction:column;gap:12px}
.chev{color:#cfe3f5;transition:transform .25s ease;flex:0 0 auto}
.col .chev{transform:rotate(-90deg)}
.empty{padding:20px;text-align:center;color:#7b8ba0;font-size:12px}
`;
const CSS2 = `
.col .more{display:none}
.col:not(.sic) .ph{display:none}
`;
const SLZB_CSS = `
.hd{display:flex;align-items:center;gap:10px;padding:12px 14px 18px}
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
.tl{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 6px 10px;border-radius:11px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);cursor:pointer;min-width:0;transition:border-color .2s}
.tl:hover{border-color:color-mix(in srgb,var(--c) 55%,transparent)}
.tl small{display:flex;align-items:center;gap:4px;max-width:100%;font-size:10px;color:#93a9c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tl small ha-icon{--mdc-icon-size:12px;color:var(--c)}
.tl b{font-size:16px;font-weight:700;color:var(--c);text-shadow:0 0 10px color-mix(in srgb,var(--c) 40%,transparent);white-space:nowrap}
.tl b em{font-style:normal;font-size:10px;font-weight:600;color:#7b8ba0;margin-left:2px}
`;
const numOf = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; return parseFloat(s.state); };
const pn = v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; };
const fint = v => isNaN(v) ? '—' : Number(v).toLocaleString('fr-FR', {maximumFractionDigits: 0});
const UB = {'B/s':1, 'kB/s':1e3, 'MB/s':1e6, 'GB/s':1e9};
const fmtR = B => { if (isNaN(B)) return {v:'—', u:''}; if (B < 0.5) return {v:'0', u:'Ko/s'}; const u = ['o/s','Ko/s','Mo/s','Go/s']; let i = 0, v = B; while (v >= 1000 && i < 3) { v /= 1000; i++; } return {v: fr(v, v < 10 ? 1 : 0), u: u[i]}; };
const rateOf = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; const x = parseFloat(s.state); return isNaN(x) ? NaN : x * (UB[(s.attributes || {}).unit_of_measurement || 'kB/s'] || 1e3); };
const BAND = {band2_4:['2,4 GHz', P.amber], band5:['5 GHz', P.cyan], band5_1:['5 GHz', P.cyan], band5_2:['5 GHz', P.cyan], band6:['6 GHz', P.purple], wired:['Filaire', P.green], UNKNOWN:['Wi-Fi (bande inconnue)', P.grey]};
const bandOf = t => BAND[t] || [t ? String(t) : '—', P.grey];
const SUF = [['_total_down','tdown'], ['_total_up','tup'], ['_connected_clients','clients'], ['_ip_address','ip'], ['_backhaul_max_speed','bhmax'], ['_backhaul_speed','bhspeed'], ['_backhaul_type','bhtype'],
  ['_internet_online','inet'], ['_deco_online','online'], ['_guest_wifi','guest'], ['_iot_wifi','iot'], ['_refresh_deco_status','refresh'], ['_polling','polling'], ['_down','down'], ['_up','up']];
const discoverMesh = (hass, cfg) => {
  const E = hass.entities || {}, D = hass.devices || {}, S = hass.states || {};
  const byDev = {}, clients = []; let upd = '';
  Object.keys(E).forEach(id => {
    const e = E[id]; if (e.platform !== 'tplink_deco') return;
    const dom = id.split('.')[0], a = (S[id] && S[id].attributes) || {};
    if (dom === 'device_tracker' && a.device_type === 'client') { clients.push(id); return; }
    if (dom === 'update') { upd = id; return; }
    (byDev[e.device_id || ''] = byDev[e.device_id || ''] || []).push(id);
  });
  const decos = [];
  Object.keys(byDev).forEach(did => {
    const ids = byDev[did], trk = ids.find(i => i.split('.')[0] === 'device_tracker' && ((S[i] || {}).attributes || {}).device_type === 'deco'); if (!trk) return;
    const a = S[trk].attributes || {}, dv = D[did] || {}, d = {did, trk, master: !!a.master, name: String(dv.name_by_user || dv.name || a.friendly_name || 'Deco').replace(/ Deco$/i, ''), model: a.device_model || dv.model || ''};
    SUF.forEach(s => { d[s[1]] = ''; });
    ids.forEach(i => { if (i === trk) return; const hit = SUF.find(s => i.endsWith(s[0])); if (hit && !d[hit[1]]) d[hit[1]] = i; });
    decos.push(d);
  });
  decos.sort((a, b) => (b.master ? 1 : 0) - (a.master ? 1 : 0) || a.name.localeCompare(b.name));
  if (!decos.length) return null;
  const m = decos[0];
  return {decos, clients: clients.sort(), upd, guest: decos.map(d => d.guest).find(Boolean) || '', iot: decos.map(d => d.iot).find(Boolean) || '', refresh: decos.map(d => d.refresh).find(Boolean) || '', polling: decos.map(d => d.polling).find(Boolean) || '', mname: m.name};
};
const MESH_CSS = `
.sect{display:flex;align-items:center;gap:8px;margin:2px 2px 0;font-size:10px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#7b8ba0}
.sect:after{content:"";flex:1;height:1px;background:rgba(255,255,255,.07)}
.tg{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px}
.env{display:flex;flex-wrap:wrap;align-items:center;gap:7px}
.pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:20px;font-size:12px;font-weight:600;background:rgba(8,12,22,.58);border:1px solid rgba(255,255,255,.13);cursor:pointer;transition:border-color .2s ease,transform .15s ease}
.pill:hover{border-color:color-mix(in srgb,var(--c) 70%,transparent)}.pill:active{transform:scale(.96)}
.pill ha-icon{--mdc-icon-size:15px;color:var(--c)}
.pill b{font-weight:700;color:var(--c);text-shadow:0 0 12px color-mix(in srgb,var(--c) 55%,transparent)}
.pill small{font-size:10px;opacity:.8}
.dcs{display:flex;flex-direction:column;border-radius:12px;background:linear-gradient(180deg,#1a2233,#0d121c);border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.05),inset 0 -8px 18px rgba(0,0,0,.35);padding:2px 6px}
.dc{display:grid;grid-template-columns:10px minmax(0,1fr) auto;align-items:center;gap:4px 10px;padding:8px 4px;cursor:pointer}
.dc+.dc{border-top:1px solid rgba(255,255,255,.06)}
.dc:hover .nm span{color:#fff}
.led{width:8px;height:8px;border-radius:50%;background:var(--lc);box-shadow:0 0 7px var(--lc)}
.nm{display:flex;align-items:center;gap:7px;min-width:0}
.nm span{font-size:12.5px;font-weight:600;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bdg{font-style:normal;font-size:9px;font-weight:700;letter-spacing:.08em;padding:2px 6px;border-radius:6px;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);white-space:nowrap}
.rt{display:flex;gap:10px;font-size:11.5px;font-weight:700;white-space:nowrap;align-items:center}
.rt span{display:inline-flex;align-items:center;gap:3px}
.rt ha-icon{--mdc-icon-size:13px}
.rt small{font-size:9.5px;font-weight:600;opacity:.7}
.sb{grid-column:2 / 4;font-size:10.5px;color:#7b8ba0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb b{color:#b9cde0;font-weight:600}
.more{display:flex;flex-direction:column;gap:10px}
.lk{position:relative;grid-column:2 / 4;display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:5px 8px 7px;border-radius:8px;overflow:hidden;font-size:10.5px;color:#b9cde0;background:color-mix(in srgb,var(--c) 8%,transparent);border:1px solid color-mix(in srgb,var(--c) 22%,transparent)}
.lk ha-icon{--mdc-icon-size:14px;color:var(--c)}
.lk b{color:var(--c);font-weight:700}
.lk em{font-style:normal;margin-left:auto;color:#dce9f6;font-weight:600}
.lk u{position:absolute;left:0;bottom:0;height:2px;background:var(--c);box-shadow:0 0 6px var(--c);text-decoration:none}
.sg{display:inline-flex;gap:2px;align-items:flex-end}.sg i{width:3px;height:6px;border-radius:1px;background:rgba(255,255,255,.18)}.sg i:nth-child(2){height:9px}.sg i:nth-child(3){height:12px}.sg i.on{background:var(--c)}
.bar{display:flex;height:8px;border-radius:5px;overflow:hidden;background:rgba(255,255,255,.07)}
.bar i{display:block;height:100%;background:var(--c);box-shadow:0 0 6px var(--c);transition:width .6s ease}
.leg{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;font-size:10.5px;color:#93a9c0}
.leg span{display:inline-flex;align-items:center;gap:5px}
.leg i{width:7px;height:7px;border-radius:50%;background:var(--c);box-shadow:0 0 6px var(--c)}
.leg b{color:var(--c);font-weight:700}
.bnd{padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07)}
.nets{display:flex;flex-wrap:wrap;gap:8px}
.nt{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:16px;font-size:11px;font-weight:700;color:#7b8ba0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);cursor:pointer}
.nt.on{color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);border-color:color-mix(in srgb,var(--c) 45%,transparent)}
.nt ha-icon{--mdc-icon-size:14px}
.cls{display:flex;flex-direction:column}
.cl{display:grid;grid-template-columns:8px minmax(0,1fr) auto;align-items:center;gap:8px;padding:6px 4px;cursor:pointer;border-radius:8px}
.cl:hover{background:rgba(255,255,255,.04)}
.cl+.cl{border-top:1px solid rgba(255,255,255,.05)}
.cl .nm span{font-size:12px}
.cl .sb{grid-column:auto}
.cl .cn{display:flex;flex-direction:column;min-width:0;gap:1px}
.cl .cn small{font-size:10px;color:#7b8ba0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cl .cn small b{font-weight:700;color:var(--c)}
`;
const ACT = {refresh:['mdi:refresh', P.cyan, 'Actualiser'], polling:['mdi:timer-sync-outline', P.green, 'Interrogation auto']};

class NeonWifiMeshCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); }
  static getStubConfig() { return {name: 'Wi-Fi Mesh'}; }
  static getConfigElement() { return document.createElement('neon-wifi-mesh-card-editor'); }
  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'cyan', collapsible: true, show_decos: true, show_bands: true, show_networks: true, show_actions: true, clients_count: 5}, config);
    this._built = false; this._objs = null; this._dk = ''; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      const r = discoverMesh(h, this._c), key = JSON.stringify(r);
      this._r = r;
      if (!this._built || key !== this._dk) { this._dk = key; this._build(); this._built = true; this._objs = null; }
      if (!r) { this._update(); return; }
      const st = h.states || {}, objs = this._ids().map(i => st[i]);
      if (this._objs && objs.length === this._objs.length && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error('neon-wifi-mesh-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neon-wifi-mesh-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); }
  getCardSize() { return 6; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }
  _ids() {
    const r = this._r; if (!r) return [];
    const a = [r.upd, r.guest, r.iot, r.refresh, r.polling].concat(r.clients);
    r.decos.forEach(d => SUF.forEach(s => a.push(d[s[1]])));
    r.decos.forEach(d => a.push(d.trk));
    return a.filter(Boolean);
  }
  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2 + SLZB_CSS + MESH_CSS)}</style><ha-card style="--acc:${col(c.accent)}">
      <div class="hd${c.collapsible ? ' clk' : ''}" data-hero><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:wifi')}"></ha-icon></div>
        <div class="tx"><div class="ttl">${esc(c.name || 'Wi-Fi Mesh')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      <div class="body cp">${c.product_image ? `<div class="ph${c.photo_bg === 'light' ? ' lt' : ''}" style="--ph:${Number(c.product_height) || 120}px"><img data-prod alt=""></div>` : ''}
        <div data-main style="display:flex;flex-direction:column;gap:10px"></div></div></ha-card>`;
    if (c.product_image) loadImg(this, c.product_image, u => { const i = R.querySelector('[data-prod]'); if (i) i.src = u; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'nwm:' + (c.name || 'mesh'); let cl = c.default_state === 'collapsed';
      try { const v = localStorage.getItem(key); if (v !== null) cl = v === '1'; } catch (e) {}
      card.classList.toggle('col', cl); card.classList.toggle('sic', !!c.show_image_collapsed);
      R.querySelector('[data-hero]').addEventListener('click', () => { const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {} });
    }
    R.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-act]');
      if (b) { if (!b.disabled) { e.stopPropagation(); this._act(b.dataset.act); } return; }
      const m = e.target.closest && e.target.closest('[data-h]'); if (m) { this._hist(m.dataset.h); return; }
      const u = e.target.closest && e.target.closest('[data-e]'); if (u) moreInfo(this, u.dataset.e);
    });
  }
  _pill(icon, label, val, unit, color, attr) {
    return `<span class="pill" style="--c:${color}" ${attr}><ha-icon icon="${icon}"></ha-icon>${label ? `<small>${esc(label)}</small>` : ''}<b>${val}</b>${unit ? `<small>${unit}</small>` : ''}</span>`;
  }
  _tile(icon, label, val, unit, color, attr) {
    return `<div class="tl" style="--c:${color}" ${attr}><small><ha-icon icon="${icon}"></ha-icon>${esc(label)}</small><b>${val}${unit ? `<em>${unit}</em>` : ''}</b></div>`;
  }
  _update() {
    const h = this._hass, c = this._c, R = this.shadowRoot, S = h.states, r = this._r;
    const set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    if (!r) { set(R.querySelector('[data-main]'), '<div class="empty">Aucun Deco trouvé (intégration TP-Link Deco).</div>'); set(R.querySelector('[data-st]'), ''); return; }
    const on = id => id && S[id] && S[id].state === 'on', un = id => !S[id] || S[id].state === 'unavailable';
    const m = r.decos[0], total = r.decos.length;
    const up = r.decos.filter(d => d.online ? on(d.online) : (S[d.trk] && S[d.trk].state === 'home')).length;
    const net = m.inet ? on(m.inet) : true;
    const sc = !net ? P.red : up < total ? P.amber : P.green, stx = !net ? 'Hors ligne' : up < total ? up + '/' + total + ' en ligne' : 'En ligne';
    set(R.querySelector('[data-st]'), `<span class="st2" style="--c:${sc}">${stx}</span>`);
    /* clients */
    const cl = r.clients.map(id => { const s = S[id]; if (!s) return null; const a = s.attributes || {}; return {id, on: s.state === 'home', name: String(a.ui_device_name || a.host_name || a.friendly_name || id), type: a.connection_type || '', deco: a.deco_device || '', iface: a.interface || '', dn: (parseFloat(a.down_kilobytes_per_s) || 0) * 1e3, upl: (parseFloat(a.up_kilobytes_per_s) || 0) * 1e3}; }).filter(Boolean);
    const online = cl.filter(x => x.on), ncl = numOf(S[m.clients]);
    const nClients = isNaN(ncl) ? online.length : ncl;
    const tdown = rateOf(S[m.tdown]), tup = rateOf(S[m.tup]);
    const rd = isNaN(tdown) ? fmtR(online.reduce((s, x) => s + x.dn, 0)) : fmtR(tdown), ru = isNaN(tup) ? fmtR(online.reduce((s, x) => s + x.upl, 0)) : fmtR(tup);
    let html = `<div class="env">${this._pill('mdi:devices', 'Clients', fint(nClients), '', P.cyan, 'data-h="clients"')}${this._pill('mdi:router-wireless', 'Decos', up + '/' + total, '', up < total ? P.amber : P.green, '')}</div>`;
    if (c.show_decos !== false) {
      html += `<div class="sect">Decos</div><div class="dcs">` + r.decos.map(d => {
        const ok = d.online ? on(d.online) : (S[d.trk] && S[d.trk].state === 'home'), ds = rateOf(S[d.down]), us = rateOf(S[d.up]);
        const dd = fmtR(isNaN(ds) ? (d.master ? tdown : NaN) : ds), uu = fmtR(isNaN(us) ? (d.master ? tup : NaN) : us), nc = numOf(S[d.clients]);
        const a = (S[d.trk] && S[d.trk].attributes) || {}, ip = S[d.ip] ? S[d.ip].state : (a.ip || '');
        const bh = d.master ? 'Principal' : 'Relais';
        let lk = '';
        if (!d.master && (S[d.bhtype] || S[d.bhspeed])) {
          const wr = S[d.bhtype] && S[d.bhtype].state === 'wired', bs = parseFloat((S[d.bhspeed] || {}).state), bm = parseFloat((S[d.bhmax] || {}).state), sg = Math.min(3, Math.max(parseInt(a.signal_band5) || 0, parseInt(a.signal_band2_4) || 0)), lc = wr ? P.green : P.cyan;
          lk = `<div class="lk" data-h="b:${esc(d.did)}" style="--c:${lc}"><ha-icon icon="${wr ? 'mdi:ethernet-cable' : 'mdi:wifi'}"></ha-icon><span>${esc(a.deco_device || m.name)} ⇄ ${esc(d.name)}</span><b>${wr ? 'Filaire' : 'Sans fil'}</b>${wr ? '' : `<span class="sg">${[1, 2, 3].map(n => `<i${n <= sg ? ' class="on"' : ''}></i>`).join('')}</span>`}<em>${isNaN(bs) ? '—' : fint(bs)}${isNaN(bm) ? '' : ' / ' + fint(bm)} Mbit/s</em>${!isNaN(bs) && bm > 0 ? `<u style="width:${clamp(bs / bm * 100, 0, 100).toFixed(0)}%"></u>` : ''}</div>`;
        }
        return `<div class="dc" data-h="d:${esc(d.did)}"><i class="led" style="--lc:${ok ? P.green : P.red}"></i><div class="nm"><span>${esc(d.name)}</span><i class="bdg" style="--c:${d.master ? P.cyan : P.purple}">${d.master ? 'PRINCIPAL' : 'RELAIS'}</i></div>
          <div class="rt"><span style="color:${P.blue}"><ha-icon icon="mdi:devices"></ha-icon>${isNaN(nc) ? '—' : fint(nc)}</span><span style="color:${P.cyan}"><ha-icon icon="mdi:arrow-down"></ha-icon>${dd.v}<small>${dd.u}</small></span><span style="color:${P.magenta}"><ha-icon icon="mdi:arrow-up"></ha-icon>${uu.v}<small>${uu.u}</small></span></div>
          <div class="sb"><b>${esc(d.model)}</b>${ip ? ' · ' + esc(ip) : ''} · ${esc(bh)}</div>${lk}</div>`;
      }).join('') + `</div>`;
    }
    html += '<div class="more">';
    if (c.show_bands !== false && online.length) {
      const cnt = {}; online.forEach(x => { const b = bandOf(x.type); cnt[b[0]] = cnt[b[0]] || {n: 0, c: b[1]}; cnt[b[0]].n++; });
      const keys = Object.keys(cnt).sort((a, b) => cnt[b].n - cnt[a].n);
      html += `<div class="sect">Répartition</div><div class="bnd"><div class="bar">${keys.map(k => `<i style="--c:${cnt[k].c};width:${(cnt[k].n / online.length * 100).toFixed(1)}%"></i>`).join('')}</div><div class="leg">${keys.map(k => `<span style="--c:${cnt[k].c}"><i></i>${esc(k)} <b>${cnt[k].n}</b></span>`).join('')}</div></div>`;
    }
    const nTop = Math.max(0, Math.min(20, Number(c.clients_count)));
    if (nTop > 0 && online.length) {
      const top = online.slice().sort((a, b) => (b.dn + b.upl) - (a.dn + a.upl)).slice(0, nTop);
      html += `<div class="sect">Clients les plus actifs</div><div class="cls">` + top.map(x => { const b = bandOf(x.type), dd = fmtR(x.dn), uu = fmtR(x.upl);
        return `<div class="cl" data-e="${esc(x.id)}"><i class="led" style="--lc:${b[1]}"></i><div class="cn"><div class="nm"><span>${esc(x.name)}</span></div><small><b style="--c:${b[1]};color:${b[1]}">${esc(b[0])}</b>${x.deco ? ' · ' + esc(x.deco) : ''}${x.iface && x.iface !== 'main' ? ' · ' + esc(x.iface) : ''}</small></div>
          <div class="rt"><span style="color:${P.cyan}"><ha-icon icon="mdi:arrow-down"></ha-icon>${dd.v}<small>${dd.u}</small></span><span style="color:${P.magenta}"><ha-icon icon="mdi:arrow-up"></ha-icon>${uu.v}<small>${uu.u}</small></span></div></div>`; }).join('') + `</div>`;
    }
    if (c.show_networks !== false && (r.guest || r.iot)) {
      html += `<div class="sect">Réseaux</div><div class="nets">` + [[r.guest, 'Invités', 'mdi:account-multiple', P.amber], [r.iot, 'IoT', 'mdi:chip', P.purple]].filter(x => x[0]).map(x => `<span class="nt${on(x[0]) ? ' on' : ''}" style="--c:${x[3]}" data-e="${esc(x[0])}"><ha-icon icon="${x[2]}"></ha-icon>${x[1]} ${on(x[0]) ? 'actif' : 'inactif'}</span>`).join('') + `</div>`;
    }
    if (c.show_actions !== false && (r.refresh || r.polling)) {
      html += `<div class="btns">` + (r.refresh ? `<button class="bt2" style="--c:${ACT.refresh[1]}" data-act="refresh"${un(r.refresh) ? ' disabled' : ''}><ha-icon icon="${ACT.refresh[0]}"></ha-icon><span>${ACT.refresh[2]}</span></button>` : '') +
        (r.polling ? `<button class="bt2${on(r.polling) ? ' on' : ''}" style="--c:${ACT.polling[1]}" data-act="polling"${un(r.polling) ? ' disabled' : ''}><ha-icon icon="${ACT.polling[0]}"></ha-icon><span>${ACT.polling[2]}</span></button>` : '') + `</div>`;
    }
    const upS = S[r.upd];
    if (upS && upS.state === 'on') html += `<div class="tg">${this._tile('mdi:update', 'Mise à jour', esc(String(upS.attributes.latest_version || 'disponible')), '', P.amber, `data-e="${esc(r.upd)}"`)}</div>`;
    set(R.querySelector('[data-main]'), html + '</div>');
  }
  _hist(k) {
    const r = this._r; if (!r) return; const m = r.decos[0], tabs = [];
    const kb = v => { const f = fmtR(v * 1e3); return f.v + ' ' + f.u; };
    const add = (key, label, id, color, fmt) => { if (id) tabs.push({key, label, color, fmt, spec: {entities: [id], agg: 'avg', conv: pn}}); };
    add('clients', 'Clients', m.clients, P.cyan, v => fint(v));
    add('down', 'Descendant', m.tdown || m.down, P.cyan, kb);
    add('up', 'Montant', m.tup || m.up, P.magenta, kb);
    let sel = tabs.findIndex(t => t.key === k);
    if (k.indexOf('b:') === 0) {
      const d = r.decos.find(x => x.did === k.slice(2)); if (!d || !d.bhspeed) return;
      histDialog(this, 'Liaison ' + d.name, [{key: 'b', label: 'Débit de liaison', color: P.green, fmt: v => fint(v) + ' Mbit/s', spec: {entities: [d.bhspeed], agg: 'avg', conv: pn}}], 0); return;
    }
    if (k.indexOf('d:') === 0) {
      const d = r.decos.find(x => x.did === k.slice(2)); if (!d) return; tabs.length = 0;
      add('c', 'Clients', d.clients, P.blue, v => fint(v)); add('dn', 'Descendant', d.down || d.tdown, P.cyan, kb); add('upl', 'Montant', d.up || d.tup, P.magenta, kb);
      sel = 0; if (tabs.length) histDialog(this, d.name, tabs, 0); return;
    }
    if (tabs.length) histDialog(this, this._c.name || 'Wi-Fi Mesh', tabs, Math.max(0, sel));
  }
  _act(k) {
    const r = this._r, S = this._hass.states; if (!r) return;
    if (k === 'refresh' && r.refresh) this._hass.callService('button', 'press', {entity_id: r.refresh});
    else if (k === 'polling' && r.polling) this._hass.callService('switch', 'toggle', {entity_id: r.polling});
  }
}

const TXT = {text:{}};
const SEL = arr => ({select:{mode:'dropdown', options:arr.map(a => ({value:a[0], label:a[1]}))}});
const MAIN_KEYS = ['name','icon','subtitle','accent','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','show_decos','show_bands','show_networks','show_actions','clients_count'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', product_image:'Image / photo (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', show_decos:'Afficher la liste des Decos', show_bands:'Afficher la répartition par bande', show_networks:'Afficher les réseaux invités / IoT', show_actions:'Afficher les boutons (actualiser, interrogation)', clients_count:'Clients les plus actifs affichés (0 = masqué)'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'product_image', selector:TXT}
];
const MAIN2 = [
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {name:'show_image_collapsed', selector:{boolean:{}}},
  {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])},
  {type:'grid', name:'', schema:[{name:'show_decos', selector:{boolean:{}}}, {name:'show_bands', selector:{boolean:{}}}]},
  {type:'grid', name:'', schema:[{name:'show_networks', selector:{boolean:{}}}, {name:'show_actions', selector:{boolean:{}}}]},
  {name:'clients_count', selector:{number:{min:0, max:20, step:1, mode:'box'}}}
];
const DFLT = {show_image_collapsed:false, accent:'cyan', photo_bg:'dark', product_height:120, default_state:'expanded', clients_count:5};
const TRUEDEF = ['collapsible','show_decos','show_bands','show_networks','show_actions'];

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
class NeonWifiMeshCardEditor extends HTMLElement {
  setConfig(c) { const same = JSON.stringify(c) === this._last; this._config = c; if (!same || !this._rendered) this._render(); }
  set hass(h) { this._hass = h; this.querySelectorAll('ha-form').forEach(f => { f.hass = h; }); if (this._config && !this._rendered) this._render(); }
  _fire(c) { this._config = c; this._last = JSON.stringify(c); this.dispatchEvent(new CustomEvent('config-changed', {detail:{config:c}, bubbles:true, composed:true})); }
  _data() {
    const c = this._config, d = {};
    MAIN_KEYS.forEach(k => { if (c[k] !== undefined) d[k] = c[k]; });
    Object.keys(DFLT).forEach(k => { if (d[k] === undefined) d[k] = DFLT[k]; });
    TRUEDEF.forEach(k => { if (d[k] === undefined) d[k] = true; });
    return d;
  }
  _changed(v) {
    const c = Object.assign({}, this._config);
    MAIN_KEYS.forEach(k => {
      const x = v[k];
      if (x === undefined || x === null || x === '' || (TRUEDEF.indexOf(k) >= 0 && x) || (k in DFLT && x === DFLT[k])) delete c[k]; else c[k] = x;
    });
    this._fire(c);
  }
  _render() {
    if (!this._config) return;
    this._rendered = true; this.innerHTML = '';
    const root = document.createElement('div'); root.className = 'hx-ed';
    const st = document.createElement('style'); st.textContent = EDITOR_CSS; root.appendChild(st);
    const mk = schema => {
      const f = document.createElement('ha-form');
      f.hass = this._hass; f.data = this._data(); f.schema = schema;
      f.computeLabel = s => LABELS[s.name] || s.name;
      f.addEventListener('value-changed', e => { e.stopPropagation(); this._changed(Object.assign(this._data(), e.detail.value)); });
      return f;
    };
    root.appendChild(mk(MAIN));
    root.appendChild(uploadRow(this, 'Envoyer l’image…', id => { this._changed(Object.assign(this._data(), {product_image: id})); this._render(); }));
    root.appendChild(mk(MAIN2));
    this.appendChild(root);
  }
}
customElements.define('neon-wifi-mesh-card', NeonWifiMeshCard);
customElements.define('neon-wifi-mesh-card-editor', NeonWifiMeshCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neon-wifi-mesh-card', name: 'Neon Wi-Fi Mesh Card', description: 'Wi-Fi mesh TP-Link Deco : clients, débits, Decos, bandes, réseaux invités/IoT'});
})();
