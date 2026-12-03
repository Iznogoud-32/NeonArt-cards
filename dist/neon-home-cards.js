/* Neon Home Cards — accueil : en-tête, famille, état de la maison, notifications — MIT */
(() => {
if (customElements.get('neon-home-hero-card')) return;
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
const goto = p => { if (!p) return; history.pushState(null, '', p); window.dispatchEvent(new CustomEvent('location-changed', {detail: {replace: false}})); };
const isoWeek = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 864e5 + 1) / 7); };
const WXH = {'clear-night': ['Nuit claire', 'mdi:weather-night', P.purple], cloudy: ['Nuageux', 'mdi:weather-cloudy', '#93a9c0'], fog: ['Brouillard', 'mdi:weather-fog', '#a9b8c9'], hail: ['Grêle', 'mdi:weather-hail', P.cyan], lightning: ['Orage', 'mdi:weather-lightning', P.magenta], 'lightning-rainy': ['Orage', 'mdi:weather-lightning-rainy', P.magenta], partlycloudy: ['Éclaircies', 'mdi:weather-partly-cloudy', P.amber], pouring: ['Fortes pluies', 'mdi:weather-pouring', P.blue], rainy: ['Pluie', 'mdi:weather-rainy', P.blue], snowy: ['Neige', 'mdi:weather-snowy', '#cfefff'], 'snowy-rainy': ['Pluie et neige', 'mdi:weather-snowy-rainy', P.cyan], sunny: ['Ensoleillé', 'mdi:weather-sunny', P.amber], windy: ['Venteux', 'mdi:weather-windy', P.cyan], 'windy-variant': ['Venteux', 'mdi:weather-windy-variant', P.cyan], exceptional: ['Exceptionnel', 'mdi:alert-circle-outline', P.red]};

/* ---------- accueil : en-tête ---------- */
class NeonHomeHeroCard extends NeonHmBase {
  static getStubConfig() { return {family: 'famille Arteta'}; }
  static getConfigElement() { return document.createElement('neon-home-hero-card-editor'); }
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
      ${k ? `<div class="wx" style="--c:${k[2]}" data-nav="${esc(c.weather_path || '/hestia-3/climat')}"><ha-icon icon="${k[1]}"></ha-icon><div><b>${fr(t, 1)}°</b><small>${esc(k[0])}</small></div></div>` : ''}</div>
      <span class="wk">SEMAINE ${isoWeek(d)}</span></div>`;
    this._main(html);
  }
}
NeonHomeHeroCard.DEF = {accent: 'cyan'};
NeonHomeHeroCard.ICON = 'mdi:home'; NeonHomeHeroCard.TITLE = ''; NeonHomeHeroCard.KEY = 'nhh';
class NeonHomeHeroCardEditor extends NeonAppEditor {}
NeonHomeHeroCardEditor.S = {schema: [{name: 'family', selector: {text: {}}}, {name: 'accent', selector: ACCENTS}, {type: 'grid', name: '', schema: [{name: 'weather_entity', selector: {entity: {domain: 'weather'}}}, {name: 'temperature_entity', selector: {entity: {domain: 'sensor'}}}]}, {name: 'weather_path', selector: {text: {}}}], labels: {family: 'Nom de la famille', weather_entity: 'Météo', temperature_entity: 'Température extérieure', weather_path: 'Page ouverte au clic sur la météo'}, dflt: {accent: 'cyan', family: 'famille Arteta', weather_entity: 'weather.meteo_france_prevision_isle_jourdain_l_isle_jourdain', temperature_entity: 'sensor.ilisle54_temperature', weather_path: '/hestia-3/climat'}, truedef: []};
customElements.define('neon-home-hero-card', NeonHomeHeroCard);
customElements.define('neon-home-hero-card-editor', NeonHomeHeroCardEditor);
window.customCards.push({type: 'neon-home-hero-card', name: 'Neon Home Hero Card', description: 'Accueil : salutation, horloge, date, semaine, météo extérieure'});

/* ---------- famille ---------- */
class NeonFamilyCard extends NeonHmBase {
  static getStubConfig() { return {name: 'Famille', persons: []}; }
  static getConfigElement() { return document.createElement('neon-family-card-editor'); }
  _discover(h, c) {
    let L = (c.persons && c.persons.length ? c.persons : Object.keys(h.states).filter(k => k.startsWith('person.')).sort()).map(x => typeof x === 'string' ? {entity: x} : x).filter(x => x && h.states[x.entity]);
    if (!L.length) return null; return {T: {}, all: L.map(x => x.entity), L, name: 'Famille'};
  }
  _update() {
    const h = this._hass, c = this._c;
    const R = this._r.L.map(x => { const s = h.states[x.entity], st = s.state, home = st === 'home'; return {x, s, home, loc: home ? 'Maison' : st === 'not_home' ? 'Absent' : st === 'unknown' || st === 'unavailable' ? '—' : this._f(s), t: Date.parse(s.last_changed)}; });
    const n = R.filter(r => r.home).length;
    this._st(n === R.length ? 'Tout le monde' : n ? n + ' à la maison' : 'Personne', n === R.length ? P.green : n ? P.cyan : P.grey);
    this._main(`<div class="fam">${R.map(r => { const col2 = r.home ? P.green : r.loc === 'Absent' ? P.grey : P.amber, pic = r.s.attributes.entity_picture; return `<div class="pp${r.home ? '' : ' away'}" style="--c:${col2}" data-nav="${esc(c.navigate || '/hestia-3/famille')}"><div class="av"${pic ? ` style="background-image:url('${esc(pic)}')"` : ''}>${pic ? '' : '<ha-icon icon="mdi:account"></ha-icon>'}<i></i></div><b>${esc(r.x.name || (r.s.attributes.friendly_name || '').split(' ')[0])}</b><small>${esc(r.loc)}</small><em>${isNaN(r.t) ? '' : 'depuis ' + ago2(r.t)}</em></div>`; }).join('')}</div>`);
  }
}
NeonFamilyCard.DEF = {accent: 'cyan'};
NeonFamilyCard.ICON = 'mdi:account-group'; NeonFamilyCard.TITLE = 'Famille'; NeonFamilyCard.KEY = 'nfm';
NeonFamilyCard.EMPTY = 'Aucune personne trouvée.';
class NeonFamilyCardEditor extends NeonAppEditor {}
NeonFamilyCardEditor.S = {schema: baseSchema({domain: 'person'}).filter(x => x.name !== 'entity').concat([{name: 'persons', selector: {entity: {multiple: true, domain: 'person'}}}, {name: 'navigate', selector: {text: {}}}]), labels: {persons: 'Personnes (vide = toutes)', navigate: 'Page ouverte au clic'}, dflt: Object.assign({accent: 'cyan', navigate: '/hestia-3/famille'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neon-family-card', NeonFamilyCard);
customElements.define('neon-family-card-editor', NeonFamilyCardEditor);
window.customCards.push({type: 'neon-family-card', name: 'Neon Family Card', description: 'Famille : présence de chacun, lieu, depuis quand'});

/* ---------- état de la maison ---------- */
const ALH = {disarmed: ['Désarmée', 'mdi:shield-off-outline', P.green], armed_away: ['Armée · absent', 'mdi:shield-lock', P.red], armed_home: ['Armée · présence', 'mdi:shield-home', P.amber], armed_night: ['Armée · partielle', 'mdi:shield-moon', P.purple], armed_vacation: ['Vacances', 'mdi:shield-airplane', P.red], arming: ['Armement…', 'mdi:shield-sync', P.amber], pending: ['Délai…', 'mdi:shield-alert', P.amber], triggered: ['ALARME !', 'mdi:shield-alert', P.red], disarming: ['Désarmement…', 'mdi:shield-sync', P.cyan]};
const OPDC = ['door', 'window', 'garage_door', 'opening'];
const HSD = {alarm_entity: 'alarm_control_panel.somfy_home_alarm_maison', power_entity: 'sensor.zlinky_sinsts', outdoor_entity: 'sensor.ilisle54_temperature'};
class NeonHomeSummaryCard extends NeonHmBase {
  static getStubConfig() { return {name: 'Maison'}; }
  static getConfigElement() { return document.createElement('neon-home-summary-card-editor'); }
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
    if (al) { const k = ALH[al.state] || [this._f(al), 'mdi:shield', P.grey]; tile('al', k[1], 'Alarme', esc(k[0]), 'depuis ' + ago2(Date.parse(al.last_changed)), k[2], path('alarm', '/hestia-3/securite')); }
    const open = this._r.op.filter(id => S[id].state === 'on');
    tile('op', open.length ? 'mdi:door-open' : 'mdi:door-closed-lock', 'Ouvertures', open.length ? open.length + ' ouverte' + (open.length > 1 ? 's' : '') : 'Tout fermé', open.length ? esc(open.map(id => (S[id].attributes.friendly_name || id).replace(/^Fenêtre\s+/i, '')).join(', ')) : this._r.op.length + ' capteurs', open.length ? P.amber : P.green, path('openings', '/hestia-3/securite'));
    const p = num(this._s('power_entity')), mx = Number(c.power_max) || 9000;
    if (this._r.T.power_entity) tile('pw', 'mdi:flash', 'Puissance', fr(p, 0) + ' VA', fr(p / mx * 100, 0) + ' % de ' + fr(mx / 1000, 0) + ' kVA', p / mx < .5 ? P.green : p / mx < .8 ? P.amber : P.red, path('power', '/hestia-3/energie'), p / mx * 100);
    const lon = this._r.li.filter(id => S[id].state === 'on');
    tile('li', lon.length ? 'mdi:lightbulb-on' : 'mdi:lightbulb-outline', 'Lumières', lon.length ? lon.length + ' allumée' + (lon.length > 1 ? 's' : '') : 'Éteintes', lon.length ? esc(lon.map(id => S[id].attributes.friendly_name || id).join(', ')) : 'toucher pour la liste', lon.length ? P.amber : P.grey, '', null);
    const ins = this._r.tp.map(id => num(S[id])).filter(v => !isNaN(v)), ti = ins.length ? ins.reduce((a, b) => a + b, 0) / ins.length : NaN, to = num(this._s('outdoor_entity'));
    tile('tp', 'mdi:home-thermometer', 'Températures', fr(ti, 1) + '°', 'dehors ' + fr(to, 1) + '°', isNaN(ti) ? P.grey : ti < 19 ? P.cyan : ti <= 24 ? P.green : P.amber, path('climate', '/hestia-3/climat'));
    const cop = this._r.cv.filter(id => /open|opening/.test(S[id].state));
    if (this._r.cv.length) tile('cv', cop.length ? 'mdi:window-shutter-open' : 'mdi:window-shutter', 'Volets', cop.length + ' / ' + this._r.cv.length + ' ouverts', 'toucher pour piloter', P.purple, '', null);
    let html = `<div class="sg2">${tiles.join('')}</div>`;
    const ch = [];
    if (lon.length) ch.push(`<button class="ch" data-a="lights_off" data-q="Éteindre les ${lon.length} lumière(s) allumée(s) ?" style="--c:${P.amber}"><ha-icon icon="mdi:lightbulb-off-outline"></ha-icon>Tout éteindre</button>`);
    if (this._r.cv.length) ch.push(`<button class="ch" data-a="cv_close" data-q="Fermer tous les volets ?" style="--c:${P.purple}"><ha-icon icon="mdi:window-shutter"></ha-icon>Fermer les volets</button>`, `<button class="ch" data-a="cv_open" data-q="Ouvrir tous les volets ?" style="--c:${P.purple}"><ha-icon icon="mdi:window-shutter-open"></ha-icon>Ouvrir les volets</button>`);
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
NeonHomeSummaryCard.ICON = 'mdi:home-analytics'; NeonHomeSummaryCard.TITLE = 'Maison'; NeonHomeSummaryCard.KEY = 'nhs';
class NeonHomeSummaryCardEditor extends NeonAppEditor {}
NeonHomeSummaryCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity').concat([
  {type: 'grid', name: '', schema: [{name: 'alarm_entity', selector: {entity: {domain: 'alarm_control_panel'}}}, {name: 'power_entity', selector: {entity: {domain: 'sensor'}}}]},
  {type: 'grid', name: '', schema: [{name: 'power_max', selector: {number: {min: 1000, max: 36000, step: 1000, mode: 'box', unit_of_measurement: 'VA'}}}, {name: 'outdoor_entity', selector: {entity: {domain: 'sensor'}}}]},
  {name: 'indoor', selector: {entity: {multiple: true, domain: 'sensor'}}},
  {name: 'shortcuts', selector: {entity: {multiple: true}}},
  {name: 'exclude', selector: {text: {}}}
]), labels: {alarm_entity: 'Alarme', power_entity: 'Puissance du compteur', power_max: 'Puissance souscrite', outdoor_entity: 'Température extérieure', indoor: 'Températures intérieures', shortcuts: 'Raccourcis (interrupteurs)', exclude: 'Exclure (expression régulière)'}, dflt: Object.assign({accent: 'cyan', power_max: 9000}, APP_DFLT, HSD), truedef: ['collapsible']};
customElements.define('neon-home-summary-card', NeonHomeSummaryCard);
customElements.define('neon-home-summary-card-editor', NeonHomeSummaryCardEditor);
window.customCards.push({type: 'neon-home-summary-card', name: 'Neon Home Summary Card', description: 'État de la maison : alarme, ouvertures, puissance, lumières, températures, volets, raccourcis'});

/* ---------- notifications ---------- */
const NTD = [
  {entity: 'alarm_control_panel.somfy_home_alarm_maison', state: 'triggered', text: 'ALARME DÉCLENCHÉE', sub: 'depuis {ago}', icon: 'mdi:shield-alert', color: 'red', navigate: '/hestia-3/securite', pulse: true},
  {entity: 'input_boolean.courrier_present', state: 'on', text: 'Du courrier dans la boîte', sub: 'déposé à {time}', icon: 'mdi:mailbox-up', color: 'amber', button: 'Relevé', service: 'input_boolean.turn_off', pulse: true},
  {entity: 'sensor.lave_linge_lave_linge_program_name', state_not: ['No program', 'unknown', 'unavailable'], text: 'Lave-linge : {state}', sub: 'reste {value:sensor.lave_linge_lave_linge_remaining_time} min', icon: 'mdi:washing-machine', color: 'cyan', navigate: '/hestia-3/entretien'},
  {entity: 'sensor.cuisine_lave_vaisselle_temps_restant_du_programme_en_cours', state_not: ['unknown', 'unavailable', '0'], text: 'Lave-vaisselle en marche', sub: 'reste {state}', icon: 'mdi:dishwasher', color: 'cyan', navigate: '/hestia-3/entretien'},
  {entity: 'vacuum.l10s_ultra_gen2', state: ['cleaning', 'returning', 'error'], text: 'Aspirateur : {state}', sub: 'depuis {ago}', icon: 'mdi:robot-vacuum', color: 'purple', navigate: '/hestia-3/entretien'},
  {entity: 'binary_sensor.cellier_detecteur_fuite_fuite_d_eau', state: 'on', text: 'Fuite d’eau au cellier', sub: 'depuis {ago}', icon: 'mdi:water-alert', color: 'red', navigate: '/hestia-3/securite', pulse: true},
  {entity: 'sensor.pile_la_plus_faible', below: 20, text: 'Pile faible : {state}', sub: 'voir les piles', icon: 'mdi:battery-alert-variant-outline', color: 'amber', navigate: '/hestia-3/domotique'}
];
class NeonNotificationsCard extends NeonHmBase {
  static getStubConfig() { return {name: 'Notifications'}; }
  static getConfigElement() { return document.createElement('neon-notifications-card-editor'); }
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
NeonNotificationsCard.ICON = 'mdi:bell-ring'; NeonNotificationsCard.TITLE = 'Notifications'; NeonNotificationsCard.KEY = 'nnt';
class NeonNotificationsCardEditor extends NeonAppEditor {}
NeonNotificationsCardEditor.S = {schema: baseSchema({domain: 'sensor'}).filter(x => x.name !== 'entity'), labels: {}, dflt: Object.assign({accent: 'amber'}, APP_DFLT), truedef: ['collapsible']};
customElements.define('neon-notifications-card', NeonNotificationsCard);
customElements.define('neon-notifications-card-editor', NeonNotificationsCardEditor);
window.customCards.push({type: 'neon-notifications-card', name: 'Neon Notifications Card', description: 'Notifications : courrier, appareils en marche, alarme, fuite, piles faibles (règles configurables)'});

/* navigation commune (data-nav) */
[NeonHomeHeroCard, NeonFamilyCard, NeonHomeSummaryCard, NeonNotificationsCard].forEach(K => {
  const b = K.prototype._build;
  K.prototype._build = function () { b.call(this); if (!this._lisN) { this._lisN = true; this.shadowRoot.addEventListener('click', e => { const n = e.target.closest && e.target.closest('[data-nav]'); if (n && !(e.target.closest('[data-a]'))) goto(n.dataset.nav); }); } };
});
})();
