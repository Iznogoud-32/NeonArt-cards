/* NeonArt Security Cards — alarme, ouvertures, caméras, risques, journal — MIT */
(() => {
if (customElements.get('neonart-alarm-card')) return;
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

/* ---------- alarme ---------- */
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
NeonAlarmCard.ICON = 'mdi:shield-home'; NeonAlarmCard.TITLE = 'Alarme'; NeonAlarmCard.KEY = 'nal';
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

/* ---------- ouvertures ---------- */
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
NeonOpeningsCard.ICON = 'mdi:door-open'; NeonOpeningsCard.TITLE = 'Ouvertures'; NeonOpeningsCard.KEY = 'nop';
NeonOpeningsCard.EMPTY = 'Aucun capteur de porte ou de fenêtre trouvé.';
class NeonOpeningsCardEditor extends NeonAppEditor {}
NeonOpeningsCardEditor.S = {schema: baseSchema({domain: 'binary_sensor'}).filter(x => x.name !== 'entity').concat([
  {name: 'entities', selector: {entity: {multiple: true, domain: 'binary_sensor'}}},
  {type: 'grid', name: '', schema: [{name: 'strip', selector: {text: {}}}, {name: 'exclude', selector: {text: {}}}]}
]), labels: {entities: 'Capteurs (vide = détection automatique)', strip: 'Préfixe à retirer des noms', exclude: 'Exclure (expression régulière)'}, dflt: Object.assign({accent: 'cyan'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-openings-card', NeonOpeningsCard);
customElements.define('neonart-openings-card-editor', NeonOpeningsCardEditor);
window.customCards.push({type: 'neonart-openings-card', name: 'NeonArt Openings Card', description: 'Portes et fenêtres : ouvertes en premier, depuis quand, synthèse portes/fenêtres'});

/* ---------- caméra ---------- */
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
NeonCameraCard.ICON = 'mdi:cctv'; NeonCameraCard.TITLE = 'Caméra'; NeonCameraCard.KEY = 'ncam';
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

/* ---------- risques (incendie, CO, fuite) ---------- */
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
NeonHazardCard.ICON = 'mdi:smoke-detector-variant'; NeonHazardCard.TITLE = 'Risques'; NeonHazardCard.KEY = 'nhz';
NeonHazardCard.EMPTY = 'Ajoute des détecteurs (items) : fumée, CO, fuite d’eau…';
class NeonHazardCardEditor extends NeonAppEditor {}
NeonHazardCardEditor.S = {schema: baseSchema({domain: 'binary_sensor'}).filter(x => x.name !== 'entity').concat([
  {type: 'grid', name: '', schema: [{name: 'battery_entity', selector: SE2('sensor')}, {name: 'replace_entity', selector: SE2('sensor')}]},
  {name: 'removed_entity', selector: SE2('binary_sensor')}
]), labels: {battery_entity: 'Pile du détecteur', replace_entity: 'Date de remplacement', removed_entity: 'Retiré du support'}, dflt: Object.assign({accent: 'amber'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-hazard-card', NeonHazardCard);
customElements.define('neonart-hazard-card-editor', NeonHazardCardEditor);
window.customCards.push({type: 'neonart-hazard-card', name: 'NeonArt Hazard Card', description: 'Risques domestiques : fumée, CO, chaleur, fuite d’eau, pile et remplacement du détecteur'});

/* ---------- journal ---------- */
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
NeonSecurityLogCard.ICON = 'mdi:timeline-clock-outline'; NeonSecurityLogCard.TITLE = 'Journal'; NeonSecurityLogCard.KEY = 'nlog';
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
})();
