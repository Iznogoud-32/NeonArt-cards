/* NeonArt Cards 1.0.0 — cartes Lovelace néon pour Home Assistant — MIT
 * Fichier généré par build.js à partir de src/ : ne pas modifier directement. */
(() => {
/* ===== socle commun ===== */
const P = {cyan:'#22e3ff', magenta:'#ff3ea5', green:'#2bff88', amber:'#ffb547', purple:'#b57cff', red:'#ff5a6a', blue:'#4d8bff', grey:'#7b8ba0'};
const col = c => (c && P[c]) ? P[c] : (c || P.cyan);
const FS = s => String(s).replace(/font-size:\s*(\d+(?:\.\d+)?)px/g, (m, v) => 'font-size:' + (+v + 2) + 'px');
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
const fr = (v, d) => (v === null || v === undefined || isNaN(v)) ? '—' : Number(v).toLocaleString('fr-FR', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0});
const TXT = {text:{}};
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
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const UNIT_BPS = {'B/s':1, 'kB/s':1e3, 'KB/s':1e3, 'MB/s':1e6, 'GB/s':1e9, 'bit/s':1 / 8, 'kbit/s':125, 'Mbit/s':125e3, 'Gbit/s':125e6};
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
const moreInfo = (el, entityId) => { if (entityId) el.dispatchEvent(new CustomEvent('hass-more-info', {bubbles: true, composed: true, detail: {entityId}})); };
const EDITOR_CSS = `.hx-up{display:flex;align-items:center;gap:10px;margin:0 0 12px}.hx-up button{cursor:pointer;border:1px solid var(--primary-color);background:transparent;color:var(--primary-color);border-radius:8px;padding:8px 12px;font:inherit}.hx-up span{font-size:12px;color:var(--secondary-text-color)}.hx-ed{display:block}.hx-ed ha-form{display:block;margin-bottom:6px}`;
const numOf = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; return parseFloat(s.state); };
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
const SEL = arr => ({select:{mode:'dropdown', options:arr.map(a => ({value:a[0], label:a[1]}))}});
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'product_image', selector:TXT}
];
const pn = v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; };
const DFLT = {show_image_collapsed:false, accent:'green', photo_bg:'dark', product_height:120, default_state:'expanded'};
const fint = v => isNaN(v) ? '—' : Number(v).toLocaleString('fr-FR', {maximumFractionDigits: 0});
const TRUEDEF = ['collapsible'];
const arr = v => v == null || v === '' ? [] : (Array.isArray(v) ? v : String(v).split(',').map(x => x.trim()).filter(Boolean));
const reOf = v => { if (!v) return null; try { return new RegExp(v, 'i'); } catch (e) { return null; } };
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
const devEnts = (hass, did, plat) => {
  const E = hass.entities || {}, T = {}, all = [];
  Object.keys(E).forEach(id => { const e = E[id]; if (e.device_id !== did || (plat && e.platform !== plat)) return; all.push(id); if (e.translation_key && !T[e.translation_key]) T[e.translation_key] = id; });
  return {T, all};
};
const devName = (hass, did) => { const d = (hass.devices || {})[did] || {}; return d.name_by_user || d.name || ''; };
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
      const key = this.constructor.KEY + ':' + (c.name || ''); let cl = c.default_state === 'collapsed';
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
const BASE_LABELS = {name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', entity:'Une entité de l’appareil (auto si vide)', product_image:'Image / photo (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée', collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial'};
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
const APP_DFLT = {photo_bg:'dark', product_height:120, default_state:'expanded', show_image_collapsed:false};
const POOL_CSS = `
.gz{display:flex;flex-direction:column;gap:12px}
.gzr{display:flex;flex-direction:column;gap:5px;cursor:pointer;padding:2px 0}
.gzr .h{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.gzr .h span{display:inline-flex;align-items:center;gap:6px;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#7b8ba0}
.gzr .h span ha-icon{--mdc-icon-size:15px;color:var(--c)}
.gzr .h b{font-size:15px;font-weight:800;color:var(--c);text-shadow:0 0 10px color-mix(in srgb,var(--c) 45%,transparent)}
.gzr .h b small{font-size:10px;font-weight:600;color:#93a9c0;margin-left:3px;text-shadow:none}
.sc{position:relative;height:8px;border-radius:4px;background:rgba(255,255,255,.07)}
.sc .w{position:absolute;top:0;bottom:0;border-radius:4px;background:color-mix(in srgb,${P.amber} 30%,transparent)}
.sc .ok{position:absolute;top:0;bottom:0;border-radius:4px;background:color-mix(in srgb,${P.green} 45%,transparent);box-shadow:0 0 8px color-mix(in srgb,${P.green} 40%,transparent)}
.sc .nd{position:absolute;top:-3px;width:4px;height:14px;margin-left:-2px;border-radius:2px;background:#fff;box-shadow:0 0 8px var(--c),0 0 2px #000}
.gzr .lim{display:flex;justify-content:space-between;font-size:9.5px;color:#6a86a3}
.gzr.na{opacity:.45;cursor:default}
.adv{display:flex;flex-direction:column;gap:6px}
.c14{display:flex;flex-direction:column;gap:8px;padding:10px 12px 8px;border-radius:12px;background:linear-gradient(180deg,#141b2a,#0b1019);border:1px solid rgba(255,255,255,.07)}
.c14 .rd{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-height:20px}
.c14 .rd span{display:inline-block;font-size:10.5px;font-weight:600;letter-spacing:.04em;color:#93a9c0}
.c14 .rd span::first-letter{text-transform:uppercase}
.c14 .rd b{font-size:15px;font-weight:800;color:var(--c);text-shadow:0 0 12px color-mix(in srgb,var(--c) 50%,transparent)}
.c14 .rd b small{font-size:10px;font-weight:600;color:#93a9c0;margin-left:3px;text-shadow:none}
.c14 .pl{position:relative;height:104px;margin:0 0 0 30px}
.c14 .gl{position:absolute;left:0;right:0;height:0;border-top:1px solid rgba(255,255,255,.05)}
.c14 .gl span{position:absolute;right:100%;margin-right:6px;transform:translateY(-50%);font-size:9px;color:#56708c;white-space:nowrap}
.c14 .av{position:absolute;left:0;right:0;height:0;border-top:1px dashed color-mix(in srgb,var(--c) 55%,transparent);z-index:1;pointer-events:none}
.c14 .av span{position:absolute;right:0;bottom:2px;font-size:9px;font-weight:700;color:var(--c);opacity:.85}
.c14 .cs{position:absolute;inset:0;display:flex;align-items:flex-end;gap:2px}
.c14 .b{flex:1;height:100%;display:flex;align-items:flex-end;justify-content:center;cursor:pointer;border-radius:6px;transition:background .15s}
.c14 .b:hover,.c14 .b.on{background:rgba(255,255,255,.035)}
.c14 .b i{display:block;width:58%;max-width:16px;min-height:3px;border-radius:5px 5px 2px 2px;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 95%,#fff) 0%,var(--c) 35%,color-mix(in srgb,var(--c) 18%,transparent) 100%);opacity:.75;transition:opacity .15s,box-shadow .15s}
.c14 .b.on i{opacity:1;box-shadow:0 0 12px color-mix(in srgb,var(--c) 70%,transparent)}
.c14 .b.td i{opacity:1;background:linear-gradient(180deg,#fff 0%,var(--c) 30%,color-mix(in srgb,var(--c) 25%,transparent) 100%);box-shadow:0 0 14px color-mix(in srgb,var(--c) 60%,transparent)}
.c14 .b.z i{background:rgba(255,255,255,.1);box-shadow:none}
.c14 .xl{display:flex;gap:2px;margin-left:30px}
.c14 .xl span{flex:1;display:flex;flex-direction:column;align-items:center;font-size:8.5px;line-height:1.25;color:#56708c}
.c14 .xl span b{font-size:9.5px;font-weight:700;color:#7b8ba0}
.c14 .xl span.td b,.c14 .xl span.td{color:var(--c)}
.bigv{display:flex;align-items:baseline;gap:6px;font-size:30px;font-weight:800;line-height:1;color:var(--c);text-shadow:0 0 16px color-mix(in srgb,var(--c) 50%,transparent);cursor:pointer}
.bigv small{font-size:12px;font-weight:600;color:#93a9c0;text-shadow:none}
.ch2{display:flex;flex-wrap:wrap;gap:6px}
.ch2 button{cursor:pointer;padding:6px 11px;border-radius:16px;font:inherit;font-size:11.5px;font-weight:600;color:#93a9c0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1)}
.ch2 button.on{color:var(--acc);border-color:color-mix(in srgb,var(--acc) 60%,transparent);background:color-mix(in srgb,var(--acc) 14%,transparent)}
.ch2 button[disabled]{opacity:.4;cursor:default}
.lbl2{font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#7b8ba0}
`;
const cfgEnts = (h, c, map) => {
  const T = {}, all = [];
  Object.keys(map).forEach(k => { const id = c[k] === undefined ? map[k] : c[k]; if (id) { T[k] = id; all.push(id); } });
  return {T, all};
};
const midnight = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const onHours = async (hass, id, t0) => {
  const r = await hass.callWS({type: 'history/history_during_period', start_time: t0.toISOString(), end_time: new Date().toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true, significant_changes_only: false});
  const L = (r && r[id]) || []; let on = 0, last = null, lt = t0.getTime();
  L.forEach(x => { const t = x.lu != null ? x.lu * 1000 : (x.lc != null ? x.lc * 1000 : Date.parse(x.last_updated || x.last_changed)), s = x.s !== undefined ? x.s : x.state; const tt = Math.max(t, t0.getTime()); if (last === 'on') on += tt - lt; last = s; lt = tt; });
  if (last === 'on') on += Date.now() - lt;
  return on / 3600e3;
};
const statChange = async (hass, id, period) => {
  const r = await hass.callWS({type: 'recorder/statistic_during_period', statistic_id: id, calendar: {period}, types: ['change']});
  return r && r.change != null ? r.change : NaN;
};
const statDaily = async (hass, id, days) => {
  const s = midnight(); s.setDate(s.getDate() - days + 1);
  const r = await hass.callWS({type: 'recorder/statistics_during_period', start_time: s.toISOString(), statistic_ids: [id], period: 'day', types: ['change']});
  const L = (r && r[id]) || [], out = [];
  for (let i = 0; i < days; i++) { const d = new Date(s); d.setDate(s.getDate() + i); out.push({t: d.getTime(), v: 0}); }
  L.forEach(x => { const t = typeof x.start === 'number' ? x.start : Date.parse(x.start); const i = Math.round((t - s.getTime()) / 864e5); if (i >= 0 && i < days && x.change != null) out[i].v = x.change; });
  return out;
};
const ago2 = t => { const m = (Date.now() - t) / 60000; return m < 60 ? fr(m, 0) + ' min' : m < 1440 ? fr(m / 60, 0) + ' h' : fr(m / 1440, 0) + ' j'; };
const dayFmt = t => { const d = new Date(t), td = midnight().getTime(); return t >= td ? 'aujourd’hui ' + hhmm(t) : t >= td - 864e5 ? 'hier ' + hhmm(t) : d.toLocaleDateString('fr-FR', {day: 'numeric', month: 'short'}) + ' ' + hhmm(t); };
class NeonPoolBase extends NeonAppBase {
  _build() {
    super._build();
    const st = this.shadowRoot.querySelector('style'); if (st) st.textContent += FS(POOL_CSS);
    if (!this._lisH) { this._lisH = true; this.shadowRoot.addEventListener('click', e => { const m = e.target.closest && e.target.closest('[data-h]'); if (m) this._hist(m.dataset.h); }); }
  }
  _hist() {}
}

/* ===== primitives ===== */
try { (() => {
const uid = () => 'a' + Math.random().toString(36).slice(2, 9);
const dkey = d => { const x=new Date(d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); };
const PER = {today:[0,0], yesterday:[1,1], '7d':[0,6], '30d':[0,29], week:[0,6], month:[0,29]};
const DEFAULT_FONT = "ui-monospace,SFMono-Regular,'JetBrains Mono',Menlo,Consolas,monospace";
const sz = v => (v===undefined||v===null) ? null : (typeof v==='number' ? v+'px' : String(v));
const safeCss = v => String(v).replace(/"/g,"'").replace(/[;}<>]/g,'');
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
})(); } catch (e) { console.error('neonart-cards [primitives]', e); }

/* ===== room ===== */
try { (() => {
if (customElements.get('neonart-room-card')) return;
const ent = e => (typeof e === 'string') ? {entity: e} : Object.assign({}, e || {});
const uniq = a => { const s = new Set(); return a.filter(o => o.entity && !s.has(o.entity) && s.add(o.entity)); };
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
class HestiaRoomCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); this._built = false; }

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
    this._c = Object.assign({accent: 'cyan', image_height: 150}, config, {
      lights: uniq(L), covers: uniq(C), air,
      openings: uniq([].concat(config.openings || [], config.window_sensors || []).map(ent)),
      alarms: uniq((config.alarm_sensors || []).map(ent))
    });
    this._tracked = [].concat(this._c.lights, this._c.covers, this._c.openings, this._c.alarms, air)
      .map(o => o.entity).concat([config.temp_sensor, config.humid_sensor, config.image_entity, config.alarm_panel].filter(Boolean));
    this._built = false; this._objs = null; this._batMap = null; this.shadowRoot.innerHTML = '';
    if (this._hass) this.hass = this._hass;
  }

  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    if (!this._built) { this._build(); this._built = true; }
    if (!this._batMap) this._resolveBatteries();
    const objs = this._tracked.concat(this._batList || []).map(e => h.states[e]);
    if (this._objs && objs.every((o, i) => o === this._objs[i])) return;
    this._objs = objs;
    this._update();
  }

  getCardSize() { return 4; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }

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
    if (c.lights.length) body += sec('lt', 'Éclairage', `<div class="lts">${c.lights.map((o, i) => `<div class="lt" data-lt="${i}"><div class="lt-h"><ha-icon></ha-icon><span class="lt-st"></span></div><div class="lt-n"></div><input class="sl" type="range" min="1" max="100" step="1"></div>`).join('')}</div>`);
    if (c.covers.length) body += sec('cv', 'Volets', `<div class="cvs">${c.covers.map((o, i) => `<div class="cv" data-cv="${i}"><div class="cv-h"><ha-icon icon="mdi:window-shutter"></ha-icon><div class="cv-t"><div class="cv-n"></div><div class="cv-s"></div></div><div class="bt"><button data-a="open_cover" title="Ouvrir"><ha-icon icon="mdi:arrow-up"></ha-icon></button><button data-a="stop_cover" title="Stop"><ha-icon icon="mdi:stop"></ha-icon></button><button data-a="close_cover" title="Fermer"><ha-icon icon="mdi:arrow-down"></ha-icon></button></div></div><input class="sl" type="range" min="0" max="100" step="1"></div>`).join('')}</div>`);
    if (c.air.length) body += sec('aq', 'Qualité de l’air', `<div class="aqs">${c.air.map((o, i) => `<div class="aq" data-aq="${i}"><div class="aq-l">${esc(o.label)}</div><div class="aq-v">—</div><div class="aq-k"></div><div class="aq-b"><i style="width:0"></i></div></div>`).join('')}</div>`);

    const qb = (k, i, ic) => `<button class="qb" data-q${k}="${i}"><ha-icon icon="${ic}"></ha-icon><span></span></button>`;
    const quick = c.collapsible && ((c.quick_lights && c.lights.length) || (c.quick_covers && c.covers.length))
      ? `<div class="quick${c.quick_style === 'bar' ? ' bar' : ''}">${c.quick_lights ? c.lights.map((o, i) => qb('l', i, 'mdi:lightbulb-outline')).join('') : ''}${c.quick_covers ? c.covers.map((o, i) => qb('c', i, 'mdi:window-shutter')).join('') : ''}</div>` : '';
    R.innerHTML = `<style>${FS(CSS)}</style><ha-card style="--acc:${col(c.accent)};--hh:${Number(c.image_height) || 150}px;--ip:${esc(c.image_position || '50% 50%')}">
      <div class="hero${c.collapsible ? ' clk' : ''}" data-hero><div class="bg ${c.image ? 'on' : 'np'}" data-bg></div><div class="shade"></div>
        <div class="top"><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:home-outline')}"></ha-icon></div>
          <div class="tx"><div class="ttl">${esc(c.name || '')}</div><div class="sub" data-sub></div></div>
          <div class="al" data-al-top></div>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
        <div class="env" data-env></div></div>
      ${quick}<div class="body">${body}</div></ha-card>`;

    if (c.image) loadImg(this, c.image, u => { R.querySelector('[data-bg]').style.backgroundImage = `url("${String(u).replace(/"/g, '%22')}")`; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      let key = 'hrc:' + (c.name || ''), st = c.default_state === 'collapsed';
      try { const v = localStorage.getItem(key); if (v !== null) st = v === '1'; } catch (e) {}
      card.classList.toggle('col', st);
      R.querySelector('[data-hero]').addEventListener('click', () => {
        const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {}
      });
    }
    c.openings.forEach((o, i) => R.querySelector(`[data-op="${i}"]`).addEventListener('click', () => this._more(o.entity)));
    R.querySelector('[data-env]').addEventListener('click', e => { const p = e.target.closest('[data-k]'); if (p) { e.stopPropagation(); this._chart(p.dataset.k); } });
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
      const moving = st === 'opening' || st === 'closing', cc = moving ? P.cyan : p === 0 ? P.grey : P.amber;
      el.className = 'cv' + (un(s) ? ' un' : ''); el.style.setProperty('--cc', cc);
      set(el.querySelector('.cv-n'), 'textContent', nm(o, s));
      set(el.querySelector('.cv-s'), 'textContent', moving ? COVER_ST[st] : (p === null ? (COVER_ST[st] || st) : p === 0 ? 'Fermé' : p === 100 ? 'Ouvert' : fr(p) + ' % ouvert'));
      el.querySelectorAll('button').forEach(b => b.classList.toggle('act', (b.dataset.a === 'open_cover' && st === 'opening') || (b.dataset.a === 'close_cover' && st === 'closing')));
      const sl = el.querySelector('input'); sl.style.setProperty('--sc', cc); sl.style.display = (a.current_position === undefined) ? 'none' : '';
      if (!sl._drag && p !== null) { sl.value = p; sl.style.setProperty('--p', p + '%'); }
      const q = R.querySelector(`[data-qc="${i}"]`);
      if (q) { const open = p === null ? st === 'open' : p > 0; q.className = 'qb' + (open || moving ? ' on' : '') + (un(s) ? ' un' : ''); q.style.setProperty('--qc', moving ? P.cyan : P.amber);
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
    const env = [], T = S(c.temp_sensor), H = S(c.humid_sensor);
    if (T && !un(T)) { const t = parseFloat(T.state), cc = t < 17 ? P.blue : t <= 25 ? P.green : t <= 28 ? P.amber : P.red; env.push(`<span class="pill" data-k="t" style="--c:${cc}"><ha-icon icon="mdi:thermometer"></ha-icon><b>${fr(t, 1)}</b><small>${esc(T.attributes.unit_of_measurement || '°C')}</small></span>`); }
    if (H && !un(H)) { const x = parseFloat(H.state), cc = (x < 30 || x > 70) ? P.red : (x < 40 || x > 60) ? P.amber : P.cyan; env.push(`<span class="pill" data-k="h" style="--c:${cc}"><ha-icon icon="mdi:water-percent"></ha-icon><b>${fr(x, 0)}</b><small>%</small></span>`); }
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
    set(R.querySelector('[data-sub]'), 'textContent', c.subtitle || sub.join(' · '));
  }
}
const LABELS = {
  name:'Nom', icon:'Icône', subtitle:'Sous-titre (sinon automatique)', image:'Photo de la pièce (chemin /local/…, URL ou média)',
  image_entity:'Entité de la photo (N&B quand éteinte)', accent:"Couleur d'accent", image_height:'Hauteur de la photo',
  image_position:'Position de la photo (ex. 50% 40%)', temp_sensor:'Capteur de température', humid_sensor:"Capteur d'humidité",
  alarm_panel:"Panneau d'alarme", collapsible:'Carte repliable', quick_lights:'Repliée : garder les lumières (bouton)', quick_covers:'Repliée : garder les volets (bouton)', quick_style:'Style des boutons repliés', default_state:'État initial', air:"Qualité de l'air",
  pm25:'PM2.5', pm10:'PM10', voc:'COV (indice VOC)', co2:'CO₂', hcho:'HCHO', entity:'Entité', type:'Type',
  battery:'Pile (auto-détectée si vide)', battery_low:'Seuil de pile faible'
};
const MAIN_KEYS = ['name','icon','subtitle','image','image_entity','accent','image_height','image_position','temp_sensor','humid_sensor','alarm_panel','battery_low','collapsible','default_state','quick_lights','quick_covers','quick_style'];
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
  {name:'alarm_panel', selector:{entity:{domain:'alarm_control_panel'}}},
  {name:'battery_low', selector:{number:{min:5, max:50, step:5, mode:'box', unit_of_measurement:'%'}}},
  {type:'grid', name:'', schema:[
    {name:'collapsible', selector:{boolean:{}}},
    {name:'default_state', selector:{select:{mode:'dropdown', options:[{value:'expanded', label:'Déplié'}, {value:'collapsed', label:'Replié'}]}}}]},
  {type:'grid', name:'', schema:[
    {name:'quick_lights', selector:{boolean:{}}},
    {name:'quick_covers', selector:{boolean:{}}}]},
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
const EDITOR_CSS = `
.hx-up{display:flex;align-items:center;gap:10px;margin:0 0 12px}.hx-up button{cursor:pointer;border:1px solid var(--primary-color);background:transparent;color:var(--primary-color);border-radius:8px;padding:8px 12px;font:inherit}.hx-up span{font-size:12px;color:var(--secondary-text-color)}
.hx-ed{display:block}.hx-ed ha-form{display:block;margin-bottom:6px}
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
class HestiaRoomCardEditor extends HTMLElement {
  setConfig(c) {
    const same = JSON.stringify(c) === this._last;
    this._config = c;
    if (!same || !this._rendered) this._render();
  }
  set hass(h) { this._hass = h; this.querySelectorAll('ha-form').forEach(f => { f.hass = h; }); if (this._config && !this._rendered) this._render(); }
  _fire(c) { this._config = c; this._last = JSON.stringify(c); this.dispatchEvent(new CustomEvent('config-changed', {detail:{config:c}, bubbles:true, composed:true})); }
  _items(key) { return (this._config[key] || []).map(x => typeof x === 'string' ? {entity:x} : Object.assign({}, x)); }
  _setItems(key, items, rerender) {
    const c = Object.assign({}, this._config);
    if (items.length) c[key] = items.map(compact); else delete c[key];
    this._fire(c); if (rerender) this._render();
  }
  _mainData() {
    const c = this._config, d = {};
    MAIN_KEYS.forEach(k => { if (c[k] !== undefined) d[k] = c[k]; });
    if (d.accent === undefined) d.accent = 'cyan';
    if (d.image_height === undefined) d.image_height = 150;
    if (d.default_state === undefined) d.default_state = 'expanded';
    if (d.battery_low === undefined) d.battery_low = 20;
    d.air = {};
    Object.keys(c.air || {}).forEach(k => { const v = c.air[k]; d.air[k] = (v && typeof v === 'object') ? v.entity : v; });
    return d;
  }
  _mainChanged(value) {
    const c = Object.assign({}, this._config), prev = this._config.air || {}, out = {};
    MAIN_KEYS.forEach(k => { const v = value[k]; if (v === undefined || v === null || v === '' || ((k === 'collapsible' || k === 'quick_lights' || k === 'quick_covers') && !v)) delete c[k]; else c[k] = v; });
    Object.keys(prev).forEach(k => { if (AIR_KEYS.indexOf(k) < 0) out[k] = prev[k]; });
    const va = value.air || {};
    AIR_KEYS.forEach(k => { const e = va[k]; if (!e) return; const p = prev[k]; out[k] = (p && typeof p === 'object') ? Object.assign({}, p, {entity:e}) : e; });
    if (Object.keys(out).length) c.air = out; else delete c.air;
    this._fire(c);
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
  _form(schema, data, onChange) {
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
    this._rendered = true; this.innerHTML = '';
    const root = document.createElement('div'); root.className = 'hx-ed';
    const st = document.createElement('style'); st.textContent = EDITOR_CSS; root.appendChild(st);
    const c = this._config;
    if ((c.controls && c.controls.length) || (c.window_sensors && c.window_sensors.length)) {
      const m = document.createElement('div'); m.className = 'hx-mig';
      const s = document.createElement('span'); s.textContent = 'Clés OneLine détectées (controls / window_sensors) : les migrer vers les listes ci-dessous ?'; m.appendChild(s);
      m.appendChild(this._btn('Migrer', 'mdi:swap-horizontal', () => this._migrate())); root.appendChild(m);
    }
    const iImg = MAIN.findIndex(x => x.name === 'image');
    const part = sc => { const ks = []; sc.forEach(x => x.type === 'grid' ? x.schema.forEach(y => ks.push(y.name)) : ks.push(x.name)); return v => { const d = Object.assign({}, this._mainData()); ks.forEach(k => { d[k] = v[k]; }); this._mainChanged(d); }; };
    root.appendChild(this._form(MAIN.slice(0, iImg + 1), this._mainData(), part(MAIN.slice(0, iImg + 1))));
    root.appendChild(uploadRow(this, 'Envoyer la photo de la pièce…', id => { this._mainChanged(Object.assign({}, this._mainData(), {image: id})); this._render(); }));
    root.appendChild(this._form(MAIN.slice(iImg + 1), this._mainData(), part(MAIN.slice(iImg + 1))));
    LISTS.forEach(L => {
      const items = this._items(L.key), sec = document.createElement('div'); sec.className = 'hx-sec';
      const hd = document.createElement('div'); hd.className = 'hx-hd';
      const ic = document.createElement('ha-icon'); ic.setAttribute('icon', L.icon); hd.appendChild(ic);
      const t = document.createElement('span'); t.textContent = L.title; hd.appendChild(t);
      const n = document.createElement('small'); n.textContent = items.length; hd.appendChild(n); sec.appendChild(hd);
      items.forEach((it, i) => {
        const row = document.createElement('div'); row.className = 'hx-row';
        row.appendChild(this._form(rowSchema(L), it, v => { const a = this._items(L.key); a[i] = clean(v); this._setItems(L.key, a, false); }));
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
customElements.define('neonart-room-card', HestiaRoomCard);
customElements.define('neonart-room-card-editor', HestiaRoomCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-room-card', name: 'NeonArt Room Card', description: 'Carte pièce néon : photo, éclairage, volets, ouvrants, alarme, température, humidité, qualité de l’air'});
})(); } catch (e) { console.error('neonart-cards [room]', e); }

/* ===== switch — NeonArt Switch Card — monitoring d'un switch réseau (ports, vitesse, débits) ===== */
try { (() => {
if (customElements.get('neonart-switch-card')) return;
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
  static getConfigElement() { return document.createElement('neonart-switch-card-editor'); }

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
      console.error('neonart-switch-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-switch-card : ' + String(err && err.message || err).replace(/</g, '&lt;') + '</ha-card>';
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
customElements.define('neonart-switch-card', HestiaSwitchCard);
customElements.define('neonart-switch-card-editor', HestiaSwitchCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-switch-card', name: 'NeonArt Switch Card', description: 'Monitoring d’un switch réseau : photo, LED de ports (vitesse), débits ↓/↑, historique'});
})(); } catch (e) { console.error('neonart-cards [switch]', e); }

/* ===== homelab — NeonArt Homelab Card — monitoring Proxmox (hôte, VM, conteneurs) ===== */
try { (() => {
if (customElements.get('neonart-homelab-card')) return;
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
const ACT = {
  start:    {icon:'mdi:play',          c:P.green,   label:'Démarrer'},
  restart:  {icon:'mdi:restart',       c:P.amber,   label:'Redémarrer'},
  shutdown: {icon:'mdi:power',         c:P.red,     label:'Arrêter (propre)'},
  stop:     {icon:'mdi:stop',          c:P.red,     label:'Arrêter (forcé)'}
};
class HestiaHomelabCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); this._nr = {}; }
  static getStubConfig() { return {name: 'Homelab'}; }
  static getConfigElement() { return document.createElement('neonart-homelab-card-editor'); }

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
      console.error('neonart-homelab-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-homelab-card : ' + esc(err && err.message || err) + '</ha-card>';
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
const MAIN_KEYS = ['name','icon','subtitle','accent','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','node','show_node_actions','show_backup','show_storages','temp_entity','sensors','net_rx','net_tx','show_guests','hide_stopped','sort','stop_mode','confirm_actions'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', product_image:'Photo du serveur (chemin /local/…, URL ou média)', product_height:'Hauteur de la photo', photo_bg:'Fond de la photo', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', node:'Nom du nœud Proxmox (auto si vide)', show_node_actions:'Boutons redémarrer / arrêter l’hôte', show_backup:'Afficher les sauvegardes', show_storages:'Afficher les stockages',
  temp_entity:'Capteur de température CPU (optionnel)', sensors:'Capteurs supplémentaires : température, énergie, puissance… (clic = historique)', net_rx:'Capteur débit entrant de l’hôte (optionnel)', net_tx:'Capteur débit sortant de l’hôte (optionnel)',
  show_guests:'Afficher les VM / conteneurs', hide_stopped:'Masquer les machines arrêtées', sort:'Tri des machines', stop_mode:'Type d’arrêt', confirm_actions:'Demander confirmation avant redémarrer / arrêter', hidden_guests:'Machines masquées', guests:'Noms personnalisés'
};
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
const DFLT = {show_image_collapsed:false, accent:'cyan', photo_bg:'light', product_height:140, default_state:'expanded', sort:'vmid', stop_mode:'shutdown'};
const TRUEDEF = ['collapsible','show_node_actions','show_backup','show_storages','show_guests','confirm_actions'];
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
customElements.define('neonart-homelab-card', HestiaHomelabCard);
customElements.define('neonart-homelab-card-editor', HestiaHomelabCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-homelab-card', name: 'NeonArt Homelab Card', description: 'Monitoring Proxmox : hôte (CPU, RAM, disque, sauvegardes, réseau), VM/CT avec actions, photo du serveur'});
})(); } catch (e) { console.error('neonart-cards [homelab]', e); }

/* ===== router — NeonArt Router Card — monitoring routeur / Freebox (WAN, LAN, débits, températures) ===== */
try { (() => {
if (customElements.get('neonart-router-card')) return;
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
.led{display:inline-block;flex:0 0 auto;width:8px;height:8px;border-radius:50%;background:#2a3446;box-shadow:inset 0 0 2px rgba(0,0,0,.6)}
.led.on{background:var(--lc);box-shadow:0 0 7px var(--lc),0 0 2px var(--lc)}
.led.bl{animation:lb var(--bd,1s) ease-in-out infinite}
@keyframes lb{0%,100%{opacity:1}50%{opacity:.15;box-shadow:none}}
@media (prefers-reduced-motion:reduce){.led.bl{animation:none}}
.nm{display:flex;align-items:baseline;gap:6px;min-width:0}
.nm b{font-size:11px;color:#7b8ba0;font-weight:700;min-width:16px}
.nm span{font-size:12px;font-weight:600;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.empty{padding:20px;text-align:center;color:#7b8ba0;font-size:12px}
`;
const CSS2 = `
.col .body{display:flex}.col .body>:not(.prod):not(.env):not([data-main]){display:none}.col:not(.sic) .prod{display:none}.col [data-main]>.sect.list,.col [data-main]>.sect.list~*{display:none}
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
.gt{display:flex;align-items:center;gap:8px;min-width:0}
.gt .nm{flex:1}
.bdg{font-style:normal;font-size:9.5px;font-weight:700;letter-spacing:.06em;padding:2px 6px;border-radius:6px;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
`;
const toBps = (v, unit) => { const f = UNIT_BPS[unit]; return v * (f === undefined ? 1e3 : f); };
const UN = {mbit:['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s'], mbyte:['o/s', 'Ko/s', 'Mo/s', 'Go/s']};
const fmtRate = (Bps, mode) => {
  const m = mode === 'mbyte' ? 'mbyte' : 'mbit', names = UN[m];
  if (!(Bps > 0)) return {v:'0', u:names[1]};
  const base = m === 'mbyte' ? Bps : Bps * 8; let i = 0; while (i < 3 && base >= Math.pow(1000, i + 1)) i++;
  const v = base / Math.pow(1000, i);
  return {v:fr(v, v < 10 ? 2 : v < 100 ? 1 : 0), u:names[i]};
};
const rateOf = s => { const v = numOf(s); return isNaN(v) ? NaN : toBps(v, (s.attributes || {}).unit_of_measurement || 'kB/s'); };
const fmtUptime = v => {
  if (!v) return '';
  const t = /^\d{4}-\d\d-\d\dT/.test(String(v)) ? Date.parse(v) : NaN; if (isNaN(t)) return String(v);
  const sec = (Date.now() - t) / 1000; if (!isFinite(sec) || sec < 0) return '';
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60);
  return d ? d + ' j ' + h + ' h' : h ? h + ' h ' + m + ' min' : m + ' min';
};
const tcol = t => t >= 80 ? P.red : t >= 70 ? P.amber : t >= 55 ? P.cyan : P.green;
const discoverRouter = (hass, cfg) => {
  const E = hass.entities || {}, D = hass.devices || {}, S = hass.states || {};
  let did = cfg.entity && E[cfg.entity] ? E[cfg.entity].device_id : '';
  if (!did) Object.keys(E).some(id => E[id].platform === 'freebox' && E[id].translation_key === 'rate_down' && (did = E[id].device_id));
  if (!did) return null;
  const R = {did, name: (D[did] || {}).name_by_user || (D[did] || {}).name || 'Routeur', rate_down:'', rate_up:'', temps:[], fans:[], disks:[], reboot:'', wifi:'', raid:'', tracker:'', wan:'', ip:'', clients:[]};
  Object.keys(E).forEach(id => {
    const e = E[id], dom = id.split('.')[0], s = S[id], u = s && s.attributes ? s.attributes.unit_of_measurement : '';
    if (e.platform === 'freebox' && e.device_id === did) {
      if (e.translation_key === 'rate_down') R.rate_down = id;
      else if (e.translation_key === 'rate_up') R.rate_up = id;
      else if (dom === 'sensor' && u === 'rpm') R.fans.push(id);
      else if (dom === 'sensor' && u === '°C') (/disque|disk/i.test(id) ? R.disks : R.temps).push(id);
      else if (dom === 'button' && s && s.attributes.device_class === 'restart') R.reboot = id;
      else if (e.translation_key === 'wifi') R.wifi = id;
      else if (e.translation_key === 'raid_degraded') R.raid = R.raid || id;
      else if (dom === 'device_tracker') R.tracker = id;
    } else if (e.platform === 'freebox' && dom === 'device_tracker') R.clients.push(id);
    else if (e.platform === 'upnp' && (D[e.device_id] || {}).name === (D[did] || {}).name) { if (e.translation_key === 'wan_status') R.wan = id; else if (e.translation_key === 'external_ip') R.ip = id; }
  });
  R.rate_down = cfg.rx_entity || R.rate_down; R.rate_up = cfg.tx_entity || R.rate_up; R.wan = cfg.wan_entity || R.wan; R.ip = cfg.ip_entity || R.ip;
  R.reboot = cfg.reboot_entity || R.reboot; R.wifi = cfg.wifi_entity || R.wifi;
  [R.temps, R.fans, R.disks, R.clients].forEach(a => a.sort());
  return R;
};
const labelOf = (s, id, dev) => {
  let n = String((s && s.attributes && s.attributes.friendly_name) || id);
  if (dev && n.indexOf(dev) === 0) n = n.slice(dev.length).trim();
  n = n.replace(/^temp[ée]rature\s+/i, '');
  if (/^\d+$/.test(n)) n = 'Capteur ' + n;
  return n.charAt(0).toUpperCase() + n.slice(1);
};
const ROUTER_CSS = `
.lr{display:flex;align-items:center;gap:10px;padding:7px 4px;border-bottom:1px solid rgba(255,255,255,.06);font-size:12.5px;cursor:pointer}
.lr:hover{background:rgba(255,255,255,.04)}
.lr span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#e6f2ff}
.lr em{font-style:normal;font-size:10.5px;color:#7b8ba0;font-weight:700}
.lr.on em{color:#2bff88}
.kv .ip{font-weight:700;color:#e6f2ff;letter-spacing:.02em}
.ab.on{background:color-mix(in srgb,var(--c) 22%,transparent)}
.fan{animation:spin var(--fd,2s) linear infinite;display:inline-flex}
@keyframes spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.fan{animation:none}}
`;
const ACT = {
  reboot: {icon:'mdi:restart',  c:P.amber, label:'Redémarrer'},
  wifi:   {icon:'mdi:wifi',     c:P.cyan,  label:'Wi-Fi'}
};
class HestiaRouterCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); this._pk = {}; }
  static getStubConfig(hass) { const r = hass && discoverRouter(hass, {}); return {name: 'Routeur', entity: r ? r.tracker : ''}; }
  static getConfigElement() { return document.createElement('neonart-router-card-editor'); }

  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'cyan', collapsible: true, rate_unit: 'mbit', show_lan: true, show_temps: true, show_fans: true, show_disks: true, confirm_actions: true}, config);
    this._built = false; this._objs = null; this._dk = ''; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      const r = discoverRouter(h, this._c), key = JSON.stringify(r);
      this._r = r;
      if (!this._built || key !== this._dk) { this._dk = key; this._build(); this._built = true; this._objs = null; }
      if (!this._upT) this._upT = setInterval(() => { try { if (this._built) this._update(); } catch (e) {} }, 60000);
      if (!r) return;
      const st = h.states || {}, objs = this._ids().map(i => st[i]);
      if (this._objs && objs.length === this._objs.length && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error('neonart-router-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-router-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); clearInterval(this._upT); this._upT = null; }
  getCardSize() { return 8; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }

  _ids() {
    const r = this._r; if (!r) return [];
    return [r.rate_down, r.rate_up, r.wan, r.ip, r.reboot, r.wifi, r.raid, r.tracker].concat(r.temps, r.fans, r.disks, r.clients).filter(Boolean);
  }

  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2 + ROUTER_CSS)}</style><ha-card style="--acc:${col(c.accent)};--hh:${Number(c.hero_height) || 130}px">
      <div class="hero${c.collapsible ? ' clk' : ''}" data-hero><div class="bg np"></div><div class="shade"></div>
        <div class="top"><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:router-wireless')}"></ha-icon></div>
          <div class="tx"><div class="ttl">${esc(c.name || (this._r && this._r.name) || 'Routeur')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      </div>
      <div class="body">${c.product_image ? `<div class="prod${c.photo_bg === 'dark' ? ' dk' : ''}" style="--ph:${Number(c.product_height) || 140}px"><img data-prod alt=""></div>` : ''}
        <div class="env" data-env></div><div data-main></div></div></ha-card>`;
    if (c.product_image) loadImg(this, c.product_image, u => { const i = R.querySelector('[data-prod]'); if (i) i.src = u; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'hrc:' + (c.name || 'router'); let cl = c.default_state === 'collapsed';
      try { const v = localStorage.getItem(key); if (v !== null) cl = v === '1'; } catch (e) {}
      card.classList.toggle('col', cl); card.classList.toggle('sic', !!c.show_image_collapsed);
      R.querySelector('[data-hero]').addEventListener('click', () => { const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {} });
    }
    R.querySelector('[data-env]').addEventListener('click', e => { const p = e.target.closest('[data-k]'); if (p) { e.stopPropagation(); this._pill(p.dataset.k); } });
    R.querySelector('[data-st]').addEventListener('click', e => { const p = e.target.closest('[data-k]'); if (p) { e.stopPropagation(); this._pill(p.dataset.k); } });
    R.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-act]');
      if (b) { if (!b.disabled) { e.stopPropagation(); this._act(b.dataset.act); } return; }
      const m = e.target.closest && e.target.closest('[data-h]'); if (m) { const [g, i] = m.dataset.h.split('|'); this._hist(g, +i); return; }
      if (e.target.closest && e.target.closest('[data-lan]')) this._lan();
    });
  }

  _m(label, txt, pct, color, sub, hist) {
    const p = isNaN(pct) ? 0 : clamp(pct, 0, 100);
    return `<div class="mt"${hist ? ` data-h="${hist}" title="Historique"` : ''} style="--c:${color}"><div class="h"><span>${esc(label)}</span><b>${txt}</b></div><s><i style="width:${p}%"></i></s><small>${sub || '&nbsp;'}</small></div>`;
  }
  _ab(k, on, dis, title, icon) {
    const a = ACT[k];
    return `<button class="ab${on ? ' on' : ''}" style="--c:${a.c}" data-act="${k}" title="${esc(title || a.label)}" aria-label="${esc(title || a.label)}"${dis ? ' disabled' : ''}><ha-icon icon="${icon || a.icon}"></ha-icon></button>`;
  }
  _peak(key, v, maxCfg) {
    if (maxCfg > 0) return maxCfg * 125e3;
    this._pk[key] = Math.max(isNaN(v) ? 0 : v, (this._pk[key] || 0) * .999, 125e3);
    return this._pk[key];
  }

  _update() {
    const h = this._hass, c = this._c, R = this.shadowRoot, S = h.states, r = this._r, mode = c.rate_unit === 'mbyte' ? 'mbyte' : 'mbit';
    const set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    if (!r) { set(R.querySelector('[data-main]'), '<div class="empty">Routeur introuvable : choisis une entité du routeur dans l’éditeur (intégration Freebox).</div>'); set(R.querySelector('[data-env]'), ''); return; }
    const tr = S[r.tracker], at = (tr && tr.attributes) || {}, wan = S[r.wan], online = wan ? wan.state === 'on' : (tr ? tr.state === 'home' : true);
    const rx = rateOf(S[r.rate_down]), tx = rateOf(S[r.rate_up]), fd = fmtRate(rx, mode), fu = fmtRate(tx, mode);
    const upt = fmtUptime(at.uptime), ip = (S[r.ip] && S[r.ip].state !== 'unknown' && S[r.ip].state !== 'unavailable') ? S[r.ip].state : (at.IPv4 || '');
    const conn = String(at.connection_type || '').toUpperCase();
    const home = r.clients.filter(i => S[i] && S[i].state === 'home').length;
    const tl = r.temps.map(i => ({id: i, v: numOf(S[i])})).filter(x => !isNaN(x.v)), tmax = tl.length ? Math.max.apply(null, tl.map(x => x.v)) : NaN;
    const st = `<span class="st2" data-k="wan" style="--c:${online ? P.green : P.red}">${online ? 'En ligne' : 'Hors ligne'}</span>`;
    const pills = `${conn ? `<span class="pill" style="--c:${P.cyan}"><ha-icon icon="mdi:web"></ha-icon><b>${esc(conn)}</b></span>` : ''}
      ${ip ? `<span class="pill" style="--c:${P.cyan}"><ha-icon icon="mdi:ip-network"></ha-icon><small>WAN</small><b>${esc(ip)}</b></span>` : ''}
      ${at.firmware_version ? `<span class="pill" style="--c:${P.purple}"><ha-icon icon="mdi:chip"></ha-icon><small>FW</small><b>${esc(at.firmware_version)}</b></span>` : ''}
      ${c.show_lan !== false && r.clients.length ? `<span class="pill" data-k="lan" style="--c:${P.purple}"><ha-icon icon="mdi:lan"></ha-icon><b>${home}</b><small>/ ${r.clients.length} appareils</small></span>` : ''}
      ${!isNaN(tmax) ? `<span class="pill" data-k="temp" style="--c:${tcol(tmax)}"><ha-icon icon="mdi:thermometer"></ha-icon><small>Temp</small><b>${fr(tmax, 0)} °C</b></span>` : ''}
      ${upt ? `<span class="pill" data-k="upt" style="--c:${P.blue}"><ha-icon icon="mdi:timer-outline"></ha-icon><small>Uptime</small><b>${esc(upt)}</b></span>` : ''}`;
    set(R.querySelector('[data-env]'), pills);
    set(R.querySelector('[data-st]'), st);
    const rb = S[r.reboot], wf = S[r.wifi], wfOn = wf && wf.state === 'on';
    const acts = (r.reboot ? this._ab('reboot', false, !rb || rb.state === 'unavailable') : '') + (r.wifi ? this._ab('wifi', wfOn, !wf || wf.state === 'unavailable', 'Wi-Fi ' + (wfOn ? '(activé)' : '(désactivé)'), wfOn ? 'mdi:wifi' : 'mdi:wifi-off') : '');
    let html = `<div class="sect">Internet</div><div class="nodep">
      <div class="nbar"><div class="gt"><i class="led ${online ? 'on' : ''}" style="--lc:${online ? P.green : P.red}"></i><div class="nm"><span>${esc(r.name)}</span></div>${conn ? `<i class="bdg" style="--c:${P.cyan}">${esc(conn)}</i>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>
      <div class="g3">${this._m('Descendant', `${isNaN(rx) ? '—' : fd.v} <small style="font-size:10px">${isNaN(rx) ? '' : fd.u}</small>`, rx / this._peak('d', rx, c.max_down) * 100, P.cyan, '', 'rate|0')}${this._m('Montant', `${isNaN(tx) ? '—' : fu.v} <small style="font-size:10px">${isNaN(tx) ? '' : fu.u}</small>`, tx / this._peak('u', tx, c.max_up) * 100, P.magenta, '', 'rate|1')}</div>
      <div class="kv">${r.raid && S[r.raid] && S[r.raid].state === 'on' ? `<span><ha-icon icon="mdi:alert" style="color:${P.red}"></ha-icon><b style="color:${P.red}">RAID dégradé</b></span>` : ''}</div></div>`;
    if (c.show_lan !== false && r.clients.length) {
      html += `<div class="sect list">Réseau local</div><div class="nodep" data-lan style="cursor:pointer" title="Voir les appareils"><div class="nbar"><div class="gt"><i class="led on" style="--lc:${P.purple}"></i><div class="nm"><span>${home} appareil${home > 1 ? 's' : ''} connecté${home > 1 ? 's' : ''}</span></div></div><ha-icon icon="mdi:chevron-right" style="color:#7b8ba0"></ha-icon></div>${this._m('Appareils', `${home} / ${r.clients.length}`, home / r.clients.length * 100, P.purple, '')}</div>`;
    }
    if (c.show_temps !== false && tl.length) {
      html += `<div class="sect list">Températures</div><div class="nodep"><div class="g3">${r.temps.map((i, k) => { const v = numOf(S[i]); return isNaN(v) ? '' : this._m(labelOf(S[i], i, r.name), fr(v, 0) + ' °C', v, tcol(v), '', 'temp|' + k); }).join('')}</div></div>`;
    }
    const fl = r.fans.filter(i => !isNaN(numOf(S[i])));
    if (c.show_fans !== false && fl.length) {
      html += `<div class="sect list">Ventilation</div><div class="nodep"><div class="g3">${r.fans.map((i, k) => { const v = numOf(S[i]); if (isNaN(v)) return ''; const fd2 = v > 0 ? clamp(6000 / v, .3, 4).toFixed(2) + 's' : '0s'; return this._m(labelOf(S[i], i, r.name), `<span class="fan" style="--fd:${fd2};${v > 0 ? '' : 'animation:none'}"><ha-icon icon="mdi:fan" style="--mdc-icon-size:14px;color:${P.cyan}"></ha-icon></span> ${fr(v, 0)} <small style="font-size:10px">tr/min</small>`, v / (c.fan_max || 4000) * 100, v > 0 ? P.cyan : P.red, '', 'fan|' + k); }).join('')}</div></div>`;
    }
    const dl = r.disks.filter(i => !isNaN(numOf(S[i])));
    if (c.show_disks !== false && dl.length) {
      html += `<div class="sect list">Disques</div><div class="nodep"><div class="g3">${r.disks.map((i, k) => { const v = numOf(S[i]); return isNaN(v) ? '' : this._m(labelOf(S[i], i, r.name), fr(v, 0) + ' °C', v, tcol(v + 5), '', 'disk|' + k); }).join('')}</div></div>`;
    }
    set(R.querySelector('[data-main]'), html);
  }

  _pill(k) {
    const r = this._r; if (!r) return;
    if (k === 'wan') return moreInfo(this, r.wan || r.tracker);
    if (k === 'upt') return moreInfo(this, r.tracker);
    if (k === 'lan') return this._lan();
    if (k === 'down') return this._hist('rate', 0);
    if (k === 'up') return this._hist('rate', 1);
    if (k === 'temp') { const S = this._hass.states; let b = 0, m = -1; r.temps.forEach((i, j) => { const v = numOf(S[i]); if (v > m) { m = v; b = j; } }); this._hist('temp', b); }
  }
  _hist(g, idx) {
    const r = this._r, S = this._hass.states, mode = this._c.rate_unit === 'mbyte' ? 'mbyte' : 'mbit';
    const rateConv = e => (v => { const x = parseFloat(v), s = S[e]; return isNaN(x) ? NaN : toBps(x, (s && s.attributes.unit_of_measurement) || 'kB/s'); });
    const fmtR = v => { const f = fmtRate(v, mode); return f.v + ' ' + f.u; };
    let tabs = [];
    if (g === 'rate') tabs = [{label: 'Débit ↓', color: P.cyan, fmt: fmtR, spec: {entities: [r.rate_down], agg: 'avg', conv: rateConv(r.rate_down)}}, {label: 'Débit ↑', color: P.magenta, fmt: fmtR, spec: {entities: [r.rate_up], agg: 'avg', conv: rateConv(r.rate_up)}}];
    else {
      const list = g === 'temp' ? r.temps : g === 'fan' ? r.fans : r.disks, fmt = g === 'fan' ? (v => fr(v, 0) + ' tr/min') : (v => fr(v, 0) + ' °C');
      tabs = list.map((i, k) => ({label: labelOf(S[i], i, r.name), color: g === 'fan' ? P.cyan : tcol(numOf(S[i])), fmt, spec: {entities: [i], agg: 'avg', conv: pn}}));
    }
    tabs = tabs.filter(t => t.spec.entities[0]);
    if (tabs.length) histDialog(this, this._c.name || r.name, tabs, idx);
  }
  _lan() {
    const r = this._r, S = this._hass.states; if (!r || !r.clients.length) return;
    const rows = r.clients.map(i => ({id: i, n: (S[i] && S[i].attributes.friendly_name) || i, on: S[i] && S[i].state === 'home'})).sort((a, b) => (b.on - a.on) || a.n.localeCompare(b.n));
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
    const root = host.attachShadow({mode: 'open'});
    root.innerHTML = `<style>${FS(HIST_CSS + ROUTER_CSS)}</style><div class="ov"><div class="dlg" style="--acc:${col(this._c.accent)}"><div class="dh"><div class="dt">Appareils · ${rows.filter(x => x.on).length} / ${rows.length}</div><button class="x" aria-label="Fermer">✕</button></div>
      ${rows.map(x => `<div class="lr${x.on ? ' on' : ''}" data-e="${esc(x.id)}"><i class="led ${x.on ? 'on' : ''}" style="--lc:${P.green}"></i><span>${esc(x.n)}</span><em>${x.on ? 'EN LIGNE' : 'HORS LIGNE'}</em></div>`).join('')}</div></div>`;
    root.querySelector('style').textContent += '.led{display:inline-block;width:8px;height:8px;border-radius:50%;background:#2a3446;flex:0 0 auto}.led.on{background:var(--lc);box-shadow:0 0 7px var(--lc)}';
    const onKey = e => { if (e.key === 'Escape') close(); }, close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('.x').addEventListener('click', close);
    root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
    root.querySelectorAll('.lr').forEach(el => el.addEventListener('click', () => { close(); moreInfo(this, el.dataset.e); }));
    document.body.appendChild(host);
  }

  _act(k) {
    const r = this._r, S = this._hass.states; if (!r) return;
    const go = () => k === 'reboot' ? this._hass.callService('button', 'press', {entity_id: r.reboot}) : this._hass.callService('switch', 'toggle', {entity_id: r.wifi});
    if (this._c.confirm_actions === false) return go();
    const wfOn = S[r.wifi] && S[r.wifi].state === 'on';
    const title = k === 'reboot' ? 'Redémarrer le routeur' : (wfOn ? 'Désactiver le Wi-Fi' : 'Activer le Wi-Fi');
    const msg = k === 'reboot' ? '<b>Attention :</b> la connexion Internet sera coupée plusieurs minutes pour tout le foyer. Confirmer le redémarrage de <b>' + esc(r.name) + '</b> ?' : (wfOn ? '<b>Attention :</b> les appareils en Wi-Fi seront déconnectés. Désactiver le Wi-Fi de <b>' + esc(r.name) + '</b> ?' : 'Activer le Wi-Fi de <b>' + esc(r.name) + '</b> ?');
    const color = k === 'reboot' ? P.amber : P.cyan;
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
    const root = host.attachShadow({mode: 'open'});
    root.innerHTML = `<style>${FS(CNF_CSS)}</style><div class="ov"><div class="dlg" style="--c:${color}"><div class="dt">${title}</div><div class="dm">${msg}</div><div class="bt"><button data-n>Annuler</button><button class="ok" data-y>Confirmer</button></div></div></div>`;
    const onKey = e => { if (e.key === 'Escape') close(); }, close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('[data-n]').addEventListener('click', close);
    root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
    root.querySelector('[data-y]').addEventListener('click', () => { close(); go(); });
    document.body.appendChild(host);
  }
}
const MAIN_KEYS = ['name','icon','subtitle','accent','entity','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','rate_unit','max_down','max_up','show_lan','show_temps','show_fans','show_disks','confirm_actions'];
const ADV_KEYS = ['wan_entity','ip_entity','rx_entity','tx_entity','reboot_entity','wifi_entity'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', entity:'Une entité du routeur (auto si vide)', product_image:'Photo du routeur (chemin /local/…, URL ou média)', product_height:'Hauteur de la photo', photo_bg:'Fond de la photo', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', rate_unit:'Unité des débits', max_down:'Débit descendant max (Mbit/s, pour la barre)', max_up:'Débit montant max (Mbit/s, pour la barre)',
  show_lan:'Afficher le réseau local', show_temps:'Afficher les températures', show_fans:'Afficher la ventilation', show_disks:'Afficher les disques', confirm_actions:'Demander confirmation avant redémarrer / Wi-Fi',
  wan_entity:'État WAN (binary_sensor)', ip_entity:'IP externe (sensor)', rx_entity:'Débit descendant (sensor)', tx_entity:'Débit montant (sensor)', reboot_entity:'Bouton de redémarrage', wifi_entity:'Interrupteur Wi-Fi', adv:'Entités personnalisées'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'entity', selector:{entity:{}}},
  {name:'product_image', selector:TXT}
];
const MAIN2 = [
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['light','Clair (photo sur fond blanc)'],['dark','Sombre (PNG transparent)']])},
  {name:'show_image_collapsed', selector:{boolean:{}}},
  {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])},
  {name:'rate_unit', selector:SEL([['mbit','bit/s (kbit, Mbit, Gbit)'],['mbyte','octets/s (Ko, Mo, Go)']])},
  {type:'grid', name:'', schema:[{name:'max_down', selector:{number:{min:1, max:100000, step:1, mode:'box'}}}, {name:'max_up', selector:{number:{min:1, max:100000, step:1, mode:'box'}}}]},
  {type:'grid', name:'', schema:[{name:'show_lan', selector:{boolean:{}}}, {name:'show_temps', selector:{boolean:{}}}]},
  {type:'grid', name:'', schema:[{name:'show_fans', selector:{boolean:{}}}, {name:'show_disks', selector:{boolean:{}}}]},
  {name:'confirm_actions', selector:{boolean:{}}},
  {type:'expandable', name:'adv', title:LABELS.adv, schema:[
    {name:'wan_entity', selector:{entity:{domain:'binary_sensor'}}}, {name:'ip_entity', selector:{entity:{domain:'sensor'}}},
    {name:'rx_entity', selector:{entity:{domain:'sensor'}}}, {name:'tx_entity', selector:{entity:{domain:'sensor'}}},
    {name:'reboot_entity', selector:{entity:{domain:'button'}}}, {name:'wifi_entity', selector:{entity:{domain:'switch'}}}]}
];
const DFLT = {show_image_collapsed:false, accent:'cyan', photo_bg:'light', product_height:140, default_state:'expanded', rate_unit:'mbit'};
const TRUEDEF = ['collapsible','show_lan','show_temps','show_fans','show_disks','confirm_actions'];
class HestiaRouterCardEditor extends HTMLElement {
  setConfig(c) { const same = JSON.stringify(c) === this._last; this._config = c; if (!same || !this._rendered) this._render(); }
  set hass(h) { this._hass = h; this.querySelectorAll('ha-form').forEach(f => { f.hass = h; }); if (this._config && !this._rendered) this._render(); }
  _fire(c) { this._config = c; this._last = JSON.stringify(c); this.dispatchEvent(new CustomEvent('config-changed', {detail:{config:c}, bubbles:true, composed:true})); }
  _data() {
    const c = this._config, d = {};
    MAIN_KEYS.forEach(k => { if (c[k] !== undefined) d[k] = c[k]; });
    Object.keys(DFLT).forEach(k => { if (d[k] === undefined) d[k] = DFLT[k]; });
    TRUEDEF.forEach(k => { if (d[k] === undefined) d[k] = true; });
    d.adv = {}; ADV_KEYS.forEach(k => { if (c[k]) d.adv[k] = c[k]; });
    return d;
  }
  _changed(v) {
    const c = Object.assign({}, this._config);
    MAIN_KEYS.forEach(k => {
      const x = v[k];
      if (x === undefined || x === null || x === '' || (TRUEDEF.indexOf(k) >= 0 && x) || (k in DFLT && x === DFLT[k])) delete c[k]; else c[k] = x;
    });
    ADV_KEYS.forEach(k => { const x = (v.adv || {})[k]; if (x) c[k] = x; else delete c[k]; });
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
    root.appendChild(uploadRow(this, 'Envoyer la photo du routeur…', id => { this._changed(Object.assign(this._data(), {product_image: id})); this._render(); }));
    root.appendChild(mk(MAIN2));
    this.appendChild(root);
  }
}
customElements.define('neonart-router-card', HestiaRouterCard);
customElements.define('neonart-router-card-editor', HestiaRouterCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-router-card', name: 'NeonArt Router Card', description: 'Routeur / Freebox : WAN, débits, appareils, températures, ventilation, redémarrage, photo'});
})(); } catch (e) { console.error('neonart-cards [router]', e); }

/* ===== slzb — NeonArt SLZB Card — passerelle SMLIGHT SLZB (1 ou 2 puces Zigbee/Thread) ===== */
try { (() => {
if (customElements.get('neonart-slzb-card')) return;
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
.more{display:flex;flex-direction:column;gap:10px}
`;
const tcol = t => t >= 75 ? P.red : t >= 65 ? P.amber : t >= 50 ? P.cyan : P.green;
const RTYPE = {coordinator:['Zigbee', P.green, 'mdi:zigbee'], router:['Zigbee routeur', P.cyan, 'mdi:zigbee'], thread:['Thread', P.purple, 'mdi:chip'], matter:['Matter', P.blue, 'mdi:chip']};
const MODE = {eth:'Ethernet', wifi:'Wi-Fi', usb:'USB', wifi_eth:'Wi-Fi + Ethernet'};
const idx = id => { const m = /_(\d+)$/.exec(id); return m ? +m[1] : 1; };
const discoverSlzb = (hass, cfg) => {
  const E = hass.entities || {}, D = hass.devices || {}, S = hass.states || {};
  let did = cfg.entity && E[cfg.entity] ? E[cfg.entity].device_id : '';
  if (!did) Object.keys(E).some(id => E[id].platform === 'smlight' && E[id].translation_key === 'core_temperature' && (did = E[id].device_id));
  if (!did) return null;
  const dv = D[did] || {};
  const R = {did, name: dv.name_by_user || dv.name || 'SLZB', model: dv.model || '', sw: dv.sw_version || '', url: dv.configuration_url || '', eth:'', net:'', mode:'', channel:'', core_t:'', core_up:'', core_rb:'', leds:'', night:'', radios:[]};
  const rad = {}, rr = id => rad[idx(id)] || (rad[idx(id)] = {n: idx(id), type:'', temp:'', up:'', rb:''});
  Object.keys(E).forEach(id => {
    const e = E[id]; if (e.platform !== 'smlight' || e.device_id !== did) return;
    const tk = e.translation_key;
    if (tk === 'ethernet') R.eth = id; else if (tk === 'internet') R.net = id; else if (tk === 'device_mode') R.mode = id;
    else if (tk === 'firmware_channel') R.channel = id; else if (tk === 'core_temperature') R.core_t = id;
    else if (tk === 'core_update') R.core_up = id; else if (tk === 'core_restart') R.core_rb = id;
    else if (tk === 'disable_led') R.leds = id; else if (tk === 'night_mode') R.night = id;
    else if (tk === 'zigbee_type') rr(id).type = id; else if (tk === 'zigbee_temperature') rr(id).temp = id;
    else if (tk === 'zigbee_update') rr(id).up = id; else if (tk === 'zigbee_restart') rr(id).rb = id;
  });
  R.radios = Object.keys(rad).map(k => rad[k]).sort((a, b) => a.n - b.n);
  return R;
};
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
.tl .dot{position:absolute;top:7px;right:7px;width:7px;height:7px;border-radius:50%;background:${P.amber};box-shadow:0 0 6px ${P.amber}}
`;
const ACT = {core:{icon:'mdi:restart', c:P.amber}, zb:{icon:'mdi:restart', c:P.amber}, leds:{icon:'mdi:led-on', c:P.cyan}, night:{icon:'mdi:weather-night', c:P.blue}};
class NeonSlzbCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); }
  static getStubConfig(hass) { const r = hass && discoverSlzb(hass, {}); return {name: 'SLZB', entity: r && r.core_t || ''}; }
  static getConfigElement() { return document.createElement('neonart-slzb-card-editor'); }
  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'green', collapsible: true, show_core: true, show_radios: true, show_leds: true, confirm_actions: true}, config);
    this._built = false; this._objs = null; this._dk = ''; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      const r = discoverSlzb(h, this._c), key = JSON.stringify(r);
      this._r = r;
      if (!this._built || key !== this._dk) { this._dk = key; this._build(); this._built = true; this._objs = null; }
      if (!r) return;
      const st = h.states || {}, objs = this._ids().map(i => st[i]);
      if (this._objs && objs.length === this._objs.length && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error('neonart-slzb-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-slzb-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); }
  getCardSize() { return 5; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }
  _ids() {
    const r = this._r; if (!r) return [];
    const a = [r.eth, r.net, r.mode, r.channel, r.core_t, r.core_up, r.core_rb, r.leds, r.night];
    r.radios.forEach(x => a.push(x.type, x.temp, x.up, x.rb));
    return a.filter(Boolean);
  }
  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2 + SLZB_CSS)}</style><ha-card style="--acc:${col(c.accent)}">
      <div class="hd${c.collapsible ? ' clk' : ''}" data-hero><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:zigbee')}"></ha-icon></div>
        <div class="tx"><div class="ttl">${esc(c.name || (this._r && this._r.name) || 'SLZB')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      <div class="body cp">${c.product_image ? `<div class="ph${c.photo_bg === 'light' ? ' lt' : ''}" style="--ph:${Number(c.product_height) || 120}px"><img data-prod alt=""></div>` : ''}
        <div data-main style="display:flex;flex-direction:column;gap:10px"></div></div></ha-card>`;
    if (c.product_image) loadImg(this, c.product_image, u => { const i = R.querySelector('[data-prod]'); if (i) i.src = u; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'hsz:' + (c.name || 'slzb'); let cl = c.default_state === 'collapsed';
      try { const v = localStorage.getItem(key); if (v !== null) cl = v === '1'; } catch (e) {}
      card.classList.toggle('col', cl); card.classList.toggle('sic', !!c.show_image_collapsed);
      R.querySelector('[data-hero]').addEventListener('click', () => { const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {} });
    }
    R.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-act]');
      if (b) { if (!b.disabled) { e.stopPropagation(); this._act(b.dataset.act, b.dataset.n); } return; }
      const m = e.target.closest && e.target.closest('[data-h]'); if (m) { this._hist(m.dataset.h); return; }
      const u = e.target.closest && e.target.closest('[data-e]'); if (u) moreInfo(this, u.dataset.e);
    });
  }
  _btn(k, n, label, on, dis, title, icon) {
    const a = ACT[k];
    return `<button class="bt2${on ? ' on' : ''}" style="--c:${a.c}" data-act="${k}"${n ? ` data-n="${n}"` : ''} title="${esc(title || label)}"${dis ? ' disabled' : ''}><ha-icon icon="${icon || a.icon}"></ha-icon><span>${esc(label)}</span></button>`;
  }
  _tile(icon, label, val, unit, color, attr, dot) {
    return `<div class="tl" style="--c:${color}" ${attr}>${dot ? '<i class="dot" title="Mise à jour disponible"></i>' : ''}<small><ha-icon icon="${icon}"></ha-icon>${esc(label)}</small><b>${val}${unit ? `<em>${unit}</em>` : ''}</b></div>`;
  }
  _ver(S, id) {
    const s = S[id]; if (!s) return {v: '', up: false};
    return {v: s.attributes.installed_version || '', up: s.state === 'on', latest: s.attributes.latest_version || ''};
  }
  _update() {
    const h = this._hass, c = this._c, R = this.shadowRoot, S = h.states, r = this._r;
    const set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    if (!r) { set(R.querySelector('[data-main]'), '<div class="empty">SLZB introuvable : choisis une entité du SLZB dans l’éditeur (intégration SMLIGHT).</div>'); set(R.querySelector('[data-st]'), ''); return; }
    const on = id => id && S[id] && S[id].state === 'on', un = id => !S[id] || S[id].state === 'unavailable';
    const eth = on(r.eth), net = on(r.net), ct = numOf(S[r.core_t]), sc = net ? P.green : P.red;
    const mode = S[r.mode] ? (MODE[S[r.mode].state] || S[r.mode].state) : '';
    const rads = r.radios.map(x => { const t = S[x.type] ? S[x.type].state : ''; const d = RTYPE[t] || [t || 'Puce ' + x.n, P.cyan, 'mdi:chip']; return Object.assign({}, x, {tl: d[0], tc: d[1], ti: d[2], tv: numOf(S[x.temp]), ver: this._ver(S, x.up)}); });
    const core = this._ver(S, r.core_up), multi = rads.length > 1;
    set(R.querySelector('[data-st]'), `<span class="st2" style="--c:${sc}">${net ? 'En ligne' : 'Hors ligne'}</span>`);
    let btns = '';
    if (c.show_core !== false && r.core_rb) btns += this._btn('core', '', 'Cœur', false, un(r.core_rb), 'Redémarrer le SLZB');
    if (c.show_radios !== false) rads.forEach(x => { if (x.rb) btns += this._btn('zb', x.n, x.tl, false, un(x.rb), 'Redémarrer la puce ' + x.n + ' (' + x.tl + ')'); });
    if (c.show_leds !== false) {
      if (r.leds) btns += this._btn('leds', '', 'LED', !on(r.leds), un(r.leds), 'LED ' + (on(r.leds) ? 'éteintes' : 'allumées'), on(r.leds) ? 'mdi:led-off' : 'mdi:led-on');
      if (r.night) btns += this._btn('night', '', 'Nuit', on(r.night), un(r.night), 'Mode nuit des LED ' + (on(r.night) ? '(activé)' : '(désactivé)'));
    }
    let tiles = '';
    if (!isNaN(ct)) tiles += this._tile('mdi:thermometer', 'Temp. cœur', fr(ct, 0), '°C', tcol(ct), 'data-h="core"');
    rads.forEach((x, i) => { if (!isNaN(x.tv)) tiles += this._tile(x.ti, 'Temp. ' + x.tl, fr(x.tv, 0), '°C', tcol(x.tv), `data-h="r${i}"`); });
    if (core.v) tiles += this._tile('mdi:chip', 'Firmware cœur', esc(core.v), '', core.up ? P.amber : P.purple, `data-e="${esc(r.core_up)}"`, core.up);
    rads.forEach(x => { if (x.ver.v) tiles += this._tile('mdi:zigbee', 'Firmware ' + x.tl, esc(x.ver.v), '', x.ver.up ? P.amber : x.tc, `data-e="${esc(x.up)}"`, x.ver.up); });
    if (mode) tiles += this._tile('mdi:ethernet', 'Connexion', esc(mode), '', eth ? P.cyan : P.grey, `data-e="${esc(r.eth || r.mode)}"`);
    set(R.querySelector('[data-main]'), '<div class="more">' + (btns ? `<div class="btns">${btns}</div>` : '') + (tiles ? `<div class="tiles">${tiles}</div>` : '') + '</div>');
  }
  _hist(k) {
    const r = this._r, S = this._hass.states, tabs = [];
    const add = (label, id) => { if (id) tabs.push({label, color: tcol(numOf(S[id])), fmt: v => fr(v, 1) + ' °C', spec: {entities: [id], agg: 'avg', conv: pn}}); };
    let sel = 0;
    if (r.core_t) { add('Cœur', r.core_t); if (k === 'core') sel = tabs.length - 1; }
    r.radios.forEach((x, i) => { const t = S[x.type] ? (RTYPE[S[x.type].state] || [S[x.type].state])[0] : 'Puce ' + x.n; add('Puce ' + x.n + ' · ' + t, x.temp); if (k === 'r' + i) sel = tabs.length - 1; });
    if (tabs.length) histDialog(this, this._c.name || r.name, tabs, sel);
  }
  _act(k, n) {
    const r = this._r, S = this._hass.states; if (!r) return;
    const rad = r.radios.find(x => String(x.n) === String(n));
    const go = () => k === 'core' ? this._hass.callService('button', 'press', {entity_id: r.core_rb}) : k === 'zb' ? this._hass.callService('button', 'press', {entity_id: rad.rb}) : this._hass.callService('switch', 'toggle', {entity_id: k === 'leds' ? r.leds : r.night});
    if (k === 'leds' || k === 'night' || this._c.confirm_actions === false) return go();
    const t = rad && S[rad.type] ? (RTYPE[S[rad.type].state] || [S[rad.type].state])[0] : '';
    const title = k === 'core' ? 'Redémarrer le SLZB' : 'Redémarrer la puce ' + n;
    const msg = k === 'core' ? '<b>Attention :</b> le redémarrage coupe tous les réseaux Zigbee/Thread portés par <b>' + esc(r.name) + '</b> pendant quelques instants. Confirmer ?' : '<b>Attention :</b> la puce ' + n + (t ? ' (<b>' + esc(t) + '</b>)' : '') + ' va redémarrer ; ses appareils seront indisponibles un court instant. Confirmer ?';
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
    const root = host.attachShadow({mode: 'open'});
    root.innerHTML = `<style>${FS(CNF_CSS)}</style><div class="ov"><div class="dlg" style="--c:${P.amber}"><div class="dt">${title}</div><div class="dm">${msg}</div><div class="bt"><button data-n>Annuler</button><button class="ok" data-y>Confirmer</button></div></div></div>`;
    const onKey = e => { if (e.key === 'Escape') close(); }, close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('[data-n]').addEventListener('click', close);
    root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
    root.querySelector('[data-y]').addEventListener('click', () => { close(); go(); });
    document.body.appendChild(host);
  }
}
const MAIN_KEYS = ['name','icon','subtitle','accent','entity','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','show_core','show_radios','show_leds','confirm_actions'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', entity:'Une entité du SLZB (auto si vide)', product_image:'Photo du SLZB (chemin /local/…, URL ou média)', product_height:'Hauteur de la photo', photo_bg:'Fond de la photo', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', show_core:'Afficher la passerelle', show_radios:'Afficher les puces radio', show_leds:'Boutons LED', confirm_actions:'Demander confirmation avant redémarrage'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'entity', selector:{entity:{integration:'smlight'}}},
  {name:'product_image', selector:TXT}
];
const MAIN2 = [
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {name:'show_image_collapsed', selector:{boolean:{}}},
  {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])},
  {type:'grid', name:'', schema:[{name:'show_core', selector:{boolean:{}}}, {name:'show_radios', selector:{boolean:{}}}]},
  {name:'confirm_actions', selector:{boolean:{}}}
];
const TRUEDEF = ['collapsible','show_core','show_radios','show_leds','confirm_actions'];
class NeonSlzbCardEditor extends HTMLElement {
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
    root.appendChild(uploadRow(this, 'Envoyer la photo du SLZB…', id => { this._changed(Object.assign(this._data(), {product_image: id})); this._render(); }));
    root.appendChild(mk(MAIN2));
    this.appendChild(root);
  }
}
customElements.define('neonart-slzb-card', NeonSlzbCard);
customElements.define('neonart-slzb-card-editor', NeonSlzbCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-slzb-card', name: 'NeonArt SLZB Card', description: 'Passerelle SMLIGHT SLZB : réseau, puces Zigbee/Thread, températures, firmware, redémarrage, photo'});
})(); } catch (e) { console.error('neonart-cards [slzb]', e); }

/* ===== adguard — NeonArt AdGuard Card — monitoring AdGuard Home (DNS, blocage, protections) ===== */
try { (() => {
if (customElements.get('neonart-adguard-card')) return;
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
.more{display:flex;flex-direction:column;gap:10px}`;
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
.tl{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 6px 10px;border-radius:11px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);cursor:pointer;min-width:0;transition:border-color .2s}
.tl:hover{border-color:color-mix(in srgb,var(--c) 55%,transparent)}
.tl small{display:flex;align-items:center;gap:4px;max-width:100%;font-size:10px;color:#93a9c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tl small ha-icon{--mdc-icon-size:12px;color:var(--c)}
.tl b{font-size:16px;font-weight:700;color:var(--c);text-shadow:0 0 10px color-mix(in srgb,var(--c) 40%,transparent);white-space:nowrap}
.tl b em{font-style:normal;font-size:10px;font-weight:600;color:#7b8ba0;margin-left:2px}
`;
const KEYS = {dns_queries:'queries', dns_queries_blocked:'blocked', dns_queries_blocked_ratio:'ratio', average_processing_speed:'speed', safe_browsing_blocked:'sb_n', safe_searches_enforced:'ss_n', parental_control_blocked:'pc_n',
  protection:'protection', filtering:'filtering', safe_browsing:'sb', safe_search:'ss', parental:'pc', query_log:'log'};
const discoverAdg = (hass, cfg) => {
  const E = hass.entities || {}, D = hass.devices || {};
  let did = cfg.entity && E[cfg.entity] ? E[cfg.entity].device_id : '';
  if (!did) Object.keys(E).some(id => E[id].platform === 'adguard' && E[id].translation_key === 'dns_queries' && (did = E[id].device_id));
  if (!did) return null;
  const dv = D[did] || {};
  const R = {did, name: dv.name_by_user || dv.name || 'AdGuard Home', sw: dv.sw_version || '', update: ''};
  Object.keys(KEYS).forEach(k => { R[KEYS[k]] = ''; });
  Object.keys(E).forEach(id => {
    const e = E[id]; if (e.platform !== 'adguard' || e.device_id !== did) return;
    if (KEYS[e.translation_key]) R[KEYS[e.translation_key]] = id; else if (id.split('.')[0] === 'update') R.update = id;
  });
  return R;
};
const ADG_CSS = `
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
.tg{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:8px}
`;
const ACT = {protection:['mdi:shield-check', P.green, 'Protection'], filtering:['mdi:filter-variant', P.cyan, 'Filtrage'], sb:['mdi:shield-lock', P.blue, 'Nav. sécurisée'], ss:['mdi:magnify-scan', P.purple, 'Recherche sûre'], pc:['mdi:account-child', P.amber, 'Parental'], log:['mdi:text-box-search-outline', P.grey, 'Journal']};
class NeonAdguardCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); }
  static getStubConfig(hass) { const r = hass && discoverAdg(hass, {}); return {name: 'AdGuard Home', entity: r && r.queries || ''}; }
  static getConfigElement() { return document.createElement('neonart-adguard-card-editor'); }
  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'green', collapsible: true, show_toggles: true, show_extra: true, confirm_actions: true}, config);
    this._built = false; this._objs = null; this._dk = ''; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      const r = discoverAdg(h, this._c), key = JSON.stringify(r);
      this._r = r;
      if (!this._built || key !== this._dk) { this._dk = key; this._build(); this._built = true; this._objs = null; }
      if (!r) return;
      const st = h.states || {}, objs = this._ids().map(i => st[i]);
      if (this._objs && objs.length === this._objs.length && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error('neonart-adguard-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-adguard-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); }
  getCardSize() { return 5; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }
  _ids() { const r = this._r; return r ? Object.keys(r).filter(k => k !== 'did' && k !== 'name' && k !== 'sw').map(k => r[k]).filter(Boolean) : []; }
  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2 + SLZB_CSS + ADG_CSS)}</style><ha-card style="--acc:${col(c.accent)}">
      <div class="hd${c.collapsible ? ' clk' : ''}" data-hero><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:shield-check')}"></ha-icon></div>
        <div class="tx"><div class="ttl">${esc(c.name || (this._r && this._r.name) || 'AdGuard Home')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      <div class="body cp">${c.product_image ? `<div class="ph${c.photo_bg === 'light' ? ' lt' : ''}" style="--ph:${Number(c.product_height) || 120}px"><img data-prod alt=""></div>` : ''}
        <div data-main style="display:flex;flex-direction:column;gap:10px"></div></div></ha-card>`;
    if (c.product_image) loadImg(this, c.product_image, u => { const i = R.querySelector('[data-prod]'); if (i) i.src = u; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'nag:' + (c.name || 'adguard'); let cl = c.default_state === 'collapsed';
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
  _tile(icon, label, val, unit, color, attr) {
    return `<div class="tl" style="--c:${color}" ${attr}><small><ha-icon icon="${icon}"></ha-icon>${esc(label)}</small><b>${val}${unit ? `<em>${unit}</em>` : ''}</b></div>`;
  }
  _update() {
    const h = this._hass, c = this._c, R = this.shadowRoot, S = h.states, r = this._r;
    const set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    if (!r) { set(R.querySelector('[data-main]'), '<div class="empty">AdGuard Home introuvable : choisis une entité AdGuard dans l’éditeur.</div>'); set(R.querySelector('[data-st]'), ''); return; }
    const on = id => id && S[id] && S[id].state === 'on', un = id => !S[id] || S[id].state === 'unavailable';
    const q = numOf(S[r.queries]), bl = numOf(S[r.blocked]), ratio = numOf(S[r.ratio]), sp = numOf(S[r.speed]);
    const prot = on(r.protection), pc = prot ? P.green : P.red;
    set(R.querySelector('[data-st]'), `<span class="st2" style="--c:${un(r.protection) ? P.grey : pc}">${un(r.protection) ? 'Indisponible' : prot ? 'Protégé' : 'Désactivé'}</span>`);
    const pct = isNaN(ratio) ? 0 : clamp(ratio, 0, 100), C = 2 * Math.PI * 38, rc = prot ? P.cyan : P.grey;
    let html = `<div class="rg"><div class="ring" style="--c:${rc}" data-h="ratio" title="Historique"><svg viewBox="0 0 96 96"><circle class="bgc" cx="48" cy="48" r="38"/><circle class="fg" cx="48" cy="48" r="38" stroke-dasharray="${(C * pct / 100).toFixed(1)} ${C.toFixed(1)}"/></svg><div class="ct"><b>${isNaN(ratio) ? '—' : fr(ratio, 1)}<span style="font-size:11px"> %</span></b><small>bloqué</small></div></div>
      <div class="sl"><div data-h="queries" style="--c:${P.cyan}"><span><ha-icon icon="mdi:dns"></ha-icon>Requêtes DNS</span><b>${fint(q)}</b></div>
        <div data-h="blocked" style="--c:${P.magenta}"><span><ha-icon icon="mdi:shield-off"></ha-icon>Bloquées</span><b>${fint(bl)}</b></div>
        <div data-h="speed" style="--c:${P.amber}"><span><ha-icon icon="mdi:speedometer"></ha-icon>Temps moyen</span><b>${isNaN(sp) ? '—' : fr(sp, 1)} ms</b></div></div></div>`;
    html += '<div class="more">';
    if (c.show_toggles !== false) {
      const keys = ['protection', 'filtering', 'sb', 'ss', 'pc', 'log'].filter(k => r[k]);
      if (keys.length) html += `<div class="btns">${keys.map(k => { const a = ACT[k], o = on(r[k]); return `<button class="bt2${o ? ' on' : ''}" style="--c:${k === 'protection' && !o ? P.red : a[1]}" data-act="${k}" title="${esc(a[2])} ${o ? '(activé)' : '(désactivé)'}"${un(r[k]) ? ' disabled' : ''}><ha-icon icon="${a[0]}"></ha-icon><span>${esc(a[2])}</span></button>`; }).join('')}</div>`;
    }
    if (c.show_extra !== false) {
      let t = '';
      if (r.sb_n) t += this._tile('mdi:shield-lock', 'Nav. sécurisée', fint(numOf(S[r.sb_n])), '', P.blue, `data-e="${esc(r.sb_n)}"`);
      if (r.ss_n) t += this._tile('mdi:magnify-scan', 'Recherches sûres', fint(numOf(S[r.ss_n])), '', P.purple, `data-e="${esc(r.ss_n)}"`);
      if (r.pc_n) t += this._tile('mdi:account-child', 'Parental', fint(numOf(S[r.pc_n])), '', P.amber, `data-e="${esc(r.pc_n)}"`);
      const up = S[r.update], inst = (up && up.attributes.installed_version) || r.sw;
      if (inst) t += this._tile('mdi:chip', 'Version', esc(String(inst)), '', up && up.state === 'on' ? P.amber : P.purple, r.update ? `data-e="${esc(r.update)}"` : '');
      if (t) html += `<div class="tg">${t}</div>`;
    }
    set(R.querySelector('[data-main]'), html + '</div>');
  }
  _hist(k) {
    const r = this._r, S = this._hass.states, tabs = [];
    const add = (key, label, id, color, fmt) => { if (id) tabs.push({key, label, color, fmt, spec: {entities: [id], agg: 'avg', conv: pn}}); };
    add('queries', 'Requêtes', r.queries, P.cyan, v => fint(v));
    add('blocked', 'Bloquées', r.blocked, P.magenta, v => fint(v));
    add('ratio', 'Taux', r.ratio, P.cyan, v => fr(v, 1) + ' %');
    add('speed', 'Temps moyen', r.speed, P.amber, v => fr(v, 1) + ' ms');
    const i = tabs.findIndex(t => t.key === k);
    if (tabs.length) histDialog(this, this._c.name || r.name, tabs, Math.max(0, i));
  }
  _act(k) {
    const r = this._r, S = this._hass.states; if (!r || !r[k]) return;
    const o = S[r[k]] && S[r[k]].state === 'on';
    const go = () => this._hass.callService('switch', o ? 'turn_off' : 'turn_on', {entity_id: r[k]});
    if (k !== 'protection' || !o || this._c.confirm_actions === false) return go();
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999';
    const root = host.attachShadow({mode: 'open'});
    root.innerHTML = `<style>${FS(CNF_CSS)}</style><div class="ov"><div class="dlg" style="--c:${P.red}"><div class="dt">Désactiver la protection</div><div class="dm"><b>Attention :</b> les requêtes DNS ne seront plus filtrées par <b>${esc(r.name)}</b> (publicités, traqueurs, domaines malveillants) jusqu'à la réactivation. Confirmer ?</div><div class="bt"><button data-n>Annuler</button><button class="ok" data-y>Désactiver</button></div></div></div>`;
    const onKey = e => { if (e.key === 'Escape') close(); }, close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('[data-n]').addEventListener('click', close);
    root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
    root.querySelector('[data-y]').addEventListener('click', () => { close(); go(); });
    document.body.appendChild(host);
  }
}
const MAIN_KEYS = ['name','icon','subtitle','accent','entity','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','show_toggles','show_extra','confirm_actions'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', entity:'Une entité AdGuard (auto si vide)', product_image:'Image / logo (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', show_toggles:'Afficher les interrupteurs', show_extra:'Afficher les compteurs et la version', confirm_actions:'Confirmer avant de désactiver la protection'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'entity', selector:{entity:{integration:'adguard'}}},
  {name:'product_image', selector:TXT}
];
const MAIN2 = [
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {name:'show_image_collapsed', selector:{boolean:{}}},
  {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])},
  {type:'grid', name:'', schema:[{name:'show_toggles', selector:{boolean:{}}}, {name:'show_extra', selector:{boolean:{}}}]},
  {name:'confirm_actions', selector:{boolean:{}}}
];
const TRUEDEF = ['collapsible','show_toggles','show_extra','confirm_actions'];
class NeonAdguardCardEditor extends HTMLElement {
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
customElements.define('neonart-adguard-card', NeonAdguardCard);
customElements.define('neonart-adguard-card-editor', NeonAdguardCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-adguard-card', name: 'NeonArt AdGuard Card', description: 'AdGuard Home : requêtes DNS, taux de blocage, interrupteurs de protection, version'});
})(); } catch (e) { console.error('neonart-cards [adguard]', e); }

/* ===== wifi-mesh — NeonArt Wi-Fi Mesh Card — monitoring réseau Wi-Fi mesh TP-Link Deco ===== */
try { (() => {
if (customElements.get('neonart-wifi-mesh-card')) return;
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
  static getConfigElement() { return document.createElement('neonart-wifi-mesh-card-editor'); }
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
      console.error('neonart-wifi-mesh-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-wifi-mesh-card : ' + esc(err && err.message || err) + '</ha-card>';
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
      if (tabs.length) histDialog(this, d.name, tabs, 0); return;
    }
    if (tabs.length) histDialog(this, this._c.name || 'Wi-Fi Mesh', tabs, Math.max(0, sel));
  }
  _act(k) {
    const r = this._r; if (!r) return;
    if (k === 'refresh' && r.refresh) this._hass.callService('button', 'press', {entity_id: r.refresh});
    else if (k === 'polling' && r.polling) this._hass.callService('switch', 'toggle', {entity_id: r.polling});
  }
}
const MAIN_KEYS = ['name','icon','subtitle','accent','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','show_decos','show_bands','show_networks','show_actions','clients_count'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', product_image:'Image / photo (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', show_decos:'Afficher la liste des Decos', show_bands:'Afficher la répartition par bande', show_networks:'Afficher les réseaux invités / IoT', show_actions:'Afficher les boutons (actualiser, interrogation)', clients_count:'Clients les plus actifs affichés (0 = masqué)'
};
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
customElements.define('neonart-wifi-mesh-card', NeonWifiMeshCard);
customElements.define('neonart-wifi-mesh-card-editor', NeonWifiMeshCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-wifi-mesh-card', name: 'NeonArt Wi-Fi Mesh Card', description: 'Wi-Fi mesh TP-Link Deco : clients, débits, Decos, bandes, réseaux invités/IoT'});
})(); } catch (e) { console.error('neonart-cards [wifi-mesh]', e); }

/* ===== nas — NeonArt NAS Card — monitoring NAS ReadyNAS (volume, disques, système) ===== */
try { (() => {
if (customElements.get('neonart-nas-card')) return;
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
const discoverNas = (hass, cfg) => {
  const E = hass.entities || {}, D = hass.devices || {}, S = hass.states || {};
  let did = cfg.entity && E[cfg.entity] ? E[cfg.entity].device_id : '';
  if (!did) Object.keys(E).some(id => E[id].platform === 'readynaslocal' && E[id].device_id && (did = E[id].device_id));
  if (!did) return null;
  const dv = D[did] || {}, R = {did, dev: dv.name_by_user || dv.name || 'NAS', vols: [], disks: [], snmp: {}};
  NSUF.forEach(s => { R[s[1]] = ''; });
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
  let pre = cfg.snmp_prefix || '';
  if (!pre) { const hit = Object.keys(E).find(id => E[id].platform === 'snmp' && id.indexOf('sensor.') === 0 && id.endsWith('_charge_1_min')); if (hit) pre = hit.slice(0, -'charge_1_min'.length); }
  if (pre) { if (pre.indexOf('.') < 0) pre = 'sensor.' + pre; Object.keys(SNMPK).forEach(k => { if (S[pre + SNMPK[k]]) R.snmp[k] = pre + SNMPK[k]; }); }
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
const FANL = {quiet:'Silencieux', cool:'Frais', balanced:'Équilibré', normal:'Normal'};
class NeonNasCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); }
  static getStubConfig() { return {name: 'NAS'}; }
  static getConfigElement() { return document.createElement('neonart-nas-card-editor'); }
  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'cyan', collapsible: true, show_disks: true, show_system: true, show_actions: true}, config);
    this._built = false; this._objs = null; this._dk = ''; this._nr = {}; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      const r = discoverNas(h, this._c), key = JSON.stringify(r);
      this._r = r;
      if (!this._built || key !== this._dk) { this._dk = key; this._build(); this._built = true; this._objs = null; }
      if (!r) { this._update(); return; }
      const st = h.states || {}, objs = this._ids().map(i => st[i]);
      if (this._objs && objs.length === this._objs.length && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error('neonart-nas-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-nas-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); }
  getCardSize() { return 6; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }
  _ids() {
    const r = this._r; if (!r) return [];
    const a = []; const w = o => { if (typeof o === 'string') { if (/^[a-z_]+\.[a-z0-9_]+$/.test(o)) a.push(o); } else if (Array.isArray(o)) o.forEach(w); else if (o && typeof o === 'object') Object.keys(o).forEach(k => w(o[k])); };
    w(r.vols); w(r.disks); w(r.snmp); NSUF.forEach(s => w(r[s[1]]));
    return a;
  }
  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2 + SLZB_CSS + NAS_CSS)}</style><ha-card style="--acc:${col(c.accent)}">
      <div class="hd${c.collapsible ? ' clk' : ''}" data-hero><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:nas')}"></ha-icon></div>
        <div class="tx"><div class="ttl">${esc(c.name || 'NAS')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      <div class="body cp">${c.product_image ? `<div class="ph${c.photo_bg === 'light' ? ' lt' : ''}" style="--ph:${Number(c.product_height) || 120}px"><img data-prod alt=""></div>` : ''}
        <div data-main style="display:flex;flex-direction:column;gap:10px"></div></div></ha-card>`;
    if (c.product_image) loadImg(this, c.product_image, u => { const i = R.querySelector('[data-prod]'); if (i) i.src = u; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'nnas:' + (c.name || 'nas'); let cl = c.default_state === 'collapsed';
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
    if (!r) { set(R.querySelector('[data-main]'), '<div class="empty">NAS introuvable (intégration ReadyNAS Local).</div>'); set(R.querySelector('[data-st]'), ''); return; }
    const on = id => id && S[id] && S[id].state === 'on', un = id => !S[id] || S[id].state === 'unavailable' || S[id].state === 'unknown';
    /* alertes */
    const al = [];
    if (on(r.health)) al.push(['Santé dégradée', P.red, r.health]);
    Object.keys(PL).forEach(k => { if (on(r[k])) al.push([PL[k][0], PL[k][1], r[k]]); });
    r.disks.forEach(d => {
      const s = S[d.st] && S[d.st].state;
      if (s && s !== 'ONLINE' && s !== 'unavailable' && s !== 'unknown') al.push(['Disque ' + d.n + ' : ' + s, P.red, d.st]);
      if (on(d.inc)) al.push(['Disque ' + d.n + ' : erreurs ATA en hausse', P.amber, d.inc]);
    });
    r.vols.forEach(v => { const s = S[v.st] && S[v.st].state; if (s && /DEGRADED|DEAD/i.test(s)) al.push(['Volume ' + v.name + ' : ' + s, P.red, v.st]); else if (s && /UNPROTECTED/i.test(s)) al.push(['Volume ' + v.name + ' non protégé', P.amber, v.st]); });
    const dead = un(r.health) && !r.vols.some(v => !un(v.pct));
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
        const s = S[d.st] ? S[d.st].state : '—', ok = s === 'ONLINE', t = numOf(S[d.temp]), er = numOf(S[d.err]), inc = on(d.inc);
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
      const sn = r.snmp, idle = numOf(S[sn.idle]), cpu = isNaN(idle) ? NaN : 100 - idle;
      const mt = numOf(S[sn.mt]), mf = numOf(S[sn.mf]), mb = numOf(S[sn.mb]) || 0, mc = numOf(S[sn.mc]) || 0, mu = mt - mf - mb - mc, mp = mt > 0 ? mu / mt * 100 : NaN;
      const st = numOf(S[sn.st]), sf = numOf(S[sn.sf]), sp = st > 0 ? (st - sf) / st * 100 : NaN;
      const mtr = (key, label, p, sub) => `<div class="mt" data-h="${key}" style="--c:${lv(p)}"><div class="h"><span>${label}</span><b>${isNaN(p) ? '—' : fr(p, p < 10 ? 1 : 0) + ' %'}</b></div><s><i style="width:${isNaN(p) ? 0 : clamp(p, 0, 100)}%"></i></s><small>${sub}</small></div>`;
      let m = '';
      if (sn.idle) m += mtr('cpu', 'Processeur', cpu, r.cpus && S[r.cpus] ? fint(numOf(S[r.cpus])) + ' cœurs' : '&nbsp;');
      if (sn.mt && sn.mf) m += mtr('mem', 'Mémoire', mp, fint(mu) + ' / ' + fint(mt) + ' Mo');
      if (sn.st && sn.sf) m += mtr('swap', 'Swap', sp, fint(st - sf) + ' / ' + fint(st) + ' Mo');
      html += `<div class="sect">Système</div>`;
      if (m) html += `<div class="nodep"><div class="g3">${m}</div></div>`;
      const rx = this._rate('rx', S[sn.rx]), tx = this._rate('tx', S[sn.tx]), fr1 = fmtR(rx), fr2 = fmtR(tx), t1 = numOf(S[sn.l1]), ct = numOf(S[r.cput]), fan = numOf(S[r.fan]);
      let t = '';
      if (sn.l1) t += this._pill('mdi:gauge', 'Charge', fr(t1, 2), '', P.cyan, 'data-h="load"');
      if (r.cput) t += this._pill('mdi:thermometer', 'Temp CPU', fint(ct), '°C', ct >= 75 ? P.red : ct >= 65 ? P.amber : P.green, 'data-h="cput"');
      if (r.fan) t += this._pill('mdi:fan', 'Ventilateur', fint(fan), 'tr/min', P.blue, 'data-h="fan"');
      if (sn.rx) t += this._pill('mdi:arrow-down', '', fr1.v, fr1.u, P.cyan, 'data-h="net"');
      if (sn.tx) t += this._pill('mdi:arrow-up', '', fr2.v, fr2.u, P.magenta, 'data-h="net"');
      if (r.uptime) t += this._pill('mdi:clock-outline', 'Uptime', esc(upt(S[r.uptime] && S[r.uptime].state)), '', P.purple, `data-e="${esc(r.uptime)}"`);
      if (t) envH = `<div class="env">${t}</div>`;
      const kv = [r.model && S[r.model] && S[r.model].state, r.os && S[r.os] && S[r.os].state + (r.fw && S[r.fw] ? ' ' + S[r.fw].state : ''), r.ram && S[r.ram] && !isNaN(numOf(S[r.ram])) ? fr(toGB(S[r.ram]), 0) + ' Go RAM' : ''].filter(Boolean);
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
      add('c', 'Processeur', {entities: [sn.idle], conv: v => 100 - pn(v)}, P.cyan, pc); ttl = 'Processeur';
    } else if (k === 'mem' || k === 'swap') {
      const mem = k === 'mem', T = pn(S[mem ? sn.mt : sn.st] && S[mem ? sn.mt : sn.st].state), tot = mem ? sn.mt : sn.st, subs = mem ? [sn.mf, sn.mb, sn.mc] : [sn.sf];
      if (!(T > 0)) return;
      add('m', mem ? 'Mémoire' : 'Swap', {entities: [tot].concat(subs), agg: 'sum', conv: (s, e) => e === tot ? 100 : -pn(s) / T * 100}, mem ? P.purple : P.amber, pc); ttl = mem ? 'Mémoire' : 'Swap';
    } else if (k === 'load') {
      add('1', '1 min', {entities: [sn.l1]}, P.cyan, v => fr(v, 2)); add('5', '5 min', {entities: [sn.l5]}, P.blue, v => fr(v, 2)); add('15', '15 min', {entities: [sn.l15]}, P.purple, v => fr(v, 2)); ttl = 'Charge';
    } else if (k === 'cput') {
      add('t', 'Température CPU', {entities: [r.cput]}, P.amber, v => fint(v) + ' °C'); ttl = 'Température CPU';
    } else if (k === 'fan') {
      add('f', 'Ventilateur', {entities: [r.fan]}, P.blue, v => fint(v) + ' tr/min'); ttl = 'Ventilateur';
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
const MAIN_KEYS = ['name','icon','subtitle','accent','entity','snmp_prefix','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','show_disks','show_system','show_actions','show_shutdown'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', entity:'Une entité du NAS (si plusieurs NAS)', snmp_prefix:'Préfixe des capteurs SNMP (auto : sensor.xxx_)', product_image:'Image / photo (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', show_disks:'Afficher les disques', show_system:'Afficher le système (CPU, mémoire, réseau…)', show_actions:'Afficher le bouton ventilateur', show_shutdown:'Afficher le bouton d’arrêt (avec confirmation)'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'entity', selector:{entity:{integration:'readynaslocal'}}},
  {name:'snmp_prefix', selector:TXT},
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
const DFLT = {show_image_collapsed:false, accent:'cyan', photo_bg:'dark', product_height:120, default_state:'expanded'};
const TRUEDEF = ['collapsible','show_disks','show_system','show_actions','show_shutdown'];
class NeonNasCardEditor extends HTMLElement {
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
customElements.define('neonart-nas-card', NeonNasCard);
customElements.define('neonart-nas-card-editor', NeonNasCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-nas-card', name: 'NeonArt NAS Card', description: 'NAS Netgear ReadyNAS : volume, disques, alertes, CPU, mémoire, réseau (SNMP)'});
})(); } catch (e) { console.error('neonart-cards [nas]', e); }

/* ===== printer — NeonArt Printer Card — imprimante IPP (état, niveaux d'encre, informations) ===== */
try { (() => {
if (customElements.get('neonart-printer-card')) return;
const CSS = `
:host{display:block}
*{box-sizing:border-box}
ha-card{position:relative;overflow:hidden;color:#dce9f6;border:1px solid rgba(120,190,255,.14);
 border-radius:var(--hx-radius-ctl,18px);box-shadow:0 8px 28px rgba(0,0,0,.45);
 background:var(--hx-panel-bg,linear-gradient(158deg,rgba(15,21,36,.97),rgba(7,10,18,.99)));
 font-family:var(--primary-font-family,system-ui,sans-serif);-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
ha-icon{--mdc-icon-size:18px;display:inline-flex}
.hero{position:relative;height:var(--hh,150px);padding:12px 14px;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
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
.body{padding:12px 12px 14px;display:flex;flex-direction:column;gap:12px}
.hero.clk{cursor:pointer}
.chev{color:#cfe3f5;transition:transform .25s ease;flex:0 0 auto}
.col .chev{transform:rotate(-90deg)}
.col .list{display:none}
.prod{height:var(--ph,140px);border-radius:12px;background:linear-gradient(180deg,#f6f9fc,#dde5ee);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5),0 4px 14px rgba(0,0,0,.35);display:grid;place-items:center;overflow:hidden}
.prod img{max-width:94%;max-height:92%;object-fit:contain;mix-blend-mode:multiply}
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
.tl .dot{position:absolute;top:7px;right:7px;width:7px;height:7px;border-radius:50%;background:${P.amber};box-shadow:0 0 6px ${P.amber}}
`;
const PRN_CSS = `
.hd{padding:12px 14px 18px}
.ib{flex:0 0 38px}
.inks{display:flex;flex-direction:column;gap:12px}
.mt .h span{display:inline-flex;align-items:center;gap:6px}
.mt .h span i.sw{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--sw);box-shadow:0 0 6px var(--sw)}
.mt.lo .h b{color:${P.red}}
.mt s{height:7px}
.mt.un{opacity:.45}
.kv span.ln{width:100%}
.ink-ph{font-size:11px;color:#7b8ba0}
`;
const INKC = [[/black|noir|^k$/i, '#dfe6ee'], [/cyan/i, '#22e3ff'], [/magenta/i, '#ff3ea5'], [/yellow|jaune/i, '#ffe14d']];
const TRI = 'linear-gradient(90deg,#00bcd4,#e91e63,#ffeb3b)';
const STATES = {idle: ['Prête', 'green'], printing: ['Impression', 'cyan'], stopped: ['Arrêtée', 'amber']};
const discoverPrn = (hass, cfg) => {
  const E = hass.entities || {}, D = hass.devices || {};
  let did = cfg.entity && E[cfg.entity] ? E[cfg.entity].device_id : '';
  if (!did) Object.keys(E).some(id => E[id].platform === 'ipp' && id.split('.')[0] === 'sensor' && (did = E[id].device_id));
  if (!did) return null;
  const dv = D[did] || {};
  const ids = Object.keys(E).filter(id => E[id].platform === 'ipp' && E[id].device_id === did && id.split('.')[0] === 'sensor');
  if (!ids.length) return null;
  let main = ids.find(id => E[id].translation_key === 'printer');
  if (!main) main = ids.slice().sort((a, b) => a.length - b.length)[0];
  const up = ids.find(id => E[id].translation_key === 'uptime') || '';
  const inks = ids.filter(id => id !== main && id !== up).sort();
  return {did, name: dv.name_by_user || dv.name || 'Imprimante', main, up, inks, model: [dv.manufacturer, dv.model].filter(Boolean).join(' '), sw: dv.sw_version || ''};
};
class NeonPrinterCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); }
  static getStubConfig(hass) { const r = hass && discoverPrn(hass, {}); return {name: 'Imprimante', entity: r && r.main || ''}; }
  static getConfigElement() { return document.createElement('neonart-printer-card-editor'); }
  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'cyan', collapsible: true, low_threshold: 15}, config);
    this._built = false; this._objs = null; this._dk = ''; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      const r = discoverPrn(h, this._c), key = JSON.stringify(r);
      this._r = r;
      if (!this._built || key !== this._dk) { this._dk = key; this._build(); this._built = true; this._objs = null; }
      if (!r) return;
      const st = h.states || {}, objs = this._ids().map(i => st[i]);
      if (this._objs && objs.length === this._objs.length && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error('neonart-printer-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-printer-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); }
  getCardSize() { return 4; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }
  _ids() { const r = this._r; return r ? [r.main, r.up].concat(r.inks).filter(Boolean) : []; }
  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2 + SLZB_CSS + PRN_CSS)}</style><ha-card style="--acc:${col(c.accent)}">
      <div class="hd${c.collapsible ? ' clk' : ''}" data-hero><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:printer')}"></ha-icon></div>
        <div class="tx"><div class="ttl">${esc(c.name || (this._r && this._r.name) || 'Imprimante')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      <div class="body cp">${c.product_image ? `<div class="ph${c.photo_bg === 'light' ? ' lt' : ''}" style="--ph:${Number(c.product_height) || 120}px"><img data-prod alt=""></div>` : ''}
        <div data-main style="display:flex;flex-direction:column;gap:10px"></div></div></ha-card>`;
    if (c.product_image) loadImg(this, c.product_image, u => { const i = R.querySelector('[data-prod]'); if (i) i.src = u; });
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'npr:' + (c.name || 'printer'); let cl = c.default_state === 'collapsed';
      try { const v = localStorage.getItem(key); if (v !== null) cl = v === '1'; } catch (e) {}
      card.classList.toggle('col', cl); card.classList.toggle('sic', !!c.show_image_collapsed);
      R.querySelector('[data-hero]').addEventListener('click', () => { const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {} });
    }
    R.addEventListener('click', e => {
      const m = e.target.closest && e.target.closest('[data-h]'); if (m) { this._hist(m.dataset.h); return; }
      const u = e.target.closest && e.target.closest('[data-e]'); if (u) moreInfo(this, u.dataset.e);
    });
  }
  _pill(icon, label, val, color, attr) {
    return `<span class="pill" style="--c:${color}" ${attr || ''}><ha-icon icon="${icon}"></ha-icon>${label ? `<small>${esc(label)}</small>` : ''}<b>${val}</b></span>`;
  }
  /* niveaux d'encre : [{id, label, p, color, tri}] */
  _inks() {
    const r = this._r, S = this._hass.states, ma = (S[r.main] && S[r.main].attributes) || {};
    const names = Array.isArray(ma.marker_names) ? ma.marker_names : [], cols = Array.isArray(ma.marker_colors) ? ma.marker_colors : [];
    const base = String(r.name || '').toLowerCase();
    return r.inks.map(id => {
      const s = S[id], fn = String((s && s.attributes && s.attributes.friendly_name) || id);
      let label = fn.toLowerCase().indexOf(base) === 0 ? fn.slice(base.length).trim() : fn;
      label = label.replace(/^(series|série)\s+/i, '') || fn;
      label = {black: 'Noir', color: 'Couleur', yellow: 'Jaune', photo_black: 'Noir photo', 'photo black': 'Noir photo'}[label.toLowerCase()] || label;
      const tri = /color|couleur|tri/i.test(label) && !/^(black|noir)$/i.test(label);
      const j = names.findIndex(n => String(n).toLowerCase() === label.toLowerCase());
      let color = '';
      INKC.some(k => { if (k[0].test(label)) { color = k[1]; return true; } return false; });
      if (!color && j >= 0 && /^#[0-9a-f]{6}$/i.test(String(cols[j] || ''))) color = cols[j];
      if (/^#0{6}$/.test(color)) color = '#dfe6ee';
      return {id, label, p: numOf(s), color: color || P.cyan, tri};
    });
  }
  _update() {
    const h = this._hass, c = this._c, R = this.shadowRoot, S = h.states, r = this._r;
    const set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    if (!r) { set(R.querySelector('[data-main]'), '<div class="empty">Imprimante introuvable : choisis une entité de l’intégration IPP dans l’éditeur.</div>'); set(R.querySelector('[data-st]'), ''); return; }
    const ms = S[r.main], gone = !ms || ms.state === 'unavailable' || ms.state === 'unknown', stt = gone ? '' : String(ms.state).toLowerCase();
    const low = Math.max(0, Number(c.low_threshold) || 15), inks = this._inks(), anyLow = inks.some(k => !isNaN(k.p) && k.p < low);
    const sv = STATES[stt] || [stt ? stt.charAt(0).toUpperCase() + stt.slice(1) : 'Hors ligne', stt ? 'grey' : 'grey'];
    let stTxt = gone ? 'Hors ligne' : sv[0], stCol = gone ? P.grey : P[sv[1]];
    if (!gone && anyLow && stt === 'idle') { stTxt = 'Encre faible'; stCol = P.red; }
    set(R.querySelector('[data-st]'), `<span class="st2" data-e="${esc(r.main)}" style="--c:${stCol};cursor:pointer">${esc(stTxt)}</span>`);
    /* badges */
    let env = '';
    if (anyLow) env += this._pill('mdi:water-alert', '', 'Encre faible', P.red, '');
    const us = r.up && S[r.up];
    if (us && us.state !== 'unavailable' && us.state !== 'unknown') {
      const t = Date.parse(us.state), d = isNaN(t) ? NaN : (Date.now() - t) / 864e5;
      if (!isNaN(d) && d >= 0) env += this._pill('mdi:timer-outline', 'Allumée', d >= 1 ? fr(d, 0) + ' j' : fr(d * 24, 0) + ' h', P.blue, `data-e="${esc(r.up)}"`);
    }
    let html = env ? `<div class="env">${env}</div>` : '';
    /* encres */
    if (inks.length) {
      html += `<div class="sect">Encres</div><div class="nodep"><div class="inks">` + inks.map((k, i) => {
        const p = isNaN(k.p) ? NaN : clamp(k.p, 0, 100), lo = !isNaN(p) && p < low;
        return `<div class="mt${lo ? ' lo' : ''}${isNaN(p) ? ' un' : ''}" data-h="ink:${i}" style="--c:${k.color}"><div class="h"><span><i class="sw" style="--sw:${k.color}"></i>${esc(k.label)}</span><b>${isNaN(p) ? '—' : fr(p, 0) + ' %'}</b></div><s><i style="width:${isNaN(p) ? 0 : p}%;${k.tri ? 'background:' + TRI + ';' : ''}"></i></s></div>`;
      }).join('') + `</div></div>`;
    }
    set(R.querySelector('[data-main]'), html);
  }
  _hist(k) {
    const inks = this._inks(), tabs = inks.map((x, i) => ({key: 'ink:' + i, label: x.label, color: x.color, fmt: v => fr(v, 0) + ' %', spec: {entities: [x.id], agg: 'avg', conv: pn}}));
    if (tabs.length) histDialog(this, this._c.name || this._r.name, tabs, Math.max(0, tabs.findIndex(t => t.key === k)));
  }
}
const MAIN_KEYS = ['name','icon','subtitle','accent','entity','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','low_threshold'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', entity:'Une entité de l’imprimante (intégration IPP, auto si vide)', product_image:'Image / photo (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', low_threshold:'Seuil d’encre faible (%)'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'entity', selector:{entity:{integration:'ipp'}}},
  {name:'product_image', selector:TXT}
];
const MAIN2 = [
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {name:'show_image_collapsed', selector:{boolean:{}}},
  {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])},
  {name:'low_threshold', selector:{number:{min:1, max:50, step:1, mode:'box', unit_of_measurement:'%'}}}
];
const DFLT = {show_image_collapsed:false, accent:'cyan', photo_bg:'dark', product_height:120, default_state:'expanded', low_threshold:15};
class NeonPrinterCardEditor extends HTMLElement {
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
customElements.define('neonart-printer-card', NeonPrinterCard);
customElements.define('neonart-printer-card-editor', NeonPrinterCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-printer-card', name: 'NeonArt Printer Card', description: 'Imprimante (IPP) : état, niveaux d\'encre, informations'});
})(); } catch (e) { console.error('neonart-cards [printer]', e); }

/* ===== unavailable — NeonArt Unavailable Card — appareils domotiques indisponibles ===== */
try { (() => {
if (customElements.get('neonart-unavailable-card')) return;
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
const ago = t => {
  if (isNaN(t)) return '';
  const m = Math.max(0, (Date.now() - t) / 60000);
  return m < 60 ? 'depuis ' + fr(m, 0) + ' min' : m < 1440 ? 'depuis ' + fr(m / 60, 0) + ' h' : 'depuis ' + fr(m / 1440, 0) + ' j';
};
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
})(); } catch (e) { console.error('neonart-cards [unavailable]', e); }

/* ===== battery — NeonArt Battery Card — suivi des piles (niveaux, alertes, historique) ===== */
try { (() => {
if (customElements.get('neonart-battery-card')) return;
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
const BAT_CSS = `
.hd{padding:12px 14px 18px}
.bl{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:4px 14px}
.br{display:flex;flex-direction:column;gap:5px;padding:7px 8px;border-radius:10px;cursor:pointer;transition:background .15s;min-width:0}
.br:hover{background:rgba(255,255,255,.04)}
.br .h{display:flex;align-items:center;gap:8px;min-width:0}
.br .h ha-icon{--mdc-icon-size:16px;color:var(--c);flex:0 0 auto}
.br .h span{flex:1;min-width:0;font-size:12px;font-weight:600;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.br .h b{font-size:12.5px;font-weight:700;color:var(--c);text-shadow:0 0 10px color-mix(in srgb,var(--c) 45%,transparent);white-space:nowrap}
.br s{display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.07);overflow:hidden;text-decoration:none}
.br s i{display:block;height:100%;border-radius:2px;background:var(--c);box-shadow:0 0 6px var(--c);transition:width .6s ease}
.br.un{opacity:.5}
.col .br.ok{display:none}
.col .bl.allok{display:none}
`;
const batIcon = p => isNaN(p) ? 'mdi:battery-unknown' : p < 10 ? 'mdi:battery-alert-variant-outline' : p >= 95 ? 'mdi:battery' : 'mdi:battery-' + Math.max(10, Math.floor(p / 10) * 10);
const discoverBat = (hass, c) => {
  const E = hass.entities || {}, D = hass.devices || {}, S = hass.states || {};
  const plat = arr(c.platform), mre = reOf(c.model), nre = reOf(c.name_filter), ex = arr(c.exclude);
  let ids = arr(c.entities);
  if (!ids.length) ids = Object.keys(S).filter(id => {
    if (id.split('.')[0] !== 'sensor' || (S[id].attributes || {}).device_class !== 'battery') return false;
    const e = E[id] || {}, d = D[e.device_id] || {};
    if (e.hidden) return false;
    if (plat.length && plat.indexOf(e.platform) < 0) return false;
    if (mre && !mre.test(d.model || '')) return false;
    if (nre && !nre.test(d.name_by_user || d.name || '')) return false;
    return true;
  });
  ids = ids.filter(id => !ex.some(x => id === x || (reOf(x) && reOf(x).test(id))));
  const sre = reOf(c.strip);
  return ids.map(id => {
    const e = E[id] || {}, d = D[e.device_id] || {};
    let n = d.name_by_user || d.name || ((S[id] && S[id].attributes.friendly_name) || id);
    n = String(n).replace(/\s+/g, ' ').trim();
    if (sre) n = n.replace(sre, '').trim() || n;
    return {id, name: n};
  }).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
};
class NeonBatteryCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); }
  static getStubConfig() { return {name: 'Piles', platform: 'matter'}; }
  static getConfigElement() { return document.createElement('neonart-battery-card-editor'); }
  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'cyan', collapsible: true, low_threshold: 30, warn_threshold: 50}, config);
    this._built = false; this._objs = null; this._dk = ''; this.shadowRoot.innerHTML = '';
  }
  set hass(h) {
    this._hass = h;
    if (!this._c) return;
    try {
      const L = discoverBat(h, this._c), key = JSON.stringify(L);
      this._L = L;
      if (!this._built || key !== this._dk) { this._dk = key; this._build(); this._built = true; this._objs = null; }
      const objs = L.map(x => h.states[x.id]);
      if (this._objs && objs.every((o, i) => o === this._objs[i])) return;
      this._objs = objs; this._update();
    } catch (err) {
      console.error('neonart-battery-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neonart-battery-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  getCardSize() { return 4; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }
  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${FS(CSS + CSS2 + SLZB_CSS + BAT_CSS)}</style><ha-card style="--acc:${col(c.accent)}">
      <div class="hd${c.collapsible ? ' clk' : ''}" data-hero><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:battery-heart-variant')}"></ha-icon></div>
        <div class="tx"><div class="ttl">${esc(c.name || 'Piles')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
      <div class="body cp"><div data-main style="display:flex;flex-direction:column;gap:10px"></div></div></ha-card>`;
    const card = R.querySelector('ha-card');
    if (c.collapsible) {
      const key = 'nbat:' + (c.name || 'bat'); let cl = c.default_state === 'collapsed';
      try { const v = localStorage.getItem(key); if (v !== null) cl = v === '1'; } catch (e) {}
      card.classList.toggle('col', cl);
      R.querySelector('[data-hero]').addEventListener('click', () => { const x = card.classList.toggle('col'); try { localStorage.setItem(key, x ? '1' : '0'); } catch (e) {} });
    }
    R.addEventListener('click', e => {
      const m = e.target.closest && e.target.closest('[data-h]'); if (m) { this._hist(m.dataset.h); return; }
      const u = e.target.closest && e.target.closest('[data-e]'); if (u) moreInfo(this, u.dataset.e);
    });
  }
  _pill(icon, label, val, color, attr) {
    return `<span class="pill" style="--c:${color}" ${attr || ''}><ha-icon icon="${icon}"></ha-icon>${label ? `<small>${esc(label)}</small>` : ''}<b>${val}</b></span>`;
  }
  _rows() {
    const S = this._hass.states;
    return this._L.map(x => ({id: x.id, name: x.name, p: numOf(S[x.id])}));
  }
  _update() {
    const c = this._c, R = this.shadowRoot, set = (el, html) => { if (el && el.innerHTML !== (html = FS(html))) el.innerHTML = html; };
    const low = Number(c.low_threshold) || 30, warn = Math.max(low, Number(c.warn_threshold) || 50);
    const rows = this._rows(), vals = rows.filter(r => !isNaN(r.p)).map(r => r.p);
    if (!rows.length) { set(R.querySelector('[data-main]'), '<div class="empty">Aucun capteur de pile trouvé : vérifie les filtres dans l’éditeur.</div>'); set(R.querySelector('[data-st]'), ''); return; }
    const nLow = vals.filter(v => v < low).length, nUn = rows.length - vals.length;
    const mn = vals.length ? Math.min.apply(null, vals) : NaN, avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : NaN;
    const stTxt = nLow ? nLow + (nLow > 1 ? ' faibles' : ' faible') : nUn ? nUn + ' inconnue' + (nUn > 1 ? 's' : '') : 'OK', stCol = nLow ? P.red : nUn ? P.amber : P.green;
    set(R.querySelector('[data-st]'), `<span class="st2" style="--c:${stCol}">${esc(stTxt)}</span>`);
    const cv = v => isNaN(v) ? P.grey : v < low ? P.red : v < warn ? P.amber : P.green;
    let env = this._pill('mdi:counter', 'Capteurs', rows.length, P.blue, '');
    env += this._pill('mdi:battery-low', 'Min', isNaN(mn) ? '—' : fr(mn, 0) + ' %', cv(mn), '');
    env += this._pill('mdi:battery-50', 'Moy.', isNaN(avg) ? '—' : fr(avg, 0) + ' %', cv(avg), '');
    if (nUn) env += this._pill('mdi:battery-unknown', '', nUn + ' sans valeur', P.amber, '');
    const srt = rows.slice().sort((a, b) => (isNaN(a.p) ? -1 : a.p) - (isNaN(b.p) ? -1 : b.p));
    const list = srt.map(r => {
      const p = isNaN(r.p) ? NaN : clamp(r.p, 0, 100), cc = cv(p), ok = !isNaN(p) && p >= low;
      return `<div class="br${ok ? ' ok' : ''}${isNaN(p) ? ' un' : ''}" data-h="${esc(r.id)}" style="--c:${cc}" title="${esc(r.id)}"><div class="h"><ha-icon icon="${batIcon(p)}"></ha-icon><span>${esc(r.name)}</span><b>${isNaN(p) ? '—' : fr(p, 0) + ' %'}</b></div><s><i style="width:${isNaN(p) ? 0 : p}%"></i></s></div>`;
    }).join('');
    const allok = !nLow && !nUn;
    set(R.querySelector('[data-main]'), `<div class="env">${env}</div><div class="sect">Niveaux</div><div class="bl${allok ? ' allok' : ''}">${list}</div>`);
  }
  _hist(id) {
    const r = this._rows().find(x => x.id === id); if (!r) return;
    histDialog(this, r.name, [{label: r.name, color: P.green, fmt: v => fr(v, 0) + ' %', spec: {entities: [id], agg: 'avg', conv: pn}}], 0);
  }
}
const SEL = arr2 => ({select:{mode:'dropdown', options:arr2.map(a => ({value:a[0], label:a[1]}))}});
const MAIN_KEYS = ['name','icon','subtitle','accent','entities','platform','model','name_filter','strip','exclude','low_threshold','warn_threshold','collapsible','default_state'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent',
  entities:'Capteurs de pile (vide = détection par les filtres)', platform:'Filtre : intégration (ex. matter, mqtt)', model:'Filtre : modèle d’appareil (expression régulière)',
  name_filter:'Filtre : nom d’appareil (expression régulière)', strip:'Texte à retirer des noms (expression régulière)', exclude:'Entités à exclure',
  low_threshold:'Seuil pile faible (%)', warn_threshold:'Seuil de vigilance (%)', collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial'
};
const MAIN = [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT},
  {name:'accent', selector:SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']])},
  {name:'entities', selector:{entity:{multiple:true, filter:{domain:'sensor', device_class:'battery'}}}},
  {type:'grid', name:'', schema:[{name:'platform', selector:TXT}, {name:'model', selector:TXT}]},
  {type:'grid', name:'', schema:[{name:'name_filter', selector:TXT}, {name:'strip', selector:TXT}]},
  {name:'exclude', selector:{entity:{multiple:true, filter:{domain:'sensor', device_class:'battery'}}}},
  {type:'grid', name:'', schema:[{name:'low_threshold', selector:{number:{min:1, max:90, step:1, mode:'box', unit_of_measurement:'%'}}}, {name:'warn_threshold', selector:{number:{min:1, max:95, step:1, mode:'box', unit_of_measurement:'%'}}}]},
  {type:'grid', name:'', schema:[{name:'collapsible', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}
];
const DFLT = {accent:'cyan', default_state:'expanded', low_threshold:30, warn_threshold:50};
class NeonBatteryCardEditor extends HTMLElement {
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
customElements.define('neonart-battery-card', NeonBatteryCard);
customElements.define('neonart-battery-card-editor', NeonBatteryCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-battery-card', name: 'NeonArt Battery Card', description: 'Suivi des piles : niveaux, alertes, historique'});
})(); } catch (e) { console.error('neonart-cards [battery]', e); }

/* ===== appliances — NeonArt Appliance Cards — lave-vaisselle, lave-linge, aspirateur robot ===== */
try { (() => {
if (customElements.get('neonart-dishwasher-card')) return;
const SEL = a2 => ({select:{mode:'dropdown', options:a2.map(a => ({value:a[0], label:a[1]}))}});
const ACCENTS = SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']]);
const baseSchema = (entSel, extra) => [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT}, {name:'accent', selector:ACCENTS}, {name:'entity', selector:{entity:entSel}},
  {name:'product_image', selector:TXT}
].concat([
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {type:'grid', name:'', schema:[{name:'show_image_collapsed', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}
], extra || []);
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
NeonDishwasherCard.ICON = 'mdi:dishwasher';
NeonDishwasherCard.TITLE = 'Lave-vaisselle';
NeonDishwasherCard.KEY = 'ndw';
NeonDishwasherCard.EMPTY = 'Lave-vaisselle introuvable : choisis une entité de l’intégration ConnectLife dans l’éditeur.';
class NeonDishwasherCardEditor extends NeonAppEditor {}
NeonDishwasherCardEditor.S = {schema: baseSchema({integration: 'connectlife'}), labels: {}, dflt: Object.assign({accent: 'cyan'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-dishwasher-card', NeonDishwasherCard);
customElements.define('neonart-dishwasher-card-editor', NeonDishwasherCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-dishwasher-card', name: 'NeonArt Dishwasher Card', description: 'Lave-vaisselle : cycle, temps restant, alertes sel / rinçage, consommation'});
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
NeonWasherCard.ICON = 'mdi:washing-machine';
NeonWasherCard.TITLE = 'Lave-linge';
NeonWasherCard.KEY = 'nwm';
NeonWasherCard.EMPTY = 'Lave-linge introuvable : choisis une entité de l’intégration hOn dans l’éditeur.';
class NeonWasherCardEditor extends NeonAppEditor {}
NeonWasherCardEditor.S = {schema: baseSchema({integration: 'hon'}), labels: {}, dflt: Object.assign({accent: 'blue'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-washer-card', NeonWasherCard);
customElements.define('neonart-washer-card-editor', NeonWasherCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-washer-card', name: 'NeonArt Washer Card', description: 'Lave-linge : cycle, temps restant, porte, lessive, consommation'});
const VC_CONS = [['main_brush_left','main_brush_time_left','Brosse principale','mdi:brush'],['side_brush_left','side_brush_time_left','Brosse latérale','mdi:pinwheel-outline'],['filter_left','filter_time_left','Filtre','mdi:air-filter'],['sensor_dirty_left','sensor_dirty_time_left','Capteurs','mdi:eye-outline']];
const VC_TANKS = [['clean_water_tank_status','Réservoir d’eau propre'],['dirty_water_tank_status','Réservoir d’eau sale'],['dust_bag_status','Sac à poussière'],['detergent_status','Détergent'],['mop_pad','Serpillières']];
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
NeonVacuumCard.ICON = 'mdi:robot-vacuum';
NeonVacuumCard.TITLE = 'Aspirateur';
NeonVacuumCard.KEY = 'nvc';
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
})(); } catch (e) { console.error('neonart-cards [appliances]', e); }

/* ===== pool — NeonArt Pool Cards — filtration, analyse de l'eau, consommation, robinet ===== */
try { (() => {
if (customElements.get('neonart-pool-filtration-card')) return;
const SEL = a2 => ({select:{mode:'dropdown', options:a2.map(a => ({value:a[0], label:a[1]}))}});
const ACCENTS = SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']]);
const baseSchema = (entSel, extra) => [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT}, {name:'accent', selector:ACCENTS}, {name:'entity', selector:{entity:entSel}},
  {name:'product_image', selector:TXT}
].concat([
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {type:'grid', name:'', schema:[{name:'show_image_collapsed', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}
], extra || []);
class NeonPoolFiltrationCard extends NeonPoolBase {
  static getStubConfig() { return {name: 'Filtration'}; }
  static getConfigElement() { return document.createElement('neonart-pool-filtration-card-editor'); }
  _discover(h, c) {
    const r = cfgEnts(h, c, {entity: 'switch.piscine_pompe', power_entity: '', temperature_entity: 'sensor.piscine_temperature_eau', restart_entity: ''});
    if (!r.T.entity || !h.states[r.T.entity]) return null;
    const E = h.entities || {}, did = (E[r.T.entity] || {}).device_id;
    if (did && (!r.T.power_entity || !r.T.restart_entity)) Object.keys(E).forEach(id => {
      const e = E[id]; if (e.device_id !== did) return;
      const s = h.states[id];
      if (!r.T.restart_entity && id.split('.')[0] === 'button' && /restart|redemarr/.test(id)) { r.T.restart_entity = id; r.all.push(id); }
      if (!r.T.power_entity && s && s.attributes.device_class === 'power') { r.T.power_entity = id; r.all.push(id); }
    });
    if (!c.power_entity && !r.T.power_entity) Object.keys(h.states).some(id => /pompe|pump|piscine|pool/.test(id) && h.states[id].attributes.device_class === 'power' && h.states[id].attributes.unit_of_measurement === 'W' && (r.T.power_entity = id) && r.all.push(id));
    r.name = 'Filtration';
    return r;
  }
  _target() {
    const c = this._c, tg = Number(c.target_hours);
    if (tg > 0) return {h: tg, why: 'consigne'};
    const t = num(this._s('temperature_entity'));
    if (!isNaN(t)) return {h: clamp(Math.round(t / 2 * 2) / 2, Number(c.min_hours) || 2, 24), why: 'température / 2'};
    return null;
  }
  _fetch() {
    if (this._busy) return; this._busy = true;
    onHours(this._hass, this._r.T.entity, midnight()).then(v => { this._run = {h: v, at: Date.now()}; this._busy = false; this._update(); }).catch(() => { this._busy = false; });
  }
  _update() {
    const T = this._r.T, sw = this._s('entity'), on = !!sw && sw.state === 'on', gone = !sok(sw);
    const key = (sw && sw.last_changed) + '|' + Math.floor(Date.now() / 300000);
    if (this._rk !== key) { this._rk = key; this._fetch(); }
    const p = num(this._s('power_entity')), tg = this._target(), run = this._run ? this._run.h + (on ? (Date.now() - this._run.at) / 3600e3 : 0) : NaN;
    const fault = on && !isNaN(p) && p < (Number(this._c.min_power) || 20) && sw && (Date.now() - Date.parse(sw.last_changed)) > 120000;
    this._st(gone ? 'Hors ligne' : fault ? 'Sans débit ?' : on ? 'En marche' : 'Arrêtée', gone ? P.grey : fault ? P.amber : on ? P.cyan : P.grey);
    let env = '';
    if (!isNaN(p)) env += this._pill('mdi:flash', 'Puissance', fr(p, 0) + ' W', on ? P.amber : P.grey, T.power_entity);
    if (sw && sw.last_changed) env += this._pill(on ? 'mdi:play-circle-outline' : 'mdi:stop-circle-outline', on ? 'Depuis' : 'Arrêtée depuis', ago2(Date.parse(sw.last_changed)), on ? P.green : P.blue, T.entity);
    const tw = num(this._s('temperature_entity')); if (!isNaN(tw)) env += this._pill('mdi:pool-thermometer', 'Eau', fr(tw, 1) + ' °C', P.blue, T.temperature_entity);
    let html = `<div class="env">${env}</div>`;
    const pr = tg && !isNaN(run) ? run / tg.h : NaN;
    html += this._runBlock(isNaN(run) ? '—' : dur(run * 60), 'aujourd’hui', tg ? 'objectif ' + dur(tg.h * 60) : '', tg ? (pr >= 1 ? 'Objectif atteint' : 'reste ' + dur(Math.max(0, tg.h - run) * 60)) : 'Temps de filtration', isNaN(pr) ? 0 : pr, pr >= 1 ? P.green : on ? P.cyan : P.blue).replace('class="pb ind"', 'class="pb"');
    if (tg) html += `<div class="hint" style="font-size:10.5px;color:#6a86a3">Objectif calculé : ${esc(tg.why)}</div>`;
    if (fault) html += `<div class="alerts">${this._al('mdi:alert-outline', 'Pompe commandée mais puissance très faible : vérifie le débit', P.amber, T.power_entity)}</div>`;
    html += `<div class="btns">${this._btn('toggle', on ? 'mdi:stop' : 'mdi:play', on ? 'Arrêter' : 'Démarrer', on ? P.red : P.green, gone, on ? 'Arrêter la filtration ?' : '')}${T.restart_entity ? this._btn('restart', 'mdi:restart', 'Redémarrer le relais', P.purple, false, 'Redémarrer le relais Shelly ?') : ''}</div>`;
    this._main(html);
  }
  _act(a) {
    const T = this._r.T;
    if (a === 'toggle') this._hass.callService('homeassistant', 'toggle', {entity_id: T.entity});
    else if (a === 'restart') this._hass.callService('button', 'press', {entity_id: T.restart_entity});
  }
}
NeonPoolFiltrationCard.DEF = {accent: 'cyan'};
NeonPoolFiltrationCard.ICON = 'mdi:pump';
NeonPoolFiltrationCard.TITLE = 'Filtration';
NeonPoolFiltrationCard.KEY = 'npf';
NeonPoolFiltrationCard.EMPTY = 'Pompe introuvable : choisis l’interrupteur de la pompe dans l’éditeur.';
class NeonPoolFiltrationCardEditor extends NeonAppEditor {}
NeonPoolFiltrationCardEditor.S = {schema: baseSchema({domain: ['switch', 'input_boolean']}, [
  {type:'grid', name:'', schema:[{name:'power_entity', selector:{entity:{domain:'sensor', device_class:'power'}}}, {name:'temperature_entity', selector:{entity:{domain:'sensor'}}}]},
  {type:'grid', name:'', schema:[{name:'target_hours', selector:{number:{min:0, max:24, step:0.5, mode:'box', unit_of_measurement:'h'}}}, {name:'min_power', selector:{number:{min:0, max:500, step:5, mode:'box', unit_of_measurement:'W'}}}]}
]), labels: {entity:'Interrupteur de la pompe', power_entity:'Capteur de puissance (auto si vide)', temperature_entity:'Température de l’eau', target_hours:'Objectif quotidien (0 = température / 2)', min_power:'Puissance minimale en marche'}, dflt: Object.assign({accent: 'cyan'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-pool-filtration-card', NeonPoolFiltrationCard);
customElements.define('neonart-pool-filtration-card-editor', NeonPoolFiltrationCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neonart-pool-filtration-card', name: 'NeonArt Pool Filtration Card', description: 'Filtration de piscine : marche/arrêt, temps du jour, objectif selon la température'});
const PW_DEF = [
  ['temperature_entity', 'Température', 'mdi:pool-thermometer', '°C', 0, 35, [24, 29], [18, 32], 1],
  ['ph_entity', 'pH', 'mdi:ph', '', 6.4, 8.4, [7.0, 7.6], [6.8, 7.8], 2],
  ['chlorine_entity', 'Chlore libre', 'mdi:flask-outline', 'mg/L', 0, 6, [1, 3], [0.5, 5], 2],
  ['orp_entity', 'Redox', 'mdi:lightning-bolt-circle', 'mV', 400, 950, [650, 800], [600, 850], 0],
  ['salt_entity', 'Sel', 'mdi:shaker-outline', 'g/L', 0, 8, [3, 5], [2.5, 6], 1]
];
const PW_DFLT = {temperature_entity: 'sensor.piscine_temperature_eau', ph_entity: 'sensor.piscine_ph', chlorine_entity: 'sensor.piscine_chlore_libre', orp_entity: 'sensor.piscine_redox', salt_entity: ''};
class NeonPoolWaterCard extends NeonPoolBase {
  static getStubConfig() { return {name: 'Analyse de l’eau'}; }
  static getConfigElement() { return document.createElement('neonart-pool-water-card-editor'); }
  _discover(h, c) { const r = cfgEnts(h, c, PW_DFLT); r.name = 'Analyse de l’eau'; return r; }
  _update() {
    const T = this._r.T, rows = PW_DEF.filter(d => T[d[0]]).map(d => ({d, id: T[d[0]], s: this._s(d[0]), v: num(this._s(d[0]))}));
    const have = rows.filter(r => !isNaN(r.v));
    const lvl = r => isNaN(r.v) ? 0 : (r.v >= r.d[6][0] && r.v <= r.d[6][1]) ? 1 : (r.v >= r.d[7][0] && r.v <= r.d[7][1]) ? 2 : 3;
    const bad = have.filter(r => r.d[0] !== 'temperature_entity' && lvl(r) === 3), warn = have.filter(r => r.d[0] !== 'temperature_entity' && lvl(r) === 2);
    if (!have.length) this._st('Capteurs absents', P.grey);
    else this._st(bad.length ? 'À corriger' : warn.length ? 'À surveiller' : 'Équilibrée', bad.length ? P.red : warn.length ? P.amber : P.green);
    const pos = (r, v) => clamp((v - r.d[4]) / (r.d[5] - r.d[4]) * 100, 0, 100);
    let html = `<div class="nodep gz">` + rows.map(r => {
      const l = lvl(r), cc = l === 1 ? P.green : l === 2 ? P.amber : l === 3 ? P.red : P.grey, d = r.d;
      return `<div class="gzr${isNaN(r.v) ? ' na' : ''}" style="--c:${cc}"${isNaN(r.v) ? '' : ` data-h="${esc(d[0])}"`}><div class="h"><span><ha-icon icon="${d[2]}"></ha-icon>${esc(d[1])}</span><b>${isNaN(r.v) ? '—' : fr(r.v, d[8])}${d[3] && !isNaN(r.v) ? `<small>${esc(d[3])}</small>` : ''}</b></div>
        <div class="sc"><i class="w" style="left:${pos(r, d[7][0])}%;width:${pos(r, d[7][1]) - pos(r, d[7][0])}%"></i><i class="ok" style="left:${pos(r, d[6][0])}%;width:${pos(r, d[6][1]) - pos(r, d[6][0])}%"></i>${isNaN(r.v) ? '' : `<i class="nd" style="left:${pos(r, r.v)}%"></i>`}</div>
        <div class="lim"><span>${fr(d[4], d[8] > 1 ? 1 : d[8])}</span><span>idéal ${fr(d[6][0], d[8] > 1 ? 1 : d[8])} – ${fr(d[6][1], d[8] > 1 ? 1 : d[8])} ${esc(d[3])}</span><span>${fr(d[5], d[8] > 1 ? 1 : d[8])}</span></div></div>`;
    }).join('') + `</div>`;
    /* conseils */
    const adv = [], g = k => have.find(r => r.d[0] === k);
    const ph = g('ph_entity'), cl = g('chlorine_entity'), orp = g('orp_entity');
    if (ph && ph.v > ph.d[6][1]) adv.push(['mdi:arrow-down-bold', 'pH trop élevé : ajouter du pH moins', lvl(ph) === 3 ? P.red : P.amber, ph.id]);
    if (ph && ph.v < ph.d[6][0]) adv.push(['mdi:arrow-up-bold', 'pH trop bas : ajouter du pH plus', lvl(ph) === 3 ? P.red : P.amber, ph.id]);
    if (cl && cl.v < cl.d[6][0]) adv.push(['mdi:flask-plus-outline', 'Chlore insuffisant : augmenter la chloration', lvl(cl) === 3 ? P.red : P.amber, cl.id]);
    if (cl && cl.v > cl.d[6][1]) adv.push(['mdi:flask-minus-outline', 'Chlore élevé : réduire la chloration, éviter la baignade si > 5 mg/L', lvl(cl) === 3 ? P.red : P.amber, cl.id]);
    if (!cl && orp && orp.v < orp.d[6][0]) adv.push(['mdi:flask-plus-outline', 'Redox bas : désinfection insuffisante', lvl(orp) === 3 ? P.red : P.amber, orp.id]);
    if (adv.length) html += `<div class="alerts">${adv.map(a => this._al(a[0], a[1], a[2], a[3])).join('')}</div>`;
    if (!have.length) html += `<div class="idle" style="--c:${P.grey}"><ha-icon icon="mdi:information-outline"></ha-icon>En attente des capteurs (${rows.map(r => esc(r.d[1])).join(', ')})</div>`;
    else { const t = Math.max.apply(null, have.map(r => Date.parse(r.s.last_updated) || 0)); if (t) html += `<div class="idle" style="--c:${P.blue}"><ha-icon icon="mdi:clock-outline"></ha-icon>Dernière mesure : <b>${esc(dayFmt(t))}</b></div>`; }
    this._main(html);
  }
  _hist(k) {
    const rows = PW_DEF.filter(d => this._r.T[d[0]] && !isNaN(num(this._s(d[0]))));
    const tabs = rows.map(d => ({key: d[0], label: d[1], color: P.cyan, fmt: v => fr(v, d[8]) + (d[3] ? ' ' + d[3] : ''), spec: {entities: [this._r.T[d[0]]], agg: 'avg', conv: v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; }}}));
    if (tabs.length) histDialog(this, this._c.name || 'Analyse de l’eau', tabs, Math.max(0, tabs.findIndex(t => t.key === k)));
  }
}
NeonPoolWaterCard.DEF = {accent: 'blue'};
NeonPoolWaterCard.ICON = 'mdi:test-tube';
NeonPoolWaterCard.TITLE = 'Analyse de l’eau';
NeonPoolWaterCard.KEY = 'npw';
class NeonPoolWaterCardEditor extends NeonAppEditor {}
const PW_SEL = {entity: {domain: 'sensor'}};
NeonPoolWaterCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {type:'grid', name:'', schema:[{name:'temperature_entity', selector:PW_SEL}, {name:'ph_entity', selector:PW_SEL}]},
  {type:'grid', name:'', schema:[{name:'chlorine_entity', selector:PW_SEL}, {name:'orp_entity', selector:PW_SEL}]},
  {name:'salt_entity', selector:PW_SEL}
]), labels: {temperature_entity:'Température de l’eau', ph_entity:'pH', chlorine_entity:'Chlore libre', orp_entity:'Redox (ORP)', salt_entity:'Sel (électrolyseur)'}, dflt: Object.assign({accent: 'blue'}, APP_DFLT, PW_DFLT), truedef: ['collapsible']};
customElements.define('neonart-pool-water-card', NeonPoolWaterCard);
customElements.define('neonart-pool-water-card-editor', NeonPoolWaterCardEditor);
window.customCards.push({type: 'neonart-pool-water-card', name: 'NeonArt Pool Water Card', description: 'Analyse de l’eau de piscine : température, pH, chlore, redox, sel, avec zones idéales et conseils'});
class NeonEnergyCard extends NeonPoolBase {
  static getStubConfig() { return {name: 'Consommation'}; }
  static getConfigElement() { return document.createElement('neonart-energy-card-editor'); }
  _discover(h, c) {
    const r = cfgEnts(h, c, {power_entity: '', energy_entity: '', switch_entity: ''});
    if (!r.T.power_entity && !r.T.energy_entity) return null;
    r.name = 'Consommation'; return r;
  }
  _fetch() {
    const id = this._r.T.energy_entity; if (!id || this._busy) return;
    const days = Number(this._c.days) || 14; this._busy = true;
    Promise.all([statChange(this._hass, id, 'day'), statChange(this._hass, id, 'week'), statChange(this._hass, id, 'month'), statChange(this._hass, id, 'year'), statDaily(this._hass, id, days)])
      .then(v => { this._st4 = v; this._busy = false; this._update(); }).catch(e => { console.warn('neonart-energy-card', e); this._busy = false; });
  }
  _update() {
    const c = this._c, T = this._r.T, price = Number(c.price) || 0;
    const key = Math.floor(Date.now() / 300000) + '|' + (this._s('energy_entity') || {}).state;
    if (this._ek !== key) { this._ek = key; this._fetch(); }
    const p = num(this._s('power_entity')), sw = this._s('switch_entity'), on = sw ? sw.state === 'on' : p > (Number(c.idle_power) || 5);
    this._st(isNaN(p) ? '—' : on ? fr(p, 0) + ' W' : 'Au repos', isNaN(p) ? P.grey : on ? P.amber : P.grey);
    const S = this._st4 || [], kwh = v => isNaN(v) || v == null ? '—' : fr(v, v < 10 ? 2 : 1);
    const cost = v => price && !isNaN(v) ? ' · ' + fr(v * price, 2) + ' €' : '';
    let html = '';
    let env = '';
    if (T.power_entity) env += this._pill('mdi:flash', 'Puissance', isNaN(p) ? '—' : fr(p, 0) + ' W', on ? P.amber : P.grey).replace('<span class="pill"', '<span class="pill" data-h="power" style="cursor:pointer"');
    if (T.energy_entity) env += this._pill('mdi:counter', 'Compteur', kwh(num(this._s('energy_entity'))) + ' kWh', P.blue, T.energy_entity);
    if (env) html += `<div class="env">${env}</div>`;
    if (T.energy_entity) {
      html += `<div class="tiles">${this._tile('mdi:calendar-today', 'Aujourd’hui', kwh(S[0]), 'kWh', P.amber)}${this._tile('mdi:calendar-week', 'Semaine', kwh(S[1]), 'kWh', P.cyan)}${this._tile('mdi:calendar-month', 'Mois', kwh(S[2]), 'kWh', P.purple)}${this._tile('mdi:calendar', 'Année', kwh(S[3]), 'kWh', P.green)}</div>`;
      if (price) html += `<div class="env">${this._pill('mdi:currency-eur', 'Aujourd’hui', fr((S[0] || 0) * price, 2) + ' €', P.amber)}${this._pill('mdi:currency-eur', 'Mois', fr((S[2] || 0) * price, 2) + ' €', P.purple)}${this._pill('mdi:currency-eur', 'Année', fr((S[3] || 0) * price, 2) + ' €', P.green)}</div>`;
      const D = S[4] ? S[4].map(d => d.t >= midnight().getTime() && !isNaN(S[0]) ? {t: d.t, v: S[0]} : d) : null;
      if (D && D.length) {
        const mx = Math.max.apply(null, D.map(d => d.v).concat([0.001])), tot = D.reduce((a, d) => a + d.v, 0), td = midnight().getTime();
        this._D = {D, price, td};
        html += `<div class="more"><div class="sect">${D.length} derniers jours · ${kwh(tot)} kWh${cost(tot)}</div>${this._chart(D, mx, td, price)}</div>`;
      }
    }
    this._main(html);
  }
  /* histogramme quotidien : graduations, moyenne, jour survolé */
  _chart(D, mx, td, price) {
    const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(v || 1))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
    const top = nice(mx * 1.05), avg = D.reduce((a, d) => a + d.v, 0) / D.length;
    const gl = [0, .5, 1].map(f => `<i class="gl" style="bottom:${f * 100}%"><span>${fr(top * f, (top * f) % 1 ? 1 : 0)}</span></i>`).join('');
    const bars = D.map((d, i) => `<div class="b${d.t >= td ? ' td' : ''}${d.v <= 0 ? ' z' : ''}" data-bi="${i}"><i style="height:${Math.max(0, d.v / top * 100).toFixed(1)}%"></i></div>`).join('');
    const xl = D.map(d => { const x = new Date(d.t); return `<span class="${d.t >= td ? 'td' : ''}">${x.toLocaleDateString('fr-FR', {weekday: 'narrow'})}<b>${x.getDate()}</b></span>`; }).join('');
    return `<div class="c14" style="--c:${P.amber}"><div class="rd" data-rd>${this._rd(D.length - 1)}</div><div class="pl">${gl}<i class="av" style="bottom:${(avg / top * 100).toFixed(1)}%"><span>moy. ${fr(avg, avg < 10 ? 2 : 1)}</span></i><div class="cs">${bars}</div></div><div class="xl">${xl}</div></div>`;
  }
  _rd(i) {
    const X = this._D; if (!X || !X.D[i]) return '';
    const d = X.D[i], v = d.v, lab = d.t >= X.td ? 'aujourd’hui' : new Date(d.t).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'});
    return `<span>${esc(lab)}</span><b>${fr(v, v < 10 ? 2 : 1)}<small>kWh${X.price ? ' · ' + fr(v * X.price, 2) + ' €' : ''}</small></b>`;
  }
  _build() {
    super._build();
    if (this._lisC) return; this._lisC = true;
    const R = this.shadowRoot, sel = i => {
      const rd = R.querySelector('[data-rd]'); if (!rd || !this._D) return;
      const k = i == null ? this._D.D.length - 1 : i, h = this._rd(k); if (rd.innerHTML !== h) rd.innerHTML = h;
      R.querySelectorAll('.c14 .b').forEach(b => b.classList.toggle('on', i != null && +b.dataset.bi === i));
    };
    R.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('[data-bi]'); sel(b ? +b.dataset.bi : null); });
    R.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-bi]'); if (b) sel(+b.dataset.bi); });
  }
  _hist() {
    const T = this._r.T; if (!T.power_entity) return;
    histDialog(this, this._c.name || 'Consommation', [{label: 'Puissance', color: P.amber, fmt: v => fr(v, 0) + ' W', spec: {entities: [T.power_entity], agg: 'avg', conv: v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; }}}], 0);
  }
}
NeonEnergyCard.DEF = {accent: 'amber'};
NeonEnergyCard.ICON = 'mdi:lightning-bolt';
NeonEnergyCard.TITLE = 'Consommation';
NeonEnergyCard.KEY = 'nen';
NeonEnergyCard.EMPTY = 'Choisis un capteur de puissance et/ou d’énergie dans l’éditeur.';
class NeonEnergyCardEditor extends NeonAppEditor {}
NeonEnergyCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {type:'grid', name:'', schema:[{name:'power_entity', selector:{entity:{domain:'sensor', device_class:'power'}}}, {name:'energy_entity', selector:{entity:{domain:'sensor', device_class:'energy'}}}]},
  {name:'switch_entity', selector:{entity:{domain:['switch', 'input_boolean']}}},
  {type:'grid', name:'', schema:[{name:'price', selector:{number:{min:0, max:2, step:0.0001, mode:'box', unit_of_measurement:'€/kWh'}}}, {name:'days', selector:{number:{min:7, max:31, step:1, mode:'box', unit_of_measurement:'j'}}}]}
]), labels: {power_entity:'Puissance (W)', energy_entity:'Énergie (kWh, compteur)', switch_entity:'Interrupteur de l’appareil (facultatif)', price:'Prix du kWh (facultatif)', days:'Jours affichés'}, dflt: Object.assign({accent: 'amber', days: 14}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-energy-card', NeonEnergyCard);
customElements.define('neonart-energy-card-editor', NeonEnergyCardEditor);
window.customCards.push({type: 'neonart-energy-card', name: 'NeonArt Energy Card', description: 'Consommation électrique : puissance, jour / semaine / mois / année, histogramme quotidien, coût'});
const PV_KEYS = ['irrigation_duration','irrigation_amount','irrigation_mode','battery','valve_abnormal_state','real_time_irrigation_duration','real_time_irrigation_volume','hour_irrigation_volume','hour_irrigation_duration','actual_irrigation_amount','rain_delay_end_datetime','child_lock','water_flow_unit'];
const PV_DUR = [5, 10, 15, 30, 60], PV_VOL = [10, 20, 50, 100, 200];
class NeonValveCard extends NeonPoolBase {
  static getStubConfig() { return {name: 'Robinet'}; }
  static getConfigElement() { return document.createElement('neonart-valve-card-editor'); }
  _discover(h, c) {
    const E = h.entities || {}, S = h.states || {};
    let id = c.entity || '';
    if (!id) id = Object.keys(S).find(i => /^(switch|valve)\./.test(i) && /robinet|valve|irrig|arros/.test(i) && !/lock|child/.test(i)) || '';
    if (!id || !S[id]) return null;
    const did = (E[id] || {}).device_id, T = {entity: id}, all = [id];
    if (did) Object.keys(E).forEach(x => {
      if (E[x].device_id !== did || x === id) return; all.push(x);
      const oid = x.split('.')[1]; let best = '';
      PV_KEYS.forEach(k => { if ((oid === k || oid.endsWith('_' + k)) && k.length > best.length) best = k; });
      const dm = x.split('.')[0];
      if (best && /^irrigation_(duration|amount)$/.test(best) && dm !== 'number') best = '';
      if (best === 'irrigation_mode' && dm !== 'select') best = '';
      if (best && !T[best]) T[best] = x;
    });
    const d = did ? (h.devices || {})[did] || {} : {};
    return {did, T, all, name: d.name_by_user || d.name || 'Robinet'};
  }
  _mode() { const m = this._s('irrigation_mode'); return this._pm || (sok(m) ? m.state : 'duration'); }
  _update() {
    const T = this._r.T, sw = this._s('entity'), on = !!sw && (sw.state === 'on' || sw.state === 'open' || sw.state === 'opening');
    const ab = this._s('valve_abnormal_state'), abn = sok(ab) && !/normal|none|ok/i.test(ab.state);
    this._st(!sok(sw) ? 'Hors ligne' : abn ? 'Anomalie' : on ? 'Ouvert' : 'Fermé', !sok(sw) ? P.grey : abn ? P.red : on ? P.cyan : P.green);
    const bat = num(this._s('battery')), mode = this._mode(), vol = mode !== 'duration';
    const dN = num(this._s('irrigation_duration')), aN = num(this._s('irrigation_amount'));
    let env = '';
    if (!isNaN(bat)) env += this._pill(bat < 20 ? 'mdi:battery-alert-variant-outline' : 'mdi:battery', 'Pile', fr(bat, 0) + ' %', bat < 20 ? P.red : bat < 40 ? P.amber : P.green, T.battery);
    if (!vol && !isNaN(dN)) env += this._pill('mdi:timer-cog-outline', 'Consigne', fr(dN, 0) + ' min', P.purple, T.irrigation_duration);
    if (vol && !isNaN(aN)) env += this._pill('mdi:water-check-outline', 'Consigne', fr(aN, 0) + ' L', P.purple, T.irrigation_amount);
    const rd = this._s('rain_delay_end_datetime'), rdt = sok(rd) ? Date.parse(rd.state) : NaN;
    if (rdt > Date.now()) env += this._pill('mdi:weather-rainy', 'Pause pluie jusqu’au', esc(dayFmt(rdt)), P.blue, T.rain_delay_end_datetime);
    let html = env ? `<div class="env">${env}</div>` : '';
    const v = num(this._s('real_time_irrigation_volume'));
    if (on) {
      const t0 = Date.parse(sw.last_changed), el = (Date.now() - t0) / 60000;
      if (!vol && dN > 0) html += this._runBlock(dur(Math.max(0, dN - el)), 'restant', isNaN(v) ? '' : fr(v, 0) + ' L écoulés', 'fin vers ' + hhmm(t0 + dN * 60000), el / dN, P.cyan);
      else if (vol && aN > 0 && !isNaN(v)) html += this._runBlock(fr(Math.max(0, aN - v), 0), 'L restants', 'ouvert depuis ' + dur(el), fr(v, 0) + ' / ' + fr(aN, 0) + ' L', v / aN, P.cyan);
      else html += this._runBlock(dur(el), 'ouvert', '', isNaN(v) ? '' : fr(v, 0) + ' L', NaN, P.cyan);
    } else if (sw && sw.last_changed) {
      const hv = num(this._s('actual_irrigation_amount'));
      html += `<div class="idle" style="--c:${P.green}"><ha-icon icon="mdi:water-off-outline"></ha-icon>Fermé depuis <b>${esc(dayFmt(Date.parse(sw.last_changed)))}</b>${!isNaN(hv) && hv > 0 ? ` · dernier arrosage <b>${fr(hv, 0)} L</b>` : ''}</div>`;
    }
    if (abn) html += `<div class="alerts">${this._al('mdi:alert-circle-outline', 'Vanne : ' + this._f(ab), P.red, T.valve_abnormal_state)}</div>`;
    else if (!isNaN(bat) && bat < 20) html += `<div class="alerts">${this._al('mdi:battery-alert-variant-outline', 'Pile faible (' + fr(bat, 0) + ' %)', P.amber, T.battery)}</div>`;
    /* réglages + commande */
    if (!on && sok(sw)) {
      const ms = this._s('irrigation_mode'), opts = ms && Array.isArray(ms.attributes.options) ? ms.attributes.options : [];
      const fm = o => { const t = {duration: 'Durée', capacity: 'Volume', volume: 'Volume'}[o]; if (t) return t; try { return this._hass.formatEntityState ? this._hass.formatEntityState(ms, o) : o; } catch (e) { return o; } };
      if (opts.length > 1) html += `<div class="lbl2">Mode</div><div class="ch2">${opts.map(o => `<button data-m="${esc(o)}" class="${mode === o ? 'on' : ''}">${esc(fm(o))}</button>`).join('')}</div>`;
      const cur = vol ? aN : dN, list = vol ? PV_VOL : PV_DUR, sel = this._pv != null ? this._pv : cur;
      if ((vol && T.irrigation_amount) || (!vol && T.irrigation_duration)) html += `<div class="lbl2">${vol ? 'Volume' : 'Durée'}</div><div class="ch2">${list.map(x => `<button data-v="${x}" class="${sel === x ? 'on' : ''}">${x} ${vol ? 'L' : 'min'}</button>`).join('')}</div>`;
    }
    if (sok(sw)) html += `<div class="btns">${on ? this._btn('close', 'mdi:water-off', 'Fermer', P.red) : this._btn('open', 'mdi:water', 'Ouvrir', P.cyan)}</div>`;
    this._main(html);
  }
  _build() {
    super._build();
    if (!this._lisV) { this._lisV = true; this.shadowRoot.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-m],[data-v]'); if (!b) return;
      if (b.dataset.m) { this._pm = b.dataset.m; this._pv = null; } else this._pv = +b.dataset.v;
      this._update();
    }); }
  }
  async _act(a) {
    const h = this._hass, T = this._r.T, id = T.entity, dom = id.split('.')[0];
    if (a === 'close') { h.callService(dom, dom === 'valve' ? 'close_valve' : 'turn_off', {entity_id: id}); return; }
    try {
      const ms = this._s('irrigation_mode'), mode = this._mode(), vol = mode !== 'duration';
      if (this._pm && ms && ms.state !== this._pm) await h.callService('select', 'select_option', {entity_id: T.irrigation_mode, option: this._pm});
      const nk = vol ? 'irrigation_amount' : 'irrigation_duration';
      if (this._pv != null && T[nk] && num(this._s(nk)) !== this._pv) await h.callService('number', 'set_value', {entity_id: T[nk], value: this._pv});
      await h.callService(dom, dom === 'valve' ? 'open_valve' : 'turn_on', {entity_id: id});
      this._pm = null; this._pv = null;
    } catch (e) { console.error('neonart-valve-card', e); }
  }
}
NeonValveCard.DEF = {accent: 'green'};
NeonValveCard.ICON = 'mdi:water-pump';
NeonValveCard.TITLE = 'Robinet';
NeonValveCard.KEY = 'nvl';
NeonValveCard.EMPTY = 'Vanne introuvable : choisis l’interrupteur ou la vanne dans l’éditeur.';
class NeonValveCardEditor extends NeonAppEditor {}
NeonValveCardEditor.S = {schema: baseSchema({domain: ['switch', 'valve']}), labels: {entity: 'Vanne / interrupteur du robinet'}, dflt: Object.assign({accent: 'green'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-valve-card', NeonValveCard);
customElements.define('neonart-valve-card-editor', NeonValveCardEditor);
window.customCards.push({type: 'neonart-valve-card', name: 'NeonArt Valve Card', description: 'Robinet d’irrigation : ouverture avec durée ou volume, suivi, pile, anomalies'});
})(); } catch (e) { console.error('neonart-cards [pool]', e); }

/* ===== energy — NeonArt Energy Cards — compteur Linky, consommation & coût, consommateurs ===== */
try { (() => {
if (customElements.get('neonart-linky-card')) return;
const SEL = a2 => ({select:{mode:'dropdown', options:a2.map(a => ({value:a[0], label:a[1]}))}});
const ACCENTS = SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']]);
const baseSchema = (entSel, extra) => [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT}, {name:'accent', selector:ACCENTS}, {name:'entity', selector:{entity:entSel}},
  {name:'product_image', selector:TXT}
].concat([
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {type:'grid', name:'', schema:[{name:'show_image_collapsed', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}
], extra || []);
window.customCards = window.customCards || [];
const EN_CSS = `
.spk{display:block;width:100%;height:64px;cursor:pointer}
.spk path.a{fill:url(#spg)}
.spk path.l{fill:none;stroke:var(--c);stroke-width:1.6;vector-effect:non-scaling-stroke}
.ld{display:flex;flex-direction:column;gap:5px}
.ld .h{display:flex;justify-content:space-between;align-items:baseline;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#7b8ba0}
.ld .h b{font-size:13px;letter-spacing:0;color:var(--c)}
.ld .tr{position:relative;height:8px;border-radius:4px;background:rgba(255,255,255,.07);overflow:hidden}
.ld .tr i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:linear-gradient(90deg,${P.green},${P.amber} 70%,${P.red});background-size:var(--bw,100%) 100%;box-shadow:0 0 8px color-mix(in srgb,var(--c) 50%,transparent)}
.split{display:flex;height:10px;border-radius:5px;overflow:hidden;background:rgba(255,255,255,.07)}
.split i{display:block;height:100%}
.leg2{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:#93a9c0}
.leg2 span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.leg2 i{width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 6px var(--c)}
.leg2 b{color:#e6f2ff}
.c14 .stk{display:flex;flex-direction:column-reverse;width:58%;max-width:16px;border-radius:5px 5px 2px 2px;overflow:hidden;opacity:.8;transition:opacity .15s,box-shadow .15s}
.c14 .b .stk i{display:block;width:100%;max-width:none;min-height:0;border-radius:0;background:var(--sc);opacity:1;box-shadow:none}
.c14 .b.on .stk,.c14 .b.td .stk{opacity:1;box-shadow:0 0 12px color-mix(in srgb,var(--c) 55%,transparent)}
.c14 .b.td .stk i:last-child,.c14 .b.on .stk i:last-child{background:linear-gradient(180deg,#fff,var(--sc) 60%)}
.rk{display:flex;flex-direction:column;gap:2px}
.rk .r{display:grid;grid-template-columns:20px minmax(0,1fr) auto;align-items:center;gap:4px 9px;padding:6px 6px;border-radius:10px;cursor:pointer}
.rk .r:hover{background:rgba(255,255,255,.04)}
.rk .r>ha-icon{--mdc-icon-size:17px;color:var(--c)}
.rk .r .n{font-size:12.5px;font-weight:600;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rk .r .v{text-align:right;white-space:nowrap}
.rk .r .v b{font-size:13px;font-weight:800;color:var(--c)}
.rk .r .v small{display:block;font-size:10px;color:#7b8ba0}
.rk .r s{grid-column:2/4;display:block;height:4px;border-radius:2px;background:rgba(255,255,255,.06);overflow:hidden;text-decoration:none}
.rk .r s i{display:block;height:100%;border-radius:2px;background:var(--c);box-shadow:0 0 6px var(--c)}
.rk .r.off{opacity:.45}
.rk .r.un>ha-icon,.rk .r.un .v b{color:#7b8ba0}
.col .rk .r.x{display:none}
`;
const pn2 = v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; };
class NeonEnBase extends NeonPoolBase {
  _build() { super._build(); const st = this.shadowRoot.querySelector('style'); if (st) st.textContent += FS(EN_CSS); }
}
const LK_DFLT = {power_entity: 'sensor.zlinky_sinsts', peak_entity: 'sensor.zlinky_smaxsn', voltage_entity: 'sensor.zlinky_urms1', current_entity: 'sensor.zlinky_irms1', tariff_entity: 'sensor.zlinky_current_price', subscribed_entity: 'sensor.zlinky_pref', hp_entity: 'sensor.zlinky_easf02', hc_entity: 'sensor.zlinky_easf01', total_entity: 'sensor.zlinky_east'};
class NeonLinkyCard extends NeonEnBase {
  static getStubConfig() { return {name: 'Compteur'}; }
  static getConfigElement() { return document.createElement('neonart-linky-card-editor'); }
  _discover(h, c) { const r = cfgEnts(h, c, LK_DFLT); if (!r.T.power_entity) return null; r.name = 'Compteur'; return r; }
  _fetch() {
    if (this._busy) return; this._busy = true;
    histSeries(this._hass, {entities: [this._r.T.power_entity], agg: 'avg', conv: pn2}, Number(this._c.hours) || 12)
      .then(p => { this._sp = p; this._busy = false; this._update(); }).catch(() => { this._busy = false; });
  }
  _update() {
    const c = this._c, T = this._r.T, k = Math.floor(Date.now() / 300000);
    if (this._sk !== k) { this._sk = k; this._fetch(); }
    const p = num(this._s('power_entity')), sub = (num(this._s('subscribed_entity')) || Number(c.subscribed_kva) || 9) * 1000;
    const tf = this._s('tariff_entity'), ts = sok(tf) ? String(tf.state).toUpperCase() : '', hc = /CREUS|HC/.test(ts), hp = /PLEIN|HP/.test(ts);
    this._st(hc ? 'Heures creuses' : hp ? 'Heures pleines' : (sok(tf) ? this._f(tf) : '—'), hc ? P.cyan : hp ? P.magenta : P.grey);
    const ld = isNaN(p) ? NaN : p / sub * 100, lc = ld < 50 ? P.green : ld < 80 ? P.amber : P.red;
    let env = '';
    env += this._pill('mdi:flash', 'Puissance', isNaN(p) ? '—' : fr(p, 0) + ' VA', P.amber).replace('<span class="pill"', '<span class="pill" data-h="p" style="cursor:pointer"');
    const pk = num(this._s('peak_entity')); if (!isNaN(pk)) env += this._pill('mdi:arrow-collapse-up', 'Pointe du jour', fr(pk, 0) + ' VA', P.magenta, T.peak_entity);
    const u = num(this._s('voltage_entity')); if (!isNaN(u)) env += this._pill('mdi:sine-wave', '', fr(u, 0) + ' V', u < 207 || u > 253 ? P.red : P.purple, T.voltage_entity);
    const a = num(this._s('current_entity')); if (!isNaN(a)) env += this._pill('mdi:current-ac', '', fr(a, 0) + ' A', P.blue, T.current_entity);
    let html = `<div class="env">${env}</div>`;
    html += `<div class="ld" style="--c:${lc}"><div class="h"><span>Charge du compteur</span><b>${isNaN(ld) ? '—' : fr(ld, 0) + ' %'} <small style="font-size:10px;color:#7b8ba0;font-weight:600">de ${fr(sub / 1000, 0)} kVA</small></b></div><div class="tr"><i style="width:${isNaN(ld) ? 0 : clamp(ld, 0, 100).toFixed(1)}%;--bw:${isNaN(ld) || ld <= 0 ? 100 : (100 / clamp(ld, 1, 100) * 100).toFixed(0)}%"></i></div></div>`;
    const sp = this._sp;
    if (sp && sp.length > 1) {
      const vs = sp.map(x => x.v), mx = Math.max.apply(null, vs.concat([1])) * 1.1, n = vs.length;
      const pts = vs.map((v, i) => (i / (n - 1) * 240).toFixed(1) + ' ' + (60 - v / mx * 58).toFixed(1));
      html += `<div class="nodep" style="--c:${P.amber};gap:4px;padding:10px 12px 6px"><div class="leg2"><span>${fr(Number(c.hours) || 12, 0)} h</span><span>max <b>${fr(Math.max.apply(null, vs), 0)} VA</b> · moy. <b>${fr(vs.reduce((s, v) => s + v, 0) / n, 0)} VA</b></span></div><svg class="spk" data-h="p" viewBox="0 0 240 60" preserveAspectRatio="none"><defs><linearGradient id="spg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.amber}" stop-opacity=".45"/><stop offset="1" stop-color="${P.amber}" stop-opacity="0"/></linearGradient></defs><path class="a" d="M0 60L${pts.join('L')}L240 60Z"/><path class="l" d="M${pts.join('L')}"/></svg></div>`;
    }
    const t = [], add = (k2, icon, label, color, f) => { const s = this._s(k2); if (sok(s)) t.push(this._tile(icon, label, f(parseFloat(s.state)), f === mwh ? 'MWh' : 'kWh', color, T[k2])); };
    const mwh = v => fr(v / 1000, 2), kw = v => fr(v, 0);
    add('hp_entity', 'mdi:white-balance-sunny', 'Index HP', P.magenta, kw);
    add('hc_entity', 'mdi:weather-night', 'Index HC', P.cyan, kw);
    add('total_entity', 'mdi:counter', 'Index total', P.green, mwh);
    if (t.length) html += `<div class="more"><div class="sect">Index</div><div class="tiles">${t.join('')}</div></div>`;
    this._main(html);
  }
  _hist() {
    const T = this._r.T, tabs = [{label: 'Puissance', color: P.amber, fmt: v => fr(v, 0) + ' VA', spec: {entities: [T.power_entity], agg: 'avg', conv: pn2}}];
    if (T.voltage_entity) tabs.push({label: 'Tension', color: P.purple, fmt: v => fr(v, 0) + ' V', spec: {entities: [T.voltage_entity], agg: 'avg', conv: pn2}});
    if (T.current_entity) tabs.push({label: 'Courant', color: P.blue, fmt: v => fr(v, 1) + ' A', spec: {entities: [T.current_entity], agg: 'avg', conv: pn2}});
    histDialog(this, this._c.name || 'Compteur', tabs, 0);
  }
}
NeonLinkyCard.DEF = {accent: 'amber'};
NeonLinkyCard.ICON = 'mdi:meter-electric';
NeonLinkyCard.TITLE = 'Compteur';
NeonLinkyCard.KEY = 'nlk';
NeonLinkyCard.EMPTY = 'Choisis le capteur de puissance du compteur dans l’éditeur.';
class NeonLinkyCardEditor extends NeonAppEditor {}
const ES = {entity: {domain: 'sensor'}};
NeonLinkyCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {type:'grid', name:'', schema:[{name:'power_entity', selector:ES}, {name:'peak_entity', selector:ES}]},
  {type:'grid', name:'', schema:[{name:'voltage_entity', selector:ES}, {name:'current_entity', selector:ES}]},
  {type:'grid', name:'', schema:[{name:'tariff_entity', selector:ES}, {name:'subscribed_entity', selector:ES}]},
  {type:'grid', name:'', schema:[{name:'hp_entity', selector:ES}, {name:'hc_entity', selector:ES}]},
  {type:'grid', name:'', schema:[{name:'total_entity', selector:ES}, {name:'hours', selector:{number:{min:1, max:48, step:1, mode:'box', unit_of_measurement:'h'}}}]}
]), labels: {power_entity:'Puissance apparente (VA)', peak_entity:'Pointe du jour', voltage_entity:'Tension', current_entity:'Courant', tariff_entity:'Période tarifaire', subscribed_entity:'Puissance souscrite (kVA)', hp_entity:'Index heures pleines', hc_entity:'Index heures creuses', total_entity:'Index total', hours:'Durée du graphique'}, dflt: Object.assign({accent: 'amber', hours: 12}, APP_DFLT, LK_DFLT), truedef: ['collapsible']};
customElements.define('neonart-linky-card', NeonLinkyCard);
customElements.define('neonart-linky-card-editor', NeonLinkyCardEditor);
window.customCards.push({type: 'neonart-linky-card', name: 'NeonArt Linky Card', description: 'Compteur Linky : puissance, charge, HP/HC, tension, courant, graphique, index'});
const statDailyMulti = async (hass, ids, days) => {
  const s = midnight(); s.setDate(s.getDate() - days + 1);
  const r = await hass.callWS({type: 'recorder/statistics_during_period', start_time: s.toISOString(), statistic_ids: ids, period: 'day', types: ['change']});
  const out = ids.map(() => { const a = []; for (let i = 0; i < days; i++) { const d = new Date(s); d.setDate(s.getDate() + i); a.push({t: d.getTime(), v: 0}); } return a; });
  ids.forEach((id, j) => ((r && r[id]) || []).forEach(x => { const t = typeof x.start === 'number' ? x.start : Date.parse(x.start), i = Math.round((t - s.getTime()) / 864e5); if (i >= 0 && i < days && x.change != null) out[j][i].v = x.change; }));
  const today = await Promise.all(ids.map(id => statChange(hass, id, 'day')));
  today.forEach((v, j) => { if (!isNaN(v)) out[j][days - 1].v = v; });
  return out;
};
class NeonEnergyCostCard extends NeonEnBase {
  static getStubConfig() { return {name: 'Consommation'}; }
  static getConfigElement() { return document.createElement('neonart-energy-cost-card-editor'); }
  _discover(h, c) { const r = cfgEnts(h, c, {hp_entity: 'sensor.zlinky_easf02', hc_entity: 'sensor.zlinky_easf01'}); if (!r.T.hp_entity && !r.T.hc_entity) return null; r.name = 'Consommation'; return r; }
  _fetch() {
    if (this._busy) return; this._busy = true;
    const T = this._r.T, ids = [T.hp_entity, T.hc_entity].filter(Boolean);
    statDailyMulti(this._hass, ids, 30).then(o => { this._D = {hp: T.hp_entity ? o[0] : null, hc: T.hc_entity ? o[T.hp_entity ? 1 : 0] : null}; this._busy = false; this._update(); }).catch(e => { console.warn('neonart-energy-cost-card', e); this._busy = false; });
  }
  _update() {
    const c = this._c, k = Math.floor(Date.now() / 300000);
    if (this._ek !== k) { this._ek = k; this._fetch(); }
    const ph = Number(c.price_hp) || 0, pc = Number(c.price_hc) || 0, D = this._D;
    if (!D) { this._st('…', P.grey); this._main('<div class="idle"><ha-icon icon="mdi:timer-sand"></ha-icon>Chargement des statistiques…</div>'); return; }
    const n = (D.hp || D.hc).length, day = i => { const a = D.hp ? D.hp[i].v : 0, b = D.hc ? D.hc[i].v : 0; return {t: (D.hp || D.hc)[i].t, hp: a, hc: b, kwh: a + b, eur: a * ph + b * pc}; };
    const days = []; for (let i = 0; i < n; i++) days.push(day(i));
    const sum = (from) => days.slice(from).reduce((s, d) => ({kwh: s.kwh + d.kwh, eur: s.eur + d.eur, hp: s.hp + d.hp, hc: s.hc + d.hc}), {kwh: 0, eur: 0, hp: 0, hc: 0});
    const td = days[n - 1], yd = days[n - 2] || {kwh: NaN, eur: NaN}, w = sum(n - 7), m = sum(0), cost = !!(ph || pc);
    this._st(fr(td.kwh, 1) + ' kWh aujourd’hui', P.amber);
    const tile = (icon, label, d, color) => `<div class="tl" style="--c:${color}"><small><ha-icon icon="${icon}"></ha-icon>${esc(label)}</small><b>${fr(d.kwh, d.kwh < 100 ? 1 : 0)}<em>kWh</em></b>${cost ? `<small style="font-weight:700;color:#e6f2ff">${fr(d.eur, 2)} €</small>` : ''}</div>`;
    let html = `<div class="tiles">${tile('mdi:calendar-today', 'Aujourd’hui', td, P.amber)}${tile('mdi:calendar-arrow-left', 'Hier', yd, P.cyan)}${tile('mdi:calendar-week', '7 jours', w, P.purple)}${tile('mdi:calendar-month', '30 jours', m, P.green)}</div>`;
    /* histogramme empilé HP / HC */
    const L = Number(c.days) || 14, sl = days.slice(n - L), mx = Math.max.apply(null, sl.map(d => d.kwh).concat([0.1]));
    const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(v || 1))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };
    const top = nice(mx * 1.05), avg = sl.reduce((s, d) => s + d.kwh, 0) / sl.length, tday = midnight().getTime();
    this._CD = {sl, cost, tday};
    const gl = [0, .5, 1].map(f => `<i class="gl" style="bottom:${f * 100}%"><span>${fr(top * f, (top * f) % 1 ? 1 : 0)}</span></i>`).join('');
    const bars = sl.map((d, i) => `<div class="b${d.t >= tday ? ' td' : ''}" data-ci="${i}"><span class="stk" style="height:${(d.kwh / top * 100).toFixed(1)}%">${d.hc > 0 ? `<i style="--sc:${P.cyan};height:${(d.hc / (d.kwh || 1) * 100).toFixed(1)}%"></i>` : ''}${d.hp > 0 ? `<i style="--sc:${P.magenta};height:${(d.hp / (d.kwh || 1) * 100).toFixed(1)}%"></i>` : ''}</span></div>`).join('');
    const xl = sl.map(d => { const x = new Date(d.t); return `<span class="${d.t >= tday ? 'td' : ''}">${x.toLocaleDateString('fr-FR', {weekday: 'narrow'})}<b>${x.getDate()}</b></span>`; }).join('');
    html += `<div class="c14" style="--c:${P.amber}"><div class="rd" data-crd>${this._crd(sl.length - 1)}</div><div class="pl">${gl}<i class="av" style="bottom:${(avg / top * 100).toFixed(1)}%"><span>moy. ${fr(avg, 1)}</span></i><div class="cs">${bars}</div></div><div class="xl">${xl}</div><div class="leg2"><span style="--c:${P.magenta}"><i></i>Heures pleines</span><span style="--c:${P.cyan}"><i></i>Heures creuses</span></div></div>`;
    /* répartition HP / HC sur 30 jours */
    if (D.hp && D.hc && m.kwh > 0) {
      const php = m.hp / m.kwh * 100;
      html += `<div class="more"><div class="sect">Répartition 30 jours</div><div class="split"><i style="width:${php.toFixed(1)}%;background:${P.magenta};box-shadow:0 0 8px ${P.magenta}"></i><i style="width:${(100 - php).toFixed(1)}%;background:${P.cyan}"></i></div><div class="leg2"><span style="--c:${P.magenta}"><i></i>HP <b>${fr(php, 0)} %</b> · ${fr(m.hp, 0)} kWh${cost ? ' · ' + fr(m.hp * ph, 2) + ' €' : ''}</span><span style="--c:${P.cyan}"><i></i>HC <b>${fr(100 - php, 0)} %</b> · ${fr(m.hc, 0)} kWh${cost ? ' · ' + fr(m.hc * pc, 2) + ' €' : ''}</span></div>${cost ? `<div class="leg2"><span>Prix moyen</span><span><b>${fr(m.eur / m.kwh, 4)} €/kWh</b></span></div>` : ''}</div>`;
    }
    this._main(html);
  }
  _crd(i) {
    const X = this._CD; if (!X || !X.sl[i]) return '';
    const d = X.sl[i], lab = d.t >= X.tday ? 'aujourd’hui' : new Date(d.t).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'});
    return `<span>${esc(lab)}</span><b>${fr(d.kwh, 1)}<small>kWh · HP ${fr(d.hp, 1)} · HC ${fr(d.hc, 1)}${X.cost ? ' · ' + fr(d.eur, 2) + ' €' : ''}</small></b>`;
  }
  _build() {
    super._build();
    if (this._lisC) return; this._lisC = true;
    const R = this.shadowRoot, sel = i => {
      const rd = R.querySelector('[data-crd]'); if (!rd || !this._CD) return;
      const h = FS(this._crd(i == null ? this._CD.sl.length - 1 : i)); if (rd.innerHTML !== h) rd.innerHTML = h;
      R.querySelectorAll('.c14 .b').forEach(b => b.classList.toggle('on', i != null && +b.dataset.ci === i));
    };
    R.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('[data-ci]'); sel(b ? +b.dataset.ci : null); });
    R.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('[data-ci]'); if (b) sel(+b.dataset.ci); });
  }
}
NeonEnergyCostCard.DEF = {accent: 'amber'};
NeonEnergyCostCard.ICON = 'mdi:cash-multiple';
NeonEnergyCostCard.TITLE = 'Consommation';
NeonEnergyCostCard.KEY = 'nec';
class NeonEnergyCostCardEditor extends NeonAppEditor {}
NeonEnergyCostCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {type:'grid', name:'', schema:[{name:'hp_entity', selector:ES}, {name:'hc_entity', selector:ES}]},
  {type:'grid', name:'', schema:[{name:'price_hp', selector:{number:{min:0, max:2, step:0.0001, mode:'box', unit_of_measurement:'€/kWh'}}}, {name:'price_hc', selector:{number:{min:0, max:2, step:0.0001, mode:'box', unit_of_measurement:'€/kWh'}}}]},
  {name:'days', selector:{number:{min:7, max:30, step:1, mode:'box', unit_of_measurement:'j'}}}
]), labels: {hp_entity:'Index heures pleines (kWh)', hc_entity:'Index heures creuses (kWh)', price_hp:'Prix HP', price_hc:'Prix HC', days:'Jours affichés'}, dflt: Object.assign({accent: 'amber', days: 14, hp_entity: 'sensor.zlinky_easf02', hc_entity: 'sensor.zlinky_easf01'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-energy-cost-card', NeonEnergyCostCard);
customElements.define('neonart-energy-cost-card-editor', NeonEnergyCostCardEditor);
window.customCards.push({type: 'neonart-energy-cost-card', name: 'NeonArt Energy Cost Card', description: 'Consommation et coût : jour, hier, 7 et 30 jours, histogramme HP/HC, répartition'});
class NeonPowerRankCard extends NeonEnBase {
  static getStubConfig() { return {name: 'Consommateurs', items: []}; }
  static getConfigElement() { return document.createElement('neonart-power-rank-card-editor'); }
  _discover(h, c) {
    const items = (c.items || []).map(x => typeof x === 'string' ? {entity: x} : x).filter(x => x && x.entity);
    if (!items.length) return null;
    const all = items.map(x => x.entity).concat(items.map(x => x.energy).filter(Boolean));
    if (c.total_entity) all.push(c.total_entity);
    return {T: {total_entity: c.total_entity || ''}, all, items, name: 'Consommateurs'};
  }
  _fetch() {
    const it = this._r.items.filter(x => x.energy); if (!it.length || this._busy) return; this._busy = true;
    Promise.all(it.map(x => statChange(this._hass, x.energy, 'day').catch(() => NaN))).then(v => { this._kwh = {}; it.forEach((x, i) => { this._kwh[x.energy] = v[i]; }); this._busy = false; this._update(); }).catch(() => { this._busy = false; });
  }
  _update() {
    const c = this._c, S = this._hass.states, k = Math.floor(Date.now() / 300000);
    if (this._ek !== k) { this._ek = k; this._fetch(); }
    const cols = [P.cyan, P.green, P.purple, P.blue, P.magenta, P.amber];
    const rows = this._r.items.map((x, i) => {
      const s = S[x.entity], fn = (s && s.attributes.friendly_name) || x.entity;
      return {x, i, w: num(s), name: x.name || fn, icon: x.icon || (s && s.attributes.icon) || 'mdi:power-plug', color: x.color ? col(x.color) : cols[i % cols.length], kwh: x.energy && this._kwh ? this._kwh[x.energy] : NaN};
    }).sort((a, b) => (isNaN(b.w) ? -1 : b.w) - (isNaN(a.w) ? -1 : a.w));
    const meas = rows.reduce((s, r) => s + (isNaN(r.w) ? 0 : r.w), 0), tot = num(this._s('total_entity'));
    const other = !isNaN(tot) ? Math.max(0, tot - meas) : NaN, mx = Math.max.apply(null, rows.map(r => isNaN(r.w) ? 0 : r.w).concat([isNaN(other) ? 0 : other, 1]));
    const on = rows.filter(r => r.w >= (Number(c.idle_power) || 2)).length;
    this._st(fr(meas, 0) + ' W', P.cyan);
    let env = this._pill('mdi:power-plug-outline', 'Actifs', on + ' / ' + rows.length, P.green);
    if (!isNaN(tot)) env += this._pill('mdi:home-lightning-bolt-outline', 'Maison', fr(tot, 0) + ' W', P.amber, c.total_entity) + this._pill('mdi:chart-donut', 'Couverture', fr(clamp(meas / (tot || 1) * 100, 0, 100), 0) + ' %', P.purple);
    const top = Number(c.top) || 6;
    let list = rows.map((r, j) => `<div class="r${r.w < (Number(c.idle_power) || 2) ? ' off' : ''}${j >= top ? ' x' : ''}" style="--c:${r.color}" data-e="${esc(r.x.entity)}"><ha-icon icon="${esc(r.icon)}"></ha-icon><span class="n">${esc(r.name)}</span><span class="v"><b>${isNaN(r.w) ? '—' : fr(r.w, 0) + ' W'}</b>${!isNaN(r.kwh) ? `<small>${fr(r.kwh, 2)} kWh auj.</small>` : ''}</span><s><i style="width:${isNaN(r.w) ? 0 : (r.w / mx * 100).toFixed(1)}%"></i></s></div>`).join('');
    if (!isNaN(other)) list += `<div class="r un" style="--c:${P.grey}" data-e="${esc(c.total_entity)}"><ha-icon icon="mdi:help-circle-outline"></ha-icon><span class="n">Non mesuré</span><span class="v"><b>${fr(other, 0)} W</b><small>reste de la maison</small></span><s><i style="width:${(other / mx * 100).toFixed(1)}%"></i></s></div>`;
    this._main(`<div class="env">${env}</div><div class="rk">${list}</div>`);
  }
}
NeonPowerRankCard.DEF = {accent: 'cyan'};
NeonPowerRankCard.ICON = 'mdi:podium';
NeonPowerRankCard.TITLE = 'Consommateurs';
NeonPowerRankCard.KEY = 'npr2';
NeonPowerRankCard.EMPTY = 'Ajoute des capteurs de puissance (items) dans la configuration YAML.';
class NeonPowerRankCardEditor extends NeonAppEditor {}
NeonPowerRankCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {name:'total_entity', selector:{entity:{domain:'sensor'}}},
  {type:'grid', name:'', schema:[{name:'top', selector:{number:{min:1, max:30, step:1, mode:'box'}}}, {name:'idle_power', selector:{number:{min:0, max:50, step:1, mode:'box', unit_of_measurement:'W'}}}]}
]), labels: {total_entity:'Puissance totale de la maison (pour le « non mesuré »)', top:'Lignes visibles carte repliée', idle_power:'En dessous : appareil considéré éteint'}, dflt: Object.assign({accent: 'cyan', top: 6, idle_power: 2}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-power-rank-card', NeonPowerRankCard);
customElements.define('neonart-power-rank-card-editor', NeonPowerRankCardEditor);
window.customCards.push({type: 'neonart-power-rank-card', name: 'NeonArt Power Rank Card', description: 'Consommateurs : classement des prises mesurées, kWh du jour, part non mesurée'});
})(); } catch (e) { console.error('neonart-cards [energy]', e); }

/* ===== climate — NeonArt Climate Cards — météo, qualité de l'air, pollens, air intérieur, pièces, climatisation ===== */
try { (() => {
if (customElements.get('neonart-weather-card')) return;
const SEL = a2 => ({select:{mode:'dropdown', options:a2.map(a => ({value:a[0], label:a[1]}))}});
const ACCENTS = SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']]);
const baseSchema = (entSel, extra) => [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT}, {name:'accent', selector:ACCENTS}, {name:'entity', selector:{entity:entSel}},
  {name:'product_image', selector:TXT}
].concat([
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {type:'grid', name:'', schema:[{name:'show_image_collapsed', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}
], extra || []);
window.customCards = window.customCards || [];
const CL_CSS = `
.leg2{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:#93a9c0}
.leg2 span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.leg2 i{width:8px;height:8px;border-radius:50%;background:var(--c);box-shadow:0 0 6px var(--c)}
.leg2 b{color:#e6f2ff}
.wxh{display:flex;align-items:center;gap:14px;cursor:pointer}
.wxh>ha-icon{--mdc-icon-size:58px;color:var(--c);filter:drop-shadow(0 0 12px color-mix(in srgb,var(--c) 60%,transparent));flex:none}
.wxh .t{font-size:44px;font-weight:800;line-height:1;color:#f1f9ff;letter-spacing:-.02em;white-space:nowrap}
.wxh .t small{font-size:18px;font-weight:600;color:#93a9c0;margin-left:2px}
.wxh .d{display:flex;flex-direction:column;gap:3px;min-width:0}
.wxh .d b{font-size:15px;color:var(--c)}
.wxh .d span{font-size:11.5px;color:#93a9c0}
.wxh .mm{margin-left:auto;text-align:right;font-size:11.5px;color:#93a9c0;display:flex;flex-direction:column;gap:3px;white-space:nowrap}
.wxh .mm b{font-size:13px}
.box{padding:8px 10px 8px;border-radius:12px;background:linear-gradient(180deg,#141b2a,#0b1019);border:1px solid rgba(255,255,255,.07);display:flex;flex-direction:column;gap:6px}
.box .bh{display:flex;justify-content:space-between;align-items:baseline;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#7b8ba0}
.box .bh b{font-size:11px;letter-spacing:0;text-transform:none;color:var(--c)}
.hr svg{display:block;width:100%;height:60px;overflow:visible}
.hr .cv{fill:none;stroke:var(--c);stroke-width:2;vector-effect:non-scaling-stroke}
.hr .pr{fill:rgba(77,139,255,.6)}
.hr .cols{display:grid;grid-template-columns:repeat(8,1fr);gap:2px}
.hr .cols div{display:flex;flex-direction:column;align-items:center;gap:1px;font-size:10px;color:#7b8ba0}
.hr .cols ha-icon{--mdc-icon-size:19px;color:var(--c)}
.hr .cols b{font-size:12.5px;color:#e6f2ff}
.hr .cols i{font-style:normal;font-size:9.5px;color:#6fa0ff;min-height:12px}
.dl{display:flex;flex-direction:column;gap:1px}
.dl .r{display:grid;grid-template-columns:82px 22px 44px 30px minmax(40px,1fr) 30px;align-items:center;gap:7px;padding:4px 6px;border-radius:8px;font-size:12px;color:#c8d8ea}
.dl .r.td{background:rgba(255,255,255,.045)}
.dl .r .n{font-weight:700;color:#e6f2ff}
.dl .r .n::first-letter{text-transform:uppercase}
.dl .r ha-icon{--mdc-icon-size:19px;color:var(--c)}
.dl .r .p{font-size:10.5px;color:#6fa0ff;text-align:right;white-space:nowrap}
.dl .r .lo{text-align:right;color:#8fb8ff}
.dl .r .hi{font-weight:800;color:#ffd08a}
.dl .r .bar{position:relative;height:6px;border-radius:3px;background:rgba(255,255,255,.06)}
.dl .r .bar i{position:absolute;top:0;bottom:0;border-radius:3px;box-shadow:0 0 6px rgba(255,255,255,.15)}
.nr{display:flex;gap:2px;height:8px}
.nr i{flex:1;border-radius:2px;background:rgba(255,255,255,.08)}
.col .hc{display:none}
.dua{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dua .x{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:linear-gradient(180deg,#141b2a,#0b1019);border:1px solid color-mix(in srgb,var(--c) 35%,transparent);cursor:pointer;min-width:0}
.dua .x .o{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:18px;font-weight:800;color:#0b1019;background:var(--c);box-shadow:0 0 14px color-mix(in srgb,var(--c) 60%,transparent);flex:none}
.dua .x>div{min-width:0}
.dua .x small{display:block;font-size:10px;font-weight:700;letter-spacing:.06em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-transform:uppercase;color:#7b8ba0}
.dua .x b{font-size:14px;color:var(--c);white-space:nowrap}
.lv{display:flex;flex-direction:column;gap:2px}
.lv .r{display:grid;grid-template-columns:minmax(0,1fr) 56px auto;align-items:center;gap:8px;padding:5px 4px;border-radius:8px;cursor:pointer}
.lv .r:hover{background:rgba(255,255,255,.04)}
.lv .r .n{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;color:#e6f2ff;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lv .r .n ha-icon{--mdc-icon-size:16px;color:var(--c);flex:none}
.lv .r .n>span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.lv .r .n em{display:block;font-style:normal;font-size:10px;font-weight:500;color:#7b8ba0}
.lv .sg{display:flex;gap:2px}
.lv .sg i{flex:1;height:7px;border-radius:2px;background:rgba(255,255,255,.08)}
.lv .sg i.on{background:var(--c);box-shadow:0 0 6px color-mix(in srgb,var(--c) 60%,transparent)}
.lv .r .v{text-align:right;font-size:11.5px;font-weight:700;color:var(--c);white-space:nowrap}
.lv .r .v small{display:block;font-size:10px;font-weight:500;color:#7b8ba0}
.rgs{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rg{position:relative;display:flex;flex-direction:column;align-items:center;padding:6px 6px 8px;border-radius:12px;background:linear-gradient(180deg,#141b2a,#0b1019);border:1px solid rgba(255,255,255,.07);cursor:pointer}
.rg svg{width:100px;height:100px}
.rg circle{fill:none;stroke-width:8;stroke-linecap:round}
.rg .bg{stroke:rgba(255,255,255,.07)}
.rg .fg{stroke:var(--c);filter:drop-shadow(0 0 4px var(--c))}
.rg .in{position:absolute;top:36px;left:0;right:0;text-align:center;pointer-events:none}
.rg .in b{display:block;font-size:22px;font-weight:800;color:#f1f9ff;line-height:1.05}
.rg .in small{font-size:10px;color:#7b8ba0}
.rg .lb{margin-top:-12px;font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#7b8ba0}
.rg .q{font-size:12px;font-weight:700;color:var(--c)}
.rm{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.rt{display:flex;flex-direction:column;gap:4px;padding:9px 11px 8px;border-radius:12px;background:linear-gradient(180deg,#141b2a,#0b1019);border:1px solid color-mix(in srgb,var(--c) 28%,transparent);cursor:pointer;min-width:0}
.rt .h{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;color:#c8d8ea;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rt .h ha-icon{--mdc-icon-size:15px;color:var(--c);flex:none}
.rt .v{display:flex;align-items:baseline;justify-content:space-between;gap:6px}
.rt .v b{font-size:24px;font-weight:800;color:var(--c);line-height:1;text-shadow:0 0 12px color-mix(in srgb,var(--c) 45%,transparent)}
.rt .v b small{font-size:13px;font-weight:600}
.rt .v span{display:inline-flex;align-items:center;gap:2px;font-size:12px;font-weight:700;color:var(--hc)}
.rt .v span ha-icon{--mdc-icon-size:14px}
.rt svg{display:block;width:100%;height:22px}
.rt svg path{fill:none;stroke:var(--c);stroke-width:1.5;vector-effect:non-scaling-stroke;opacity:.85}
.rt .mm{font-size:10px;color:#7b8ba0}
.rt.na{opacity:.45}
.ach{display:flex;align-items:center;justify-content:center;gap:18px;padding:4px 0}
.ach .tg{text-align:center}
.ach .tg b{display:block;font-size:42px;font-weight:800;color:var(--c);line-height:1;text-shadow:0 0 18px color-mix(in srgb,var(--c) 50%,transparent)}
.ach .tg small{font-size:10px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#7b8ba0}
.ach button{width:44px;height:44px;border-radius:50%;border:1px solid color-mix(in srgb,var(--c) 45%,transparent);background:color-mix(in srgb,var(--c) 10%,transparent);color:var(--c);cursor:pointer;display:grid;place-items:center}
.ach button ha-icon{--mdc-icon-size:22px}
.ach button:disabled{opacity:.3;cursor:default}
.chs{display:flex;flex-wrap:wrap;gap:6px}
.ch{display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#93a9c0;font:inherit;font-size:11.5px;font-weight:600;cursor:pointer}
.ch ha-icon{--mdc-icon-size:16px}
.ch.on{color:#0b1019;background:var(--c);border-color:var(--c);box-shadow:0 0 10px color-mix(in srgb,var(--c) 55%,transparent)}
`;
class NeonClBase extends NeonPoolBase {
  _build() { super._build(); const st = this.shadowRoot.querySelector('style'); if (st) st.textContent += FS(CL_CSS); }
}
const pn3 = v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; };
const tcol = t => isNaN(t) ? P.grey : t < 0 ? '#9ad7ff' : t < 8 ? P.blue : t < 15 ? P.cyan : t < 22 ? P.green : t < 28 ? P.amber : P.red;
const WX = {
  'clear-night': ['Nuit claire', 'mdi:weather-night', P.purple], cloudy: ['Nuageux', 'mdi:weather-cloudy', '#93a9c0'],
  exceptional: ['Exceptionnel', 'mdi:alert-circle-outline', P.red], fog: ['Brouillard', 'mdi:weather-fog', '#a9b8c9'],
  hail: ['Grêle', 'mdi:weather-hail', P.cyan], lightning: ['Orage', 'mdi:weather-lightning', P.magenta],
  'lightning-rainy': ['Orage et pluie', 'mdi:weather-lightning-rainy', P.magenta], partlycloudy: ['Éclaircies', 'mdi:weather-partly-cloudy', P.amber],
  pouring: ['Fortes pluies', 'mdi:weather-pouring', P.blue], rainy: ['Pluie', 'mdi:weather-rainy', P.blue],
  snowy: ['Neige', 'mdi:weather-snowy', '#cfefff'], 'snowy-rainy': ['Pluie et neige', 'mdi:weather-snowy-rainy', P.cyan],
  sunny: ['Ensoleillé', 'mdi:weather-sunny', P.amber], windy: ['Venteux', 'mdi:weather-windy', P.cyan], 'windy-variant': ['Venteux et nuageux', 'mdi:weather-windy-variant', P.cyan]
};
const wx = c => WX[c] || [c || '—', 'mdi:weather-cloudy', P.grey];
const CARD16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
const cardinal = b => isNaN(b) ? '' : CARD16[Math.round(((b % 360) + 360) % 360 / 22.5) % 16];
const VIG = {green: ['Pas de vigilance', P.green], yellow: ['Vigilance jaune', '#f0e641'], orange: ['Vigilance orange', P.amber], red: ['Vigilance rouge', P.red]};
const RAIN = t => /forte/i.test(t) ? '#2a5cff' : /mod/i.test(t) ? P.blue : /faible/i.test(t) ? '#7fb4ff' : /pluie|averse/i.test(t) ? P.blue : '';
const WXD = {entity: 'weather.meteo_france_prevision_isle_jourdain_l_isle_jourdain', temperature_entity: 'sensor.ilisle54_temperature', humidity_entity: 'sensor.ilisle54_relative_humidity', wind_entity: 'sensor.ilisle54_wind_speed', gust_entity: 'sensor.ilisle54_wind_gust', wind_dir_entity: 'sensor.ilisle54_wind_direction_degrees', pressure_entity: 'sensor.ilisle54_pressure', uv_entity: 'sensor.ilisle54_uv_index', rain_today_entity: 'sensor.ilisle54_precipitation_today', rain_rate_entity: 'sensor.ilisle54_precipitation_rate', dewpoint_entity: 'sensor.ilisle54_dewpoint', solar_entity: 'sensor.ilisle54_solar_radiation', cloud_entity: 'sensor.meteo_france_prevision_isle_jourdain_l_isle_jourdain_cloud_cover', alert_entity: 'sensor.meteo_france_prevision_isle_jourdain_32_weather_alert', next_rain_entity: 'sensor.meteo_france_prevision_isle_jourdain_l_isle_jourdain_next_rain', sun_entity: 'sun.sun'};
class NeonWeatherCard extends NeonClBase {
  static getStubConfig() { return {name: 'Météo'}; }
  static getConfigElement() { return document.createElement('neonart-weather-card-editor'); }
  _discover(h, c) { const r = cfgEnts(h, c, WXD); if (!r.T.entity || !h.states[r.T.entity]) return null; r.name = 'Météo'; return r; }
  disconnectedCallback() { super.disconnectedCallback(); this._unsub(); this._subId = null; }
  _unsub() { (this._us || []).forEach(u => { try { u(); } catch (e) {} }); this._us = []; }
  _sub() {
    const id = this._r.T.entity, con = this._hass.connection; if (this._subId === id || !con) return;
    this._unsub(); this._subId = id;
    ['hourly', 'daily'].forEach(ft => con.subscribeMessage(m => { this['_f' + ft[0]] = (m && m.forecast) || []; this._update(); }, {type: 'weather/subscribe_forecast', forecast_type: ft, entity_id: id})
      .then(u => { if (this._subId === id) (this._us = this._us || []).push(u); else u(); }).catch(() => {}));
  }
  _update() {
    this._sub();
    const c = this._c, T = this._r.T, w = this._hass.states[T.entity], A = w.attributes, k = wx(w.state);
    const v = (key, attr) => { const x = num(this._s(key)); return isNaN(x) && attr ? pn3(A[attr]) : x; };
    const t = v('temperature_entity', 'temperature'), hu = v('humidity_entity', 'humidity'), ws = v('wind_entity', 'wind_speed'), gu = v('gust_entity', 'wind_gust_speed');
    const bd = v('wind_dir_entity', 'wind_bearing'), pr = v('pressure_entity', 'pressure'), uv = v('uv_entity'), rt = v('rain_today_entity'), ap = pn3(A.apparent_temperature);
    const al = this._s('alert_entity'), vg = al && VIG[al.state];
    if (vg) this._st(vg[0], vg[1]); else this._st(k[0], k[2]);
    const D = this._fd || [], H = this._fh || [], d0 = D[0];
    let html = `<div class="wxh" style="--c:${k[2]}" data-h="t"><ha-icon icon="${k[1]}"></ha-icon><div class="t">${fr(t, 1)}<small>°C</small></div><div class="d"><b>${esc(k[0])}</b>${!isNaN(ap) ? `<span>Ressenti ${fr(ap, 0)} °C</span>` : ''}${c.place ? `<span>${esc(c.place)}</span>` : ''}</div>${d0 ? `<div class="mm"><span>max <b style="color:${tcol(d0.temperature)}">${fr(d0.temperature, 0)}°</b></span><span>min <b style="color:${tcol(d0.templow)}">${fr(d0.templow, 0)}°</b></span></div>` : ''}</div>`;
    let env = '';
    if (!isNaN(hu)) env += this._pill('mdi:water-percent', '', fr(hu, 0) + ' %', P.cyan, T.humidity_entity);
    if (!isNaN(ws)) env += this._pill('mdi:weather-windy', cardinal(bd), fr(ws, 0) + (gu > ws ? ' / ' + fr(gu, 0) : '') + ' km/h', P.green, T.wind_entity);
    if (!isNaN(pr)) env += this._pill('mdi:gauge', '', fr(pr, 0) + ' hPa', P.purple, T.pressure_entity);
    if (!isNaN(uv)) env += this._pill('mdi:sun-wireless', 'UV', fr(uv, 0), uv >= 6 ? P.red : uv >= 3 ? P.amber : P.green, T.uv_entity);
    if (!isNaN(rt)) env += this._pill('mdi:weather-rainy', '', fr(rt, 1) + ' mm', P.blue, T.rain_today_entity);
    const sun = this._s('sun_entity');
    if (sun) { const sr = Date.parse(sun.attributes.next_rising), ss = Date.parse(sun.attributes.next_setting); env += this._pill(sr < ss ? 'mdi:weather-sunset-up' : 'mdi:weather-sunset-down', '', hhmm(Math.min(sr, ss)), P.amber, T.sun_entity); }
    html += `<div class="env">${env}</div>`;
    if (al && al.attributes) Object.keys(al.attributes).forEach(p => { const s = al.attributes[p]; if (/^(Jaune|Orange|Rouge)$/.test(s)) html += this._al('mdi:alert', p + ' : vigilance ' + s.toLowerCase(), s === 'Rouge' ? P.red : s === 'Orange' ? P.amber : '#f0e641', T.alert_entity); });
    const nr = this._s('next_rain_entity'), f1 = nr && nr.attributes['1_hour_forecast'];
    if (f1 && Object.keys(f1).length) {
      const ks = Object.keys(f1), wet = ks.filter(x => RAIN(f1[x]));
      html += `<div class="box" style="--c:${P.blue}"><div class="bh"><span>Pluie dans l’heure</span><b>${wet.length ? esc(f1[wet[0]]) + ' ' + (parseInt(wet[0]) ? 'dans ' + parseInt(wet[0]) + ' min' : 'en ce moment') : 'Pas de pluie prévue'}</b></div><div class="nr">${ks.map(x => `<i title="${esc(x + ' : ' + f1[x])}"${RAIN(f1[x]) ? ` style="background:${RAIN(f1[x])};box-shadow:0 0 6px ${RAIN(f1[x])}"` : ''}></i>`).join('')}</div></div>`;
    }
    if (H.length >= 4) {
      const L = H.slice(0, 24), n = L.length, ts = L.map(x => pn3(x.temperature)), tmin = Math.min.apply(null, ts), tmax = Math.max.apply(null, ts), sp = Math.max(tmax - tmin, 2);
      const pmax = Math.max.apply(null, L.map(x => pn3(x.precipitation) || 0).concat([2])), X = i => ((i + .5) / n * 240).toFixed(1), Y = tt => (6 + (tmax - tt) / sp * 34).toFixed(1);
      const pts = ts.map((tt, i) => X(i) + ' ' + Y(tt)).join('L');
      const bars = L.map((x, i) => { const p = pn3(x.precipitation) || 0; return p > 0 ? `<rect class="pr" x="${(i / n * 240 + 1).toFixed(1)}" width="${(240 / n - 2).toFixed(1)}" y="${(60 - p / pmax * 16).toFixed(1)}" height="${(p / pmax * 16).toFixed(1)}" rx="1"/>` : ''; }).join('');
      const g = 3, cols = []; for (let b = 0; b + 1 < n && cols.length < 8; b += g) { const m = L[Math.min(b + 1, n - 1)], kk = wx(m.condition), ps = L.slice(b, b + g).reduce((s, x) => s + (pn3(x.precipitation) || 0), 0); cols.push(`<div style="--c:${kk[2]}"><span>${new Date(L[b].datetime).getHours()} h</span><ha-icon icon="${kk[1]}"></ha-icon><b style="color:${tcol(pn3(m.temperature))}">${fr(pn3(m.temperature), 0)}°</b><i>${ps > 0 ? fr(ps, 1) + ' mm' : ''}</i></div>`); }
      html += `<div class="box hr" style="--c:${P.amber}" data-h="t"><div class="bh"><span>Prochaines 24 h</span><b>${fr(tmin, 0)}° → ${fr(tmax, 0)}°</b></div><svg viewBox="0 0 240 60" preserveAspectRatio="none"><defs><linearGradient id="hrg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.amber}" stop-opacity=".35"/><stop offset="1" stop-color="${P.amber}" stop-opacity="0"/></linearGradient></defs><path d="M${X(0)} 46L${pts}L${X(n - 1)} 46Z" fill="url(#hrg)"/>${bars}<path class="cv" d="M${pts}"/></svg><div class="cols">${cols.join('')}</div></div>`;
    }
    if (D.length) {
      const L = D.slice(0, Number(c.days) || 7), lo = Math.min.apply(null, L.map(x => pn3(x.templow))), hi = Math.max.apply(null, L.map(x => pn3(x.temperature))), sp = Math.max(hi - lo, 1), td = midnight().getTime();
      const rows = L.map((x, i) => {
        const kk = wx(x.condition), a = pn3(x.templow), b = pn3(x.temperature), p = pn3(x.precipitation), dt = new Date(x.datetime);
        const lab = i === 0 && dt.getTime() <= td + 864e5 ? 'aujourd’hui' : dt.toLocaleDateString('fr-FR', {weekday: 'short', day: 'numeric'});
        return `<div class="r${i === 0 ? ' td' : ''}" style="--c:${kk[2]}"><span class="n">${esc(lab)}</span><ha-icon icon="${kk[1]}" title="${esc(kk[0])}"></ha-icon><span class="p">${p > 0 ? fr(p, 1) + ' mm' : ''}</span><span class="lo">${fr(a, 0)}°</span><span class="bar"><i style="left:${((a - lo) / sp * 100).toFixed(1)}%;right:${((hi - b) / sp * 100).toFixed(1)}%;background:linear-gradient(90deg,${tcol(a)},${tcol(b)})"></i></span><span class="hi">${fr(b, 0)}°</span></div>`;
      }).join('');
      html += `<div class="box hc" style="--c:${P.cyan}"><div class="bh"><span>Prévisions ${L.length} jours</span><b>${fr(lo, 0)}° / ${fr(hi, 0)}°</b></div><div class="dl">${rows}</div></div>`;
    }
    const tl = [], add = (key, icon, label, f, unit, color) => { const x = num(this._s(key)); if (!isNaN(x)) tl.push(this._tile(icon, label, f(x), unit, color, T[key])); };
    add('dewpoint_entity', 'mdi:thermometer-water', 'Point de rosée', x => fr(x, 1), '°C', P.cyan);
    add('solar_entity', 'mdi:solar-power-variant', 'Rayonnement', x => fr(x, 0), 'W/m²', P.amber);
    add('rain_rate_entity', 'mdi:weather-pouring', 'Intensité pluie', x => fr(x, 1), 'mm/h', P.blue);
    add('cloud_entity', 'mdi:cloud-percent', 'Couverture nuageuse', x => fr(x, 0), '%', '#93a9c0');
    if (!isNaN(pn3(A.temperature))) tl.push(this._tile('mdi:map-marker-radius', 'Météo-France', fr(pn3(A.temperature), 1), '°C', P.purple, T.entity));
    if (tl.length) html += `<div class="more"><div class="sect">Station locale</div><div class="tiles">${tl.join('')}</div></div>`;
    this._main(html);
  }
  _hist() {
    const T = this._r.T, tabs = [];
    if (T.temperature_entity) tabs.push({label: 'Température', color: P.amber, fmt: v => fr(v, 1) + ' °C', spec: {entities: [T.temperature_entity], agg: 'avg', conv: pn3}});
    if (T.humidity_entity) tabs.push({label: 'Humidité', color: P.cyan, fmt: v => fr(v, 0) + ' %', spec: {entities: [T.humidity_entity], agg: 'avg', conv: pn3}});
    if (T.pressure_entity) tabs.push({label: 'Pression', color: P.purple, fmt: v => fr(v, 0) + ' hPa', spec: {entities: [T.pressure_entity], agg: 'avg', conv: pn3}});
    if (T.wind_entity) tabs.push({label: 'Vent', color: P.green, fmt: v => fr(v, 0) + ' km/h', spec: {entities: [T.wind_entity], agg: 'avg', conv: pn3}});
    if (tabs.length) histDialog(this, this._c.name || 'Météo', tabs, 0);
  }
}
NeonWeatherCard.DEF = {accent: 'cyan'};
NeonWeatherCard.ICON = 'mdi:weather-partly-cloudy';
NeonWeatherCard.TITLE = 'Météo';
NeonWeatherCard.KEY = 'nwx';
NeonWeatherCard.EMPTY = 'Choisis une entité météo (weather.*) dans l’éditeur.';
const SE = {entity: {domain: 'sensor'}};
class NeonWeatherCardEditor extends NeonAppEditor {}
NeonWeatherCardEditor.S = {schema: baseSchema({domain: 'weather'}).concat([
  {name: 'place', selector: {text: {}}},
  {type: 'grid', name: '', schema: [{name: 'temperature_entity', selector: SE}, {name: 'humidity_entity', selector: SE}]},
  {type: 'grid', name: '', schema: [{name: 'wind_entity', selector: SE}, {name: 'gust_entity', selector: SE}]},
  {type: 'grid', name: '', schema: [{name: 'wind_dir_entity', selector: SE}, {name: 'pressure_entity', selector: SE}]},
  {type: 'grid', name: '', schema: [{name: 'uv_entity', selector: SE}, {name: 'rain_today_entity', selector: SE}]},
  {type: 'grid', name: '', schema: [{name: 'rain_rate_entity', selector: SE}, {name: 'dewpoint_entity', selector: SE}]},
  {type: 'grid', name: '', schema: [{name: 'solar_entity', selector: SE}, {name: 'cloud_entity', selector: SE}]},
  {type: 'grid', name: '', schema: [{name: 'alert_entity', selector: SE}, {name: 'next_rain_entity', selector: SE}]},
  {type: 'grid', name: '', schema: [{name: 'sun_entity', selector: {entity: {domain: 'sun'}}}, {name: 'days', selector: {number: {min: 3, max: 14, step: 1, mode: 'box', unit_of_measurement: 'j'}}}]}
]), labels: {entity: 'Prévisions (weather)', place: 'Lieu affiché', temperature_entity: 'Température (station)', humidity_entity: 'Humidité', wind_entity: 'Vent', gust_entity: 'Rafales', wind_dir_entity: 'Direction du vent (°)', pressure_entity: 'Pression', uv_entity: 'Indice UV', rain_today_entity: 'Pluie du jour', rain_rate_entity: 'Intensité de pluie', dewpoint_entity: 'Point de rosée', solar_entity: 'Rayonnement solaire', cloud_entity: 'Couverture nuageuse', alert_entity: 'Vigilance', next_rain_entity: 'Pluie dans l’heure', sun_entity: 'Soleil', days: 'Jours de prévision'}, dflt: Object.assign({accent: 'cyan', days: 7}, APP_DFLT, WXD), truedef: ['collapsible']};
customElements.define('neonart-weather-card', NeonWeatherCard);
customElements.define('neonart-weather-card-editor', NeonWeatherCardEditor);
window.customCards.push({type: 'neonart-weather-card', name: 'NeonArt Weather Card', description: 'Météo : conditions actuelles (station locale), vigilance, pluie dans l’heure, 24 h, prévisions sur plusieurs jours'});
const LV = ['', P.cyan, P.green, '#f0e641', P.red, '#d0306a', P.purple];
const AQ_L = ['—', 'Bon', 'Moyen', 'Dégradé', 'Mauvais', 'Très mauvais', 'Extrême'];
const PO_L = ['—', 'Très faible', 'Faible', 'Modéré', 'Élevé', 'Très élevé', 'Extrême'];
const lvl = s => { const v = Math.round(num(s)); return v >= 1 && v <= 6 ? v : 0; };
const AQ_ITEMS = [['pm25', 'Particules PM2.5', 'mdi:blur'], ['pm10', 'Particules PM10', 'mdi:blur-linear'], ['ozone', 'Ozone', 'mdi:weather-sunny-alert'], ['dioxyde_d_azote', 'Dioxyde d’azote', 'mdi:molecule'], ['dioxyde_de_soufre', 'Dioxyde de soufre', 'mdi:molecule']];
const PO_ITEMS = [['gramine', 'Graminées', 'mdi:grass'], ['ambroisie', 'Ambroisie', 'mdi:sprout'], ['armoise', 'Armoise', 'mdi:leaf'], ['aulne', 'Aulne', 'mdi:tree'], ['bouleau', 'Bouleau', 'mdi:tree-outline'], ['olivier', 'Olivier', 'mdi:sprout-outline']];
class NeonAtmoBase extends NeonClBase {
  _discover(h, c) {
    const z = c.zone || 'l_isle_jourdain', p = 'sensor.atmo_france_', S = h.states, T = {}, all = [], G = this.constructor.GLOBAL;
    const put = (k, id) => { if (S[id]) { T[k] = id; all.push(id); } };
    put('g', p + G + '_' + z); put('g1', p + G + '_' + z + '_j_1');
    this.constructor.ITEMS.forEach(([k]) => { const b = this.constructor.LEVEL(k); put(k, p + b + '_' + z); put(k + '_1', p + b + '_' + z + '_j_1'); put(k + '_c', p + 'concentration_' + k + '_' + z); });
    if (!T.g) return null;
    return {T, all, name: this.constructor.TITLE};
  }
  _update() {
    const T = this._r.T, Lb = this.constructor.LABELS, g = lvl(this._s('g')), g1 = lvl(this._s('g1'));
    this._st(Lb[g], LV[g] || P.grey);
    const big = (lab, v, id) => `<div class="x" style="--c:${LV[v] || P.grey}"${id ? ` data-e="${esc(id)}"` : ''}><span class="o">${v || '—'}</span><div><small>${lab}</small><b>${Lb[v]}</b></div></div>`;
    let html = `<div class="dua">${big('Aujourd’hui', g, T.g)}${T.g1 ? big('Demain', g1, T.g1) : ''}</div>`;
    const rows = this.constructor.ITEMS.filter(([k]) => T[k]).map(([k, name, icon]) => ({k, name, icon, v: lvl(this._s(k)), v1: T[k + '_1'] ? lvl(this._s(k + '_1')) : 0, cc: T[k + '_c'] ? num(this._s(k + '_c')) : NaN}));
    if (this.constructor.SORT) rows.sort((a, b) => b.v - a.v || b.cc - a.cc);
    html += `<div class="lv hc">${rows.map(r => `<div class="r" style="--c:${LV[r.v] || P.grey}" data-e="${esc(T[r.k])}"><span class="n"><ha-icon icon="${r.icon}"></ha-icon><span>${esc(r.name)}${!isNaN(r.cc) ? `<em>${fr(r.cc, r.cc < 10 ? 1 : 0)} grains/m³</em>` : ''}</span></span><span class="sg">${[1, 2, 3, 4, 5, 6].map(i => `<i${i <= r.v ? ' class="on"' : ''}></i>`).join('')}</span><span class="v">${Lb[r.v]}${r.v1 ? `<small>J+1 : <span style="color:${LV[r.v1]}">${Lb[r.v1]}</span></small>` : ''}</span></div>`).join('')}</div>`;
    this._main(html);
  }
}
class NeonAirQualityCard extends NeonAtmoBase {
  static getStubConfig() { return {name: 'Air extérieur', zone: 'l_isle_jourdain'}; }
  static getConfigElement() { return document.createElement('neonart-air-quality-card-editor'); }
}
NeonAirQualityCard.GLOBAL = 'qualite_globale';
NeonAirQualityCard.ITEMS = AQ_ITEMS;
NeonAirQualityCard.LEVEL = k => k;
NeonAirQualityCard.LABELS = AQ_L;
NeonAirQualityCard.SORT = false;
NeonAirQualityCard.DEF = {accent: 'green'};
NeonAirQualityCard.ICON = 'mdi:weather-dust';
NeonAirQualityCard.TITLE = 'Air extérieur';
NeonAirQualityCard.KEY = 'naq';
NeonAirQualityCard.EMPTY = 'Aucun capteur Atmo France trouvé pour cette zone (ex. l_isle_jourdain).';
class NeonPollenCard extends NeonAtmoBase {
  static getStubConfig() { return {name: 'Pollens', zone: 'l_isle_jourdain'}; }
  static getConfigElement() { return document.createElement('neonart-pollen-card-editor'); }
}
NeonPollenCard.GLOBAL = 'qualite_globale_pollen';
NeonPollenCard.ITEMS = PO_ITEMS;
NeonPollenCard.LEVEL = k => 'niveau_' + k;
NeonPollenCard.LABELS = PO_L;
NeonPollenCard.SORT = true;
NeonPollenCard.DEF = {accent: 'amber'};
NeonPollenCard.ICON = 'mdi:flower-pollen';
NeonPollenCard.TITLE = 'Pollens';
NeonPollenCard.KEY = 'npo';
NeonPollenCard.EMPTY = 'Aucun capteur pollen Atmo France trouvé pour cette zone (ex. l_isle_jourdain).';
const ATMO_S = acc => ({schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([{name: 'zone', selector: {text: {}}}]), labels: {zone: 'Zone Atmo France (suffixe des capteurs, ex. l_isle_jourdain)'}, dflt: Object.assign({accent: acc, zone: 'l_isle_jourdain'}, APP_DFLT), truedef: ['collapsible']});
class NeonAirQualityCardEditor extends NeonAppEditor {}
NeonAirQualityCardEditor.S = ATMO_S('green');
class NeonPollenCardEditor extends NeonAppEditor {}
NeonPollenCardEditor.S = ATMO_S('amber');
customElements.define('neonart-air-quality-card', NeonAirQualityCard);
customElements.define('neonart-air-quality-card-editor', NeonAirQualityCardEditor);
customElements.define('neonart-pollen-card', NeonPollenCard);
customElements.define('neonart-pollen-card-editor', NeonPollenCardEditor);
window.customCards.push({type: 'neonart-air-quality-card', name: 'NeonArt Air Quality Card', description: 'Qualité de l’air extérieur Atmo France : indice du jour et du lendemain, polluants'});
window.customCards.push({type: 'neonart-pollen-card', name: 'NeonArt Pollen Card', description: 'Pollens Atmo France : niveau global, niveau et concentration par taxon, lendemain'});
const IAD = {pm25_entity: 'sensor.air_quality_sensor_pm25', voc_entity: 'sensor.air_quality_sensor_voc_index', temperature_entity: 'sensor.air_quality_sensor_temperature', humidity_entity: 'sensor.air_quality_sensor_humidity', co2_entity: ''};
const pmQ = v => isNaN(v) ? [0, '—'] : v <= 10 ? [1, 'Bon'] : v <= 25 ? [2, 'Moyen'] : v <= 50 ? [3, 'Dégradé'] : [4, 'Mauvais'];
const vocQ = v => isNaN(v) ? [0, '—'] : v < 150 ? [1, 'Bon'] : v < 250 ? [2, 'Moyen'] : v < 400 ? [3, 'Dégradé'] : [4, 'Mauvais'];
const co2Q = v => isNaN(v) ? [0, '—'] : v < 800 ? [1, 'Bon'] : v < 1000 ? [2, 'Moyen'] : v < 1500 ? [3, 'Dégradé'] : [4, 'Mauvais'];
const QC = [P.grey, P.green, '#f0e641', P.amber, P.red];
const hcol = h => isNaN(h) ? P.grey : h < 35 ? P.amber : h <= 60 ? P.green : h <= 70 ? P.cyan : P.blue;
const ring = (key, v, max, q, label, unit, d) => {
  const f = isNaN(v) ? 0 : clamp(v / max, 0, 1), c = QC[q[0]];
  return `<div class="rg" style="--c:${c}" data-h="${key}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" class="bg" stroke-dasharray="188.5 251.3" transform="rotate(135 50 50)"/><circle cx="50" cy="50" r="40" class="fg" stroke-dasharray="${(f * 188.5).toFixed(1)} 251.3" transform="rotate(135 50 50)"/></svg><div class="in"><b>${fr(v, d)}</b><small>${esc(unit)}</small></div><span class="lb">${esc(label)}</span><span class="q">${esc(q[1])}</span></div>`;
};
class NeonIndoorAirCard extends NeonClBase {
  static getStubConfig() { return {name: 'Air intérieur'}; }
  static getConfigElement() { return document.createElement('neonart-indoor-air-card-editor'); }
  _discover(h, c) { const r = cfgEnts(h, c, IAD); if (!r.T.pm25_entity && !r.T.voc_entity && !r.T.co2_entity) return null; r.name = 'Air intérieur'; return r; }
  _update() {
    const T = this._r.T, pm = num(this._s('pm25_entity')), voc = num(this._s('voc_entity')), co2 = num(this._s('co2_entity')), t = num(this._s('temperature_entity')), hu = num(this._s('humidity_entity'));
    const qs = [T.pm25_entity && pmQ(pm), T.voc_entity && vocQ(voc), T.co2_entity && co2Q(co2)].filter(Boolean), w = Math.max.apply(null, qs.map(q => q[0]).concat([0]));
    this._st(['—', 'Air sain', 'Air correct', 'Air dégradé', 'Air vicié'][w], QC[w]);
    const rg = [];
    if (T.pm25_entity) rg.push(ring('pm', pm, 50, pmQ(pm), 'PM2.5', 'µg/m³', 0));
    if (T.voc_entity) rg.push(ring('voc', voc, 500, vocQ(voc), 'COV', 'indice', 0));
    if (T.co2_entity) rg.push(ring('co2', co2, 2000, co2Q(co2), 'CO₂', 'ppm', 0));
    let html = `<div class="rgs">${rg.join('')}</div>`;
    const tl = [];
    if (T.temperature_entity) tl.push(this._tile('mdi:thermometer', t < 19 ? 'Température · frais' : t > 25 ? 'Température · chaud' : 'Température · confort', fr(t, 1), '°C', tcol(t), T.temperature_entity).replace('class="tl"', 'class="tl" data-h="t"').replace(/ data-e="[^"]*"/, ''));
    if (T.humidity_entity) tl.push(this._tile('mdi:water-percent', hu < 40 ? 'Humidité · sec' : hu > 60 ? 'Humidité · humide' : 'Humidité · idéale', fr(hu, 0), '%', hcol(hu), T.humidity_entity).replace('class="tl"', 'class="tl" data-h="h"').replace(/ data-e="[^"]*"/, ''));
    if (tl.length) html += `<div class="tiles">${tl.join('')}</div>`;
    const tips = [];
    if (vocQ(voc)[0] >= 3) tips.push('COV élevés : aérer la pièce quelques minutes');
    if (pmQ(pm)[0] >= 3) tips.push('Particules fines élevées : éviter d’aérer si l’air extérieur est dégradé');
    if (co2Q(co2)[0] >= 3) tips.push('CO₂ élevé : renouveler l’air');
    if (hu > 65) tips.push('Humidité élevée : risque de condensation');
    tips.forEach(x => { html += this._al('mdi:lightbulb-on-outline', x, P.amber); });
    this._main(html);
  }
  _hist(k) {
    const T = this._r.T, tabs = [], m = {};
    const add = (key, id, label, color, fmt) => { if (id) { m[key] = tabs.length; tabs.push({label, color, fmt, spec: {entities: [id], agg: 'avg', conv: pn3}}); } };
    add('pm', T.pm25_entity, 'PM2.5', P.cyan, v => fr(v, 0) + ' µg/m³');
    add('voc', T.voc_entity, 'COV', P.magenta, v => fr(v, 0));
    add('co2', T.co2_entity, 'CO₂', P.green, v => fr(v, 0) + ' ppm');
    add('t', T.temperature_entity, 'Température', P.amber, v => fr(v, 1) + ' °C');
    add('h', T.humidity_entity, 'Humidité', P.blue, v => fr(v, 0) + ' %');
    if (tabs.length) histDialog(this, this._c.name || 'Air intérieur', tabs, m[k] || 0);
  }
}
NeonIndoorAirCard.DEF = {accent: 'cyan'};
NeonIndoorAirCard.ICON = 'mdi:air-filter';
NeonIndoorAirCard.TITLE = 'Air intérieur';
NeonIndoorAirCard.KEY = 'nia';
NeonIndoorAirCard.EMPTY = 'Choisis au moins un capteur (PM2.5, COV ou CO₂) dans l’éditeur.';
class NeonIndoorAirCardEditor extends NeonAppEditor {}
NeonIndoorAirCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {type: 'grid', name: '', schema: [{name: 'pm25_entity', selector: SE}, {name: 'voc_entity', selector: SE}]},
  {type: 'grid', name: '', schema: [{name: 'co2_entity', selector: SE}, {name: 'temperature_entity', selector: SE}]},
  {name: 'humidity_entity', selector: SE}
]), labels: {pm25_entity: 'Particules PM2.5', voc_entity: 'Indice COV', co2_entity: 'CO₂', temperature_entity: 'Température', humidity_entity: 'Humidité'}, dflt: Object.assign({accent: 'cyan'}, APP_DFLT, IAD), truedef: ['collapsible']};
customElements.define('neonart-indoor-air-card', NeonIndoorAirCard);
customElements.define('neonart-indoor-air-card-editor', NeonIndoorAirCardEditor);
window.customCards.push({type: 'neonart-indoor-air-card', name: 'NeonArt Indoor Air Card', description: 'Air intérieur : PM2.5, COV, CO₂, température et humidité avec conseils'});
class NeonRoomsClimateCard extends NeonClBase {
  static getStubConfig() { return {name: 'Pièces', rooms: []}; }
  static getConfigElement() { return document.createElement('neonart-rooms-climate-card-editor'); }
  _discover(h, c) {
    const rooms = (c.rooms || []).filter(x => x && x.temperature); if (!rooms.length) return null;
    const all = []; rooms.forEach(x => { all.push(x.temperature); if (x.humidity) all.push(x.humidity); });
    if (c.outdoor_entity) all.push(c.outdoor_entity);
    return {T: {outdoor_entity: c.outdoor_entity || ''}, all, rooms, name: 'Pièces'};
  }
  _fetch() {
    if (this._busy) return; this._busy = true;
    const ids = this._r.rooms.map(x => x.temperature), end = Date.now(), start = end - 864e5;
    this._hass.callWS({type: 'history/history_during_period', start_time: new Date(start).toISOString(), end_time: new Date(end).toISOString(), entity_ids: ids, minimal_response: true, no_attributes: true, significant_changes_only: false}).then(r => {
      const H = {};
      ids.forEach(id => {
        const pts = ((r && r[id]) || []).map(x => ({t: x.lu != null ? x.lu * 1000 : (x.lc != null ? x.lc * 1000 : Date.parse(x.last_updated || x.last_changed)), v: pn3(x.s !== undefined ? x.s : x.state)})).filter(p => !isNaN(p.v) && !isNaN(p.t));
        if (!pts.length) return;
        const N = 48, w = 864e5 / N, out = []; let i = 0, prev = pts[0].v;
        for (let b = 0; b < N; b++) { const tb = start + (b + 1) * w; let s = 0, k = 0; while (i < pts.length && pts[i].t <= tb) { s += pts[i].v; k++; prev = pts[i].v; i++; } out.push(k ? s / k : prev); }
        H[id] = {s: out, min: Math.min.apply(null, pts.map(p => p.v)), max: Math.max.apply(null, pts.map(p => p.v))};
      });
      this._H = H; this._busy = false; this._update();
    }).catch(() => { this._busy = false; });
  }
  _update() {
    const c = this._c, S = this._hass.states, k = Math.floor(Date.now() / 600000);
    if (this._hk !== k) { this._hk = k; this._fetch(); }
    const lo = Number(c.comfort_min) || 19, hi = Number(c.comfort_max) || 24, H = this._H || {};
    const rc = t => isNaN(t) ? P.grey : t < lo - 2 ? P.blue : t < lo ? P.cyan : t <= hi ? P.green : t <= hi + 3 ? P.amber : P.red;
    const R = this._r.rooms.map((x, i) => ({x, i, t: num(S[x.temperature]), h: x.humidity ? num(S[x.humidity]) : NaN}));
    const ok = R.filter(r => !isNaN(r.t)), avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
    const at = avg(ok.map(r => r.t)), ah = avg(R.filter(r => !isNaN(r.h)).map(r => r.h)), out = num(this._s('outdoor_entity'));
    const cold = ok.filter(r => r.t < lo).length, hot = ok.filter(r => r.t > hi).length;
    this._st(hot ? hot + ' pièce' + (hot > 1 ? 's' : '') + ' trop chaude' + (hot > 1 ? 's' : '') : cold ? cold + ' pièce' + (cold > 1 ? 's' : '') + ' fraîche' + (cold > 1 ? 's' : '') : 'Confort', hot ? P.amber : cold ? P.cyan : P.green);
    let env = this._pill('mdi:home-thermometer', 'Moyenne', fr(at, 1) + ' °C', rc(at));
    if (!isNaN(ah)) env += this._pill('mdi:water-percent', '', fr(ah, 0) + ' %', hcol(ah));
    if (!isNaN(out)) env += this._pill('mdi:home-export-outline', 'Dehors', fr(out, 1) + ' °C', tcol(out), c.outdoor_entity) + this._pill('mdi:delta', '', (at - out >= 0 ? '+' : '') + fr(at - out, 1) + ' °C', P.purple);
    const tiles = R.map(r => {
      const hh = H[r.x.temperature], s = hh && hh.s, col2 = rc(r.t);
      let sp = '';
      if (s && s.length > 1) { const mn = Math.min.apply(null, s), mx = Math.max.apply(null, s), d = Math.max(mx - mn, .5); sp = `<svg viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M${s.map((v, j) => (j / (s.length - 1) * 100).toFixed(1) + ' ' + (21 - (v - mn) / d * 18).toFixed(1)).join('L')}"/></svg>`; }
      return `<div class="rt${isNaN(r.t) ? ' na' : ''}" style="--c:${col2};--hc:${hcol(r.h)}" data-r="${r.i}"><div class="h"><ha-icon icon="${esc(r.x.icon || 'mdi:thermometer')}"></ha-icon>${esc(r.x.name || r.x.temperature)}</div><div class="v"><b>${fr(r.t, 1)}<small>°</small></b>${!isNaN(r.h) ? `<span><ha-icon icon="mdi:water-percent"></ha-icon>${fr(r.h, 0)} %</span>` : ''}</div>${sp}<div class="mm">${hh ? `24 h : ${fr(hh.min, 1)}° – ${fr(hh.max, 1)}°` : isNaN(r.t) ? 'indisponible' : '&nbsp;'}</div></div>`;
    }).join('');
    this._main(`<div class="env">${env}</div><div class="rm">${tiles}</div>`);
  }
  _build() {
    super._build();
    if (this._lisR) return; this._lisR = true;
    this.shadowRoot.addEventListener('click', e => {
      const t = e.target.closest && e.target.closest('[data-r]'); if (!t) return;
      const x = this._r.rooms[+t.dataset.r]; if (!x) return;
      const tabs = [{label: 'Température', color: P.amber, fmt: v => fr(v, 1) + ' °C', spec: {entities: [x.temperature], agg: 'avg', conv: pn3}}];
      if (x.humidity) tabs.push({label: 'Humidité', color: P.cyan, fmt: v => fr(v, 0) + ' %', spec: {entities: [x.humidity], agg: 'avg', conv: pn3}});
      histDialog(this, x.name || 'Pièce', tabs, 0);
    });
  }
}
NeonRoomsClimateCard.DEF = {accent: 'amber'};
NeonRoomsClimateCard.ICON = 'mdi:home-thermometer-outline';
NeonRoomsClimateCard.TITLE = 'Pièces';
NeonRoomsClimateCard.KEY = 'nrc';
NeonRoomsClimateCard.EMPTY = 'Ajoute des pièces (rooms : name, temperature, humidity) dans la configuration YAML.';
class NeonRoomsClimateCardEditor extends NeonAppEditor {}
NeonRoomsClimateCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {name: 'outdoor_entity', selector: SE},
  {type: 'grid', name: '', schema: [{name: 'comfort_min', selector: {number: {min: 10, max: 30, step: 0.5, mode: 'box', unit_of_measurement: '°C'}}}, {name: 'comfort_max', selector: {number: {min: 10, max: 35, step: 0.5, mode: 'box', unit_of_measurement: '°C'}}}]}
]), labels: {outdoor_entity: 'Température extérieure', comfort_min: 'Confort : minimum', comfort_max: 'Confort : maximum'}, dflt: Object.assign({accent: 'amber', comfort_min: 19, comfort_max: 24}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-rooms-climate-card', NeonRoomsClimateCard);
customElements.define('neonart-rooms-climate-card-editor', NeonRoomsClimateCardEditor);
window.customCards.push({type: 'neonart-rooms-climate-card', name: 'NeonArt Rooms Climate Card', description: 'Températures et humidité par pièce : moyenne, écart avec l’extérieur, courbe et extrêmes sur 24 h'});
const HVAC = {off: ['Arrêt', 'mdi:power', P.grey], cool: ['Froid', 'mdi:snowflake', P.cyan], heat: ['Chaud', 'mdi:fire', P.amber], dry: ['Déshu.', 'mdi:water-percent', P.blue], fan_only: ['Ventil.', 'mdi:fan', P.green], auto: ['Auto', 'mdi:thermostat-auto', P.purple], heat_cool: ['Auto', 'mdi:sun-snowflake-variant', P.purple]};
const ACT = {cooling: ['Refroidit', P.cyan], heating: ['Chauffe', P.amber], drying: ['Déshumidifie', P.blue], fan: ['Ventile', P.green], idle: ['En veille', P.purple], off: ['À l’arrêt', P.grey], preheating: ['Préchauffe', P.amber], defrosting: ['Dégivrage', P.cyan]};
const FAN = {auto: 'Auto', low: 'Faible', medium: 'Moyen', middle: 'Moyen', high: 'Fort', strong: 'Fort', quiet: 'Silence', silent: 'Silence', turbo: 'Turbo', on: 'On', off: 'Off'};
const SWING = {off: 'Fixe', on: 'Oscillation', vertical: 'Vertical', horizontal: 'Horizontal', both: 'Les deux'};
class NeonAcCard extends NeonClBase {
  static getStubConfig() { return {name: 'Climatisation', entity: 'climate.climatiseur_2'}; }
  static getConfigElement() { return document.createElement('neonart-ac-card-editor'); }
  _discover(h, c) { const id = c.entity || 'climate.climatiseur_2'; if (!h.states[id]) return null; return {T: {entity: id}, all: [id], name: 'Climatisation'}; }
  _update() {
    const s = this._s('entity'), A = s.attributes || {}, on = sok(s) && s.state !== 'off';
    if (!sok(s)) { this._st('Indisponible', P.grey); this._main(`<div class="idle"><ha-icon icon="mdi:lan-disconnect"></ha-icon>Le climatiseur ne répond pas.</div>`); return; }
    const ac = ACT[A.hvac_action] || (on ? [(HVAC[s.state] || [s.state])[0], (HVAC[s.state] || [0, 0, P.cyan])[2]] : ACT.off);
    this._st(ac[0], ac[1]);
    const mc = (HVAC[s.state] || [0, 0, P.cyan])[2], tg = pn3(A.temperature), cur = pn3(A.current_temperature), mn = pn3(A.min_temp), mx = pn3(A.max_temp);
    let env = '';
    if (!isNaN(cur)) env += this._pill('mdi:home-thermometer', 'Pièce', fr(cur, 1) + ' °C', tcol(cur));
    if (!isNaN(pn3(A.current_humidity))) env += this._pill('mdi:water-percent', '', fr(pn3(A.current_humidity), 0) + ' %', P.cyan);
    let html = env ? `<div class="env">${env}</div>` : '';
    if (!isNaN(tg)) html += `<div class="ach" style="--c:${on ? mc : P.grey}"><button data-a="dn"${!on || tg <= mn ? ' disabled' : ''} aria-label="Moins"><ha-icon icon="mdi:minus"></ha-icon></button><div class="tg"><small>Consigne</small><b>${fr(tg, tg % 1 ? 1 : 0)}°</b></div><button data-a="up"${!on || tg >= mx ? ' disabled' : ''} aria-label="Plus"><ha-icon icon="mdi:plus"></ha-icon></button></div>`;
    const chips = (list, pre, cur2, lab, icon, color) => `<div class="chs">${list.map(m => { const x = lab(m); return `<button class="ch${m === cur2 ? ' on' : ''}" data-a="${pre}${esc(m)}" style="--c:${x[2] || color}"><ha-icon icon="${x[1] || icon}"></ha-icon>${esc(x[0])}</button>`; }).join('')}</div>`;
    const modes = A.hvac_modes || [];
    if (modes.length) html += `<div class="sect">Mode</div>` + chips(modes, 'm:', s.state, m => HVAC[m] || [m], 'mdi:tune', P.cyan);
    if (on && (A.fan_modes || []).length) html += `<div class="sect">Ventilation</div>` + chips(A.fan_modes, 'f:', A.fan_mode, m => [FAN[m] || m], 'mdi:fan', P.green);
    if (on && (A.swing_modes || []).length) html += `<div class="sect">Volets</div>` + chips(A.swing_modes, 's:', A.swing_mode, m => [SWING[m] || m], 'mdi:arrow-oscillating', P.purple);
    this._main(html);
  }
  _act(a) {
    const id = this._r.T.entity, s = this._s('entity'), A = (s && s.attributes) || {}, H = this._hass;
    if (a === 'up' || a === 'dn') { const st = pn3(A.target_temp_step) || (this._c.step || 0.5), v = clamp((pn3(A.temperature) || 22) + (a === 'up' ? st : -st), pn3(A.min_temp) || 16, pn3(A.max_temp) || 31); H.callService('climate', 'set_temperature', {entity_id: id, temperature: Math.round(v * 10) / 10}); return; }
    const [p, v] = [a.slice(0, 2), a.slice(2)];
    if (p === 'm:') H.callService('climate', 'set_hvac_mode', {entity_id: id, hvac_mode: v});
    else if (p === 'f:') H.callService('climate', 'set_fan_mode', {entity_id: id, fan_mode: v});
    else if (p === 's:') H.callService('climate', 'set_swing_mode', {entity_id: id, swing_mode: v});
  }
}
NeonAcCard.DEF = {accent: 'blue'};
NeonAcCard.ICON = 'mdi:air-conditioner';
NeonAcCard.TITLE = 'Climatisation';
NeonAcCard.KEY = 'nac';
NeonAcCard.EMPTY = 'Climatiseur introuvable : l’entité n’existe pas ou son intégration est désactivée.';
class NeonAcCardEditor extends NeonAppEditor {}
NeonAcCardEditor.S = {schema: baseSchema({domain: 'climate'}).concat([{name: 'step', selector: {number: {min: 0.1, max: 2, step: 0.1, mode: 'box', unit_of_measurement: '°C'}}}]), labels: {entity: 'Climatiseur', step: 'Pas de réglage (si non fourni)'}, dflt: Object.assign({accent: 'blue'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-ac-card', NeonAcCard);
customElements.define('neonart-ac-card-editor', NeonAcCardEditor);
window.customCards.push({type: 'neonart-ac-card', name: 'NeonArt AC Card', description: 'Climatisation : consigne, modes, ventilation, volets'});
})(); } catch (e) { console.error('neonart-cards [climate]', e); }

/* ===== security — NeonArt Security Cards — alarme, ouvertures, caméras, risques, journal ===== */
try { (() => {
if (customElements.get('neonart-alarm-card')) return;
const SEL = a2 => ({select:{mode:'dropdown', options:a2.map(a => ({value:a[0], label:a[1]}))}});
const ACCENTS = SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']]);
const baseSchema = (entSel, extra) => [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT}, {name:'accent', selector:ACCENTS}, {name:'entity', selector:{entity:entSel}},
  {name:'product_image', selector:TXT}
].concat([
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {type:'grid', name:'', schema:[{name:'show_image_collapsed', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}
], extra || []);
window.customCards = window.customCards || [];
const SC_CSS = `
.col .hc{display:none}
.alh{display:flex;align-items:center;gap:14px}
.alh .sh{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;flex:none;background:radial-gradient(circle,color-mix(in srgb,var(--c) 22%,transparent),transparent 70%);border:2px solid color-mix(in srgb,var(--c) 70%,transparent);box-shadow:0 0 18px color-mix(in srgb,var(--c) 45%,transparent),inset 0 0 14px color-mix(in srgb,var(--c) 25%,transparent)}
.alh .sh ha-icon{--mdc-icon-size:34px;color:var(--c);filter:drop-shadow(0 0 8px var(--c))}
.alh.trg .sh{animation:pz 1s ease-in-out infinite}
@keyframes pz{50%{box-shadow:0 0 34px var(--c),inset 0 0 20px var(--c)}}
.alh .tx2{display:flex;flex-direction:column;gap:3px;min-width:0}
.alh .tx2 b{font-size:19px;font-weight:800;color:var(--c);text-shadow:0 0 12px color-mix(in srgb,var(--c) 45%,transparent)}
.alh .tx2 span{font-size:11.5px;color:#93a9c0}
.abts{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:8px}
.abt{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 6px;border-radius:12px;border:1px solid color-mix(in srgb,var(--c) 35%,transparent);background:color-mix(in srgb,var(--c) 7%,transparent);color:var(--c);font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}
.abt ha-icon{--mdc-icon-size:24px}
.abt.on{background:var(--c);color:#0b1019;box-shadow:0 0 14px color-mix(in srgb,var(--c) 55%,transparent)}
.abt:disabled{opacity:.35;cursor:default}
.kp{display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:12px;background:linear-gradient(180deg,#141b2a,#0b1019);border:1px solid rgba(255,255,255,.08)}
.kp .dots{display:flex;justify-content:center;gap:8px;min-height:14px}
.kp .dots i{width:10px;height:10px;border-radius:50%;background:var(--c);box-shadow:0 0 6px var(--c)}
.kp .dots small{font-size:11px;color:#93a9c0}
.kp .keys{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.kp .keys button{height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#e6f2ff;font:inherit;font-size:16px;font-weight:700;cursor:pointer}
.kp .keys button.ok{background:var(--c);color:#0b1019;border-color:var(--c)}
.tgl{display:flex;flex-direction:column;gap:2px}
.tgl .r{display:flex;align-items:center;gap:8px;padding:6px 4px;border-radius:8px;font-size:12.5px;color:#e6f2ff;cursor:pointer}
.tgl .r ha-icon{--mdc-icon-size:17px;color:var(--c)}
.tgl .r span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tgl .r i{width:34px;height:18px;border-radius:9px;background:rgba(255,255,255,.12);position:relative;flex:none;transition:background .2s}
.tgl .r i::after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#93a9c0;transition:left .2s,background .2s}
.tgl .r.on i{background:color-mix(in srgb,var(--c) 45%,transparent)}
.tgl .r.on i::after{left:18px;background:var(--c);box-shadow:0 0 6px var(--c)}
.ops{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px}
.op{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:10px;background:rgba(255,255,255,.035);border:1px solid color-mix(in srgb,var(--c) 22%,transparent);cursor:pointer;min-width:0}
.op ha-icon{--mdc-icon-size:18px;color:var(--c);flex:none}
.op div{min-width:0;display:flex;flex-direction:column}
.op b{font-size:12px;font-weight:700;color:#e6f2ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.op small{font-size:10px;color:#7b8ba0;white-space:nowrap}
.op.o{background:color-mix(in srgb,var(--c) 12%,transparent);border-color:color-mix(in srgb,var(--c) 55%,transparent);box-shadow:0 0 10px color-mix(in srgb,var(--c) 25%,transparent)}
.op.o small{color:var(--c);font-weight:700}
.op.u{opacity:.45}
.cam{position:relative;border-radius:12px;overflow:hidden;background:#05080e;border:1px solid rgba(255,255,255,.08);aspect-ratio:16/9;cursor:pointer}
.cam img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.cam .tg2{position:absolute;left:8px;top:8px;display:flex;gap:6px;flex-wrap:wrap}
.cam .tg2 span{display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:.04em;color:#fff;background:rgba(5,8,14,.65);border:1px solid color-mix(in srgb,var(--c) 55%,transparent);backdrop-filter:blur(4px)}
.cam .tg2 span i{width:7px;height:7px;border-radius:50%;background:var(--c);box-shadow:0 0 6px var(--c)}
.cam .pv{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:repeating-linear-gradient(135deg,rgba(181,124,255,.06) 0 10px,transparent 10px 20px),rgba(5,8,14,.82);color:#b57cff;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.cam .pv ha-icon{--mdc-icon-size:30px}
.cam .ts{position:absolute;right:8px;bottom:6px;font-size:10px;color:#cfe3f7;text-shadow:0 1px 3px #000}
.chs{display:flex;flex-wrap:wrap;gap:6px}
.ch{display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#93a9c0;font:inherit;font-size:11.5px;font-weight:600;cursor:pointer}
.ch ha-icon{--mdc-icon-size:16px}
.ch.on{color:#0b1019;background:var(--c);border-color:var(--c);box-shadow:0 0 10px color-mix(in srgb,var(--c) 55%,transparent)}
.hz{display:flex;flex-direction:column;gap:4px}
.hz .r{display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:center;gap:10px;padding:7px 8px;border-radius:10px;background:rgba(255,255,255,.03);border:1px solid color-mix(in srgb,var(--c) 22%,transparent);cursor:pointer}
.hz .r .ic{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 14%,transparent)}
.hz .r .ic ha-icon{--mdc-icon-size:18px;color:var(--c)}
.hz .r b{display:block;font-size:12.5px;color:#e6f2ff}
.hz .r small{font-size:10px;color:#7b8ba0}
.hz .r em{font-style:normal;font-size:11.5px;font-weight:800;color:var(--c);letter-spacing:.04em}
.hz .r.a{background:color-mix(in srgb,var(--c) 14%,transparent);animation:pz2 1.2s ease-in-out infinite}
@keyframes pz2{50%{box-shadow:0 0 16px color-mix(in srgb,var(--c) 60%,transparent)}}
.lg{columns:260px;column-gap:16px}
.lg .dh{column-span:all;margin:6px 0 2px;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#7b8ba0}
.lg .dh::first-letter{text-transform:uppercase}
.lg .e{break-inside:avoid;display:grid;grid-template-columns:40px 22px minmax(0,1fr);align-items:center;gap:8px;padding:5px 4px;border-radius:8px;cursor:pointer}
.lg .e:hover{background:rgba(255,255,255,.04)}
.lg .e time{font-size:11px;font-weight:700;color:#93a9c0;font-variant-numeric:tabular-nums}
.lg .e ha-icon{--mdc-icon-size:17px;color:var(--c)}
.lg .e span{font-size:12px;color:#d7e6f5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lg .e span b{color:var(--c);font-weight:700}
.col .lg .e.x,.col .lg .dh.x{display:none}
`;
class NeonScBase extends NeonPoolBase {
  _build() { super._build(); const st = this.shadowRoot.querySelector('style'); if (st) st.textContent += FS(SC_CSS); }
}
const ago3 = t => { const m = (Date.now() - t) / 60000; return m < 1 ? 'à l’instant' : 'il y a ' + ago2(t); };
const tsOf = s => s ? Date.parse(s.last_changed) : NaN;
const fname = (h, id, strip) => { const s = h.states[id]; let n = (s && s.attributes.friendly_name) || id; if (strip) { try { n = n.replace(new RegExp(strip, 'i'), ''); } catch (e) {} } return n.trim() || id; };
const OPEN_DC = ['door', 'window', 'garage_door', 'opening'];
const autoOpenings = (h, excl) => Object.keys(h.states).filter(id => id.startsWith('binary_sensor.') && OPEN_DC.indexOf(h.states[id].attributes.device_class) >= 0 && !new RegExp(excl || 'lave|hublot|door_status|dishwasher|washer', 'i').test(id + ' ' + (h.states[id].attributes.friendly_name || ''))).sort();
const opIcon = (dc, open) => dc === 'door' ? (open ? 'mdi:door-open' : 'mdi:door-closed') : dc === 'garage_door' ? (open ? 'mdi:garage-open' : 'mdi:garage') : (open ? 'mdi:window-open-variant' : 'mdi:window-closed-variant');
const openList = (h, c) => (c.entities && c.entities.length ? c.entities.map(x => typeof x === 'string' ? {entity: x} : x) : autoOpenings(h, c.exclude).map(e => ({entity: e}))).filter(x => x && x.entity && h.states[x.entity]);
const ALS = {
  disarmed: ['Désarmée', 'mdi:shield-off-outline', P.green], armed_away: ['Armée · absent', 'mdi:shield-lock', P.red], armed_home: ['Armée · présence', 'mdi:shield-home', P.amber],
  armed_night: ['Armée · partielle', 'mdi:shield-moon', P.purple], armed_vacation: ['Armée · vacances', 'mdi:shield-airplane', P.red], armed_custom_bypass: ['Armée · personnalisée', 'mdi:shield-star', P.amber],
  arming: ['Armement…', 'mdi:shield-sync', P.amber], disarming: ['Désarmement…', 'mdi:shield-sync', P.cyan], pending: ['Délai d’entrée…', 'mdi:shield-alert', P.amber], triggered: ['ALARME !', 'mdi:shield-alert', P.red]
};
const ARM = [[2, 'armed_away', 'alarm_arm_away', 'Absent', 'mdi:shield-lock', P.red], [1, 'armed_home', 'alarm_arm_home', 'Présence', 'mdi:shield-home', P.amber], [4, 'armed_night', 'alarm_arm_night', 'Partiel', 'mdi:shield-moon', P.purple], [32, 'armed_vacation', 'alarm_arm_vacation', 'Vacances', 'mdi:shield-airplane', P.red], [16, 'armed_custom_bypass', 'alarm_arm_custom_bypass', 'Perso.', 'mdi:shield-star', P.amber]];
const ALD = {entity: 'alarm_control_panel.somfy_home_alarm_maison', siren_entity: 'switch.somfy_home_alarm_siren', sos_entity: 'button.somfy_home_alarm_sos'};
const ALX = [{entity: 'switch.sirene_interieure_sound_enabled', name: 'Sirène intérieure · son', icon: 'mdi:volume-high'}, {entity: 'switch.sirene_interieure_light_enabled', name: 'Sirène intérieure · flash', icon: 'mdi:alarm-light'}, {entity: 'switch.sirene_exterieure_sound_enabled', name: 'Sirène extérieure · son', icon: 'mdi:volume-high'}, {entity: 'switch.sirene_exterieure_light_enabled', name: 'Sirène extérieure · flash', icon: 'mdi:alarm-light'}];
class NeonAlarmCard extends NeonScBase {
  static getStubConfig() { return {name: 'Alarme'}; }
  static getConfigElement() { return document.createElement('neonart-alarm-card-editor'); }
  _discover(h, c) {
    const r = cfgEnts(h, c, ALD); if (!r.T.entity || !h.states[r.T.entity]) return null;
    r.ex = (c.extra_entities || ALX).map(x => typeof x === 'string' ? {entity: x} : x).filter(x => x && h.states[x.entity]);
    r.op = c.check_openings === false ? [] : openList(h, {entities: c.openings, exclude: c.exclude}).map(x => x.entity);
    r.all = r.all.concat(r.ex.map(x => x.entity), r.op); r.name = 'Alarme'; return r;
  }
  _update() {
    const h = this._hass, T = this._r.T, s = this._s('entity'), A = s.attributes || {}, st = s.state, k = ALS[st] || [this._f(s), 'mdi:shield', P.grey];
    this._st(sok(s) ? k[0] : 'Hors ligne', sok(s) ? k[2] : P.grey);
    const open = this._r.op.filter(id => h.states[id].state === 'on'), sir = this._s('siren_entity'), sirOn = sir && sir.state === 'on';
    let html = `<div class="alh${st === 'triggered' ? ' trg' : ''}" style="--c:${k[2]}"><div class="sh"><ha-icon icon="${k[1]}"></ha-icon></div><div class="tx2"><b>${esc(k[0])}</b><span>depuis ${esc(dayFmt(tsOf(s)))}</span>${A.changed_by ? `<span>par ${esc(A.changed_by)}</span>` : ''}</div></div>`;
    let env = '';
    if (this._r.op.length) env += this._pill(open.length ? 'mdi:window-open-variant' : 'mdi:check-circle', 'Ouvertures', open.length ? open.length + ' ouverte' + (open.length > 1 ? 's' : '') : 'tout fermé', open.length ? P.amber : P.green);
    if (sir) env += this._pill('mdi:bullhorn', 'Sirène', sirOn ? 'EN COURS' : 'silencieuse', sirOn ? P.red : P.green, T.siren_entity);
    if (env) html += `<div class="env">${env}</div>`;
    if (sirOn) html += `<button class="abt on" data-a="siren_off" style="--c:${P.red}"><ha-icon icon="mdi:bullhorn-variant-outline"></ha-icon>Couper la sirène</button>`;
    if (this._kp) {
      const n = (this._code || '').length;
      html += `<div class="kp" style="--c:${this._kp.color}"><div class="dots">${n ? Array.from({length: n}, () => '<i></i>').join('') : `<small>Code pour « ${esc(this._kp.label)} »</small>`}</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-a="k:${d}">${d}</button>`).join('')}<button data-a="k:x">✕</button><button data-a="k:0">0</button><button class="ok" data-a="k:ok">OK</button></div></div>`;
    } else {
      const f = Number(A.supported_features) || 0, busy = /ing$|pending/.test(st), q = open.length ? open.length + ' ouverture(s) encore ouverte(s) : ' + open.map(id => fname(h, id, this._c.strip || '^Fenêtre\\s+')).join(', ') + '. Armer quand même ?' : '';
      const b = ARM.filter(x => f & x[0]).map(x => `<button class="abt${st === x[1] ? ' on' : ''}" data-a="arm:${x[2]}" style="--c:${x[5]}"${busy || st === x[1] ? ' disabled' : ''}${q ? ` data-q="${esc(q)}"` : ''}><ha-icon icon="${x[4]}"></ha-icon>${x[3]}</button>`);
      b.push(`<button class="abt${st === 'disarmed' ? ' on' : ''}" data-a="arm:alarm_disarm" style="--c:${P.green}"${st === 'disarmed' ? ' disabled' : ''}><ha-icon icon="mdi:shield-off-outline"></ha-icon>Désarmer</button>`);
      html += `<div class="abts">${b.join('')}</div>`;
    }
    if (open.length) html += open.map(id => this._al('mdi:window-open-variant', fname(h, id, this._c.strip || '^Fenêtre\\s+') + ' ouverte · ' + ago3(tsOf(h.states[id])), P.amber, id)).join('');
    let more = '';
    if (this._r.ex.length) more += `<div class="tgl">${this._r.ex.map(x => { const e = h.states[x.entity], on = e.state === 'on'; return `<div class="r${on ? ' on' : ''}" style="--c:${P.cyan}" data-a="tg:${esc(x.entity)}"><ha-icon icon="${esc(x.icon || 'mdi:toggle-switch')}"></ha-icon><span>${esc(x.name || fname(h, x.entity))}</span><i></i></div>`; }).join('')}</div>`;
    if (this._s('sos_entity')) more += `<button class="abt" data-a="sos" data-q="Déclencher l’alarme SOS ? Les sirènes vont retentir." style="--c:${P.red}"><ha-icon icon="mdi:alarm-light"></ha-icon>SOS · déclencher l’alarme</button>`;
    if (more) html += `<div class="more"><div class="sect">Sirènes</div>${more}</div>`;
    this._main(html);
  }
  _act(a) {
    const h = this._hass, id = this._r.T.entity, s = this._s('entity'), A = (s && s.attributes) || {};
    if (a.startsWith('arm:')) {
      const sv = a.slice(4), needCode = !!A.code_format && (sv === 'alarm_disarm' || A.code_arm_required);
      if (needCode && !this._c.code) { const x = ARM.find(y => y[2] === sv); this._kp = {sv, label: x ? x[3] : 'Désarmer', color: x ? x[5] : P.green}; this._code = ''; this._update(); return; }
      h.callService('alarm_control_panel', sv, Object.assign({entity_id: id}, this._c.code ? {code: String(this._c.code)} : {})); return;
    }
    if (a.startsWith('k:')) {
      const d = a.slice(2);
      if (d === 'x') { if (this._code) this._code = this._code.slice(0, -1); else this._kp = null; }
      else if (d === 'ok') { const kp = this._kp; this._kp = null; h.callService('alarm_control_panel', kp.sv, {entity_id: id, code: this._code || ''}); this._code = ''; }
      else if ((this._code || '').length < 12) this._code = (this._code || '') + d;
      this._update(); return;
    }
    if (a === 'siren_off') h.callService('switch', 'turn_off', {entity_id: this._r.T.siren_entity});
    else if (a === 'sos') this._press('sos_entity');
    else if (a.startsWith('tg:')) h.callService('homeassistant', 'toggle', {entity_id: a.slice(3)});
  }
}
NeonAlarmCard.DEF = {accent: 'magenta'};
NeonAlarmCard.ICON = 'mdi:shield-home';
NeonAlarmCard.TITLE = 'Alarme';
NeonAlarmCard.KEY = 'nal';
NeonAlarmCard.EMPTY = 'Choisis une centrale d’alarme (alarm_control_panel) dans l’éditeur.';
const SE2 = d => ({entity: {domain: d}});
class NeonAlarmCardEditor extends NeonAppEditor {}
NeonAlarmCardEditor.S = {schema: baseSchema({domain: 'alarm_control_panel'}).concat([
  {type: 'grid', name: '', schema: [{name: 'siren_entity', selector: SE2('switch')}, {name: 'sos_entity', selector: SE2('button')}]},
  {type: 'grid', name: '', schema: [{name: 'check_openings', selector: {boolean: {}}}, {name: 'strip', selector: {text: {}}}]}
]), labels: {entity: 'Centrale d’alarme', siren_entity: 'Sirène (interrupteur)', sos_entity: 'Bouton SOS', check_openings: 'Prévenir si une ouverture est ouverte', strip: 'Préfixe à retirer des noms'}, dflt: Object.assign({accent: 'magenta', check_openings: true}, APP_DFLT, ALD), truedef: ['collapsible']};
customElements.define('neonart-alarm-card', NeonAlarmCard);
customElements.define('neonart-alarm-card-editor', NeonAlarmCardEditor);
window.customCards.push({type: 'neonart-alarm-card', name: 'NeonArt Alarm Card', description: 'Alarme : état, armement/désarmement avec clavier, ouvertures restées ouvertes, sirènes, SOS'});
class NeonOpeningsCard extends NeonScBase {
  static getStubConfig() { return {name: 'Ouvertures'}; }
  static getConfigElement() { return document.createElement('neonart-openings-card-editor'); }
  _discover(h, c) { const L = openList(h, c); if (!L.length) return null; return {T: {}, all: L.map(x => x.entity), L, name: 'Ouvertures'}; }
  _update() {
    const h = this._hass, c = this._c, strip = c.strip === undefined ? '^Fenêtre\\s+' : c.strip;
    const R = this._r.L.map(x => { const s = h.states[x.entity], dc = s.attributes.device_class; return {x, s, dc, o: s.state === 'on', u: !sok(s), t: tsOf(s), n: x.name || fname(h, x.entity, strip)}; });
    const op = R.filter(r => r.o).sort((a, b) => b.t - a.t), un = R.filter(r => r.u), doors = R.filter(r => r.dc === 'door' || r.dc === 'garage_door'), wins = R.filter(r => !(r.dc === 'door' || r.dc === 'garage_door'));
    this._st(op.length ? op.length + ' ouverte' + (op.length > 1 ? 's' : '') : 'Tout fermé', op.length ? P.amber : P.green);
    let env = '';
    if (doors.length) env += this._pill('mdi:door', 'Portes', doors.filter(r => r.o).length + ' / ' + doors.length, doors.some(r => r.o) ? P.amber : P.green);
    if (wins.length) env += this._pill('mdi:window-closed-variant', 'Fenêtres', wins.filter(r => r.o).length + ' / ' + wins.length, wins.some(r => r.o) ? P.amber : P.green);
    if (un.length) env += this._pill('mdi:lan-disconnect', 'Hors ligne', String(un.length), P.grey);
    let html = `<div class="env">${env}</div>`;
    const chip = r => { const col2 = r.u ? P.grey : r.o ? P.amber : P.green; return `<div class="op${r.o ? ' o' : ''}${r.u ? ' u' : ''}" style="--c:${col2}" data-e="${esc(r.x.entity)}"><ha-icon icon="${esc(r.x.icon || opIcon(r.dc, r.o))}"></ha-icon><div><b>${esc(r.n)}</b><small>${r.u ? 'hors ligne' : r.o ? 'ouverte ' + ago3(r.t) : 'fermée · ' + ago3(r.t)}</small></div></div>`; };
    if (op.length) html += `<div class="ops">${op.map(chip).join('')}</div>`;
    const rest = R.filter(r => !r.o).sort((a, b) => (a.dc === 'door' ? 0 : 1) - (b.dc === 'door' ? 0 : 1) || a.n.localeCompare(b.n, 'fr'));
    if (rest.length) html += `<div class="ops hc">${rest.map(chip).join('')}</div>`;
    this._main(html);
  }
}
NeonOpeningsCard.DEF = {accent: 'cyan'};
NeonOpeningsCard.ICON = 'mdi:door-open';
NeonOpeningsCard.TITLE = 'Ouvertures';
NeonOpeningsCard.KEY = 'nop';
NeonOpeningsCard.EMPTY = 'Aucun capteur de porte ou de fenêtre trouvé.';
class NeonOpeningsCardEditor extends NeonAppEditor {}
NeonOpeningsCardEditor.S = {schema: baseSchema({domain: 'binary_sensor'}).filter(x => x.name !== 'entity').concat([
  {name: 'entities', selector: {entity: {multiple: true, domain: 'binary_sensor'}}},
  {type: 'grid', name: '', schema: [{name: 'strip', selector: {text: {}}}, {name: 'exclude', selector: {text: {}}}]}
]), labels: {entities: 'Capteurs (vide = détection automatique)', strip: 'Préfixe à retirer des noms', exclude: 'Exclure (expression régulière)'}, dflt: Object.assign({accent: 'cyan'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-openings-card', NeonOpeningsCard);
customElements.define('neonart-openings-card-editor', NeonOpeningsCardEditor);
window.customCards.push({type: 'neonart-openings-card', name: 'NeonArt Openings Card', description: 'Portes et fenêtres : ouvertes en premier, depuis quand, synthèse portes/fenêtres'});
const DET = {off: 'Désactivée', low: 'Faible', normal: 'Normale', medium: 'Moyenne', high: 'Élevée'};
class NeonCameraCard extends NeonScBase {
  static getStubConfig() { return {name: 'Caméra'}; }
  static getConfigElement() { return document.createElement('neonart-camera-card-editor'); }
  _discover(h, c) {
    const id = c.entity; if (!id || !h.states[id]) return null;
    const E = h.entities || {}, did = E[id] && E[id].device_id, sib = did ? Object.keys(E).filter(e => E[e].device_id === did && h.states[e]) : [];
    const find = (re, dom) => sib.find(e => e.startsWith(dom + '.') && re.test(e)) || '';
    const mot = sib.filter(e => e.startsWith('binary_sensor.') && /motion|occupancy/.test(h.states[e].attributes.device_class || ''));
    const T = {entity: id,
      image_entity: c.image_entity || id,
      privacy_entity: c.privacy_entity !== undefined ? c.privacy_entity : find(/_privacy$/, 'switch'),
      detection_entity: c.detection_entity !== undefined ? c.detection_entity : find(/_motion_detection$/, 'select'),
      motion_switch_entity: c.motion_switch_entity !== undefined ? c.motion_switch_entity : find(/motion_detection$/, 'switch'),
      siren_entity: c.siren_entity !== undefined ? c.siren_entity : find(/./, 'siren'),
      motion_entity: c.motion_entity !== undefined ? c.motion_entity : (mot.find(e => /person/.test(e)) || mot[0] || ''),
      ding_entity: c.ding_entity || '', battery_entity: c.battery_entity || ''};
    Object.keys(T).forEach(k => { if (T[k] && !h.states[T[k]]) T[k] = ''; });
    return {T, all: Object.values(T).filter(Boolean), name: fname(h, id)};
  }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._camT); this._camT = null; }
  _src() {
    const s = this._s('image_entity'), p = s && s.attributes.entity_picture; if (!p) return '';
    return p + (p.indexOf('?') >= 0 ? '&' : '?') + 't=' + Math.floor(Date.now() / 1000);
  }
  _paint(force) {
    const img = this.shadowRoot.querySelector('[data-img]'); if (!img) return;
    if (this._priv) { img.removeAttribute('src'); return; }
    if (force || !img.getAttribute('src') || (document.visibilityState === 'visible' && this.isConnected)) { const u = this._src(); if (u && img.getAttribute('src') !== u) img.src = u; }
  }
  _update() {
    const h = this._hass, c = this._c, T = this._r.T, s = this._s('entity');
    if (!this._camT) this._camT = setInterval(() => this._paint(), Math.max(3, Number(c.refresh) || 10) * 1000);
    const pv = this._s('privacy_entity'), priv = !!pv && pv.state === 'on', mo = this._s('motion_entity'), mov = mo && mo.state === 'on';
    const ms = this._s('motion_switch_entity'), det = this._s('detection_entity'), detOff = (det && det.state === 'off') || (ms && ms.state === 'off'), off = !sok(s);
    this._priv = priv;
    this._st(off ? 'Hors ligne' : priv ? 'Mode privé' : mov ? 'Mouvement' : detOff ? 'Détection coupée' : 'Surveillance', off ? P.grey : priv ? P.purple : mov ? P.red : detOff ? P.amber : P.green);
    const tags = [];
    if (mov) tags.push(`<span style="--c:${P.red}"><i></i>MOUVEMENT</span>`);
    else if (!priv && !off) tags.push(`<span style="--c:${P.green}"><i></i>APERÇU</span>`);
    let html = `<div class="cam" data-e="${esc(T.entity)}"><img data-img alt="">${priv ? '<div class="pv"><ha-icon icon="mdi:eye-off"></ha-icon>Mode privé</div>' : ''}<div class="tg2">${tags.join('')}</div></div>`;
    let env = '';
    const lastMot = mo ? tsOf(mo) : NaN, dg = this._s('ding_entity');
    if (mo) env += this._pill('mdi:motion-sensor', 'Mouvement', isNaN(lastMot) ? '—' : ago2(lastMot), mov ? P.red : P.cyan, T.motion_entity);
    if (dg) { const t = Date.parse(dg.state); env += this._pill('mdi:doorbell', 'Sonnette', isNaN(t) ? '—' : ago2(t), P.amber, T.ding_entity); }
    const bt = num(this._s('battery_entity')); if (!isNaN(bt)) env += this._pill('mdi:battery', '', fr(bt, 0) + ' %', bt < 20 ? P.red : bt < 40 ? P.amber : P.green, T.battery_entity);
    if (env) html += `<div class="env">${env}</div>`;
    const ch = [];
    if (pv) ch.push(`<button class="ch${priv ? ' on' : ''}" data-a="priv" style="--c:${P.purple}"><ha-icon icon="${priv ? 'mdi:eye-off' : 'mdi:eye'}"></ha-icon>${priv ? 'Privé' : 'Visible'}</button>`);
    if (ms) ch.push(`<button class="ch${ms.state === 'on' ? ' on' : ''}" data-a="msw" style="--c:${P.green}"><ha-icon icon="mdi:motion-sensor"></ha-icon>Détection</button>`);
    const sr = this._s('siren_entity'); if (sr) ch.push(`<button class="ch${sr.state === 'on' ? ' on' : ''}" data-a="siren" style="--c:${P.red}"${sr.state === 'on' ? '' : ' data-q="Déclencher la sirène de la caméra ?"'}><ha-icon icon="mdi:bullhorn"></ha-icon>Sirène</button>`);
    if (ch.length) html += `<div class="chs">${ch.join('')}</div>`;
    if (det && (det.attributes.options || []).length) html += `<div class="more"><div class="sect">Sensibilité de détection</div><div class="chs">${det.attributes.options.map(o => `<button class="ch${o === det.state ? ' on' : ''}" data-a="det:${esc(o)}" style="--c:${P.cyan}">${esc(DET[o] || o)}</button>`).join('')}</div></div>`;
    this._main(html);
    this._paint(true);
  }
  _act(a) {
    const h = this._hass, T = this._r.T;
    if (a === 'priv') h.callService('switch', 'toggle', {entity_id: T.privacy_entity});
    else if (a === 'msw') h.callService('switch', 'toggle', {entity_id: T.motion_switch_entity});
    else if (a === 'siren') h.callService('siren', this._s('siren_entity').state === 'on' ? 'turn_off' : 'turn_on', {entity_id: T.siren_entity});
    else if (a.startsWith('det:')) h.callService('select', 'select_option', {entity_id: T.detection_entity, option: a.slice(4)});
  }
}
NeonCameraCard.DEF = {accent: 'cyan'};
NeonCameraCard.ICON = 'mdi:cctv';
NeonCameraCard.TITLE = 'Caméra';
NeonCameraCard.KEY = 'ncam';
NeonCameraCard.EMPTY = 'Choisis une caméra dans l’éditeur.';
class NeonCameraCardEditor extends NeonAppEditor {}
NeonCameraCardEditor.S = {schema: baseSchema({domain: 'camera'}).concat([
  {type: 'grid', name: '', schema: [{name: 'image_entity', selector: SE2('camera')}, {name: 'refresh', selector: {number: {min: 3, max: 120, step: 1, mode: 'box', unit_of_measurement: 's'}}}]},
  {type: 'grid', name: '', schema: [{name: 'privacy_entity', selector: SE2('switch')}, {name: 'motion_entity', selector: SE2('binary_sensor')}]},
  {type: 'grid', name: '', schema: [{name: 'detection_entity', selector: SE2('select')}, {name: 'motion_switch_entity', selector: SE2('switch')}]},
  {type: 'grid', name: '', schema: [{name: 'siren_entity', selector: SE2('siren')}, {name: 'ding_entity', selector: SE2('event')}]},
  {name: 'battery_entity', selector: SE2('sensor')}
]), labels: {entity: 'Caméra (flux)', image_entity: 'Caméra pour l’aperçu', refresh: 'Rafraîchissement', privacy_entity: 'Mode privé', motion_entity: 'Détecteur de mouvement', detection_entity: 'Sensibilité de détection', motion_switch_entity: 'Détection (interrupteur)', siren_entity: 'Sirène', ding_entity: 'Sonnette (événement)', battery_entity: 'Batterie'}, dflt: Object.assign({accent: 'cyan', refresh: 10}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-camera-card', NeonCameraCard);
customElements.define('neonart-camera-card-editor', NeonCameraCardEditor);
window.customCards.push({type: 'neonart-camera-card', name: 'NeonArt Camera Card', description: 'Caméra : aperçu rafraîchi, mode privé, détection, sirène, dernier mouvement, sonnette'});
const HZ = {smoke: ['Fumée', 'mdi:smoke', 'FUMÉE'], carbon_monoxide: ['Monoxyde de carbone', 'mdi:molecule-co', 'CO !'], heat: ['Chaleur', 'mdi:thermometer-alert', 'CHALEUR'], moisture: ['Fuite d’eau', 'mdi:water-alert', 'FUITE'], gas: ['Gaz', 'mdi:gas-cylinder', 'GAZ'], safety: ['Sécurité', 'mdi:alert', 'ALERTE'], problem: ['Problème', 'mdi:alert-circle', 'PROBLÈME']};
const HZD = [{entity: 'binary_sensor.nest_protect_living_room_smoke_status', name: 'Fumée', sub: 'Nest Protect · salon'}, {entity: 'binary_sensor.nest_protect_living_room_co_status', name: 'Monoxyde de carbone', sub: 'Nest Protect · salon'}, {entity: 'binary_sensor.nest_protect_living_room_heat_status', name: 'Chaleur', sub: 'Nest Protect · salon', icon: 'mdi:thermometer-alert'}, {entity: 'binary_sensor.cellier_detecteur_fuite_fuite_d_eau', name: 'Fuite d’eau', sub: 'Cellier'}];
class NeonHazardCard extends NeonScBase {
  static getStubConfig() { return {name: 'Risques'}; }
  static getConfigElement() { return document.createElement('neonart-hazard-card-editor'); }
  _discover(h, c) {
    const L = (c.items || HZD).map(x => typeof x === 'string' ? {entity: x} : x).filter(x => x && x.entity && h.states[x.entity]); if (!L.length) return null;
    const r = cfgEnts(h, c, {battery_entity: 'sensor.nest_protect_living_room_battery_level', replace_entity: 'sensor.nest_protect_living_room_replace_by', removed_entity: 'binary_sensor.nest_protect_living_room_removed_from_base'});
    Object.keys(r.T).forEach(k => { if (!h.states[r.T[k]]) delete r.T[k]; });
    r.L = L; r.all = Object.values(r.T).concat(L.map(x => x.entity)); r.name = 'Risques'; return r;
  }
  _update() {
    const h = this._hass, T = this._r.T;
    const R = this._r.L.map(x => { const s = h.states[x.entity], dc = s.attributes.device_class || 'safety', k = HZ[dc] || HZ.safety; return {x, s, k, on: s.state === 'on', u: !sok(s)}; });
    const al = R.filter(r => r.on), un = R.filter(r => r.u);
    this._st(al.length ? al[0].k[2] : un.length ? un.length + ' hors ligne' : 'Tout est normal', al.length ? P.red : un.length ? P.amber : P.green);
    let html = `<div class="hz">${R.map(r => { const c2 = r.on ? P.red : r.u ? P.grey : P.green; return `<div class="r${r.on ? ' a' : ''}" style="--c:${c2}" data-e="${esc(r.x.entity)}"><span class="ic"><ha-icon icon="${esc(r.x.icon || r.k[1])}"></ha-icon></span><div><b>${esc(r.x.name || r.k[0])}</b><small>${esc(r.x.sub ? r.x.sub + ' · ' : '')}${r.u ? 'hors ligne ' + ago3(tsOf(r.s)) : 'depuis ' + ago2(tsOf(r.s))}</small></div><em>${r.on ? r.k[2] : r.u ? '—' : 'OK'}</em></div>`; }).join('')}</div>`;
    const tl = [];
    const b = num(this._s('battery_entity')); if (T.battery_entity) tl.push(this._tile('mdi:battery', 'Pile détecteur', fr(b, 0), isNaN(b) ? '' : '%', isNaN(b) ? P.grey : b < 20 ? P.red : b < 40 ? P.amber : P.green, T.battery_entity));
    const rp = this._s('replace_entity'); if (rp) { const t = Date.parse(rp.state); tl.push(this._tile('mdi:calendar-clock', 'À remplacer avant', isNaN(t) ? '—' : new Date(t).toLocaleDateString('fr-FR', {month: 'short', year: 'numeric'}), '', P.purple, T.replace_entity)); }
    const rm = this._s('removed_entity'); if (rm && rm.state === 'on') html += this._al('mdi:alert-circle-outline', 'Détecteur retiré de son support', P.amber, T.removed_entity);
    if (tl.length) html += `<div class="more"><div class="tiles">${tl.join('')}</div></div>`;
    this._main(html);
  }
}
NeonHazardCard.DEF = {accent: 'amber'};
NeonHazardCard.ICON = 'mdi:smoke-detector-variant';
NeonHazardCard.TITLE = 'Risques';
NeonHazardCard.KEY = 'nhz';
NeonHazardCard.EMPTY = 'Ajoute des détecteurs (items) : fumée, CO, fuite d’eau…';
class NeonHazardCardEditor extends NeonAppEditor {}
NeonHazardCardEditor.S = {schema: baseSchema({domain: 'binary_sensor'}).filter(x => x.name !== 'entity').concat([
  {type: 'grid', name: '', schema: [{name: 'battery_entity', selector: SE2('sensor')}, {name: 'replace_entity', selector: SE2('sensor')}]},
  {name: 'removed_entity', selector: SE2('binary_sensor')}
]), labels: {battery_entity: 'Pile du détecteur', replace_entity: 'Date de remplacement', removed_entity: 'Retiré du support'}, dflt: Object.assign({accent: 'amber'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-hazard-card', NeonHazardCard);
customElements.define('neonart-hazard-card-editor', NeonHazardCardEditor);
window.customCards.push({type: 'neonart-hazard-card', name: 'NeonArt Hazard Card', description: 'Risques domestiques : fumée, CO, chaleur, fuite d’eau, pile et remplacement du détecteur'});
const LOGD = ['alarm_control_panel.somfy_home_alarm_maison', 'event.porte_d_entree_ding', 'binary_sensor.porte_d_entree_motion', 'binary_sensor.bureau_motion_sensor', 'binary_sensor.chambre_parentale_motion_sensor', 'binary_sensor.myggspray_wrlss_mtn_sensor_occupation'];
class NeonSecurityLogCard extends NeonScBase {
  static getStubConfig() { return {name: 'Journal'}; }
  static getConfigElement() { return document.createElement('neonart-security-log-card-editor'); }
  _discover(h, c) {
    const L = (c.entities || LOGD.concat(autoOpenings(h, c.exclude))).map(x => typeof x === 'string' ? {entity: x} : x).filter(x => x && x.entity && h.states[x.entity]);
    if (!L.length) return null; const M = {}; L.forEach(x => { M[x.entity] = x; });
    return {T: {}, all: L.map(x => x.entity), L, M, name: 'Journal'};
  }
  _fetch() {
    if (this._busy) { this._again = true; return; } this._busy = true;
    const hrs = Number(this._c.hours) || 24;
    this._hass.callWS({type: 'logbook/get_events', start_time: new Date(Date.now() - hrs * 36e5).toISOString(), end_time: new Date().toISOString(), entity_ids: this._r.L.map(x => x.entity)}).then(r => {
      this._ev = (r || []).filter(e => e.state !== undefined).sort((a, b) => b.when - a.when); this._busy = false; this._paintLog();
      if (this._again) { this._again = false; this._fetch(); }
    }).catch(() => { this._busy = false; });
  }
  _update() {
    const k = Math.floor(Date.now() / 120000), sig = this._r.all.map(id => (this._hass.states[id] || {}).last_changed).join('|');
    if (this._lk !== k || this._sig !== sig) { this._lk = k; this._sig = sig; this._fetch(); }
    this._paintLog();
  }
  _line(e) {
    const h = this._hass, x = this._r.M[e.entity_id] || {}, s = h.states[e.entity_id], dom = e.entity_id.split('.')[0], dc = (s && s.attributes.device_class) || '';
    const n = esc(x.name || fname(h, e.entity_id, this._c.strip === undefined ? '^(Fenêtre|Détecteur)\\s+' : this._c.strip).replace(/\s+(motion_sensor|occupation)$/i, ''));
    if (dom === 'alarm_control_panel') { const k = ALS[e.state]; return k ? [k[1], k[2], `Alarme <b>${esc(k[0].toLowerCase())}</b>`] : null; }
    if (dom === 'event') return /ding|doorbell/.test(e.entity_id + dc) ? ['mdi:doorbell', P.amber, `<b>On a sonné</b> · ${n}`] : ['mdi:motion-sensor', P.cyan, `<b>Mouvement</b> · ${n}`];
    if (OPEN_DC.indexOf(dc) >= 0) return e.state === 'on' ? [opIcon(dc, true), P.amber, `${n} <b>ouverte</b>`] : e.state === 'off' ? [opIcon(dc, false), P.green, `${n} fermée`] : null;
    if (/motion|occupancy|presence/.test(dc)) return e.state === 'on' ? ['mdi:motion-sensor', P.cyan, `<b>Présence</b> · ${n}`] : null;
    return e.state === 'on' ? ['mdi:alert', P.red, `<b>${n}</b>`] : null;
  }
  _paintLog() {
    const E = (this._ev || []).map(e => ({e, l: this._line(e)})).filter(x => x.l && /^(on|off|armed_|disarmed|triggered|pending|arming)|^\d{4}-/.test(x.e.state)).slice(0, Number(this._c.max) || 40);
    const top = Number(this._c.top) || 8, hrs = Number(this._c.hours) || 24;
    const opens = E.filter(x => /ouverte/.test(x.l[2])).length, pres = E.filter(x => /Présence|Mouvement/.test(x.l[2])).length;
    this._st(E.length ? E.length + ' événement' + (E.length > 1 ? 's' : '') : 'Calme', E.length ? P.cyan : P.green);
    if (!this._ev) { this._main('<div class="idle"><ha-icon icon="mdi:timer-sand"></ha-icon>Chargement du journal…</div>'); return; }
    let env = this._pill('mdi:door-open', 'Ouvertures', String(opens), P.amber) + this._pill('mdi:motion-sensor', 'Présences', String(pres), P.cyan) + this._pill('mdi:clock-outline', '', hrs + ' h', P.purple);
    let html = `<div class="env">${env}</div>`;
    if (!E.length) { this._main(html + `<div class="idle"><ha-icon icon="mdi:shield-check"></ha-icon>Aucun événement sur les dernières ${hrs} h.</div>`); return; }
    let day = '', i = 0, rows = '';
    E.forEach(x => {
      const t = x.e.when * 1000, d = new Date(t).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}), td = midnight().getTime(), lab = t >= td ? 'aujourd’hui' : t >= td - 864e5 ? 'hier' : d;
      if (lab !== day) { day = lab; rows += `<div class="dh${i >= top ? ' x' : ''}">${esc(lab)}</div>`; }
      rows += `<div class="e${i >= top ? ' x' : ''}" style="--c:${x.l[1]}" data-e="${esc(x.e.entity_id)}"><time>${hhmm(t)}</time><ha-icon icon="${x.l[0]}"></ha-icon><span>${x.l[2]}</span></div>`; i++;
    });
    this._main(html + `<div class="lg">${rows}</div>`);
  }
}
NeonSecurityLogCard.DEF = {accent: 'purple'};
NeonSecurityLogCard.ICON = 'mdi:timeline-clock-outline';
NeonSecurityLogCard.TITLE = 'Journal';
NeonSecurityLogCard.KEY = 'nlog';
NeonSecurityLogCard.EMPTY = 'Ajoute des entités à suivre (entities).';
class NeonSecurityLogCardEditor extends NeonAppEditor {}
NeonSecurityLogCardEditor.S = {schema: baseSchema({domain: 'binary_sensor'}).filter(x => x.name !== 'entity').concat([
  {name: 'entities', selector: {entity: {multiple: true}}},
  {type: 'grid', name: '', schema: [{name: 'hours', selector: {number: {min: 1, max: 168, step: 1, mode: 'box', unit_of_measurement: 'h'}}}, {name: 'max', selector: {number: {min: 5, max: 100, step: 1, mode: 'box'}}}]},
  {name: 'top', selector: {number: {min: 1, max: 40, step: 1, mode: 'box'}}}
]), labels: {entities: 'Entités suivies (vide = alarme, sonnette, détecteurs, ouvertures)', hours: 'Période', max: 'Événements maximum', top: 'Lignes visibles carte repliée'}, dflt: Object.assign({accent: 'purple', hours: 24, max: 40, top: 8}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-security-log-card', NeonSecurityLogCard);
customElements.define('neonart-security-log-card-editor', NeonSecurityLogCardEditor);
window.customCards.push({type: 'neonart-security-log-card', name: 'NeonArt Security Log Card', description: 'Journal de sécurité : alarme, sonnette, présences et ouvertures des dernières heures'});
})(); } catch (e) { console.error('neonart-cards [security]', e); }

/* ===== home — NeonArt Home Cards — accueil : en-tête, famille, état de la maison, notifications ===== */
try { (() => {
if (customElements.get('neonart-home-hero-card')) return;
const SEL = a2 => ({select:{mode:'dropdown', options:a2.map(a => ({value:a[0], label:a[1]}))}});
const ACCENTS = SEL([['cyan','Cyan'],['magenta','Magenta'],['green','Vert'],['amber','Ambre'],['purple','Violet'],['red','Rouge'],['blue','Bleu'],['grey','Gris']]);
const baseSchema = (entSel, extra) => [
  {type:'grid', name:'', schema:[{name:'name', selector:TXT}, {name:'icon', selector:{icon:{}}}]},
  {name:'subtitle', selector:TXT}, {name:'accent', selector:ACCENTS}, {name:'entity', selector:{entity:entSel}},
  {name:'product_image', selector:TXT}
].concat([
  {type:'grid', name:'', schema:[{name:'product_height', selector:{number:{min:60, max:400, step:10, mode:'box', unit_of_measurement:'px'}}}, {name:'collapsible', selector:{boolean:{}}}]},
  {name:'photo_bg', selector:SEL([['dark','Sombre (PNG transparent)'],['light','Clair (photo sur fond blanc)']])},
  {type:'grid', name:'', schema:[{name:'show_image_collapsed', selector:{boolean:{}}}, {name:'default_state', selector:SEL([['expanded','Déplié'],['collapsed','Replié']])}]}
], extra || []);
window.customCards = window.customCards || [];
const HM_CSS = `
.col .hc{display:none}
.hero{display:flex;flex-direction:column;gap:2px}
.hero .gr{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:14px;color:color-mix(in srgb,var(--acc) 80%,#fff)}
.hero .fm{font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;color:#eaf6ff;text-shadow:0 0 18px color-mix(in srgb,var(--acc) 55%,transparent)}
.hero .row{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin-top:8px}
.hero .tm{font-size:46px;font-weight:800;line-height:.95;color:#f1f9ff;letter-spacing:-.02em;font-variant-numeric:tabular-nums;text-shadow:0 0 20px color-mix(in srgb,var(--acc) 40%,transparent)}
.hero .dt{font-size:12px;color:#93a9c0;margin-top:4px}
.hero .dt::first-letter{text-transform:uppercase}
.hero .wx{display:flex;align-items:center;gap:6px;cursor:pointer}
.hero .wx ha-icon{--mdc-icon-size:34px;color:var(--c);filter:drop-shadow(0 0 8px color-mix(in srgb,var(--c) 60%,transparent))}
.hero .wx b{font-size:24px;font-weight:800;color:#eaf6ff}
.hero .wx small{display:block;font-size:10.5px;color:#93a9c0;text-align:right}
.hero .wk{align-self:flex-start;margin-top:6px;padding:2px 9px;border-radius:999px;font-size:10px;font-weight:700;letter-spacing:.12em;color:var(--acc);background:color-mix(in srgb,var(--acc) 10%,transparent);border:1px solid color-mix(in srgb,var(--acc) 30%,transparent)}
.fam{display:grid;grid-template-columns:repeat(auto-fit,minmax(68px,1fr));gap:8px}
.pp{display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;min-width:0}
.pp .av{position:relative;width:58px;height:58px;border-radius:50%;background:#0b1019 center/cover no-repeat;border:2px solid var(--c);box-shadow:0 0 14px color-mix(in srgb,var(--c) 45%,transparent);display:grid;place-items:center;transition:filter .4s}
.pp .av ha-icon{--mdc-icon-size:28px;color:var(--c)}
.pp .av i{position:absolute;right:-1px;bottom:-1px;width:14px;height:14px;border-radius:50%;background:var(--c);border:2px solid #0b1019}
.pp.away .av{filter:grayscale(1) opacity(.55);box-shadow:none}
.pp b{font-size:12px;color:#e6f2ff;white-space:nowrap}
.pp small{font-size:10px;color:var(--c);font-weight:700;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pp em{font-style:normal;font-size:9.5px;color:#7b8ba0}
.sg2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.st3{position:relative;display:flex;flex-direction:column;gap:3px;padding:9px 11px 10px;border-radius:12px;background:linear-gradient(180deg,#141b2a,#0b1019);border:1px solid color-mix(in srgb,var(--c) 30%,transparent);cursor:pointer;overflow:hidden;min-width:0}
.st3 small{display:flex;align-items:center;gap:5px;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#7b8ba0}
.st3 small ha-icon{--mdc-icon-size:15px;color:var(--c)}
.st3 b{font-size:16px;font-weight:800;color:var(--c);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 0 10px color-mix(in srgb,var(--c) 40%,transparent)}
.st3 span{font-size:10.5px;color:#93a9c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st3 .bar{position:absolute;left:0;bottom:0;height:3px;background:var(--c);box-shadow:0 0 8px var(--c)}
.chs{display:flex;flex-wrap:wrap;gap:6px}
.ch{display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#93a9c0;font:inherit;font-size:11.5px;font-weight:600;cursor:pointer}
.ch ha-icon{--mdc-icon-size:16px}
.ch.on{color:#0b1019;background:var(--c);border-color:var(--c);box-shadow:0 0 10px color-mix(in srgb,var(--c) 55%,transparent)}
.nt{display:flex;flex-direction:column;gap:6px}
.nt .n{display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:color-mix(in srgb,var(--c) 9%,#0b1019);border:1px solid color-mix(in srgb,var(--c) 40%,transparent);box-shadow:0 0 14px color-mix(in srgb,var(--c) 14%,transparent);cursor:pointer}
.nt .n .ic{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 18%,transparent)}
.nt .n .ic ha-icon{--mdc-icon-size:20px;color:var(--c)}
.nt .n.pulse .ic{animation:nb 1.6s ease-in-out infinite}
@keyframes nb{50%{box-shadow:0 0 14px var(--c)}}
.nt .n b{display:block;font-size:12.5px;color:#eaf6ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nt .n small{font-size:10.5px;color:#93a9c0}
.nt .n button{padding:5px 10px;border-radius:999px;border:1px solid var(--c);background:transparent;color:var(--c);font:inherit;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap}
`;
class NeonHmBase extends NeonPoolBase {
  _build() { super._build(); const st = this.shadowRoot.querySelector('style'); if (st) st.textContent += FS(HM_CSS); }
}
const goto = p => { if (!p) return; if (p[0] !== '/') p = '/' + location.pathname.split('/')[1] + '/' + p; history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed', {detail: {replace: false}})); };
const isoWeek = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 864e5 + 1) / 7); };
const WXH = {'clear-night': ['Nuit claire', 'mdi:weather-night', P.purple], cloudy: ['Nuageux', 'mdi:weather-cloudy', '#93a9c0'], fog: ['Brouillard', 'mdi:weather-fog', '#a9b8c9'], hail: ['Grêle', 'mdi:weather-hail', P.cyan], lightning: ['Orage', 'mdi:weather-lightning', P.magenta], 'lightning-rainy': ['Orage', 'mdi:weather-lightning-rainy', P.magenta], partlycloudy: ['Éclaircies', 'mdi:weather-partly-cloudy', P.amber], pouring: ['Fortes pluies', 'mdi:weather-pouring', P.blue], rainy: ['Pluie', 'mdi:weather-rainy', P.blue], snowy: ['Neige', 'mdi:weather-snowy', '#cfefff'], 'snowy-rainy': ['Pluie et neige', 'mdi:weather-snowy-rainy', P.cyan], sunny: ['Ensoleillé', 'mdi:weather-sunny', P.amber], windy: ['Venteux', 'mdi:weather-windy', P.cyan], 'windy-variant': ['Venteux', 'mdi:weather-windy-variant', P.cyan], exceptional: ['Exceptionnel', 'mdi:alert-circle-outline', P.red]};
class NeonHomeHeroCard extends NeonHmBase {
  static getStubConfig() { return {family: 'famille Arteta'}; }
  static getConfigElement() { return document.createElement('neonart-home-hero-card-editor'); }
  _discover(h, c) { const r = cfgEnts(h, c, {weather_entity: 'weather.meteo_france_prevision_isle_jourdain_l_isle_jourdain', temperature_entity: 'sensor.ilisle54_temperature'}); r.all = r.all.filter(id => h.states[id]); r.name = ''; return r; }
  _build() {
    super._build();
    const hd = this.shadowRoot.querySelector('[data-hero]'); if (hd && !this._c.name) hd.style.display = 'none';
    clearInterval(this._clk); this._clk = setInterval(() => this._update(), 15000);
  }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._clk); this._clk = null; }
  connectedCallback() { if (this._built && !this._clk) { this._clk = setInterval(() => this._update(), 15000); this._update(); } }
  _update() {
    if (!this._r) return;
    const c = this._c, d = new Date(), hr = d.getHours(), T = this._r.T;
    const gr = hr < 6 ? 'Bonne nuit' : hr < 12 ? 'Bonjour' : hr < 14 ? 'Bon appétit' : hr < 18 ? 'Bon après-midi' : hr < 21 ? 'Bonsoir' : 'Bonne soirée';
    const w = this._s('weather_entity'), k = w ? (WXH[w.state] || [this._f(w), 'mdi:weather-cloudy', P.grey]) : null;
    let t = num(this._s('temperature_entity')); if (isNaN(t) && w) t = parseFloat(w.attributes.temperature);
    const html = `<div class="hero"><span class="gr">${esc(gr)},</span><span class="fm">${esc(c.family || 'famille Arteta')}</span>
      <div class="row"><div><div class="tm">${d.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'})}</div><div class="dt">${esc(d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}))}</div></div>
      ${k ? `<div class="wx" style="--c:${k[2]}" data-nav="${esc(c.weather_path || 'climat')}"><ha-icon icon="${k[1]}"></ha-icon><div><b>${fr(t, 1)}°</b><small>${esc(k[0])}</small></div></div>` : ''}</div>
      <span class="wk">SEMAINE ${isoWeek(d)}</span></div>`;
    this._main(html);
  }
}
NeonHomeHeroCard.DEF = {accent: 'cyan'};
NeonHomeHeroCard.ICON = 'mdi:home';
NeonHomeHeroCard.TITLE = '';
NeonHomeHeroCard.KEY = 'nhh';
class NeonHomeHeroCardEditor extends NeonAppEditor {}
NeonHomeHeroCardEditor.S = {schema: [{name: 'family', selector: {text: {}}}, {name: 'accent', selector: ACCENTS}, {type: 'grid', name: '', schema: [{name: 'weather_entity', selector: {entity: {domain: 'weather'}}}, {name: 'temperature_entity', selector: {entity: {domain: 'sensor'}}}]}, {name: 'weather_path', selector: {text: {}}}], labels: {family: 'Nom de la famille', weather_entity: 'Météo', temperature_entity: 'Température extérieure', weather_path: 'Page ouverte au clic sur la météo'}, dflt: {accent: 'cyan', family: 'famille Arteta', weather_entity: 'weather.meteo_france_prevision_isle_jourdain_l_isle_jourdain', temperature_entity: 'sensor.ilisle54_temperature', weather_path: 'climat'}, truedef: []};
customElements.define('neonart-home-hero-card', NeonHomeHeroCard);
customElements.define('neonart-home-hero-card-editor', NeonHomeHeroCardEditor);
window.customCards.push({type: 'neonart-home-hero-card', name: 'NeonArt Home Hero Card', description: 'Accueil : salutation, horloge, date, semaine, météo extérieure'});
class NeonFamilyCard extends NeonHmBase {
  static getStubConfig() { return {name: 'Famille', persons: []}; }
  static getConfigElement() { return document.createElement('neonart-family-card-editor'); }
  _discover(h, c) {
    let L = (c.persons && c.persons.length ? c.persons : Object.keys(h.states).filter(k => k.startsWith('person.')).sort()).map(x => typeof x === 'string' ? {entity: x} : x).filter(x => x && h.states[x.entity]);
    if (!L.length) return null; return {T: {}, all: L.map(x => x.entity), L, name: 'Famille'};
  }
  _update() {
    const h = this._hass, c = this._c;
    const R = this._r.L.map(x => { const s = h.states[x.entity], st = s.state, home = st === 'home'; return {x, s, home, loc: home ? 'Maison' : st === 'not_home' ? 'Absent' : st === 'unknown' || st === 'unavailable' ? '—' : this._f(s), t: Date.parse(s.last_changed)}; });
    const n = R.filter(r => r.home).length;
    this._st(n === R.length ? 'Tout le monde' : n ? n + ' à la maison' : 'Personne', n === R.length ? P.green : n ? P.cyan : P.grey);
    this._main(`<div class="fam">${R.map(r => { const col2 = r.home ? P.green : r.loc === 'Absent' ? P.grey : P.amber, pic = r.s.attributes.entity_picture; return `<div class="pp${r.home ? '' : ' away'}" style="--c:${col2}" data-nav="${esc(c.navigate || 'famille')}"><div class="av"${pic ? ` style="background-image:url('${esc(pic)}')"` : ''}>${pic ? '' : '<ha-icon icon="mdi:account"></ha-icon>'}<i></i></div><b>${esc(r.x.name || (r.s.attributes.friendly_name || '').split(' ')[0])}</b><small>${esc(r.loc)}</small></div>`; }).join('')}</div>`);
  }
}
NeonFamilyCard.DEF = {accent: 'cyan'};
NeonFamilyCard.ICON = 'mdi:account-group';
NeonFamilyCard.TITLE = 'Famille';
NeonFamilyCard.KEY = 'nfm';
NeonFamilyCard.EMPTY = 'Aucune personne trouvée.';
class NeonFamilyCardEditor extends NeonAppEditor {}
NeonFamilyCardEditor.S = {schema: baseSchema({domain: 'person'}).filter(x => x.name !== 'entity').concat([{name: 'persons', selector: {entity: {multiple: true, domain: 'person'}}}, {name: 'navigate', selector: {text: {}}}]), labels: {persons: 'Personnes (vide = toutes)', navigate: 'Page ouverte au clic'}, dflt: Object.assign({accent: 'cyan', navigate: 'famille'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-family-card', NeonFamilyCard);
customElements.define('neonart-family-card-editor', NeonFamilyCardEditor);
window.customCards.push({type: 'neonart-family-card', name: 'NeonArt Family Card', description: 'Famille : présence de chacun, lieu, depuis quand'});
const ALH = {disarmed: ['Désarmée', 'mdi:shield-off-outline', P.green], armed_away: ['Armée · absent', 'mdi:shield-lock', P.red], armed_home: ['Armée · présence', 'mdi:shield-home', P.amber], armed_night: ['Armée · partielle', 'mdi:shield-moon', P.purple], armed_vacation: ['Vacances', 'mdi:shield-airplane', P.red], arming: ['Armement…', 'mdi:shield-sync', P.amber], pending: ['Délai…', 'mdi:shield-alert', P.amber], triggered: ['ALARME !', 'mdi:shield-alert', P.red], disarming: ['Désarmement…', 'mdi:shield-sync', P.cyan]};
const OPDC = ['door', 'window', 'garage_door', 'opening'];
const HSD = {alarm_entity: 'alarm_control_panel.somfy_home_alarm_maison', power_entity: 'sensor.zlinky_sinsts', outdoor_entity: 'sensor.ilisle54_temperature'};
class NeonHomeSummaryCard extends NeonHmBase {
  static getStubConfig() { return {name: 'Maison'}; }
  static getConfigElement() { return document.createElement('neonart-home-summary-card-editor'); }
  _discover(h, c) {
    const r = cfgEnts(h, c, HSD), S = h.states, ex = new RegExp(c.exclude || 'volet|dnd|shutter|_light$|lave|hublot|door_status|washer', 'i');
    r.op = Object.keys(S).filter(id => id.startsWith('binary_sensor.') && OPDC.indexOf(S[id].attributes.device_class) >= 0 && !ex.test(id + ' ' + (S[id].attributes.friendly_name || '')));
    r.li = Object.keys(S).filter(id => id.startsWith('light.') && !S[id].attributes.entity_id && !ex.test(id));
    r.cv = Object.keys(S).filter(id => id.startsWith('cover.') && !ex.test(id.replace(/volet/g, '')));
    r.tp = (c.indoor || ['sensor.air_quality_sensor_temperature', 'sensor.bureau_temperature', 'sensor.chambre_parentale_temperature', 'sensor.salle_de_bain_timmerflotte_salle_de_bain_temperature', 'sensor.salle_de_douche_timmerflotte_salle_de_douche_temperature']).filter(id => S[id]);
    r.sc = (c.shortcuts || []).map(x => typeof x === 'string' ? {entity: x} : x).filter(x => x && S[x.entity]);
    r.all = r.all.concat(r.op, r.li, r.cv, r.tp, r.sc.map(x => x.entity)); r.name = 'Maison'; return r;
  }
  _update() {
    const h = this._hass, c = this._c, S = h.states, nv = c.paths || {}, path = (k, d) => nv[k] || d;
    const tiles = [];
    const tile = (k, icon, label, val, sub, color, nav, bar) => tiles.push(`<div class="st3" style="--c:${color}" ${nav ? `data-nav="${esc(nav)}"` : `data-a="${k}"`}><small><ha-icon icon="${icon}"></ha-icon>${esc(label)}</small><b>${val}</b><span>${sub}</span>${bar != null ? `<i class="bar" style="width:${clamp(bar, 0, 100).toFixed(1)}%"></i>` : ''}</div>`);
    const al = this._s('alarm_entity');
    if (al) { const k = ALH[al.state] || [this._f(al), 'mdi:shield', P.grey]; tile('al', k[1], 'Alarme', esc(k[0]), 'depuis ' + ago2(Date.parse(al.last_changed)), k[2], path('alarm', 'securite')); }
    const open = this._r.op.filter(id => S[id].state === 'on');
    tile('op', open.length ? 'mdi:door-open' : 'mdi:door-closed-lock', 'Ouvertures', open.length ? open.length + ' ouverte' + (open.length > 1 ? 's' : '') : 'Tout fermé', open.length ? esc(open.map(id => (S[id].attributes.friendly_name || id).replace(/^Fenêtre\s+/i, '')).join(', ')) : this._r.op.length + ' capteurs', open.length ? P.amber : P.green, path('openings', 'securite'));
    const p = num(this._s('power_entity')), mx = Number(c.power_max) || 9000;
    if (this._r.T.power_entity) tile('pw', 'mdi:flash', 'Puissance', fr(p, 0) + ' VA', fr(p / mx * 100, 0) + ' % de ' + fr(mx / 1000, 0) + ' kVA', p / mx < .5 ? P.green : p / mx < .8 ? P.amber : P.red, path('power', 'energie'), p / mx * 100);
    const lon = this._r.li.filter(id => S[id].state === 'on');
    const ins = this._r.tp.map(id => num(S[id])).filter(v => !isNaN(v)), ti = ins.length ? ins.reduce((a, b) => a + b, 0) / ins.length : NaN, to = num(this._s('outdoor_entity'));
    tile('tp', 'mdi:home-thermometer', 'Températures', fr(ti, 1) + '°', 'dehors ' + fr(to, 1) + '°', isNaN(ti) ? P.grey : ti < 19 ? P.cyan : ti <= 24 ? P.green : P.amber, path('climate', 'climat'));
    const cop = this._r.cv.filter(id => /open|opening/.test(S[id].state));
    let html = `<div class="sg2">${tiles.join('')}</div>`;
    const ch = [];
    this._r.sc.forEach((x, i) => { const s = S[x.entity], on = s.state === 'on'; ch.push(`<button class="ch${on ? ' on' : ''}" data-a="sc:${i}" style="--c:${col(x.color || 'green')}"><ha-icon icon="${esc(x.icon || s.attributes.icon || 'mdi:power')}"></ha-icon>${esc(x.name || s.attributes.friendly_name || x.entity)}</button>`); });
    if (ch.length) html += `<div class="chs">${ch.join('')}</div>`;
    this._st(open.length ? 'À vérifier' : 'Tout va bien', open.length ? P.amber : P.green);
    this._main(html);
  }
  _act(a) {
    const h = this._hass, S = h.states;
    if (a === 'lights_off') { const L = this._r.li.filter(id => S[id].state === 'on'); if (L.length) h.callService('light', 'turn_off', {entity_id: L}); }
    else if (a === 'cv_close' || a === 'cv_open') h.callService('cover', a === 'cv_close' ? 'close_cover' : 'open_cover', {entity_id: this._r.cv});
    else if (a.startsWith('sc:')) { const x = this._r.sc[+a.slice(3)]; if (x) h.callService('homeassistant', 'toggle', {entity_id: x.entity}); }
    else if (a === 'li') { const L = this._r.li.filter(id => S[id].state === 'on'); moreInfo(this, L[0] || this._r.li[0]); }
    else if (a === 'cv') moreInfo(this, this._r.cv[0]);
  }
}
NeonHomeSummaryCard.DEF = {accent: 'cyan'};
NeonHomeSummaryCard.ICON = 'mdi:home-analytics';
NeonHomeSummaryCard.TITLE = 'Maison';
NeonHomeSummaryCard.KEY = 'nhs';
class NeonHomeSummaryCardEditor extends NeonAppEditor {}
NeonHomeSummaryCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {type: 'grid', name: '', schema: [{name: 'alarm_entity', selector: {entity: {domain: 'alarm_control_panel'}}}, {name: 'power_entity', selector: {entity: {domain: 'sensor'}}}]},
  {type: 'grid', name: '', schema: [{name: 'power_max', selector: {number: {min: 1000, max: 36000, step: 1000, mode: 'box', unit_of_measurement: 'VA'}}}, {name: 'outdoor_entity', selector: {entity: {domain: 'sensor'}}}]},
  {name: 'indoor', selector: {entity: {multiple: true, domain: 'sensor'}}},
  {name: 'shortcuts', selector: {entity: {multiple: true}}},
  {name: 'exclude', selector: {text: {}}}
]), labels: {alarm_entity: 'Alarme', power_entity: 'Puissance du compteur', power_max: 'Puissance souscrite', outdoor_entity: 'Température extérieure', indoor: 'Températures intérieures', shortcuts: 'Raccourcis (interrupteurs)', exclude: 'Exclure (expression régulière)'}, dflt: Object.assign({accent: 'cyan', power_max: 9000}, APP_DFLT, HSD), truedef: ['collapsible']};
customElements.define('neonart-home-summary-card', NeonHomeSummaryCard);
customElements.define('neonart-home-summary-card-editor', NeonHomeSummaryCardEditor);
window.customCards.push({type: 'neonart-home-summary-card', name: 'NeonArt Home Summary Card', description: 'État de la maison : alarme, ouvertures, puissance, lumières, températures, volets, raccourcis'});
const NTD = [
  {entity: 'alarm_control_panel.somfy_home_alarm_maison', state: 'triggered', text: 'ALARME DÉCLENCHÉE', sub: 'depuis {ago}', icon: 'mdi:shield-alert', color: 'red', navigate: 'securite', pulse: true},
  {entity: 'input_boolean.courrier_present', state: 'on', text: 'Du courrier dans la boîte', sub: 'déposé à {time}', icon: 'mdi:mailbox-up', color: 'amber', button: 'Relevé', service: 'input_boolean.turn_off', pulse: true},
  {entity: 'sensor.lave_linge_lave_linge_program_name', state_not: ['No program', 'unknown', 'unavailable'], text: 'Lave-linge : {state}', sub: 'reste {value:sensor.lave_linge_lave_linge_remaining_time} min', icon: 'mdi:washing-machine', color: 'cyan', navigate: 'entretien'},
  {entity: 'sensor.cuisine_lave_vaisselle_temps_restant_du_programme_en_cours', state_not: ['unknown', 'unavailable', '0'], text: 'Lave-vaisselle en marche', sub: 'reste {state}', icon: 'mdi:dishwasher', color: 'cyan', navigate: 'entretien'},
  {entity: 'vacuum.l10s_ultra_gen2', state: ['cleaning', 'returning', 'error'], text: 'Aspirateur : {state}', sub: 'depuis {ago}', icon: 'mdi:robot-vacuum', color: 'purple', navigate: 'entretien'},
  {entity: 'binary_sensor.cellier_detecteur_fuite_fuite_d_eau', state: 'on', text: 'Fuite d’eau au cellier', sub: 'depuis {ago}', icon: 'mdi:water-alert', color: 'red', navigate: 'securite', pulse: true},
  {entity: 'sensor.pile_la_plus_faible', below: 20, text: 'Pile faible : {state}', sub: 'voir les piles', icon: 'mdi:battery-alert-variant-outline', color: 'amber', navigate: 'domotique'}
];
class NeonNotificationsCard extends NeonHmBase {
  static getStubConfig() { return {name: 'Notifications'}; }
  static getConfigElement() { return document.createElement('neonart-notifications-card-editor'); }
  _discover(h, c) {
    const L = (c.notices || NTD).filter(x => x && x.entity && h.states[x.entity]);
    const all = L.map(x => x.entity); L.forEach(x => { String(x.sub || '').replace(/\{value:([^}]+)\}/g, (m, id) => { if (h.states[id]) all.push(id); return m; }); });
    return {T: {}, all, L, name: 'Notifications'};
  }
  _match(x, s) {
    if (!s) return false; const st = s.state, A = v => Array.isArray(v) ? v : [v];
    if (x.state !== undefined && A(x.state).map(String).indexOf(st) < 0) return false;
    if (x.state_not !== undefined && A(x.state_not).map(String).indexOf(st) >= 0) return false;
    const v = parseFloat(st);
    if (x.below !== undefined && !(v < x.below)) return false;
    if (x.above !== undefined && !(v > x.above)) return false;
    return true;
  }
  _fmt(t, s) {
    const h = this._hass, lc = Date.parse(s.last_changed);
    return esc(String(t || '')).replace(/\{state\}/g, esc(this._f(s))).replace(/\{ago\}/g, ago2(lc)).replace(/\{time\}/g, hhmm(lc)).replace(/\{value:([^}]+)\}/g, (m, id) => esc(h.states[id] ? this._f(h.states[id]) : '—'));
  }
  _update() {
    const h = this._hass, act = this._r.L.map((x, i) => ({x, i, s: h.states[x.entity]})).filter(r => this._match(r.x, r.s));
    this._st(act.length ? String(act.length) : 'RAS', act.length ? P.amber : P.green);
    if (!act.length) { this._main(`<div class="idle"><ha-icon icon="mdi:check-circle-outline" style="color:${P.green}"></ha-icon>Rien à signaler.</div>`); return; }
    this._main(`<div class="nt">${act.map(r => `<div class="n${r.x.pulse ? ' pulse' : ''}" style="--c:${col(r.x.color || 'cyan')}" ${r.x.navigate ? `data-nav="${esc(r.x.navigate)}"` : `data-e="${esc(r.x.entity)}"`}><span class="ic"><ha-icon icon="${esc(r.x.icon || 'mdi:bell')}"></ha-icon></span><div><b>${this._fmt(r.x.text || '{state}', r.s)}</b>${r.x.sub ? `<small>${this._fmt(r.x.sub, r.s)}</small>` : ''}</div>${r.x.service ? `<button data-a="n:${r.i}">${esc(r.x.button || 'OK')}</button>` : '<span></span>'}</div>`).join('')}</div>`);
  }
  _act(a) {
    const x = this._r.L[+a.slice(2)]; if (!x || !x.service) return;
    const [d, sv] = x.service.split('.'); this._hass.callService(d, sv, Object.assign({entity_id: x.entity}, x.data || {}));
  }
}
NeonNotificationsCard.DEF = {accent: 'amber'};
NeonNotificationsCard.ICON = 'mdi:bell-ring';
NeonNotificationsCard.TITLE = 'Notifications';
NeonNotificationsCard.KEY = 'nnt';
class NeonNotificationsCardEditor extends NeonAppEditor {}
NeonNotificationsCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity'), labels: {}, dflt: Object.assign({accent: 'amber'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-notifications-card', NeonNotificationsCard);
customElements.define('neonart-notifications-card-editor', NeonNotificationsCardEditor);
window.customCards.push({type: 'neonart-notifications-card', name: 'NeonArt Notifications Card', description: 'Notifications : courrier, appareils en marche, alarme, fuite, piles faibles (règles configurables)'});
[NeonHomeHeroCard, NeonFamilyCard, NeonHomeSummaryCard, NeonNotificationsCard].forEach(K => {
  const b = K.prototype._build;
  K.prototype._build = function () { b.call(this); if (!this._lisN) { this._lisN = true; this.shadowRoot.addEventListener('click', e => { const n = e.target.closest && e.target.closest('[data-nav]'); if (n && !(e.target.closest('[data-a]'))) goto(n.dataset.nav); }); } };
});
})(); } catch (e) { console.error('neonart-cards [home]', e); }
})();
