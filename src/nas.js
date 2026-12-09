/* NeonArt NAS Card — monitoring NAS ReadyNAS (volume, disques, système) — MIT */
(() => {
if (customElements.get('neonart-nas-card')) return;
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
    raw.sort((a, b) => a.t - b.t);
    if (spec.deriv) { const d = []; for (let k = 1; k < raw.length; k++) { const dt = (raw[k].t - raw[k - 1].t) / 1000; if (dt > 0) d.push({t: raw[k].t, v: Math.max(0, (raw[k].v - raw[k - 1].v) / dt * (spec.mul || 1))}); } if (!d.length) return; raw.length = 0; d.forEach(x => raw.push(x)); }
    n++;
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
const pn = v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; };
const numOf = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; return parseFloat(s.state); };
const fint = v => isNaN(v) ? '—' : Number(v).toLocaleString('fr-FR', {maximumFractionDigits: 0});
const GBF = {B:1e-9, kB:1e-6, MB:1e-3, MiB:1.048576e-3, GB:1, GiB:1.073741824, TB:1e3, TiB:1.099511627776e3};
const BYF = {B:1, kB:1e3, MB:1e6, MiB:1048576, GB:1e9, GiB:1073741824, TB:1e12};
const toGB = s => { const x = numOf(s); if (isNaN(x)) return NaN; const f = GBF[(s.attributes || {}).unit_of_measurement || 'GB']; return x * (f === undefined ? 1 : f); };
const fSize = g => isNaN(g) ? {v: '—', u: ''} : g >= 1000 ? {v: fr(g / 1000, g >= 10000 ? 0 : 2), u: 'To'} : {v: fr(g, g >= 100 ? 0 : 1), u: 'Go'};
const fSizeT = g => { const f = fSize(g); return f.v + ' ' + f.u; };
const fmtR = B => { if (isNaN(B)) return {v: '—', u: ''}; if (B < 0.5) return {v: '0', u: 'Ko/s'}; const u = ['o/s', 'Ko/s', 'Mo/s', 'Go/s']; let i = 0, v = B; while (v >= 1000 && i < 3) { v /= 1000; i++; } return {v: fr(v, v < 10 ? 1 : 0), u: u[i]}; };
const upt = s => String(s || '—').replace(/Days?/, 'j').replace(/Hours?/, 'h').replace(/Minutes?/, 'min').replace(/Seconds?/, 's');
const lv = p => isNaN(p) ? P.grey : p >= 90 ? P.red : p >= 75 ? P.amber : P.cyan;
const tlv = t => isNaN(t) ? P.grey : t >= 55 ? P.red : t >= 45 ? P.amber : P.green;

const VRE = /_volume_(.+)_(capacity|free_space|used_space|used_percentage|raid_level|snapshot_space|metadata_used|unallocated_space|resilver_progress|resilver_time_remaining)$/;
const VKEY = {capacity:'cap', free_space:'free', used_space:'used', used_percentage:'pct', raid_level:'raid', snapshot_space:'snap', metadata_used:'meta', unallocated_space:'unal', resilver_progress:'rp', resilver_time_remaining:'rt'};
const DRE = /_disk_(\d+)(_temperature|_ata_errors_increasing|_ata_errors)?$/;
const NSUF = [['_cpu_temperature_problem','p_cpu'], ['_cpu_temperature','cput'], ['_fan_problem','p_fan'], ['_fan_speed','fan'], ['_fan_mode','fanmode'], ['_health_status','health'], ['_resilver_in_progress','p_resilver'],
  ['_volume_low_space','p_low'], ['_volume_read_only','p_ro'], ['_safe_mode','p_safe'], ['_os_root_corrupt','p_root'], ['_firmware_update_flag','p_fwu'], ['_firmware_reset_flag','p_fwr'],
  ['_shutdown','shutdown'], ['_firmware_version','fw'], ['_model','model'], ['_os_name','os'], ['_uptime','uptime'], ['_installed_memory','ram'], ['_cpu_count','cpus']];
const SNMPK = {l1:'charge_1_min', l5:'charge_5_min', l15:'charge_15_min', idle:'cpu_inactif', mt:'memoire_totale', mf:'memoire_libre', mb:'memoire_tampons', mc:'memoire_cache', st:'swap_total', sf:'swap_libre', rx:'reseau_recu', tx:'reseau_emis'};
/* ---------- découverte : ReadyNAS, Synology DSM, QNAP, ou tout appareil (repli générique) ---------- */
const NAS_PLAT = ['readynaslocal', 'synology_dsm', 'qnap'];
/* débit → octets/s */
const RATEF = {'B/s':1, 'kB/s':1e3, 'KB/s':1e3, 'MB/s':1e6, 'GB/s':1e9, 'KiB/s':1024, 'MiB/s':1048576, 'GiB/s':1073741824, 'bit/s':.125, 'kbit/s':125, 'Mbit/s':125e3, 'Gbit/s':125e6};
const rateOf = s => { const x = numOf(s); if (isNaN(x)) return NaN; const f = RATEF[(s.attributes || {}).unit_of_measurement]; return x * (f === undefined ? 1 : f); };
const numIn = (s, re) => { const m = re.exec(s || ''); return m ? +m[1] : NaN; };
const nasNew = (did, dev) => { const R = {did, dev, plat: '', vols: [], disks: [], snmp: {}, cpu: '', mem: '', rxr: '', txr: '', alerts: []}; NSUF.forEach(s => { R[s[1]] = ''; }); return R; };
const nasReady = (E, did, R) => {
  const vols = {}, disks = {};
  Object.keys(E).forEach(id => {
    const e = E[id]; if (e.device_id !== did || e.platform !== 'readynaslocal') return;
    const dom = id.split('.')[0]; let m;
    if ((m = id.match(DRE))) { const d = disks[m[1]] = disks[m[1]] || {n: +m[1], st: '', temp: '', err: '', inc: ''}; d[{'_temperature': 'temp', '_ata_errors': 'err', '_ata_errors_increasing': 'inc'}[m[2]] || 'st'] = id; return; }
    if ((m = id.match(VRE))) { const v = vols[m[1]] = vols[m[1]] || {name: m[1], st: ''}; v[VKEY[m[2]]] = id; return; }
    if (dom === 'sensor' && (m = id.match(/_volume_([^.]+)$/)) && !NSUF.some(s => id.endsWith(s[0]))) { const v = vols[m[1]] = vols[m[1]] || {name: m[1], st: ''}; v.st = id; return; }
    const hit = NSUF.find(s => id.endsWith(s[0])); if (hit && !R[hit[1]]) R[hit[1]] = id;
  });
  R.vols = Object.keys(vols).sort().map(k => vols[k]).filter(v => v.pct || v.cap);
  R.disks = Object.keys(disks).map(k => disks[k]).filter(d => d.st).sort((a, b) => a.n - b.n);
};
/* Synology DSM et QNAP : rôles d’après la clé de traduction ; volumes et disques regroupés par numéro (ou sous-appareil) */
const NAS_TK = {
  synology_dsm: {cpu_total_load: 'cpu', memory_real_usage: 'mem', network_up: 'txr', network_down: 'rxr', temperature: 'cput', uptime: 'uptime', memory_size: 'ram', cpu_1min_load: 'load1', shutdown: 'shutdown', status: 'health',
    volume_status: 'v.st', volume_size_total: 'v.cap', volume_size_used: 'v.used', volume_percentage_used: 'v.pct',
    disk_status: 'd.st', disk_temp: 'd.temp', disk_exceed_bad_sector_thr: 'd.inc', disk_below_remain_life_thr: 'd.inc2'},
  qnap: {cpu_usage: 'cpu', memory_percent_used: 'mem', network_tx: 'txr', network_rx: 'rxr', cpu_temp: 'cput', system_temp: 'systemp', uptime: 'uptime',
    volume_size_used: 'v.used', volume_size_free: 'v.free', volume_percentage_used: 'v.pct', drive_smart_status: 'd.st', drive_temp: 'd.temp'}
};
const nasTk = (E, D, did, R, plat) => {
  const M = NAS_TK[plat], vols = {}, disks = {};
  const devs = new Set([did]); Object.keys(D).forEach(k => { if (D[k].via_device_id === did) devs.add(k); });
  Object.keys(E).forEach(id => {
    const e = E[id]; if (e.platform !== plat || !devs.has(e.device_id)) return;
    const role = M[e.translation_key]; if (!role) return;
    const dn = (D[e.device_id] || {}).name || '';
    if (role.indexOf('v.') === 0) { let n = numIn(id, /_volume_(\d+)/); if (isNaN(n)) n = numIn(dn, /(\d+)\D*$/); const k = isNaN(n) ? e.device_id : n; const v = vols[k] = vols[k] || {name: isNaN(n) ? dn : String(n), st: ''}; v[role.slice(2)] = id; return; }
    if (role.indexOf('d.') === 0) { let n = numIn(id, /_(?:drive|disk)_(\d+)/); if (isNaN(n)) n = numIn(dn, /(\d+)\D*$/); if (isNaN(n)) n = Object.keys(disks).length + 1; const d = disks[n] = disks[n] || {n, st: '', temp: '', err: '', inc: ''}; d[role.slice(2)] = id; return; }
    if (role === 'load1') { R.snmp.l1 = id; return; }
    if (role === 'systemp') { if (!R.cput) R.cput = id; return; }
    if (role === 'cput') { R.cput = id; return; }
    if (!R[role]) R[role] = id;
  });
  R.vols = Object.keys(vols).sort((a, b) => (+a || 0) - (+b || 0)).map(k => vols[k]).filter(v => v.pct || v.cap || v.used);
  R.disks = Object.keys(disks).map(k => disks[k]).filter(d => d.st || d.temp).sort((a, b) => a.n - b.n);
  R.disks.forEach(d => { if (!d.inc && d.inc2) d.inc = d.inc2; });
};
/* repli : n’importe quel appareil, rôles devinés d’après la classe, l’unité et le nom */
const nasGeneric = (E, S, did, R) => {
  Object.keys(E).forEach(id => {
    const e = E[id]; if (e.device_id !== did) return;
    const s = S[id]; if (!s) return; const a = s.attributes || {}, dc = a.device_class, u = a.unit_of_measurement, dom = id.split('.')[0], n = id + ' ' + (a.friendly_name || '');
    if (dom === 'sensor' && u === '%' && /cpu|processeur|processor/i.test(n) && !R.cpu) R.cpu = id;
    else if (dom === 'sensor' && u === '%' && /mem|ram/i.test(n) && !R.mem) R.mem = id;
    else if (dom === 'sensor' && u === '%' && /volume|disk|disque|storage|stockage|pool/i.test(n)) R.vols.push({name: a.friendly_name || id, st: '', pct: id});
    else if (dom === 'sensor' && dc === 'temperature' && !R.cput) R.cput = id;
    else if (dom === 'sensor' && u === 'rpm' && !R.fan) R.fan = id;
    else if (dom === 'sensor' && dc === 'data_rate' && /down|rx|recei|reçu|recu|in\b/i.test(n) && !R.rxr) R.rxr = id;
    else if (dom === 'sensor' && dc === 'data_rate' && /up|tx|sent|emis|out\b/i.test(n) && !R.txr) R.txr = id;
    else if (dom === 'sensor' && dc === 'timestamp' && /uptime|boot|démarr/i.test(n) && !R.uptime) R.uptime = id;
    else if (dom === 'button' && /shutdown|arr[eê]t|power_off/i.test(id) && !R.shutdown) R.shutdown = id;
    else if (dom === 'binary_sensor' && dc === 'problem') R.alerts.push(id);
  });
};
const discoverNas = (hass, cfg) => {
  const E = hass.entities || {}, D = hass.devices || {}, S = hass.states || {};
  let did = cfg.device || (cfg.entity && E[cfg.entity] ? E[cfg.entity].device_id : '');
  if (!did) NAS_PLAT.some(p => Object.keys(E).some(id => E[id].platform === p && E[id].device_id && !(D[E[id].device_id] || {}).via_device_id && (did = E[id].device_id)));
  if (!did) return null;
  const dv = D[did] || {}, R = nasNew(did, dv.name_by_user || dv.name || 'NAS');
  const plats = new Set(Object.keys(E).filter(id => E[id].device_id === did).map(id => E[id].platform));
  R.plat = NAS_PLAT.find(p => plats.has(p)) || '';
  if (R.plat === 'readynaslocal') nasReady(E, did, R); else if (R.plat) nasTk(E, D, did, R, R.plat); else nasGeneric(E, S, did, R);
  if (!R.plat) R.ram = R.ram || '';
  /* SNMP (préfixe des capteurs) : charge, processeur, mémoire, swap, réseau */
  let pre = cfg.snmp_prefix || '';
  if (!pre && R.plat === 'readynaslocal') { const hit = Object.keys(E).find(id => E[id].platform === 'snmp' && id.indexOf('sensor.') === 0 && id.endsWith('_charge_1_min')); if (hit) pre = hit.slice(0, -'charge_1_min'.length); }
  if (pre) { if (pre.indexOf('.') < 0) pre = 'sensor.' + pre; Object.keys(SNMPK).forEach(k => { if (S[pre + SNMPK[k]]) R.snmp[k] = pre + SNMPK[k]; }); }
  /* choix manuels : ils priment sur la détection */
  [['cpu_entity', 'cpu'], ['memory_entity', 'mem'], ['temperature_entity', 'cput'], ['fan_entity', 'fan'], ['rx_entity', 'rxr'], ['tx_entity', 'txr'], ['uptime_entity', 'uptime'], ['shutdown_entity', 'shutdown']].forEach(([k, f]) => { if (cfg[k]) R[f] = cfg[k]; });
  return R;
};
const NAS_CSS = `
.rg{display:grid;grid-template-columns:96px minmax(0,1fr);gap:12px;align-items:center;padding:10px 12px;border-radius:12px;background:linear-gradient(180deg,#1a2233,#0d121c);border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.05),inset 0 -8px 18px rgba(0,0,0,.35)}
.ring{position:relative;width:96px;height:96px;cursor:pointer}
.ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.ring .bgc{fill:none;stroke:rgba(255,255,255,.08);stroke-width:9}
.ring .fg{fill:none;stroke:var(--c);stroke-width:9;stroke-linecap:round;filter:drop-shadow(0 0 5px var(--c));transition:stroke-dasharray .8s ease}
.ring .ct{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.ring .ct b{font-size:19px;font-weight:700;color:var(--c);text-shadow:0 0 10px color-mix(in srgb,var(--c) 45%,transparent)}
.ring .ct small{font-size:9px;letter-spacing:.12em;text-transform:uppercase;color:#7b8ba0}
.sl{display:flex;flex-direction:column;gap:7px;min-width:0}
.sl div{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;color:#93a9c0;cursor:pointer;padding:2px 0}
.sl div span{display:inline-flex;align-items:center;gap:6px;min-width:0}
.sl div ha-icon{--mdc-icon-size:15px;color:var(--c)}
.sl div b{font-size:14px;font-weight:700;color:var(--c);white-space:nowrap;text-shadow:0 0 10px color-mix(in srgb,var(--c) 35%,transparent)}
.sl div:hover b{filter:brightness(1.25)}
.sl div+div{border-top:1px solid rgba(255,255,255,.05);padding-top:6px}
.more{display:flex;flex-direction:column;gap:10px}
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
.led{width:8px;height:8px;border-radius:50%;background:var(--lc);box-shadow:0 0 7px var(--lc)}
.nm{display:flex;align-items:center;gap:7px;min-width:0}
.nm span{font-size:12.5px;font-weight:600;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bdg{font-style:normal;font-size:9px;font-weight:700;letter-spacing:.08em;padding:2px 6px;border-radius:6px;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);white-space:nowrap}
.rt{display:flex;gap:12px;font-size:11.5px;font-weight:700;white-space:nowrap;align-items:center}
.rt span{display:inline-flex;align-items:center;gap:3px}
.rt ha-icon{--mdc-icon-size:13px}
.sb{grid-column:2 / 4;font-size:10.5px;color:#7b8ba0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nodep{padding:12px;border-radius:12px;background:linear-gradient(180deg,#1a2233,#0d121c);border:1px solid rgba(255,255,255,.08);box-shadow:inset 0 1px 0 rgba(255,255,255,.05),inset 0 -8px 18px rgba(0,0,0,.35)}
.g3{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px 14px}
.mt{display:flex;flex-direction:column;gap:4px;min-width:0;cursor:pointer}
.mt .h{display:flex;align-items:baseline;justify-content:space-between;gap:6px;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#7b8ba0}
.mt .h b{font-size:13px;letter-spacing:0;color:var(--c);text-shadow:0 0 10px color-mix(in srgb,var(--c) 45%,transparent)}
.mt s{display:block;height:5px;border-radius:3px;background:rgba(255,255,255,.07);overflow:hidden;text-decoration:none}
.mt s i{display:block;height:100%;border-radius:3px;background:var(--c);box-shadow:0 0 7px var(--c);transition:width .6s ease}
.mt small{font-size:10.5px;color:#93a9c0}
.kv{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;color:#7b8ba0;padding:0 2px}
.kv b{color:#b9cde0;font-weight:600}
.nets{display:flex;flex-wrap:wrap;gap:8px}
.nt{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:16px;font-size:11px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent);border:1px solid color-mix(in srgb,var(--c) 45%,transparent);cursor:pointer}
.nt ha-icon{--mdc-icon-size:14px}
`;
const PL = {p_cpu:['Température CPU', P.red], p_fan:['Ventilateur', P.red], p_low:['Espace disque faible', P.red], p_ro:['Volume en lecture seule', P.red], p_safe:['Mode sans échec', P.red], p_root:['OS corrompu', P.red],
  p_fwu:['Mise à jour du firmware', P.amber], p_fwr:['Reset du firmware', P.amber], p_resilver:['Reconstruction RAID', P.amber]};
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
const FANL = {quiet:'Silencieux', cool:'Frais', balanced:'Équilibré', normal:'Normal'};

/* @include core/app-base.js */

class NeonNasCard extends NeonAppBase {
  static getStubConfig() { return {name: 'NAS'}; }
  static getConfigElement() { return document.createElement('neonart-nas-card-editor'); }
  getCardSize() { return 6; }
  _discover(h, c) { return discoverNas(h, c); }
  _ids() {
    const r = this._r; if (!r) return [];
    const a = []; const w = o => { if (typeof o === 'string') { if (/^[a-z_]+\.[a-z0-9_]+$/.test(o)) a.push(o); } else if (Array.isArray(o)) o.forEach(w); else if (o && typeof o === 'object') Object.keys(o).forEach(k => w(o[k])); };
    w(r.vols); w(r.disks); w(r.snmp); NSUF.forEach(s => w(r[s[1]])); w([r.cpu, r.mem, r.rxr, r.txr, r.alerts]);
    return a;
  }
  _css() { return CSS + CSS2 + SLZB_CSS + NAS_CSS; }
  setConfig(config) { super.setConfig(config); this._nr = {}; }
  _title() { return this._c.name || 'NAS'; }
  _empty() { this._update(); }
  _click(e) {
    const b = e.target.closest && e.target.closest('[data-act]');
    if (b) { if (!b.disabled) { e.stopPropagation(); this._act(b.dataset.act); } return true; }
    const m = e.target.closest && e.target.closest('[data-h]'); if (m) { this._hist(m.dataset.h); return true; }
    return false;
  }
  _pill(icon, label, val, unit, color, attr) {
    return `<span class="pill" style="--c:${color}" ${attr}><ha-icon icon="${icon}"></ha-icon>${label ? `<small>${esc(label)}</small>` : ''}<b>${val}</b>${unit ? `<small>${unit}</small>` : ''}</span>`;
  }
  _tile(icon, label, val, unit, color, attr) {
    return `<div class="tl" style="--c:${color}" ${attr || ''}><small><ha-icon icon="${icon}"></ha-icon>${esc(label)}</small><b>${val}${unit ? `<em>${unit}</em>` : ''}</b></div>`;
  }
  _rate(k, s) {
    const nr = this._nr, id = this._r.snmp[k];
    if (!s || isNaN(parseFloat(s.state))) return nr[k] ? nr[k].rate : NaN;
    const ts = Date.parse(s.last_updated), b = parseFloat(s.state) * (BYF[(s.attributes || {}).unit_of_measurement || 'MB'] || 1e6), p = nr[k];
    if (!p || p.id !== id) { nr[k] = {id, ts, b, rate: NaN}; this._seed(k, id, s); return NaN; }
    if (ts > p.ts && b !== p.b) { nr[k] = {id, ts, b, rate: Math.max(0, (b - p.b) / ((ts - p.ts) / 1000))}; }
    return nr[k].rate;
  }
  _seed(k, id, s) {
    const mul = BYF[(s.attributes || {}).unit_of_measurement || 'MB'] || 1e6, now = Date.now();
    this._hass.callWS({type: 'history/history_during_period', start_time: new Date(now - 6 * 3600e3).toISOString(), end_time: new Date(now).toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true, significant_changes_only: false}).then(r => {
      const a = ((r && r[id]) || []).map(x => ({t: x.lu != null ? x.lu * 1000 : Date.parse(x.last_updated), v: parseFloat(x.s !== undefined ? x.s : x.state)})).filter(x => !isNaN(x.t) && !isNaN(x.v)), n = a.length;
      const p = this._nr[k];
      if (n >= 2 && p && p.id === id && isNaN(p.rate) && a[n - 1].t > a[n - 2].t) { p.rate = Math.max(0, (a[n - 1].v - a[n - 2].v) * mul / ((a[n - 1].t - a[n - 2].t) / 1000)); this._objs = null; if (this._hass) this._update(); }
    }).catch(() => {});
  }
  _update() {
    const h = this._hass, c = this._c, R = this.shadowRoot, S = h.states, r = this._r;
    const set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    if (!r) { set(R.querySelector('[data-main]'), '<div class="empty">NAS introuvable : choisis l’appareil dans l’éditeur (ReadyNAS, Synology, QNAP ou autre).</div>'); set(R.querySelector('[data-st]'), ''); return; }
    const on = id => id && S[id] && S[id].state === 'on', un = id => !S[id] || S[id].state === 'unavailable' || S[id].state === 'unknown', okd = s => /^(online|normal|ok|good|healthy|safe)$/i.test(s);
    /* alertes */
    const al = [];
    if (on(r.health)) al.push(['Santé dégradée', P.red, r.health]);
    Object.keys(PL).forEach(k => { if (on(r[k])) al.push([PL[k][0], PL[k][1], r[k]]); });
    r.disks.forEach(d => {
      const s = S[d.st] && S[d.st].state;
      if (s && !okd(s) && s !== 'unavailable' && s !== 'unknown') al.push(['Disque ' + d.n + ' : ' + s, P.red, d.st]);
      if (on(d.inc)) al.push(['Disque ' + d.n + ' : erreurs ATA en hausse', P.amber, d.inc]);
    });
    r.vols.forEach(v => { const s = S[v.st] && S[v.st].state; if (s && /DEGRADED|DEAD|CRASH|ERROR|FAIL/i.test(s)) al.push(['Volume ' + v.name + ' : ' + s, P.red, v.st]); else if (s && /UNPROTECTED/i.test(s)) al.push(['Volume ' + v.name + ' non protégé', P.amber, v.st]); });
    r.alerts.forEach(id => { if (on(id)) al.push([(S[id].attributes.friendly_name || id).replace(r.dev, '').trim(), P.amber, id]); });
    const ids = this._ids(), dead = !ids.length || ids.every(un);
    const red = al.some(a => a[1] === P.red), amb = al.length > 0;
    const sc = dead ? P.grey : red ? P.red : amb ? P.amber : P.green, stx = dead ? 'Indisponible' : red ? 'Alerte' : amb ? 'Attention' : 'Sain';
    set(R.querySelector('[data-st]'), `<span class="st2" style="--c:${sc}">${stx}</span>`);
    let html = '';
    /* volume principal */
    const v0 = r.vols[0];
    if (v0) {
      const cap = toGB(S[v0.cap]), used = toGB(S[v0.used]), free = toGB(S[v0.free]);
      let pct = numOf(S[v0.pct]); if (isNaN(pct) && cap > 0 && !isNaN(used)) pct = used / cap * 100;
      const p = isNaN(pct) ? 0 : clamp(pct, 0, 100), C = 2 * Math.PI * 38, rc = lv(pct), raid = S[v0.raid] ? S[v0.raid].state : '';
      html += `<div class="rg"><div class="ring" style="--c:${rc}" data-h="vol" title="Historique"><svg viewBox="0 0 96 96"><circle class="bgc" cx="48" cy="48" r="38"/><circle class="fg" cx="48" cy="48" r="38" stroke-dasharray="${(C * p / 100).toFixed(1)} ${C.toFixed(1)}"/></svg><div class="ct"><b>${isNaN(pct) ? '—' : fr(pct, 1)}<span style="font-size:11px"> %</span></b><small>utilisé</small></div></div>
        <div class="sl"><div data-h="vol" style="--c:${P.magenta}"><span><ha-icon icon="mdi:database"></ha-icon>Utilisé</span><b>${fSizeT(used)}</b></div>
          <div data-h="vol" style="--c:${P.green}"><span><ha-icon icon="mdi:database-outline"></ha-icon>Libre</span><b>${fSizeT(free)}</b></div>
          <div data-h="vol" style="--c:${P.purple}"><span><ha-icon icon="mdi:harddisk"></ha-icon>Capacité${raid ? ' · RAID ' + esc(raid) : ''}</span><b>${fSizeT(cap)}</b></div></div></div>`;
    }
    if (al.length) html += `<div class="nets">` + al.map(a => `<span class="nt" style="--c:${a[1]}" data-e="${esc(a[2])}"><ha-icon icon="${a[1] === P.red ? 'mdi:alert-circle' : 'mdi:alert'}"></ha-icon>${esc(a[0])}</span>`).join('') + `</div>`;
    const base = html; html = '';
    /* disques */
    if (c.show_disks !== false && r.disks.length) {
      html += `<div class="sect">Disques</div><div class="dcs">` + r.disks.map(d => {
        const s = S[d.st] ? S[d.st].state : '—', ok = okd(s), t = numOf(S[d.temp]), er = numOf(S[d.err]), inc = on(d.inc);
        return `<div class="dc" data-h="dk:${d.n}"><i class="led" style="--lc:${ok ? P.green : un(d.st) ? P.grey : P.red}"></i><div class="nm"><span>Disque ${d.n}</span><i class="bdg" style="--c:${ok ? P.green : P.red}">${esc(s)}</i></div>
          <div class="rt">${d.temp ? `<span style="color:${tlv(t)}"><ha-icon icon="mdi:thermometer"></ha-icon>${isNaN(t) ? '—' : fint(t)}°C</span>` : ''}${d.err ? `<span style="color:${inc ? P.red : er > 0 ? P.amber : P.grey}"><ha-icon icon="mdi:alert-circle-outline"></ha-icon>${isNaN(er) ? '—' : fint(er)} err.</span>` : ''}</div></div>`;
      }).join('') + `</div>`;
    }
    /* volumes supplémentaires */
    if (r.vols.length > 1) {
      html += `<div class="sect">Volumes</div><div class="nodep"><div class="g3">` + r.vols.slice(1).map(v => { const pc = numOf(S[v.pct]); return `<div class="mt" data-h="vol:${esc(v.name)}" style="--c:${lv(pc)}"><div class="h"><span>${esc(v.name)}</span><b>${isNaN(pc) ? '—' : fr(pc, 1) + ' %'}</b></div><s><i style="width:${isNaN(pc) ? 0 : clamp(pc, 0, 100)}%"></i></s><small>${fSizeT(toGB(S[v.used]))} / ${fSizeT(toGB(S[v.cap]))}</small></div>`; }).join('') + `</div></div>`;
    }
    const dv = html; html = '';
    let envH = '';
    /* système */
    if (c.show_system !== false) {
      const sn = r.snmp, idle = numOf(S[sn.idle]), cpu = r.cpu ? numOf(S[r.cpu]) : isNaN(idle) ? NaN : 100 - idle;
      const mt = numOf(S[sn.mt]), mf = numOf(S[sn.mf]), mb = numOf(S[sn.mb]) || 0, mc = numOf(S[sn.mc]) || 0, mu = mt - mf - mb - mc, mp = r.mem ? numOf(S[r.mem]) : mt > 0 ? mu / mt * 100 : NaN;
      const st = numOf(S[sn.st]), sf = numOf(S[sn.sf]), sp = st > 0 ? (st - sf) / st * 100 : NaN;
      const mtr = (key, label, p, sub) => `<div class="mt" data-h="${key}" style="--c:${lv(p)}"><div class="h"><span>${label}</span><b>${isNaN(p) ? '—' : fr(p, p < 10 ? 1 : 0) + ' %'}</b></div><s><i style="width:${isNaN(p) ? 0 : clamp(p, 0, 100)}%"></i></s><small>${sub}</small></div>`;
      let m = '';
      if (r.cpu || sn.idle) m += mtr('cpu', 'Processeur', cpu, r.cpus && S[r.cpus] ? fint(numOf(S[r.cpus])) + ' cœurs' : '&nbsp;');
      if (r.mem) m += mtr('mem', 'Mémoire', mp, r.ram && S[r.ram] ? fSizeT(toGB(S[r.ram])) : '&nbsp;');
      else if (sn.mt && sn.mf) m += mtr('mem', 'Mémoire', mp, fint(mu) + ' / ' + fint(mt) + ' Mo');
      if (sn.st && sn.sf) m += mtr('swap', 'Swap', sp, fint(st - sf) + ' / ' + fint(st) + ' Mo');
      html += `<div class="sect">Système</div>`;
      if (m) html += `<div class="nodep"><div class="g3">${m}</div></div>`;
      const rx = r.rxr ? rateOf(S[r.rxr]) : this._rate('rx', S[sn.rx]), tx = r.txr ? rateOf(S[r.txr]) : this._rate('tx', S[sn.tx]), fr1 = fmtR(rx), fr2 = fmtR(tx), t1 = numOf(S[sn.l1]), ct = numOf(S[r.cput]), fan = numOf(S[r.fan]);
      let t = '';
      if (sn.l1) t += this._pill('mdi:gauge', 'Charge', fr(t1, 2), '', P.cyan, 'data-h="load"');
      if (r.cput) t += this._pill('mdi:thermometer', 'Temp CPU', fint(ct), '°C', ct >= 75 ? P.red : ct >= 65 ? P.amber : P.green, 'data-h="cput"');
      if (r.fan) t += this._pill('mdi:fan', 'Ventilateur', fint(fan), 'tr/min', P.blue, 'data-h="fan"');
      if (r.rxr || sn.rx) t += this._pill('mdi:arrow-down', '', fr1.v, fr1.u, P.cyan, 'data-h="net"');
      if (r.txr || sn.tx) t += this._pill('mdi:arrow-up', '', fr2.v, fr2.u, P.magenta, 'data-h="net"');
      if (r.uptime) t += this._pill('mdi:clock-outline', 'Uptime', esc(upt(S[r.uptime] && S[r.uptime].state)), '', P.purple, `data-e="${esc(r.uptime)}"`);
      if (t) envH = `<div class="env">${t}</div>`;
      const kv = [r.model && S[r.model] && S[r.model].state, r.os && S[r.os] && S[r.os].state + (r.fw && S[r.fw] ? ' ' + S[r.fw].state : ''), !r.mem && r.ram && S[r.ram] && !isNaN(numOf(S[r.ram])) ? fr(toGB(S[r.ram]), 0) + ' Go RAM' : ''].filter(Boolean);
      if (kv.length) html += `<div class="kv">${kv.map(x => `<span><b>${esc(x)}</b></span>`).join('')}</div>`;
    }
    const sys = html; html = '';
    /* actions */
    const hasFan = r.fanmode && S[r.fanmode] && c.show_actions !== false, hasOff = r.shutdown && S[r.shutdown] && c.show_shutdown !== false;
    if (hasFan || hasOff) {
      html += '<div class="btns">';
      if (hasFan) { const fm = S[r.fanmode].state; html += `<button class="bt2" style="--c:${P.blue}" data-act="fan"${un(r.fanmode) ? ' disabled' : ''}><ha-icon icon="mdi:fan"></ha-icon><span>Ventilateur : ${esc(FANL[fm] || fm)}</span></button>`; }
      if (hasOff) html += `<button class="bt2" style="--c:${P.red}" data-act="shutdown"${S[r.shutdown].state === 'unavailable' ? ' disabled' : ''}><ha-icon icon="mdi:power"></ha-icon><span>Arrêter le NAS</span></button>`;
      html += '</div>';
    }
    html = envH + base + sys + '<div class="more">' + dv + html + '</div>';
    set(R.querySelector('[data-main]'), html);
  }
  _hist(k) {
    const r = this._r; if (!r) return; const S = this._hass.states, sn = r.snmp, tabs = [];
    const add = (key, label, spec, color, fmt) => { if (spec.entities.every(Boolean)) tabs.push({key, label, color, fmt, spec: Object.assign({agg: 'avg', conv: pn}, spec)}); };
    const pc = v => fr(v, 1) + ' %', title = this._c.name || 'NAS';
    let sel = 0, ttl = title;
    if (k.indexOf('vol') === 0) {
      const v = k === 'vol' ? r.vols[0] : r.vols.find(x => x.name === k.slice(4)); if (!v) return;
      add('p', 'Occupation', {entities: [v.pct]}, P.cyan, pc);
      add('u', 'Utilisé', {entities: [v.used]}, P.magenta, fSizeT);
      add('f', 'Libre', {entities: [v.free]}, P.green, fSizeT);
      ttl = 'Volume ' + v.name;
    } else if (k.indexOf('dk:') === 0) {
      const d = r.disks.find(x => x.n === +k.slice(3)); if (!d) return;
      add('t', 'Température', {entities: [d.temp]}, P.amber, v => fint(v) + ' °C');
      add('e', 'Erreurs ATA', {entities: [d.err]}, P.red, fint);
      ttl = 'Disque ' + d.n;
    } else if (k === 'cpu') {
      if (r.cpu) add('c', 'Processeur', {entities: [r.cpu]}, P.cyan, pc); else add('c', 'Processeur', {entities: [sn.idle], conv: v => 100 - pn(v)}, P.cyan, pc); ttl = 'Processeur';
    } else if (k === 'mem' || k === 'swap') {
      if (k === 'mem' && r.mem) { add('m', 'Mémoire', {entities: [r.mem]}, P.purple, pc); histDialog(this, 'Mémoire', tabs, 0); return; }
      const mem = k === 'mem', T = pn(S[mem ? sn.mt : sn.st] && S[mem ? sn.mt : sn.st].state), tot = mem ? sn.mt : sn.st, subs = mem ? [sn.mf, sn.mb, sn.mc] : [sn.sf];
      if (!(T > 0)) return;
      add('m', mem ? 'Mémoire' : 'Swap', {entities: [tot].concat(subs), agg: 'sum', conv: (s, e) => e === tot ? 100 : -pn(s) / T * 100}, mem ? P.purple : P.amber, pc); ttl = mem ? 'Mémoire' : 'Swap';
    } else if (k === 'load') {
      add('1', '1 min', {entities: [sn.l1]}, P.cyan, v => fr(v, 2)); add('5', '5 min', {entities: [sn.l5]}, P.blue, v => fr(v, 2)); add('15', '15 min', {entities: [sn.l15]}, P.purple, v => fr(v, 2)); ttl = 'Charge';
    } else if (k === 'cput') {
      add('t', 'Température CPU', {entities: [r.cput]}, P.amber, v => fint(v) + ' °C'); ttl = 'Température CPU';
    } else if (k === 'fan') {
      add('f', 'Ventilateur', {entities: [r.fan]}, P.blue, v => fint(v) + ' tr/min'); ttl = 'Ventilateur';
    } else if (k === 'net' && (r.rxr || r.txr)) {
      const f = v => { const x = fmtR(v); return x.v + ' ' + x.u; }, cv = id => (v => pn(v) * (RATEF[(S[id] && S[id].attributes.unit_of_measurement)] || 1));
      if (r.rxr) add('d', 'Descendant', {entities: [r.rxr], conv: cv(r.rxr)}, P.cyan, f); if (r.txr) add('u', 'Montant', {entities: [r.txr], conv: cv(r.txr)}, P.magenta, f); ttl = 'Réseau';
    } else if (k === 'net') {
      const mul = BYF[(S[sn.rx] && S[sn.rx].attributes.unit_of_measurement) || 'MB'] || 1e6, f = v => { const x = fmtR(v); return x.v + ' ' + x.u; };
      add('d', 'Descendant', {entities: [sn.rx], deriv: true, mul}, P.cyan, f); add('u', 'Montant', {entities: [sn.tx], deriv: true, mul}, P.magenta, f); ttl = 'Réseau';
    }
    if (tabs.length) histDialog(this, ttl, tabs, sel);
  }
  _confirm(title, msg, label, color, go) {
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
    const root = host.attachShadow({mode: 'open'});
    root.innerHTML = `<style>${FS(CNF_CSS)}</style><div class="ov"><div class="dlg" style="--c:${color}"><div class="dt">${esc(title)}</div><div class="dm">${msg}</div><div class="bt"><button data-n>Annuler</button><button class="ok" data-y>${esc(label)}</button></div></div></div>`;
    const onKey = e => { if (e.key === 'Escape') close(); };
    const close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('[data-n]').addEventListener('click', close);
    root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
    root.querySelector('[data-y]').addEventListener('click', () => { close(); go(); });
    document.body.appendChild(host);
  }
  _act(k) {
    const r = this._r; if (!r) return;
    if (k === 'shutdown' && r.shutdown) {
      this._confirm('Arrêter le NAS', 'Arrêter <b>' + esc(this._c.name || 'le NAS') + '</b> ? Ses partages seront indisponibles jusqu’à son rallumage manuel.', 'Arrêter', P.red, () => this._hass.callService('button', 'press', {entity_id: r.shutdown}));
      return;
    }
    if (k === 'fan' && r.fanmode) {
      const s = this._hass.states[r.fanmode], o = (s && s.attributes.options) || []; if (!o.length) return;
      this._hass.callService('select', 'select_option', {entity_id: r.fanmode, option: o[(o.indexOf(s.state) + 1) % o.length]});
    }
  }
}
Object.assign(NeonNasCard, {DEF: {accent: 'cyan', show_disks: true, show_system: true, show_actions: true}, KEY: 'nnas', KEYN: 'nas', ICON: 'mdi:nas', TITLE: 'NAS'});

const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', device:'Appareil NAS (vide = le premier trouvé)', cpu_entity:'Processeur (%)', memory_entity:'Mémoire (%)', temperature_entity:'Température', fan_entity:'Ventilateur', rx_entity:'Débit descendant', tx_entity:'Débit montant', uptime_entity:'Démarrage / uptime', shutdown_entity:'Bouton d’arrêt', entity:'Une entité du NAS', snmp_prefix:'Préfixe des capteurs SNMP (facultatif)', product_image:'Image / photo (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', show_disks:'Afficher les disques', show_system:'Afficher le système (CPU, mémoire, réseau…)', show_actions:'Afficher le bouton ventilateur', show_shutdown:'Afficher le bouton d’arrêt (avec confirmation)'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'device', selector:{device:{}}},
  {name:'snmp_prefix', selector:TXT},
  {type:'expandable', name:'', title:'Entités (facultatif, sinon détectées)', schema:[
    {type:'grid', name:'', schema:[{name:'cpu_entity', selector:{entity:{domain:'sensor'}}}, {name:'memory_entity', selector:{entity:{domain:'sensor'}}}]},
    {type:'grid', name:'', schema:[{name:'temperature_entity', selector:{entity:{domain:'sensor'}}}, {name:'fan_entity', selector:{entity:{domain:'sensor'}}}]},
    {type:'grid', name:'', schema:[{name:'rx_entity', selector:{entity:{domain:'sensor'}}}, {name:'tx_entity', selector:{entity:{domain:'sensor'}}}]},
    {type:'grid', name:'', schema:[{name:'uptime_entity', selector:{entity:{domain:'sensor'}}}, {name:'shutdown_entity', selector:{entity:{domain:'button'}}}]}
  ]},
  {name:'product_image', selector:TXT}
];
const MAIN2 = [
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {name:'show_image_collapsed', selector:{boolean:{}}},
  {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])},
  {type:'grid', name:'', schema:[{name:'show_disks', selector:{boolean:{}}}, {name:'show_system', selector:{boolean:{}}}]},
  {type:'grid', name:'', schema:[{name:'show_actions', selector:{boolean:{}}}, {name:'show_shutdown', selector:{boolean:{}}}]}
];
const DFLT = {show_image_collapsed:false, accent:'cyan', photo_bg:'dark', product_height:120, default_state:'collapsed'};
const TRUEDEF = ['collapsible','show_disks','show_system','show_actions','show_shutdown'];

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
class NeonNasCardEditor extends NeonAppEditor {}
NeonNasCardEditor.S = {schema: MAIN.concat(MAIN2), labels: LABELS, dflt: DFLT, truedef: TRUEDEF, upload: 'Envoyer l’image…'};
customElements.define('neonart-nas-card', NeonNasCard);
customElements.define('neonart-nas-card-editor', NeonNasCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-nas-card', name: 'NeonArt NAS Card', description: 'NAS Netgear ReadyNAS : volume, disques, alertes, CPU, mémoire, réseau (SNMP)'});
})();
