/* Hestia Switch Card — monitoring d'un switch réseau (ports, vitesse, débits) — MIT */
(() => {
if (customElements.get('neon-switch-card')) return;
const P = {cyan:'#22e3ff', magenta:'#ff3ea5', green:'#2bff88', amber:'#ffb547', purple:'#b57cff', red:'#ff5a6a', blue:'#4d8bff', grey:'#7b8ba0'};
const col = c => (c && P[c]) ? P[c] : (c || P.cyan);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fr = (v, d) => (v === null || v === undefined || isNaN(v)) ? '—' : Number(v).toLocaleString('fr-FR', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* tailles de police augmentées de deux crans (+2 px) */
const FS = s => String(s).replace(/font-size:\s*(\d+(?:\.\d+)?)px/g, (m, v) => 'font-size:' + (+v + 2) + 'px');

/* ---------- unités ---------- */
const UNIT_BPS = {'B/s':1, 'kB/s':1e3, 'KB/s':1e3, 'MB/s':1e6, 'GB/s':1e9, 'bit/s':1 / 8, 'kbit/s':125, 'Mbit/s':125e3, 'Gbit/s':125e6};
const toBps = (v, unit) => { const f = UNIT_BPS[unit]; return v * (f === undefined ? 1e6 : f); };
const toMbit = (v, unit) => toBps(v, unit) * 8 / 1e6;
const UN = {mbit:['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s'], mbyte:['B/s', 'kB/s', 'MB/s', 'GB/s']};
const unitFor = (Bps, mode) => {
  const base = mode === 'mbyte' ? Bps : Bps * 8, names = UN[mode === 'mbyte' ? 'mbyte' : 'mbit'];
  let i = 0; while (i < 3 && base >= Math.pow(1000, i + 1)) i++;
  const div = Math.pow(1000, i) / (mode === 'mbyte' ? 1 : 8);
  return {div, u: names[i]};
};
const dec = v => v < 10 ? 2 : v < 100 ? 1 : 0;
const fmtRate = (Bps, mode) => {
  if (!(Bps > 0)) return {v:'0', u:(mode === 'mbyte' ? 'kB/s' : 'kbit/s')};
  const x = unitFor(Bps, mode), v = Bps / x.div;
  return {v:fr(v, dec(v)), u:x.u};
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
const SPD = {blue:'#4d8bff', purple:'#b57cff', yellow:'#ffe14d', green:'#2bff88', amber:'#ffb547'};
const spdColor = m => m >= 10000 ? SPD.blue : m >= 5000 ? SPD.purple : m >= 2500 ? SPD.yellow : m >= 1000 ? SPD.green : SPD.amber;
const fmtUptime = s => {
  if (!s || s.state === 'unavailable' || s.state === 'unknown') return '';
  let sec = NaN; const v = String(s.state);
  if (/^\d{4}-\d\d-\d\dT/.test(v)) sec = (Date.now() - Date.parse(v)) / 1000;
  else if (/^-?\d+(\.\d+)?$/.test(v)) { const u = String((s.attributes || {}).unit_of_measurement || 's').toLowerCase(); sec = parseFloat(v) * ({ms: .001, s: 1, min: 60, h: 3600, d: 86400}[u] || 1); }
  else return v;
  if (!isFinite(sec) || sec < 0) return '';
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60);
  return d ? d + ' j ' + h + ' h' : h ? h + ' h ' + m + ' min' : m + ' min';
};
const fmtSpeed = m => !(m > 0) ? '—' : m >= 1000 ? (m % 1000 === 0 ? m / 1000 : fr(m / 1000, 1)) + 'G' : m + 'M';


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
.hero{position:relative;padding:12px 14px 18px;display:flex;flex-direction:column;overflow:hidden}
.bg{position:absolute;inset:0;background-size:cover;background-position:var(--ip,50% 50%);transform:scale(1.03);filter:saturate(1.1) brightness(.92)}
.bg.np{background:radial-gradient(120% 120% at 0% 0%,color-mix(in srgb,var(--acc) 30%,transparent),transparent 62%),linear-gradient(160deg,#141c2e,#0a0f1a)}
.shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,9,16,.6) 0%,rgba(6,9,16,.08) 40%,rgba(6,9,16,.82) 100%)}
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
.body{padding:0 12px 14px;display:flex;flex-direction:column;gap:12px}
.hero.clk{cursor:pointer}
.chev{color:#cfe3f5;transition:transform .25s ease;flex:0 0 auto}
.col .chev{transform:rotate(-90deg)}
.col .list{display:none}
.col:not(.sic) .prod{display:none}
.prod{height:var(--ph,140px);border-radius:12px;background:linear-gradient(180deg,#f6f9fc,#dde5ee);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5),0 4px 14px rgba(0,0,0,.35);display:grid;place-items:center;overflow:hidden}
.prod img{max-width:94%;max-height:92%;object-fit:contain;mix-blend-mode:multiply}
.prod.dk{background:radial-gradient(90% 120% at 50% 0%,color-mix(in srgb,var(--acc) 10%,transparent),transparent 70%),linear-gradient(180deg,#141b2a,#0b1019);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07),inset 0 -8px 18px rgba(0,0,0,.3)}.prod.dk img{mix-blend-mode:normal}
.leg{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 12px;margin-top:2px;font-size:10px;font-weight:700;color:#7b8ba0}
.leg span{display:inline-flex;align-items:center;gap:5px}
.leg i{width:7px;height:7px;border-radius:50%;background:var(--c);box-shadow:0 0 6px var(--c)}

/* LED */
.led{display:inline-block;flex:0 0 auto;width:8px;height:8px;border-radius:50%;background:#2a3446;box-shadow:inset 0 0 2px rgba(0,0,0,.6)}
.led.on{background:var(--lc);box-shadow:0 0 7px var(--lc),0 0 2px var(--lc)}
.led.bl{animation:lb var(--bd,1s) ease-in-out infinite}
@keyframes lb{0%,100%{opacity:1}50%{opacity:.15;box-shadow:none}}
@media (prefers-reduced-motion:reduce){.led.bl{animation:none}}

/* façade */
.face{display:grid;grid-auto-flow:column;gap:6px 5px;padding:10px 10px 8px;border-radius:12px;
 background:linear-gradient(180deg,#1a2233,#0d121c);border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.05),inset 0 -8px 18px rgba(0,0,0,.35)}
.pt{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:2px 0;border-radius:6px;transition:background .15s}
.pt:hover{background:rgba(255,255,255,.05)}
.sk{display:block;width:100%;max-width:34px;height:17px;border-radius:3px;border:1px solid #384559;background:repeating-linear-gradient(90deg,#05080d 0 2px,#10161f 2px 4px);box-shadow:inset 0 2px 5px rgba(0,0,0,.8)}
.pt.dn .sk{opacity:.55}
.pt.up .sk{border-color:color-mix(in srgb,var(--lc) 55%,#384559)}
.pt b{font-size:9px;font-weight:700;color:#7b8ba0;letter-spacing:.03em}
.pt.up b{color:#c9d8e8}

/* liste */
.list{display:flex;flex-direction:column;gap:2px}
.rw{display:grid;grid-template-columns:12px minmax(0,1.15fr) 36px minmax(0,1fr) minmax(0,1fr);align-items:center;gap:8px;padding:6px 8px;border-radius:10px;cursor:pointer;transition:background .15s}
.rw:hover{background:rgba(255,255,255,.04)}
.rw+.rw{border-top:1px solid rgba(255,255,255,.05)}
.rw.dn{opacity:.45}
.nm{display:flex;align-items:baseline;gap:6px;min-width:0}
.nm b{font-size:11px;color:#7b8ba0;font-weight:700;min-width:16px}
.nm span{font-size:12px;font-weight:600;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sp{font-style:normal;font-size:10.5px;font-weight:700;text-align:center;padding:2px 0;border-radius:6px;color:var(--lc,#7b8ba0);background:color-mix(in srgb,var(--lc,#7b8ba0) 12%,transparent)}
.rt{display:flex;flex-direction:column;gap:3px;min-width:0}
.rt div{display:flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;color:var(--c);white-space:nowrap}
.rt ha-icon{--mdc-icon-size:13px}
.rt small{font-size:9.5px;font-weight:600;opacity:.7;margin-left:1px}
.rt s{display:block;height:3px;border-radius:2px;background:rgba(255,255,255,.07);overflow:hidden;text-decoration:none}
.rt s i{display:block;height:100%;width:0;border-radius:2px;background:var(--c);box-shadow:0 0 6px var(--c);transition:width .6s ease}
.d{--c:${P.cyan}}.u{--c:${P.magenta}}
.pill[data-k]{cursor:pointer;transition:border-color .2s ease,transform .15s ease}
.pill[data-k]:hover{border-color:color-mix(in srgb,var(--c,var(--acc)) 70%,transparent)}
.pill[data-k]:active{transform:scale(.96)}
.empty{padding:20px;text-align:center;color:#7b8ba0;font-size:12px}
`;

const DLG_CSS = `
.ov{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,6,12,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font-family:var(--primary-font-family,system-ui,sans-serif)}
.dlg{width:min(680px,100%);max-height:92vh;overflow:auto;padding:16px 18px 18px;border-radius:18px;color:#dce9f6;background:linear-gradient(158deg,rgba(15,21,36,.98),rgba(7,10,18,.99));border:1px solid rgba(120,190,255,.2);box-shadow:0 20px 60px rgba(0,0,0,.7)}
.dh{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:10px}
.dt{font-size:13px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#eaf7ff;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.x{cursor:pointer;width:32px;height:32px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#cfe3f5;font-size:14px;flex:0 0 auto}
.rng{display:flex;gap:6px;margin-bottom:8px;align-items:center}
.lg{flex:1;font-size:11.5px;font-weight:600;color:#93a9c0;display:flex;gap:12px;align-items:center}
.lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;vertical-align:-1px}
.rng button{cursor:pointer;padding:5px 12px;border-radius:16px;font:inherit;font-size:11.5px;font-weight:600;color:#93a9c0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09)}
.rng button.on{color:var(--acc);border-color:color-mix(in srgb,var(--acc) 60%,transparent);background:color-mix(in srgb,var(--acc) 12%,transparent)}
.cur{min-height:22px;font-size:13px;font-weight:700;margin:4px 2px;display:flex;gap:14px;flex-wrap:wrap}
.chart svg{display:block;width:100%;height:auto;touch-action:none}
.msg{padding:50px 0;text-align:center;color:#6a86a3;font-size:12px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
.st{padding:8px 10px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07)}
.st b{display:block;font-size:14px;color:var(--c,#fff)}
.st span{font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:#6a86a3}
`;

const portIds = (p, n) => ({
  st:  `binary_sensor.${p}_port_${n}_status`,
  sp:  `sensor.${p}_port_${n}_link_speed`,
  rx:  `sensor.${p}_port_${n}_receiving`,
  tx:  `sensor.${p}_port_${n}_sending`
});
const prefixOf = e => { const m = /^(?:sensor|binary_sensor)\.(.+)_port_\d+_[a-z_]+$/.exec(e || ''); return m ? m[1] : ''; };
const detectPorts = (states, p) => {
  let max = 0; const re = new RegExp('^(?:binary_sensor|sensor)\\.' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '_port_(\\d+)_');
  Object.keys(states || {}).forEach(k => { const m = re.exec(k); if (m) max = Math.max(max, +m[1]); });
  return max;
};

class HestiaSwitchCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); }
  static getStubConfig(hass) {
    let e = '';
    Object.keys((hass && hass.states) || {}).some(k => /^binary_sensor\..+_port_1_status$/.test(k) && (e = k));
    return {name: 'Switch réseau', entity: e};
  }
  static getConfigElement() { return document.createElement('neon-switch-card-editor'); }

  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    const prefix = config.prefix || prefixOf(config.entity);
    if (!prefix) throw new Error('Choisis un capteur de port du switch (entity) ou renseigne prefix');
    this._c = Object.assign({accent: 'cyan', image_height: 150, layout: 'dual', blink: 'always', rate_unit: 'mbit', show_list: true}, config, {prefix});
    if (!this._c.product_image && config.image) this._c.product_image = config.image;
    if (!config.product_height && config.image_height) this._c.product_height = config.image_height;
    this._built = false; this._objs = null; this._dn = 0; this._tried = false; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      if (this._c.ports) this._dn = this._c.ports;
      else if (!this._dn || (!this._built && !this._tried)) { this._dn = detectPorts(h.states, this._c.prefix); }
      const n = this._dn || 0;
      if (!this._built || n !== this._n) { this._n = n; this._build(); this._built = true; this._objs = null; }
      const st = h.states || {};
      if (this._c.uptime_entity && !this._upT) this._upT = setInterval(() => { try { if (this._built) this._update(); } catch (e) {} }, 60000);
      const objs = this._ids.map(i => [st[i.st], st[i.sp], st[i.rx], st[i.tx]]).reduce((a, b) => a.concat(b), []).concat([st[this._c.firmware_entity || 'sensor.' + this._c.prefix + '_switch_firmware'], st[this._c.uptime_entity]]);
      if (this._objs && objs.length === this._objs.length && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error('hestia-switch-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">hestia-switch-card : ' + String(err && err.message || err).replace(/</g, '&lt;') + '</ha-card>';
      this._built = false; this._tried = true; this._dn = this._c.ports || 0;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); clearInterval(this._upT); this._upT = null; }
  getCardSize() { return 3 + Math.ceil((this._n || 8) / 2); }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }

  _label(n) { const l = (this._c.labels || {})[n] || (this._c.labels || {})[String(n)]; return l ? String(l) : ''; }

  _build() {
    const c = this._c, R = this.shadowRoot, n = this._n || 0;
    this._ids = []; for (let i = 1; i <= n; i++) this._ids.push(portIds(c.prefix, i));
    const cols = c.layout === 'single' ? n : Math.ceil(n / 2);
    let face = '', list = '';
    for (let i = 1; i <= n; i++) {
      face += `<button class="pt dn" data-p="${i}"><i class="led"></i><span class="sk"></span><b>${i}</b></button>`;
      list += `<div class="rw dn" data-r="${i}"><i class="led"></i><div class="nm"><b>${i}</b><span></span></div><em class="sp">—</em>
        <div class="rt d"><div><ha-icon icon="mdi:arrow-down"></ha-icon><span class="v">—</span><small></small></div><s><i></i></s></div>
        <div class="rt u"><div><ha-icon icon="mdi:arrow-up"></ha-icon><span class="v">—</span><small></small></div><s><i></i></s></div></div>`;
    }
    R.innerHTML = `<style>${FS(CSS)}</style><ha-card style="--acc:${col(c.accent)};--hh:${Number(c.image_height) || 150}px;--ip:${esc(c.image_position || '50% 50%')}">
      <div class="hero${c.collapsible ? ' clk' : ''}" data-hero><div class="bg np" data-bg></div><div class="shade"></div>
        <div class="top"><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:switch')}"></ha-icon></div>
          <div class="tx"><div class="ttl">${esc(c.name || 'Switch')}</div><div class="sub">${esc(c.subtitle || '')}</div></div>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      </div>
      <div class="body">${c.product_image ? `<div class="prod${c.photo_bg === 'dark' ? ' dk' : ''}" style="--ph:${Number(c.product_height) || 140}px"><img data-prod alt=""></div>` : ''}<div class="env" data-env></div>${n ? `<div class="face" data-face style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-template-rows:repeat(${c.layout === 'single' ? 1 : 2},auto)">${face}</div><div class="leg"><span style="--c:${SPD.blue}"><i></i>10G</span><span style="--c:${SPD.purple}"><i></i>5G</span><span style="--c:${SPD.yellow}"><i></i>2,5G</span><span style="--c:${SPD.green}"><i></i>1G</span><span style="--c:${SPD.amber}"><i></i>≤ 100M</span></div>` : '<div class="empty">Aucun port trouvé pour ce préfixe.</div>'}
        ${n && c.show_list !== false ? `<div class="list" data-list>${list}</div>` : ''}</div></ha-card>`;
    if (c.product_image) loadImg(this, c.product_image, u => { R.querySelector('[data-prod]').src = u; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'hsc:' + c.prefix; let col = c.default_state === 'collapsed';
      try { const v = localStorage.getItem(key); if (v !== null) col = v === '1'; } catch (e) {}
      card.classList.toggle('col', col); card.classList.toggle('sic', !!c.show_image_collapsed);
      R.querySelector('[data-hero]').addEventListener('click', () => { const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {} });
    }
    R.querySelector('[data-env]').addEventListener('click', e => { const p = e.target.closest('[data-k]'); if (p) { e.stopPropagation(); this._pill(p.dataset.k); } });
    R.querySelectorAll('[data-p],[data-r]').forEach(el => el.addEventListener('click', () => this._chart(+(el.dataset.p || el.dataset.r))));
  }

  _update() {
    const h = this._hass, c = this._c, R = this.shadowRoot, mode = c.rate_unit === 'mbyte' ? 'mbyte' : 'mbit';
    const num = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; return parseFloat(s.state); };
    let up = 0, totD = 0, totU = 0;
    this._ids.forEach((id, i) => {
      const n = i + 1, st = h.states[id.st], sp = h.states[id.sp];
      const rxS = h.states[c.swap_updown ? id.tx : id.rx], txS = h.states[c.swap_updown ? id.rx : id.tx];
      const spd = sp ? toMbit(num(sp), (sp.attributes && sp.attributes.unit_of_measurement) || 'Mbit/s') : NaN;
      const linked = st ? st.state === 'on' : spd > 0;
      const d = linked ? toBps(num(rxS) || 0, (rxS && rxS.attributes.unit_of_measurement) || 'MB/s') : 0;
      const u = linked ? toBps(num(txS) || 0, (txS && txS.attributes.unit_of_measurement) || 'MB/s') : 0;
      if (linked) { up++; totD += d; totU += u; }
      const act = d + u, blink = linked && (c.blink === 'always' || (c.blink === 'activity' && act > 1000));
      const bd = clamp(1.5 - 0.22 * Math.log10(act + 1), 0.22, 1.5).toFixed(2) + 's';
      const cls = 'led' + (linked ? ' on' : '') + (blink && c.blink !== 'off' ? ' bl' : '');
      const lcv = linked ? spdColor(spd) : '';
      R.querySelectorAll(`[data-p="${n}"] .led, [data-r="${n}"] .led`).forEach(l => { if (l.className !== cls) l.className = cls; l.style.setProperty('--bd', bd); l.style.setProperty('--lc', lcv || P.grey); });
      const nm = this._label(n), tip = `Port ${n}${nm ? ' · ' + nm : ''} — ${linked ? fmtSpeed(spd) + ' · ↓ ' + fmtRate(d, mode).v + ' ' + fmtRate(d, mode).u + ' · ↑ ' + fmtRate(u, mode).v + ' ' + fmtRate(u, mode).u : 'non connecté'}`;
      const pt = R.querySelector(`[data-p="${n}"]`);
      if (pt) { pt.className = 'pt ' + (linked ? 'up' : 'dn'); pt.style.setProperty('--lc', lcv || P.grey); pt.title = tip; }
      const rw = R.querySelector(`[data-r="${n}"]`);
      if (rw) {
        rw.className = 'rw' + (linked ? '' : ' dn'); rw.style.display = (!linked && c.hide_down) ? 'none' : '';
        rw.style.setProperty('--lc', lcv || P.grey); rw.title = tip;
        const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
        set(rw.querySelector('.nm span'), nm || 'Port ' + n);
        set(rw.querySelector('.sp'), linked ? fmtSpeed(spd) : '—');
        const cap = Math.max(1, spd) * 125e3; // Mbit/s -> octets/s
        [[rw.querySelector('.rt.d'), d], [rw.querySelector('.rt.u'), u]].forEach(([el, v]) => {
          if (!linked) { set(el.querySelector('.v'), '—'); set(el.querySelector('small'), ''); el.querySelector('s i').style.width = '0'; return; }
          const f = fmtRate(v, mode); set(el.querySelector('.v'), f.v); set(el.querySelector('small'), f.u);
          el.querySelector('s i').style.width = (v > 0 ? clamp(v / cap * 100, 2, 100) : 0) + '%';
        });
      }
    });
    const S = h.states || {}, fwS = S[c.firmware_entity || 'sensor.' + c.prefix + '_switch_firmware'];
    const fw = c.show_firmware !== false && fwS && fwS.state !== 'unknown' && fwS.state !== 'unavailable' ? fwS.state : '';
    const upt = c.uptime_entity && c.show_uptime !== false ? fmtUptime(S[c.uptime_entity]) : '';
    const dn = fmtRate(totD, mode), upn = fmtRate(totU, mode);
    const env = `<span class="pill" data-k="ports" style="--c:${up ? P.green : P.grey}"><ha-icon icon="mdi:ethernet"></ha-icon><b>${up}</b><small>/ ${this._n} ports</small></span>
      <span class="pill" data-k="down" style="--c:${P.cyan}"><ha-icon icon="mdi:arrow-down"></ha-icon><b>${dn.v}</b><small>${dn.u}</small></span>
      <span class="pill" data-k="up" style="--c:${P.magenta}"><ha-icon icon="mdi:arrow-up"></ha-icon><b>${upn.v}</b><small>${upn.u}</small></span>`
      + (fw ? `<span class="pill" data-k="fw" style="--c:${P.purple}"><ha-icon icon="mdi:chip"></ha-icon><small>FW</small><b>${esc(fw)}</b></span>` : '')
      + (upt ? `<span class="pill" data-k="upt" style="--c:${P.blue}"><ha-icon icon="mdi:timer-outline"></ha-icon><small>Uptime</small><b>${esc(upt)}</b></span>` : '');
    const envEl = R.querySelector('[data-env]'); if (envEl.innerHTML !== env) envEl.innerHTML = env;
  }

  /* ---------- historique des badges ---------- */
  _pill(k) {
    const c = this._c, h = this._hass, mode = c.rate_unit === 'mbyte' ? 'mbyte' : 'mbit';
    if (k === 'fw') return moreInfo(this, c.firmware_entity || 'sensor.' + c.prefix + '_switch_firmware');
    if (k === 'upt') return moreInfo(this, c.uptime_entity);
    const swap = !!c.swap_updown, rate = key => ({entities: this._ids.map(i => i[key]).filter(e => h.states[e]), agg: 'sum',
      conv: (v, e) => { const s = h.states[e], f = UNIT_BPS[(s && s.attributes.unit_of_measurement) || 'MB/s']; const x = parseFloat(v); return isNaN(x) ? NaN : x * (f === undefined ? 1e6 : f); }});
    const fmt = v => { const f = fmtRate(v, mode); return f.v + ' ' + f.u; };
    histDialog(this, c.name || 'Switch', [
      {label: 'Ports connectés', color: P.green, fmt: v => fr(v, 0) + ' ports', spec: {entities: this._ids.map(i => i.st).filter(e => h.states[e]), agg: 'sum', conv: v => v === 'on' ? 1 : v === 'off' ? 0 : NaN}},
      {label: 'Débit ↓ total', color: P.cyan, fmt, spec: rate(swap ? 'tx' : 'rx')},
      {label: 'Débit ↑ total', color: P.magenta, fmt, spec: rate(swap ? 'rx' : 'tx')}
    ], {ports: 0, down: 1, up: 2}[k]);
  }

  /* ---------- historique d'un port ---------- */
  async _history(entity, hours) {
    const end = new Date(), start = new Date(end.getTime() - hours * 3600e3);
    const r = await this._hass.callWS({type:'history/history_during_period', start_time:start.toISOString(), end_time:end.toISOString(),
      entity_ids:[entity], minimal_response:true, no_attributes:true, significant_changes_only:false});
    const s = this._hass.states[entity], unit = (s && s.attributes.unit_of_measurement) || 'MB/s', pts = [];
    ((r && r[entity]) || []).forEach(x => {
      const t = x.lu != null ? x.lu * 1000 : (x.lc != null ? x.lc * 1000 : Date.parse(x.last_updated || x.last_changed));
      const v = parseFloat(x.s !== undefined ? x.s : x.state);
      if (!isNaN(t) && !isNaN(v)) pts.push({t, v: toBps(v, unit)});
    });
    pts.sort((a, b) => a.t - b.t);
    return pts;
  }
  _resample(raw, t0, t1, N) {
    const w = (t1 - t0) / N, out = []; let i = 0, prev = 0;
    while (i < raw.length && raw[i].t <= t0) { prev = raw[i].v; i++; }
    for (let b = 0; b < N; b++) {
      const tb = t0 + (b + 1) * w; let s = 0, k = 0;
      while (i < raw.length && raw[i].t <= tb) { s += raw[i].v; k++; prev = raw[i].v; i++; }
      out.push(k ? s / k : prev);
    }
    return out;
  }
  _chart(n) {
    const c = this._c, id = this._ids[n - 1]; if (!id) return;
    const swap = !!c.swap_updown, eD = swap ? id.tx : id.rx, eU = swap ? id.rx : id.tx, mode = c.rate_unit === 'mbyte' ? 'mbyte' : 'mbit';
    const st = {hours: 1, req: 0};
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
    const root = host.attachShadow({mode: 'open'}), nm = this._label(n);
    root.innerHTML = `<style>${FS(DLG_CSS)}</style><div class="ov"><div class="dlg" style="--acc:${col(c.accent)}">
      <div class="dh"><div class="dt">${esc(c.name || 'Switch')} · Port ${n}${nm ? ' · ' + esc(nm) : ''}</div><button class="x" aria-label="Fermer">✕</button></div>
      <div class="rng"><div class="lg"><span><i style="background:${P.cyan}"></i>Descendant</span><span><i style="background:${P.magenta}"></i>Montant</span></div>${[[1, '1 h'], [6, '6 h'], [24, '24 h']].map(r => `<button data-h="${r[0]}">${r[1]}</button>`).join('')}</div>
      <div class="cur"></div><div class="chart"></div><div class="stats"></div></div></div>`;
    const onKey = e => { if (e.key === 'Escape') close(); };
    const close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('.x').addEventListener('click', close);
    root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
    const load = async () => {
      const req = ++st.req;
      root.querySelectorAll('.rng button').forEach(b => b.classList.toggle('on', +b.dataset.h === st.hours));
      const ch = root.querySelector('.chart'); ch.innerHTML = '<div class="msg">Chargement…</div>';
      root.querySelector('.stats').innerHTML = ''; root.querySelector('.cur').textContent = '';
      const end = Date.now(), start = end - st.hours * 3600e3; let a = null, b = null;
      try { [a, b] = await Promise.all([this._history(eD, st.hours), this._history(eU, st.hours)]); } catch (e) { a = null; }
      if (req !== st.req) return;
      if (!a || !b || (a.length + b.length) < 2) { ch.innerHTML = '<div class="msg">Historique indisponible pour cette période.</div>'; return; }
      const N = 240; this._draw(root, this._resample(a, start, end, N), this._resample(b, start, end, N), start, end, st.hours, mode);
    };
    root.querySelector('.rng').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.h) { st.hours = +b.dataset.h; load(); } });
    document.body.appendChild(host); load();
  }
  _draw(root, D, U, t0, t1, hours, mode) {
    const W = 600, H = 220, L = 56, RR = 12, T = 12, B = 26, pw = W - L - RR, ph = H - T - B, N = D.length, f1 = x => x.toFixed(1);
    const max = Math.max(1, Math.max.apply(null, D), Math.max.apply(null, U)) * 1.1, ux = unitFor(max, mode);
    const X = i => L + i / (N - 1) * pw, Y = v => T + (1 - v / max) * ph;
    const path = a => a.map((v, i) => (i ? 'L' : 'M') + f1(X(i)) + ' ' + f1(Y(v))).join('');
    const area = a => path(a) + 'L' + f1(X(N - 1)) + ' ' + (T + ph) + 'L' + f1(X(0)) + ' ' + (T + ph) + 'Z';
    const tf = t => hours <= 24 ? new Date(t).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}) : '';
    let grid = '';
    for (let k = 0; k <= 4; k++) {
      const v = max * k / 4, y = Y(v), vv = v / ux.div;
      grid += `<line x1="${L}" x2="${W - RR}" y1="${f1(y)}" y2="${f1(y)}" stroke="rgba(255,255,255,.07)"/><text x="${L - 6}" y="${f1(y + 3.5)}" text-anchor="end" fill="#6a86a3" font-size="10">${fr(vv, dec(vv) > 1 ? 1 : 0)}${k === 4 ? ' ' + ux.u : ''}</text>`;
      const t = t0 + (t1 - t0) * k / 4;
      grid += `<text x="${f1(L + pw * k / 4)}" y="${H - 8}" text-anchor="${k === 0 ? 'start' : k === 4 ? 'end' : 'middle'}" fill="#6a86a3" font-size="10">${tf(t)}</text>`;
    }
    root.querySelector('.chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}"><defs>
      <linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.cyan}" stop-opacity=".35"/><stop offset="1" stop-color="${P.cyan}" stop-opacity="0"/></linearGradient>
      <linearGradient id="gu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.magenta}" stop-opacity=".3"/><stop offset="1" stop-color="${P.magenta}" stop-opacity="0"/></linearGradient></defs>${grid}
      <path d="${area(D)}" fill="url(#gd)"/><path d="${area(U)}" fill="url(#gu)"/>
      <path d="${path(D)}" fill="none" stroke="${P.cyan}" stroke-width="2" stroke-linejoin="round"/><path d="${path(U)}" fill="none" stroke="${P.magenta}" stroke-width="2" stroke-linejoin="round"/>
      <line class="vl" y1="${T}" y2="${T + ph}" stroke="#fff" stroke-opacity=".3" display="none"/></svg>`;
    const cur = root.querySelector('.cur'), fmt = v => { const f = fmtRate(v, mode); return f.v + ' ' + f.u; };
    const show = (i, live) => {
      const t = t0 + (t1 - t0) * i / (N - 1);
      cur.innerHTML = `<span style="color:${P.cyan}">↓ ${fmt(D[i])}</span><span style="color:${P.magenta}">↑ ${fmt(U[i])}</span><span style="color:#6a86a3">${live ? 'maintenant' : new Date(t).toLocaleString('fr-FR', {weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</span>`;
    };
    const svg = root.querySelector('svg'), vl = svg.querySelector('.vl');
    const idx = e => { const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / (r.width || 1) * W; return clamp(Math.round((x - L) / pw * (N - 1)), 0, N - 1); };
    const move = e => { const i = idx(e), x = X(i); vl.setAttribute('x1', x); vl.setAttribute('x2', x); vl.setAttribute('display', 'inline'); show(i, false); };
    const reset = () => { vl.setAttribute('display', 'none'); show(N - 1, true); };
    svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); svg.addEventListener('pointerleave', reset); reset();
    const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
    const tile = (l, v, c) => `<div class="st" style="--c:${c}"><span>${l}</span><b>${fmt(v)}</b></div>`;
    root.querySelector('.stats').innerHTML = tile('Max ↓', Math.max.apply(null, D), P.cyan) + tile('Moy. ↓', avg(D), P.cyan) + tile('Max ↑', Math.max.apply(null, U), P.magenta) + tile('Moy. ↑', avg(U), P.magenta);
  }
}

/* ---------- éditeur visuel ---------- */
const TXT = {text:{}};
const SEL = (arr) => ({select:{mode:'dropdown', options:arr.map(a => ({value:a[0], label:a[1]}))}});
const MAIN_KEYS = ['name','icon','subtitle','accent','entity','ports','layout','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','blink','rate_unit','swap_updown','show_list','hide_down','show_firmware','firmware_entity','uptime_entity'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', image:'Photo du switch (chemin /local/…, URL ou média)', image_height:'Hauteur de la photo', accent:'Couleur d’accent',
  entity:'Un capteur d’un port du switch (détecte le préfixe)', ports:'Nombre de ports (vide = auto)', layout:'Disposition de la façade',
  product_image:'Image du switch (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée', collapsible:'Carte repliable (masque la liste des ports)', default_state:'État initial', blink:'Clignotement des LED', rate_unit:'Unité des débits',
  swap_updown:'Inverser ↓ / ↑', show_list:'Afficher la liste des ports', hide_down:'Masquer les ports non connectés', show_firmware:'Afficher le firmware', firmware_entity:'Capteur de firmware (auto si vide)', uptime_entity:'Capteur d’uptime (date de démarrage ou durée)', labels:'Noms des ports'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {type:'grid', name:'', schema:[
    {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])}]},
  {name:'entity', selector:{entity:{domain:['sensor','binary_sensor']}}},
  {type:'grid', name:'', schema:[
    {name:'ports', selector:{number:{min:1, max:64, step:1, mode:'box'}}},
    {name:'layout', selector:SEL([['dual','Deux rangées (impairs en haut)'],['single','Une seule rangée']])}]},
  {name:'product_image', selector:TXT},
  {type:'grid', name:'', schema:[
    {name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}},
    {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['light','Clair (photo sur fond blanc)'],['dark','Sombre (PNG transparent)']])},
  {name:'show_image_collapsed', selector:{boolean:{}}},
  {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])},
  {type:'grid', name:'', schema:[
    {name:'blink', selector:SEL([['always','Toujours (vitesse selon le trafic)'],['activity','Seulement en cas d’activité'],['off','Fixe']])}]},
  {type:'grid', name:'', schema:[
    {name:'rate_unit', selector:SEL([['mbit','bit/s (kbit, Mbit, Gbit)'],['mbyte','octets/s (kB, MB, GB)']])},
    {name:'swap_updown', selector:{boolean:{}}}]},
  {type:'grid', name:'', schema:[{name:'show_list', selector:{boolean:{}}}, {name:'hide_down', selector:{boolean:{}}}]},
  {name:'show_firmware', selector:{boolean:{}}},
  {name:'firmware_entity', selector:{entity:{domain:'sensor'}}},
  {name:'uptime_entity', selector:{entity:{domain:'sensor'}}}
];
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
class HestiaSwitchCardEditor extends HTMLElement {
  setConfig(c) {
    const same = JSON.stringify(c) === this._last;
    this._config = c;
    if (!same || !this._rendered) this._render();
  }
  set hass(h) { this._hass = h; this.querySelectorAll('ha-form').forEach(f => { f.hass = h; }); if (this._config && !this._rendered) this._render(); }
  _fire(c) { this._config = c; this._last = JSON.stringify(c); this.dispatchEvent(new CustomEvent('config-changed', {detail:{config:c}, bubbles:true, composed:true})); }
  _count() {
    const c = this._config, p = c.prefix || prefixOf(c.entity);
    return c.ports || (p && this._hass ? detectPorts(this._hass.states, p) : 0) || 16;
  }
  _data() {
    const c = this._config, d = {};
    MAIN_KEYS.forEach(k => { if (c[k] !== undefined) d[k] = c[k]; });
    ['accent', 'layout', 'blink', 'rate_unit'].forEach((k, i) => { if (d[k] === undefined) d[k] = ['cyan', 'dual', 'always', 'mbit'][i]; });
    if (d.product_height === undefined) d.product_height = 140;
    if (d.default_state === undefined) d.default_state = 'expanded';
    if (d.photo_bg === undefined) d.photo_bg = 'light';
    if (d.show_list === undefined) d.show_list = true;
    if (d.show_firmware === undefined) d.show_firmware = true;
    d.labels = Object.assign({}, c.labels || {});
    return d;
  }
  _changed(v) {
    const c = Object.assign({}, this._config);
    MAIN_KEYS.forEach(k => {
      const x = v[k];
      const dflt = {layout:'dual', blink:'always', rate_unit:'mbit', product_height:140, photo_bg:'light', default_state:'expanded', accent:'cyan'};
      if (x === undefined || x === null || x === '' || ((k === 'swap_updown' || k === 'hide_down' || k === 'collapsible' || k === 'show_image_collapsed') && !x) || ((k === 'show_list' || k === 'show_firmware') && x) || (k in dflt && x === dflt[k])) delete c[k]; else c[k] = x;
    });
    const lab = {}; Object.keys(v.labels || {}).forEach(k => { if (String(v.labels[k] || '').trim()) lab[k] = String(v.labels[k]).trim(); });
    if (Object.keys(lab).length) c.labels = lab; else delete c.labels;
    this._fire(c);
  }
  _render() {
    if (!this._config) return;
    this._rendered = true; this.innerHTML = '';
    const root = document.createElement('div'); root.className = 'hx-ed';
    const st = document.createElement('style'); st.textContent = EDITOR_CSS; root.appendChild(st);
    const n = this._count(), lab = [];
    for (let i = 1; i <= n; i++) lab.push({name:String(i), selector:TXT});
    const cut = MAIN.findIndex(x => x.name === 'product_image') + 1;
    const mk = schema => {
      const f = document.createElement('ha-form');
      f.hass = this._hass; f.data = this._data(); f.schema = schema;
      f.computeLabel = s => LABELS[s.name] || (/^\d+$/.test(s.name) ? 'Port ' + s.name : s.name);
      f.addEventListener('value-changed', e => { e.stopPropagation(); this._changed(Object.assign(this._data(), e.detail.value)); });
      return f;
    };
    root.appendChild(mk(MAIN.slice(0, cut)));
    root.appendChild(uploadRow(this, 'Envoyer l’image du switch…', id => { this._changed(Object.assign(this._data(), {product_image: id})); this._render(); }));
    root.appendChild(mk(MAIN.slice(cut).concat([{type:'expandable', name:'labels', title:LABELS.labels, schema:lab}])));
    this.appendChild(root);
  }
}

customElements.define('neon-switch-card', HestiaSwitchCard); customElements.define('hestia-switch-card', class extends HestiaSwitchCard {});
customElements.define('neon-switch-card-editor', HestiaSwitchCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neon-switch-card', name: 'Neon Switch Card', description: 'Monitoring d’un switch réseau : photo, LED de ports (vitesse), débits ↓/↑, historique'});
})();
