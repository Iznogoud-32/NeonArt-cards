/* NeonArt Climate Cards — météo, qualité de l'air, pollens, air intérieur, pièces, climatisation — MIT */
(() => {
if (customElements.get('neonart-weather-card')) return;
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
/* ---------- piscine : outils communs ---------- */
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
/* entités depuis la configuration (clé → valeur par défaut) */
const cfgEnts = (h, c, map) => {
  const T = {}, all = [];
  Object.keys(map).forEach(k => { const id = c[k] === undefined ? map[k] : c[k]; if (id) { T[k] = id; all.push(id); } });
  return {T, all};
};
const midnight = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
/* durée (h) pendant laquelle une entité était « on » depuis t0 */
const onHours = async (hass, id, t0) => {
  const r = await hass.callWS({type: 'history/history_during_period', start_time: t0.toISOString(), end_time: new Date().toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true, significant_changes_only: false});
  const L = (r && r[id]) || []; let on = 0, last = null, lt = t0.getTime();
  L.forEach(x => { const t = x.lu != null ? x.lu * 1000 : (x.lc != null ? x.lc * 1000 : Date.parse(x.last_updated || x.last_changed)), s = x.s !== undefined ? x.s : x.state; const tt = Math.max(t, t0.getTime()); if (last === 'on') on += tt - lt; last = s; lt = tt; });
  if (last === 'on') on += Date.now() - lt;
  return on / 3600e3;
};
/* variation d'un compteur (statistiques) sur la période calendaire en cours */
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

/* ---------- météo ---------- */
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
NeonWeatherCard.ICON = 'mdi:weather-partly-cloudy'; NeonWeatherCard.TITLE = 'Météo'; NeonWeatherCard.KEY = 'nwx';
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

/* ---------- qualité de l'air extérieur & pollens (Atmo France) ---------- */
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
NeonAirQualityCard.GLOBAL = 'qualite_globale'; NeonAirQualityCard.ITEMS = AQ_ITEMS; NeonAirQualityCard.LEVEL = k => k; NeonAirQualityCard.LABELS = AQ_L; NeonAirQualityCard.SORT = false;
NeonAirQualityCard.DEF = {accent: 'green'};
NeonAirQualityCard.ICON = 'mdi:weather-dust'; NeonAirQualityCard.TITLE = 'Air extérieur'; NeonAirQualityCard.KEY = 'naq';
NeonAirQualityCard.EMPTY = 'Aucun capteur Atmo France trouvé pour cette zone (ex. l_isle_jourdain).';
class NeonPollenCard extends NeonAtmoBase {
  static getStubConfig() { return {name: 'Pollens', zone: 'l_isle_jourdain'}; }
  static getConfigElement() { return document.createElement('neonart-pollen-card-editor'); }
}
NeonPollenCard.GLOBAL = 'qualite_globale_pollen'; NeonPollenCard.ITEMS = PO_ITEMS; NeonPollenCard.LEVEL = k => 'niveau_' + k; NeonPollenCard.LABELS = PO_L; NeonPollenCard.SORT = true;
NeonPollenCard.DEF = {accent: 'amber'};
NeonPollenCard.ICON = 'mdi:flower-pollen'; NeonPollenCard.TITLE = 'Pollens'; NeonPollenCard.KEY = 'npo';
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

/* ---------- air intérieur ---------- */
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
NeonIndoorAirCard.ICON = 'mdi:air-filter'; NeonIndoorAirCard.TITLE = 'Air intérieur'; NeonIndoorAirCard.KEY = 'nia';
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

/* ---------- températures par pièce ---------- */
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
NeonRoomsClimateCard.ICON = 'mdi:home-thermometer-outline'; NeonRoomsClimateCard.TITLE = 'Pièces'; NeonRoomsClimateCard.KEY = 'nrc';
NeonRoomsClimateCard.EMPTY = 'Ajoute des pièces (rooms : name, temperature, humidity) dans la configuration YAML.';
class NeonRoomsClimateCardEditor extends NeonAppEditor {}
NeonRoomsClimateCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {name: 'outdoor_entity', selector: SE},
  {type: 'grid', name: '', schema: [{name: 'comfort_min', selector: {number: {min: 10, max: 30, step: 0.5, mode: 'box', unit_of_measurement: '°C'}}}, {name: 'comfort_max', selector: {number: {min: 10, max: 35, step: 0.5, mode: 'box', unit_of_measurement: '°C'}}}]}
]), labels: {outdoor_entity: 'Température extérieure', comfort_min: 'Confort : minimum', comfort_max: 'Confort : maximum'}, dflt: Object.assign({accent: 'amber', comfort_min: 19, comfort_max: 24}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-rooms-climate-card', NeonRoomsClimateCard);
customElements.define('neonart-rooms-climate-card-editor', NeonRoomsClimateCardEditor);
window.customCards.push({type: 'neonart-rooms-climate-card', name: 'NeonArt Rooms Climate Card', description: 'Températures et humidité par pièce : moyenne, écart avec l’extérieur, courbe et extrêmes sur 24 h'});

/* ---------- climatisation ---------- */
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
NeonAcCard.ICON = 'mdi:air-conditioner'; NeonAcCard.TITLE = 'Climatisation'; NeonAcCard.KEY = 'nac';
NeonAcCard.EMPTY = 'Climatiseur introuvable : l’entité n’existe pas ou son intégration est désactivée.';
class NeonAcCardEditor extends NeonAppEditor {}
NeonAcCardEditor.S = {schema: baseSchema({domain: 'climate'}).concat([{name: 'step', selector: {number: {min: 0.1, max: 2, step: 0.1, mode: 'box', unit_of_measurement: '°C'}}}]), labels: {entity: 'Climatiseur', step: 'Pas de réglage (si non fourni)'}, dflt: Object.assign({accent: 'blue'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-ac-card', NeonAcCard);
customElements.define('neonart-ac-card-editor', NeonAcCardEditor);
window.customCards.push({type: 'neonart-ac-card', name: 'NeonArt AC Card', description: 'Climatisation : consigne, modes, ventilation, volets'});
})();
