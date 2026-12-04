/* Hestia Homelab Card — monitoring Proxmox (hôte, VM, conteneurs) — MIT */
(() => {
if (customElements.get('neon-homelab-card')) return;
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
.st2{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:14px;font-size:11px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 14%,rgba(8,12,22,.58));border:1px solid color-mix(in srgb,var(--c) 45%,transparent);white-space:nowrap;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.st2[data-k]{cursor:pointer}
.body{padding:0 12px 14px;display:flex;flex-direction:column;gap:12px}
.hero.clk{cursor:pointer}
.chev{color:#cfe3f5;transition:transform .25s ease;flex:0 0 auto}
.col .chev{transform:rotate(-90deg)}
.col .list{display:none}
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
.empty{padding:20px;text-align:center;color:#7b8ba0;font-size:12px}
`;


const GIB = {B:1, KiB:1024, MiB:1048576, GiB:1073741824, TiB:1099511627776, kB:1e3, MB:1e6, GB:1e9};
const fmtB = (b, d) => { const u = ['o','Ko','Mo','Go','To']; let i = 0; while (b >= 1024 && i < 4) { b /= 1024; i++; } return fr(b, b < 10 ? 1 : 0) + ' ' + u[i]; };
const fmtRate = Bps => { if (!(Bps > 0)) return {v:'0', u:'Ko/s'}; const u = ['o/s','Ko/s','Mo/s','Go/s']; let i = 0, v = Bps; while (v >= 1024 && i < 3) { v /= 1024; i++; } return {v:fr(v, v < 10 ? 2 : v < 100 ? 1 : 0), u:u[i]}; };
const load = p => p >= 95 ? P.red : p >= 80 ? P.amber : p >= 55 ? P.cyan : P.green;
const fmtUptime = s => {
  if (!s || s.state === 'unavailable' || s.state === 'unknown') return '';
  const v = String(s.state); let sec = NaN;
  if (/^\d{4}-\d\d-\d\dT/.test(v)) sec = (Date.now() - Date.parse(v)) / 1000;
  else if (/^-?\d+(\.\d+)?$/.test(v)) sec = parseFloat(v);
  else return v;
  if (!isFinite(sec) || sec < 0) return '';
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60);
  return d ? d + ' j ' + h + ' h' : h ? h + ' h ' + m + ' min' : m + ' min';
};
const ago = s => {
  if (!s || s.state === 'unavailable' || s.state === 'unknown') return '';
  const t = Date.parse(s.state); if (isNaN(t)) return '';
  const m = (Date.now() - t) / 60000;
  return m < 60 ? Math.max(1, Math.round(m)) + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' j';
};
const bytesOf = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; const v = parseFloat(s.state); return isNaN(v) ? NaN : v * (GIB[(s.attributes || {}).unit_of_measurement] || GIB.GiB); };
const numOf = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; return parseFloat(s.state); };

/* ---------- découverte des entités Proxmox ---------- */
const keyOf = (reg, dom) => { let k = reg.translation_key; if (!k) return dom === 'button' ? 'restart' : dom === 'sensor' ? 'uptime' : ''; k = k.replace(/^(node|vm|container)_/, ''); return (dom === 'sensor' && k === 'status') ? 'state_text' : k; };
const discover = (hass, nodeName) => {
  const devs = {}, E = (hass && hass.entities) || {}, D = (hass && hass.devices) || {};
  Object.keys(E).forEach(id => {
    const r = E[id]; if (r.platform !== 'proxmoxve' || !r.device_id) return;
    const dom = id.split('.')[0], k = keyOf(r, dom); if (!k) return;
    (devs[r.device_id] = devs[r.device_id] || {}).id = r.device_id;
    (devs[r.device_id].e = devs[r.device_id].e || {})[k] = id;
  });
  /* intégration complémentaire « proxmox_sensors » (débits hôte, RAM/disque des machines masquées…) */
  const xs = {};
  Object.keys(E).forEach(id => {
    const r = E[id]; if (r.platform !== 'proxmox_sensors' || !r.device_id || !r.translation_key) return;
    const k = r.translation_key.replace(/^(node|vm|ct|storage)_/, '');
    (xs[r.device_id] = xs[r.device_id] || {})[k] = id;
  });
  const xnode = {}, xg = {};
  Object.keys(xs).forEach(did => {
    const ident = JSON.stringify((D[did] || {}).identifiers || ''), m = /"proxmox_(node|vm|ct)_[^"]*?(?:_(\d+)(?:_v\d+)?)?"/.exec(ident);
    if (!m) return;
    if (m[1] === 'node') Object.assign(xnode, xs[did]); else if (m[2]) xg[m[2]] = xs[did];
  });
  let node = null; const guests = [], storages = [];
  Object.keys(devs).forEach(did => {
    const d = D[did] || {}, ident = JSON.stringify(d.identifiers || ''), m = /_(node|vm|container|storage)_(.+?)"/.exec(ident);
    if (!m) return;
    const o = {did, name: d.name_by_user || d.name || m[2], kind: m[1], vmid: m[2], e: devs[did].e, x: m[1] === 'node' ? xnode : (xg[m[2]] || {})};
    if (m[1] === 'node') { if (!node || (nodeName && (o.name === nodeName || m[2] === 'node/' + nodeName))) node = o; }
    else if (m[1] === 'storage') { o.name = String(d.name_by_user || d.name || m[2]).replace(/^Storage \((.*)\)$/, '$1'); storages.push(o); }
    else guests.push(o);
  });
  guests.sort((a, b) => (+a.vmid) - (+b.vmid));
  storages.sort((a, b) => a.name.localeCompare(b.name));
  return {node, guests, storages};
};

const CSS2 = `
.col:not(.sic) .prod{display:none}
.sg{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px}
.sn{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 6px 10px;border-radius:11px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);cursor:pointer;min-width:0;transition:border-color .2s}
.sn:hover{border-color:color-mix(in srgb,var(--c) 55%,transparent)}
.sn small{display:flex;align-items:center;gap:4px;max-width:100%;font-size:10px;color:#93a9c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sn small ha-icon{--mdc-icon-size:12px;color:var(--c)}
.sn b{font-size:16px;font-weight:700;color:var(--c);text-shadow:0 0 10px color-mix(in srgb,var(--c) 40%,transparent);white-space:nowrap}
.sn b em{font-style:normal;font-size:10px;font-weight:600;color:#7b8ba0;margin-left:2px}
.pill[data-k]{cursor:pointer;transition:border-color .2s ease,transform .15s ease}
.pill[data-k]:hover{border-color:color-mix(in srgb,var(--c,var(--acc)) 70%,transparent)}
.pill[data-k]:active{transform:scale(.96)}
.mt[data-h]{cursor:pointer}.mt[data-h]:hover .h b{filter:brightness(1.25)}
.sect{display:flex;align-items:center;gap:8px;margin:0 2px;font-size:10px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#7b8ba0}
.sect:after{content:"";flex:1;height:1px;background:rgba(255,255,255,.07)}
.nodep{padding:12px;border-radius:12px;background:linear-gradient(180deg,#1a2233,#0d121c);border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.05),inset 0 -8px 18px rgba(0,0,0,.35);display:flex;flex-direction:column;gap:10px}
.g3{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px 14px}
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
.acts{display:flex;gap:6px;flex:0 0 auto}
.ab{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:9px;color:var(--c);background:color-mix(in srgb,var(--c) 10%,transparent);border:1px solid color-mix(in srgb,var(--c) 38%,transparent);transition:background .15s,transform .1s}
.ab:hover{background:color-mix(in srgb,var(--c) 22%,transparent)}.ab:active{transform:scale(.93)}
.ab[disabled]{opacity:.3;cursor:default}
.ab ha-icon{--mdc-icon-size:17px}
.nbar{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap}
.gl{display:flex;flex-direction:column;gap:2px}
.gr{padding:8px 8px 9px;border-radius:10px;transition:background .15s;display:flex;flex-direction:column;gap:7px}
.gr:hover{background:rgba(255,255,255,.04)}
.gr+.gr{border-top:1px solid rgba(255,255,255,.05)}
.gr.dn .g3,.gr.dn .kv{opacity:.4}
.gt{display:flex;align-items:center;gap:8px;min-width:0}
.gt .nm{flex:1}
.bdg{font-style:normal;font-size:9.5px;font-weight:700;letter-spacing:.06em;padding:2px 6px;border-radius:6px;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
.gt .id{font-size:10.5px;color:#6a86a3;font-weight:700}
.gb{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) minmax(0,1.1fr);gap:10px;align-items:end}
@media (max-width:520px){.gb{grid-template-columns:repeat(2,minmax(0,1fr))}}
.gn{display:flex;flex-direction:column;gap:2px;font-size:11px;font-weight:700;white-space:nowrap}
.gn div{display:flex;align-items:center;gap:4px}
.gn .d{color:${P.cyan}}.gn .u{color:${P.magenta}}.gn ha-icon{--mdc-icon-size:13px}
.gn small{font-size:9.5px;opacity:.7;font-weight:600}
`;
const CNF_CSS = `
.ov{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,6,12,.72);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font-family:var(--primary-font-family,system-ui,sans-serif)}
.dlg{width:min(380px,100%);padding:18px;border-radius:18px;color:#dce9f6;background:linear-gradient(158deg,rgba(15,21,36,.98),rgba(7,10,18,.99));border:1px solid color-mix(in srgb,var(--c) 40%,transparent);box-shadow:0 20px 60px rgba(0,0,0,.7),0 0 30px color-mix(in srgb,var(--c) 20%,transparent)}
.dt{font-size:13px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#eaf7ff;margin-bottom:8px}
.dm{font-size:13px;color:#b9cde0;line-height:1.45;margin-bottom:16px}
.dm b{color:var(--c)}
.bt{display:flex;gap:8px;justify-content:flex-end}
.bt button{cursor:pointer;padding:8px 16px;border-radius:10px;font:inherit;font-size:12.5px;font-weight:700;color:#cfe3f5;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12)}
.bt button.ok{color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);border-color:color-mix(in srgb,var(--c) 55%,transparent)}
`;

const ACT = {
  start:    {icon:'mdi:play',          c:P.green,   label:'Démarrer'},
  restart:  {icon:'mdi:restart',       c:P.amber,   label:'Redémarrer'},
  shutdown: {icon:'mdi:power',         c:P.red,     label:'Arrêter (propre)'},
  stop:     {icon:'mdi:stop',          c:P.red,     label:'Arrêter (forcé)'}
};

class HestiaHomelabCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); this._nr = {}; }
  static getStubConfig() { return {name: 'Homelab'}; }
  static getConfigElement() { return document.createElement('neon-homelab-card-editor'); }

  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'cyan', collapsible: true, show_guests: true, show_node_actions: true, confirm_actions: true}, config);
    this._built = false; this._objs = null; this._dk = ''; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      const dsc = discover(h, this._c.node), key = JSON.stringify([dsc.node && dsc.node.did, dsc.guests.map(g => g.did), dsc.storages.map(g => g.did)]);
      this._dsc = dsc;
      if (!this._built || key !== this._dk) { this._dk = key; this._build(); this._built = true; this._objs = null; }
      this._seed();
      if (!this._upT) this._upT = setInterval(() => { try { if (this._built) this._update(); } catch (e) {} }, 60000);
      const st = h.states || {}, ids = this._ids();
      const objs = ids.map(i => st[i]);
      if (this._objs && objs.length === this._objs.length && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error('hestia-homelab-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">hestia-homelab-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); clearInterval(this._upT); this._upT = null; }
  getCardSize() { return 4 + ((this._dsc && this._dsc.guests.length) || 4) * 2; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }

  _ids() {
    const d = this._dsc, a = [], c = this._c;
    const add = o => { if (o) Object.keys(o.e).forEach(k => a.push(o.e[k])); };
    add(d.node); d.guests.forEach(add); d.storages.forEach(add);
    const addx = o => { if (o && o.x) Object.keys(o.x).forEach(k => a.push(o.x[k])); };
    addx(d.node); d.guests.forEach(addx);
    [c.net_rx, c.net_tx, c.temp_entity].concat(Array.isArray(c.sensors) ? c.sensors : []).forEach(x => { if (x) a.push(x); });
    return a;
  }
  _snInfo(id) {
    const s = this._hass.states[id]; if (!s) return null;
    const a = s.attributes || {}, dc = a.device_class || '', v = parseFloat(s.state), ok = !isNaN(v), u = a.unit_of_measurement || '';
    let icon = a.icon || 'mdi:gauge', color = P.cyan;
    if (dc === 'temperature') { icon = 'mdi:thermometer'; color = !ok ? P.grey : v > 75 ? P.red : v > 60 ? P.amber : P.green; }
    else if (dc === 'power' || dc === 'apparent_power') { icon = 'mdi:flash'; color = P.amber; }
    else if (dc === 'energy') { icon = 'mdi:meter-electric-outline'; color = P.purple; }
    else if (dc === 'voltage') { icon = 'mdi:sine-wave'; color = P.blue; }
    else if (dc === 'current') { icon = 'mdi:current-ac'; color = P.magenta; }
    else if (dc === 'humidity') { icon = 'mdi:water-percent'; color = P.blue; }
    const dig = !ok ? 0 : Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2;
    return {id, name: String(a.friendly_name || id), icon, color, ok, v, u, dig, txt: ok ? fr(v, dig) : esc(s.state)};
  }
  _sensorsHtml(S) {
    const l = Array.isArray(this._c.sensors) ? this._c.sensors : [];
    const inf = l.map(id => this._snInfo(id)).filter(Boolean), nm = inf.map(i => String(i.name).replace(/\s*\([^)]*\)/g, '').trim()), W = nm.map(x => x.split(/\s+/));
    let k = 0; while (W.length > 1 && W.every(w => w.length > k + 1 && w[k] === W[0][k])) k++;
    inf.forEach((i, j) => { i.short = W[j].slice(k).join(' ') || nm[j]; });
    return inf.map(i => `<span class="pill" style="--c:${i.color};cursor:pointer" data-sn="${esc(i.id)}" title="${esc(i.name)}"><ha-icon icon="${esc(i.icon)}"></ha-icon><small>${esc(i.short)}</small><b>${i.txt}</b>${i.u ? `<small>${esc(i.u)}</small>` : ''}</span>`).join('');
  }
  _snHist(id) {
    const l = (Array.isArray(this._c.sensors) ? this._c.sensors : []).map(x => this._snInfo(x)).filter(Boolean);
    const tabs = l.map(i => ({label: i.name, color: i.color, fmt: v => fr(v, Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 10 ? 1 : 2) + (i.u ? ' ' + i.u : ''), spec: {entities: [i.id], agg: 'avg', conv: x => { const y = parseFloat(x); return isNaN(y) ? NaN : y; }}}));
    if (tabs.length) histDialog(this, this._c.name || 'Homelab', tabs, Math.max(0, l.findIndex(i => i.id === id)));
  }
  _gname(g) { const o = (this._c.guests || {})[g.vmid]; return (o && o.name) || g.name; }
  _visible() {
    const c = this._c, hid = c.hidden_guests || [], st = this._hass.states;
    return this._dsc.guests.filter(g => hid.indexOf(String(g.vmid)) < 0 && !(c.hide_stopped && !this._running(g)));
  }
  _running(g) { const s = this._hass.states[g.e.status]; return !!s && s.state === 'on'; }

  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2)}</style><ha-card style="--acc:${col(c.accent)};--hh:${Number(c.hero_height) || 130}px">
      <div class="hero${c.collapsible ? ' clk' : ''}" data-hero><div class="bg np"></div><div class="shade"></div>
        <div class="top"><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:server')}"></ha-icon></div>
          <div class="tx"><div class="ttl">${esc(c.name || 'Homelab')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      </div>
      <div class="body">${c.product_image ? `<div class="prod${c.photo_bg === 'dark' ? ' dk' : ''}" style="--ph:${Number(c.product_height) || 140}px"><img data-prod alt=""></div>` : ''}
        <div class="env" data-env></div><div class="sect">Hôte</div><div class="nodep" data-node></div>
        ${c.show_guests !== false ? `<div class="sect list">Machines virtuelles &amp; conteneurs</div><div class="gl list" data-guests></div>` : ''}</div></ha-card>`;
    if (c.product_image) loadImg(this, c.product_image, u => { const i = R.querySelector('[data-prod]'); if (i) i.src = u; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'hhc:' + (c.name || 'homelab'); let cl = c.default_state === 'collapsed';
      try { const v = localStorage.getItem(key); if (v !== null) cl = v === '1'; } catch (e) {}
      card.classList.toggle('col', cl); card.classList.toggle('sic', !!c.show_image_collapsed);
      R.querySelector('[data-hero]').addEventListener('click', () => { const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {} });
    }
    R.querySelector('[data-env]').addEventListener('click', e => { const p = e.target.closest('[data-k]'); if (p) { e.stopPropagation(); this._pill(p.dataset.k); } });
    R.querySelector('[data-st]').addEventListener('click', e => { const p = e.target.closest('[data-k]'); if (p) { e.stopPropagation(); this._pill(p.dataset.k); } });
    R.addEventListener('click', e => {
      const sn = e.target.closest && e.target.closest('[data-sn]'); if (sn) { this._snHist(sn.dataset.sn); return; }
      const m = e.target.closest && e.target.closest('[data-h]');
      if (m && !e.target.closest('[data-act]')) { const [w, k] = m.dataset.h.split('|'); this._hist(w, k); return; }
      const b = e.target.closest && e.target.closest('[data-act]'); if (!b || b.disabled) return;
      e.stopPropagation(); this._act(b.dataset.who, b.dataset.act);
    });
  }

  /* amorce les débits depuis l'historique récent (affichage immédiat) */
  _seed() {
    if (this._seeded) return; this._seeded = true;
    const ids = []; this._dsc.guests.forEach(g => { if (g.e.netin) ids.push(g.e.netin); if (g.e.netout) ids.push(g.e.netout); });
    if (!ids.length) return;
    const end = Date.now(), start = end - 15 * 60e3;
    this._hass.callWS({type: 'history/history_during_period', start_time: new Date(start).toISOString(), end_time: new Date(end).toISOString(), entity_ids: ids, minimal_response: true, no_attributes: true, significant_changes_only: false}).then(r => {
      ids.forEach(id => {
        const cur = this._nr[id]; if (cur && !isNaN(cur.rate)) return;
        const s = this._hass.states[id], f = GIB[String(((s && s.attributes) || {}).unit_of_measurement || 'GiB')] || GIB.GiB, pts = [];
        ((r && r[id]) || []).forEach(x => { const t = x.lu != null ? x.lu * 1000 : (x.lc != null ? x.lc * 1000 : Date.parse(x.last_updated || x.last_changed)), v = parseFloat(x.s !== undefined ? x.s : x.state); if (!isNaN(t) && !isNaN(v)) pts.push({t, b: v * f}); });
        if (pts.length < 2) return;
        const p = pts[pts.length - 2], q = pts[pts.length - 1], dt = (q.t - p.t) / 1000;
        if (dt > 1) this._nr[id] = {b: q.b, t: q.t, rate: q.b >= p.b ? (q.b - p.b) / dt : 0, s};
      });
      this._objs = null; if (this._built) this._update();
    }).catch(() => {});
  }

  /* débit estimé depuis un compteur cumulé */
  _rate(id) {
    const s = this._hass.states[id]; if (!s) return NaN;
    const b = bytesOf(s), t = Date.parse(s.last_updated || s.last_changed) || Date.now(), r = this._nr[id];
    if (isNaN(b)) return NaN;
    if (!r) { this._nr[id] = {b, t, rate: NaN, s}; return NaN; }
    if (r.s !== s) {
      const dt = (t - r.t) / 1000;
      if (dt > 1) { r.rate = b >= r.b ? (b - r.b) / dt : 0; r.b = b; r.t = t; }
      r.s = s;
    }
    return r.rate;
  }
  _net(o) {
    const rx = this._rate(o.e.netin), tx = this._rate(o.e.netout);
    return [rx, tx];
  }

  _btn(o, who, k) {
    const id = o.e[k]; if (!id) return '';
    const s = this._hass.states[id], a = ACT[k], dis = !s || s.state === 'unavailable';
    return `<button class="ab" style="--c:${a.c}" data-who="${esc(who)}" data-act="${k}" title="${a.label}" aria-label="${a.label}"${dis ? ' disabled' : ''}><ha-icon icon="${a.icon}"></ha-icon></button>`;
  }
  _meter(label, pct, sub, who, k) {
    const p = isNaN(pct) ? 0 : clamp(pct, 0, 100), c = load(p);
    return `<div class="mt"${who ? ` data-h="${esc(who)}|${k}" title="Historique"` : ''} style="--c:${c}"><div class="h"><span>${label}</span><b>${isNaN(pct) ? '—' : fr(pct, pct < 10 ? 1 : 0) + ' %'}</b></div><s><i style="width:${p}%"></i></s><small>${sub || '&nbsp;'}</small></div>`;
  }
  _res(o) {
    const S = this._hass.states, x = o.x || {}, nz = (a, b) => isNaN(a) ? b : a;
    const cpu = nz(numOf(S[o.e.cpu]), numOf(S[x.cpu_usage]));
    const mem = nz(bytesOf(S[o.e.memory]), bytesOf(S[x.memory_used])), mmax = nz(bytesOf(S[o.e.max_memory]), bytesOf(S[x.memory_total]));
    let dsk = nz(bytesOf(S[o.e.disk]), bytesOf(S[x.disk_used])); const dmax = nz(bytesOf(S[o.e.max_disk]), bytesOf(S[x.disk_total]));
    if (o.kind === 'vm' && dsk === 0) dsk = NaN; /* VM sans agent : usage disque non mesuré */
    const mp = mem / mmax * 100, dp = dsk / dmax * 100, cores = numOf(S[o.e.max_cpu]);
    return {cpu, mp: isNaN(mp) ? numOf(S[o.e.memory_percentage]) : mp, dp, mem, mmax, dsk, dmax, cores};
  }

  _update() {
    const h = this._hass, c = this._c, R = this.shadowRoot, S = h.states, d = this._dsc, n = d.node;
    const set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    const vis = this._visible(), run = vis.filter(g => this._running(g)).length;
    let totRx = 0, totTx = 0, any = false;
    this._dsc.guests.forEach(g => { const [a, b] = this._net(g); if (!isNaN(a)) { totRx += a; any = true; } if (!isNaN(b)) totTx += b; });
    /* hôte */
    let nodeHtml = '', pills = '', stHtml = '', pe = {};
    if (n) {
      const r = this._res(n), online = S[n.e.status] ? S[n.e.status].state === 'on' : true;
      const upt = fmtUptime(S[n.e.uptime]), temp = c.temp_entity ? S[c.temp_entity] : null;
      const rxS = c.net_rx ? S[c.net_rx] : null, txS = c.net_tx ? S[c.net_tx] : null;
      const unitB = s => { const u = String((s.attributes || {}).unit_of_measurement || 'kB/s'); const f = {'B/s':1, 'kB/s':1e3, 'MB/s':1e6, 'GB/s':1e9, 'kbit/s':125, 'Mbit/s':125e3, 'Gbit/s':125e6}[u]; return parseFloat(s.state) * (f || 1e3); };
      const okN = s => s && !isNaN(parseFloat(s.state)), xr = S[(n.x || {}).network_rx], xt = S[(n.x || {}).network_tx];
      let nrx = okN(rxS) ? unitB(rxS) : okN(xr) ? unitB(xr) : (any ? totRx : NaN), ntx = okN(txS) ? unitB(txS) : okN(xt) ? unitB(xt) : (any ? totTx : NaN);
      const xl = S[(n.x || {}).load_1m], xi = S[(n.x || {}).iowait], xu = S[(n.x || {}).updates], nu = okN(xu) ? parseFloat(xu.state) : NaN;
      const sto = c.show_storages === false ? [] : d.storages.map(st => { const e = st.e, p = numOf(S[e.storage_used_percentage]), u = bytesOf(S[e.storage_used]), t = bytesOf(S[e.storage_total]); return isNaN(p) && isNaN(u / t) ? '' : this._meter(st.name, isNaN(p) ? u / t * 100 : p, isNaN(u) ? '' : fmtB(u) + ' / ' + fmtB(t)); }).filter(Boolean);
      const stoHtml = sto.length ? `<div class="g3">${sto.join('')}</div>` : '';
      const fx = v => isNaN(v) ? {v:'—', u:''} : fmtRate(v);
      const bs = S[n.e.backup_status], lb = S[n.e.backup_last_backup] || S[n.e.node_backup_last_backup], bd = S[n.e.backup_duration];
      const bRun = bs && bs.state === 'on', lbAgo = ago(lb), bdur = bd && !isNaN(parseFloat(bd.state)) ? fr(parseFloat(bd.state), 1) + ' min' : '';
      const bcol = bRun ? P.amber : lbAgo ? ((Date.now() - Date.parse(lb.state)) / 3600e3 > 48 ? P.amber : P.green) : P.grey;
      const cpuSub = r.cores ? r.cores + ' cœurs' : '';
      nodeHtml = `<div class="nbar"><div class="gt"><i class="led ${online ? 'on' : ''}" style="--lc:${online ? P.green : P.red}"></i><div class="nm"><span>${esc(this._gname(n))}</span></div><i class="bdg" style="--c:${P.cyan}">PVE</i></div>
        ${c.show_node_actions !== false ? `<div class="acts">${this._btn(n, 'node', 'restart')}${this._btn(n, 'node', 'shutdown')}</div>` : ''}</div>
        <div class="g3">${this._meter('CPU', r.cpu, cpuSub, 'node', 'cpu')}${this._meter('RAM', r.mp, isNaN(r.mem) ? '' : fmtB(r.mem) + ' / ' + fmtB(r.mmax), 'node', 'ram')}${this._meter('Disque', r.dp, isNaN(r.dsk) ? (isNaN(r.dmax) ? '' : fmtB(r.dmax)) : fmtB(r.dsk) + ' / ' + fmtB(r.dmax))}</div>${stoHtml}
        <div class="kv">        ${temp && !isNaN(parseFloat(temp.state)) ? `<span><ha-icon icon="mdi:thermometer" style="color:${parseFloat(temp.state) > 75 ? P.red : P.amber}"></ha-icon><b>${fr(parseFloat(temp.state), 0)}</b> °C</span>` : ''}</div>`;
      stHtml = `<span class="st2" data-k="status" style="--c:${online ? P.green : P.red}">${online ? 'En ligne' : 'Hors ligne'}</span>`;
      pe = {upd: (n.x || {}).updates, bak: S[n.e.backup_status] ? n.e.backup_status : (S[n.e.backup_last_backup] ? n.e.backup_last_backup : n.e.node_backup_last_backup), nrx: c.net_rx || (n.x || {}).network_rx, ntx: c.net_tx || (n.x || {}).network_tx};
      if (!isNaN(nrx)) pills += `<span class="pill" data-k="nrx" style="--c:${P.cyan}"><ha-icon icon="mdi:arrow-down"></ha-icon><b>${fx(nrx).v}</b><small>${fx(nrx).u}</small></span>`;
      if (!isNaN(ntx)) pills += `<span class="pill" data-k="ntx" style="--c:${P.magenta}"><ha-icon icon="mdi:arrow-up"></ha-icon><b>${fx(ntx).v}</b><small>${fx(ntx).u}</small></span>`;
      if (upt) pills += `<span class="pill" data-k="upt" style="--c:${P.blue}"><ha-icon icon="mdi:timer-outline"></ha-icon><small>Uptime</small><b>${esc(upt)}</b></span>`;
      if (nu > 0) pills += `<span class="pill" data-k="upd" style="--c:${P.amber}"><ha-icon icon="mdi:package-up"></ha-icon><b>${nu}</b><small>mise${nu > 1 ? 's' : ''} à jour</small></span>`;
      else if (okN(xu)) pills += `<span class="pill" data-k="upd" style="--c:${P.green}"><ha-icon icon="mdi:package-check"></ha-icon><small>À jour</small></span>`;
      if (c.show_backup !== false && (bs || lb)) pills += `<span class="pill" data-k="bak" style="--c:${bcol}"><ha-icon icon="mdi:backup-restore"></ha-icon>${bRun ? '<b>Sauvegarde en cours…</b>' : '<small>Sauvegarde</small><b>' + (lbAgo ? lbAgo : '—') + '</b>' + (bdur ? '<small>' + bdur + '</small>' : '')}</span>`;
      pills += this._sensorsHtml(S);
    } else nodeHtml = '<div class="empty">Aucun nœud Proxmox trouvé (intégration Proxmox VE).</div>';
    pills += `<span class="pill" style="--c:${P.purple}"><ha-icon icon="mdi:server-network"></ha-icon><b>${run}</b><small>/ ${vis.length} actifs</small></span>`;
    this._pe = pe;
    set(R.querySelector('[data-env]'), pills);
    set(R.querySelector('[data-st]'), stHtml);
    set(R.querySelector('[data-node]'), nodeHtml);
    /* invités */
    const gEl = R.querySelector('[data-guests]');
    if (gEl) {
      let list = vis.slice();
      if (c.sort === 'name') list.sort((a, b) => this._gname(a).localeCompare(this._gname(b)));
      else if (c.sort === 'status') list.sort((a, b) => (this._running(b) ? 1 : 0) - (this._running(a) ? 1 : 0) || (+a.vmid) - (+b.vmid));
      set(gEl, list.map(g => {
        const on = this._running(g), r = this._res(g), [rx, tx] = this._net(g), upt = fmtUptime(S[g.e.uptime]), isVm = g.kind === 'vm';
        const f1 = fmtRate(rx), f2 = fmtRate(tx), lc = on ? P.green : P.grey;
        const stopK = (c.stop_mode === 'stop' ? 'stop' : g.e.shutdown ? 'shutdown' : 'stop');
        const acts = on ? this._btn(g, g.vmid, 'restart') + this._btn(g, g.vmid, stopK) : this._btn(g, g.vmid, 'start');
        const sub = (isNaN(r.cores) ? '' : r.cores + ' vCPU') ;
        return `<div class="gr${on ? '' : ' dn'}"><div class="gt"><i class="led ${on ? 'on bl' : ''}" style="--lc:${lc};--bd:2.2s"></i>
          <div class="nm"><span>${esc(this._gname(g))}</span></div><span class="id">${esc(g.vmid)}</span><i class="bdg" style="--c:${isVm ? P.purple : P.blue}">${isVm ? 'VM' : 'CT'}</i><div class="acts">${acts}</div></div>
          ${on ? `<div class="gb">${this._meter('CPU', r.cpu, sub, g.vmid, 'cpu')}${this._meter('RAM', r.mp, isNaN(r.mem) ? '' : fmtB(r.mem) + ' / ' + fmtB(r.mmax), g.vmid, 'ram')}${this._meter('Disque', r.dp, isNaN(r.dsk) ? (isNaN(r.dmax) ? '' : fmtB(r.dmax)) : fmtB(r.dsk) + ' / ' + fmtB(r.dmax))}
          <div class="gn"><div class="d"><ha-icon icon="mdi:arrow-down"></ha-icon>${isNaN(rx) ? '—' : f1.v}<small>${isNaN(rx) ? '' : f1.u}</small></div><div class="u"><ha-icon icon="mdi:arrow-up"></ha-icon>${isNaN(tx) ? '—' : f2.v}<small>${isNaN(tx) ? '' : f2.u}</small></div>${upt ? `<small style="opacity:.7;color:#93a9c0">${esc(upt)}</small>` : ''}</div></div>` : '<div class="kv"><span>Arrêté</span></div>'}</div>`;
      }).join('') || '<div class="empty">Aucune machine.</div>');
    }
  }

  /* ---------- historique ---------- */
  _pill(k) {
    const n = this._dsc.node; if (!n) return;
    if (k === 'status') return moreInfo(this, n.e.status);
    if (k === 'upt') return moreInfo(this, n.e.uptime);
    if (k === 'upd' || k === 'bak' || k === 'nrx' || k === 'ntx') { const id = (this._pe || {})[k]; return id ? moreInfo(this, id) : undefined; }
    this._hist('node', k);
  }
  _hist(who, k) {
    const d = this._dsc, o = who === 'node' ? d.node : d.guests.find(g => String(g.vmid) === String(who)); if (!o) return;
    const S = this._hass.states, pct = v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; }, fmt = v => fr(v, v < 10 ? 1 : 0) + ' %';
    const tabs = [];
    if (o.e.cpu) tabs.push({label: 'CPU', key: 'cpu', color: P.cyan, fmt, spec: {entities: [o.e.cpu], agg: 'avg', conv: pct}});
    if (o.e.memory_percentage) tabs.push({label: 'RAM', key: 'ram', color: P.magenta, fmt, spec: {entities: [o.e.memory_percentage], agg: 'avg', conv: pct}});
    if (!tabs.length) return;
    histDialog(this, this._gname(o), tabs, Math.max(0, tabs.findIndex(t => t.key === k)));
  }

  /* ---------- actions ---------- */
  _act(who, k) {
    const d = this._dsc, o = who === 'node' ? d.node : d.guests.find(g => String(g.vmid) === String(who)); if (!o) return;
    const id = o.e[k]; if (!id) return;
    const go = () => this._hass.callService('button', 'press', {entity_id: id});
    if (this._c.confirm_actions === false && k === 'start') return go();
    if (this._c.confirm_actions === false) return go();
    if (k === 'start') return go();
    const a = ACT[k], isNode = who === 'node';
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
    const root = host.attachShadow({mode: 'open'});
    root.innerHTML = `<style>${FS(CNF_CSS)}</style><div class="ov"><div class="dlg" style="--c:${a.c}"><div class="dt">${a.label}</div>
      <div class="dm">${isNode ? '<b>Attention :</b> cela concerne tout l’hôte Proxmox et toutes ses machines. ' : ''}Confirmer « ${a.label.toLowerCase()} » pour <b>${esc(this._gname(o))}</b> ?</div>
      <div class="bt"><button data-n>Annuler</button><button class="ok" data-y>Confirmer</button></div></div></div>`;
    const onKey = e => { if (e.key === 'Escape') close(); }, close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('[data-n]').addEventListener('click', close);
    root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
    root.querySelector('[data-y]').addEventListener('click', () => { close(); go(); });
    document.body.appendChild(host);
  }
}

/* ---------- éditeur visuel ---------- */
const TXT = {text:{}};
const SEL = arr => ({select:{mode:'dropdown', options:arr.map(a => ({value:a[0], label:a[1]}))}});
const MAIN_KEYS = ['name','icon','subtitle','accent','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','node','show_node_actions','show_backup','show_storages','temp_entity','sensors','net_rx','net_tx','show_guests','hide_stopped','sort','stop_mode','confirm_actions'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', product_image:'Photo du serveur (chemin /local/…, URL ou média)', product_height:'Hauteur de la photo', photo_bg:'Fond de la photo', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', node:'Nom du nœud Proxmox (auto si vide)', show_node_actions:'Boutons redémarrer / arrêter l’hôte', show_backup:'Afficher les sauvegardes', show_storages:'Afficher les stockages',
  temp_entity:'Capteur de température CPU (optionnel)', sensors:'Capteurs supplémentaires : température, énergie, puissance… (clic = historique)', net_rx:'Capteur débit entrant de l’hôte (optionnel)', net_tx:'Capteur débit sortant de l’hôte (optionnel)',
  show_guests:'Afficher les VM / conteneurs', hide_stopped:'Masquer les machines arrêtées', sort:'Tri des machines', stop_mode:'Type d’arrêt', confirm_actions:'Demander confirmation avant redémarrer / arrêter', hidden_guests:'Machines masquées', guests:'Noms personnalisés'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'product_image', selector:TXT}
];
const MAIN2 = [
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['light','Clair (photo sur fond blanc)'],['dark','Sombre (PNG transparent)']])},
  {name:'show_image_collapsed', selector:{boolean:{}}},
  {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])},
  {name:'node', selector:TXT},
  {type:'grid', name:'', schema:[{name:'show_node_actions', selector:{boolean:{}}}, {name:'show_backup', selector:{boolean:{}}}]},
  {name:'show_storages', selector:{boolean:{}}},
  {name:'temp_entity', selector:{entity:{domain:'sensor'}}},
  {name:'sensors', selector:{entity:{domain:'sensor', multiple:true}}},
  {name:'net_rx', selector:{entity:{domain:'sensor'}}},
  {name:'net_tx', selector:{entity:{domain:'sensor'}}},
  {type:'grid', name:'', schema:[{name:'show_guests', selector:{boolean:{}}}, {name:'hide_stopped', selector:{boolean:{}}}]},
  {name:'sort', selector:SEL([['vmid','Par identifiant'],['name','Par nom'],['status','Actives d’abord']])},
  {name:'stop_mode', selector:SEL([['shutdown','Arrêt propre (shutdown) si disponible'],['stop','Arrêt forcé (stop)']])},
  {name:'confirm_actions', selector:{boolean:{}}}
];
const EDITOR_CSS = `.hx-up{display:flex;align-items:center;gap:10px;margin:0 0 12px}.hx-up button{cursor:pointer;border:1px solid var(--primary-color);background:transparent;color:var(--primary-color);border-radius:8px;padding:8px 12px;font:inherit}.hx-up span{font-size:12px;color:var(--secondary-text-color)}.hx-ed{display:block}.hx-ed ha-form{display:block;margin-bottom:6px}`;
const DFLT = {show_image_collapsed:false, accent:'cyan', photo_bg:'light', product_height:140, default_state:'expanded', sort:'vmid', stop_mode:'shutdown'};
const TRUEDEF = ['collapsible','show_node_actions','show_backup','show_storages','show_guests','confirm_actions'];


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
class HestiaHomelabCardEditor extends HTMLElement {
  setConfig(c) { const same = JSON.stringify(c) === this._last; this._config = c; if (!same || !this._rendered) this._render(); }
  set hass(h) { this._hass = h; this.querySelectorAll('ha-form').forEach(f => { f.hass = h; }); if (this._config && !this._rendered) this._render(); }
  _fire(c) { this._config = c; this._last = JSON.stringify(c); this.dispatchEvent(new CustomEvent('config-changed', {detail:{config:c}, bubbles:true, composed:true})); }
  _data() {
    const c = this._config, d = {};
    MAIN_KEYS.forEach(k => { if (c[k] !== undefined) d[k] = c[k]; });
    Object.keys(DFLT).forEach(k => { if (d[k] === undefined) d[k] = DFLT[k]; });
    TRUEDEF.forEach(k => { if (d[k] === undefined) d[k] = true; });
    d.hidden_guests = (c.hidden_guests || []).map(String);
    d.guests = {}; Object.keys(c.guests || {}).forEach(k => { d.guests['g' + k] = (c.guests[k] || {}).name || ''; });
    return d;
  }
  _changed(v) {
    const c = Object.assign({}, this._config);
    MAIN_KEYS.forEach(k => {
      const x = v[k];
      if (x === undefined || x === null || x === '' || (Array.isArray(x) && !x.length) || (k === 'hide_stopped' && !x) || (TRUEDEF.indexOf(k) >= 0 && x) || (k in DFLT && x === DFLT[k])) delete c[k]; else c[k] = x;
    });
    if (v.hidden_guests && v.hidden_guests.length) c.hidden_guests = v.hidden_guests; else delete c.hidden_guests;
    const g = {}; Object.keys(v.guests || {}).forEach(k => { const t = String(v.guests[k] || '').trim(); if (t) g[k.replace(/^g/, '')] = {name: t}; });
    if (Object.keys(g).length) c.guests = g; else delete c.guests;
    this._fire(c);
  }
  _render() {
    if (!this._config) return;
    this._rendered = true; this.innerHTML = '';
    const root = document.createElement('div'); root.className = 'hx-ed';
    const st = document.createElement('style'); st.textContent = EDITOR_CSS; root.appendChild(st);
    const dsc = this._hass ? discover(this._hass, this._config.node) : {guests: [], storages: []};
    const opts = dsc.guests.map(g => ({value: String(g.vmid), label: g.vmid + ' · ' + g.name}));
    const mk = schema => {
      const f = document.createElement('ha-form');
      f.hass = this._hass; f.data = this._data(); f.schema = schema;
      f.computeLabel = s => LABELS[s.name] || (/^g\d+$/.test(s.name) ? 'Nom de la machine ' + s.name.slice(1) : s.name);
      f.addEventListener('value-changed', e => { e.stopPropagation(); this._changed(Object.assign(this._data(), e.detail.value)); });
      return f;
    };
    const extra = [];
    if (opts.length) extra.push({name:'hidden_guests', selector:{select:{multiple:true, mode:'list', options:opts}}});
    const gn = dsc.guests.map(g => ({name:'g' + g.vmid, selector:TXT}));
    if (gn.length) extra.push({type:'expandable', name:'guests', title:LABELS.guests, schema:gn});
    root.appendChild(mk(MAIN));
    root.appendChild(uploadRow(this, 'Envoyer la photo du serveur…', id => { this._changed(Object.assign(this._data(), {product_image: id})); this._render(); }));
    root.appendChild(mk(MAIN2.concat(extra)));
    this.appendChild(root);
  }
}
customElements.define('neon-homelab-card', HestiaHomelabCard); customElements.define('hestia-homelab-card', class extends HestiaHomelabCard {});
customElements.define('neon-homelab-card-editor', HestiaHomelabCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neon-homelab-card', name: 'Neon Homelab Card', description: 'Monitoring Proxmox : hôte (CPU, RAM, disque, sauvegardes, réseau), VM/CT avec actions, photo du serveur'});
})();
