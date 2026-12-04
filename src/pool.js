/* NeonArt Pool Cards — filtration, analyse de l'eau, consommation, robinet — MIT */
(() => {
if (customElements.get('neonart-pool-filtration-card')) return;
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
const APP_DFLT = {photo_bg:'dark', product_height:120, default_state:'expanded', show_image_collapsed:false};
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
/* ---------- filtration ---------- */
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
NeonPoolFiltrationCard.ICON = 'mdi:pump'; NeonPoolFiltrationCard.TITLE = 'Filtration'; NeonPoolFiltrationCard.KEY = 'npf';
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
/* ---------- analyse de l'eau ---------- */
/* [clé, libellé, icône, unité, échelle min, max, zone idéale, zone tolérée, décimales] */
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
NeonPoolWaterCard.ICON = 'mdi:test-tube'; NeonPoolWaterCard.TITLE = 'Analyse de l’eau'; NeonPoolWaterCard.KEY = 'npw';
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
/* ---------- consommation électrique ---------- */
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
NeonEnergyCard.ICON = 'mdi:lightning-bolt'; NeonEnergyCard.TITLE = 'Consommation'; NeonEnergyCard.KEY = 'nen';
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
/* ---------- robinet d'irrigation (vanne Zigbee : Sonoff SWV, etc.) ---------- */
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
NeonValveCard.ICON = 'mdi:water-pump'; NeonValveCard.TITLE = 'Robinet'; NeonValveCard.KEY = 'nvl';
NeonValveCard.EMPTY = 'Vanne introuvable : choisis l’interrupteur ou la vanne dans l’éditeur.';
class NeonValveCardEditor extends NeonAppEditor {}
NeonValveCardEditor.S = {schema: baseSchema({domain: ['switch', 'valve']}), labels: {entity: 'Vanne / interrupteur du robinet'}, dflt: Object.assign({accent: 'green'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-valve-card', NeonValveCard);
customElements.define('neonart-valve-card-editor', NeonValveCardEditor);
window.customCards.push({type: 'neonart-valve-card', name: 'NeonArt Valve Card', description: 'Robinet d’irrigation : ouverture avec durée ou volume, suivi, pile, anomalies'});
})();
