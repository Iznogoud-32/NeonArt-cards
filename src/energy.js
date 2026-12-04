/* NeonArt Energy Cards — compteur Linky, consommation & coût, consommateurs — MIT */
(() => {
if (customElements.get('neonart-linky-card')) return;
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

/* ---------- compteur Linky ---------- */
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
NeonLinkyCard.ICON = 'mdi:meter-electric'; NeonLinkyCard.TITLE = 'Compteur'; NeonLinkyCard.KEY = 'nlk';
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

/* ---------- consommation & coût (HP / HC) ---------- */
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
NeonEnergyCostCard.ICON = 'mdi:cash-multiple'; NeonEnergyCostCard.TITLE = 'Consommation'; NeonEnergyCostCard.KEY = 'nec';
class NeonEnergyCostCardEditor extends NeonAppEditor {}
NeonEnergyCostCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {type:'grid', name:'', schema:[{name:'hp_entity', selector:ES}, {name:'hc_entity', selector:ES}]},
  {type:'grid', name:'', schema:[{name:'price_hp', selector:{number:{min:0, max:2, step:0.0001, mode:'box', unit_of_measurement:'€/kWh'}}}, {name:'price_hc', selector:{number:{min:0, max:2, step:0.0001, mode:'box', unit_of_measurement:'€/kWh'}}}]},
  {name:'days', selector:{number:{min:7, max:30, step:1, mode:'box', unit_of_measurement:'j'}}}
]), labels: {hp_entity:'Index heures pleines (kWh)', hc_entity:'Index heures creuses (kWh)', price_hp:'Prix HP', price_hc:'Prix HC', days:'Jours affichés'}, dflt: Object.assign({accent: 'amber', days: 14, hp_entity: 'sensor.zlinky_easf02', hc_entity: 'sensor.zlinky_easf01'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-energy-cost-card', NeonEnergyCostCard);
customElements.define('neonart-energy-cost-card-editor', NeonEnergyCostCardEditor);
window.customCards.push({type: 'neonart-energy-cost-card', name: 'NeonArt Energy Cost Card', description: 'Consommation et coût : jour, hier, 7 et 30 jours, histogramme HP/HC, répartition'});

/* ---------- consommateurs (prises mesurées) ---------- */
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
NeonPowerRankCard.ICON = 'mdi:podium'; NeonPowerRankCard.TITLE = 'Consommateurs'; NeonPowerRankCard.KEY = 'npr2';
NeonPowerRankCard.EMPTY = 'Ajoute des capteurs de puissance (items) dans la configuration YAML.';
class NeonPowerRankCardEditor extends NeonAppEditor {}
NeonPowerRankCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {name:'total_entity', selector:{entity:{domain:'sensor'}}},
  {type:'grid', name:'', schema:[{name:'top', selector:{number:{min:1, max:30, step:1, mode:'box'}}}, {name:'idle_power', selector:{number:{min:0, max:50, step:1, mode:'box', unit_of_measurement:'W'}}}]}
]), labels: {total_entity:'Puissance totale de la maison (pour le « non mesuré »)', top:'Lignes visibles carte repliée', idle_power:'En dessous : appareil considéré éteint'}, dflt: Object.assign({accent: 'cyan', top: 6, idle_power: 2}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neonart-power-rank-card', NeonPowerRankCard);
customElements.define('neonart-power-rank-card-editor', NeonPowerRankCardEditor);
window.customCards.push({type: 'neonart-power-rank-card', name: 'NeonArt Power Rank Card', description: 'Consommateurs : classement des prises mesurées, kWh du jour, part non mesurée'});
})();
