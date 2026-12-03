/* Neon Printer Card — imprimante IPP (état, niveaux d'encre, informations) — MIT */
(() => {
if (customElements.get('neon-printer-card')) return;
const P = {cyan:'#22e3ff', magenta:'#ff3ea5', green:'#2bff88', amber:'#ffb547', purple:'#b57cff', red:'#ff5a6a', blue:'#4d8bff', grey:'#7b8ba0'};
const col = c => (c && P[c]) ? P[c] : (c || P.cyan);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fr = (v, d) => (v === null || v === undefined || isNaN(v)) ? '—' : Number(v).toLocaleString('fr-FR', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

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
  root.innerHTML = `<style>${HIST_CSS}</style><div class="ov"><div class="dlg" style="--acc:${accent}">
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
const numOf = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; return parseFloat(s.state); };
const pn = v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; };
const fint = v => isNaN(v) ? '—' : Number(v).toLocaleString('fr-FR', {maximumFractionDigits: 0});
const INKC = [[/black|noir|^k$/i, '#dfe6ee'], [/cyan/i, '#22e3ff'], [/magenta/i, '#ff3ea5'], [/yellow|jaune/i, '#ffe14d']];
const TRI = 'linear-gradient(90deg,#00bcd4,#e91e63,#ffeb3b)';
const STATES = {idle: ['Prête', 'green'], printing: ['Impression', 'cyan'], stopped: ['Arrêtée', 'amber']};
/* IPP : capteur principal (état) + capteurs d'encre (en %) + disponibilité */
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
  static getConfigElement() { return document.createElement('neon-printer-card-editor'); }
  setConfig(config) {
    if (!config) throw new Error('Configuration manquante');
    this._c = Object.assign({accent: 'cyan', collapsible: true, show_info: true, low_threshold: 15}, config);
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
      console.error('neon-printer-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neon-printer-card : ' + esc(err && err.message || err) + '</ha-card>';
      this._built = false;
    }
  }
  disconnectedCallback() { clearInterval(this._imgT); }
  getCardSize() { return 4; }
  getGridOptions() { return {columns: 12, rows: 'auto'}; }
  _ids() { const r = this._r; return r ? [r.main, r.up].concat(r.inks).filter(Boolean) : []; }
  _build() {
    const c = this._c, R = this.shadowRoot;
    R.innerHTML = `<style>${CSS}${CSS2}${SLZB_CSS}${PRN_CSS}</style><ha-card style="--acc:${col(c.accent)}">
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
    const set = (el, html) => { if (el && el.innerHTML !== html) el.innerHTML = html; };
    if (!r) { set(R.querySelector('[data-main]'), '<div class="empty">Imprimante introuvable : choisis une entité de l’intégration IPP dans l’éditeur.</div>'); set(R.querySelector('[data-st]'), ''); return; }
    const ms = S[r.main], gone = !ms || ms.state === 'unavailable' || ms.state === 'unknown', stt = gone ? '' : String(ms.state).toLowerCase();
    const low = Math.max(0, Number(c.low_threshold) || 15), inks = this._inks(), anyLow = inks.some(k => !isNaN(k.p) && k.p < low);
    const sv = STATES[stt] || [stt ? stt.charAt(0).toUpperCase() + stt.slice(1) : 'Hors ligne', stt ? 'grey' : 'grey'];
    let stTxt = gone ? 'Hors ligne' : sv[0], stCol = gone ? P.grey : P[sv[1]];
    if (!gone && anyLow && stt === 'idle') { stTxt = 'Encre faible'; stCol = P.red; }
    set(R.querySelector('[data-st]'), `<span class="st2" data-e="${esc(r.main)}" style="--c:${stCol};cursor:pointer">${esc(stTxt)}</span>`);
    /* badges */
    let env = this._pill('mdi:printer', 'État', esc(gone ? 'Hors ligne' : sv[0]), gone ? P.grey : P[sv[1]], `data-e="${esc(r.main)}"`);
    if (anyLow) env += this._pill('mdi:water-alert', '', 'Encre faible', P.red, '');
    const us = r.up && S[r.up];
    if (us && us.state !== 'unavailable' && us.state !== 'unknown') {
      const t = Date.parse(us.state), d = isNaN(t) ? NaN : (Date.now() - t) / 864e5;
      if (!isNaN(d) && d >= 0) env += this._pill('mdi:timer-outline', 'Allumée', d >= 1 ? fr(d, 0) + ' j' : fr(d * 24, 0) + ' h', P.blue, `data-e="${esc(r.up)}"`);
    }
    let html = `<div class="env">${env}</div>`;
    /* encres */
    if (inks.length) {
      html += `<div class="sect">Encres</div><div class="nodep"><div class="inks">` + inks.map((k, i) => {
        const p = isNaN(k.p) ? NaN : clamp(k.p, 0, 100), lo = !isNaN(p) && p < low;
        return `<div class="mt${lo ? ' lo' : ''}${isNaN(p) ? ' un' : ''}" data-h="ink:${i}" style="--c:${k.color}"><div class="h"><span><i class="sw" style="--sw:${k.color}"></i>${esc(k.label)}</span><b>${isNaN(p) ? '—' : fr(p, 0) + ' %'}</b></div><s><i style="width:${isNaN(p) ? 0 : p}%;${k.tri ? 'background:' + TRI + ';' : ''}"></i></s></div>`;
      }).join('') + `</div></div>`;
    }
    /* infos */
    if (c.show_info !== false) {
      const a = (ms && ms.attributes) || {}, kv = [];
      if (r.model) kv.push(['mdi:printer-3d-nozzle-outline', r.model]);
      const uri = [].concat(a.printer_uri_supported || a.uri_supported || []).map(String).join(' '), ip = (uri.match(/\/\/([^/:\s]+)/) || [])[1];
      if (ip) kv.push(['mdi:ip-network', ip]);
      if (a.location) kv.push(['mdi:map-marker-outline', a.location]);
      if (r.sw) kv.push(['mdi:chip', 'FW ' + r.sw]);
      if (a.serial) kv.push(['mdi:barcode', 'S/N ' + a.serial]);
      if (kv.length) html += `<div class="more"><div class="kv">${kv.map(x => `<span><ha-icon icon="${x[0]}" style="color:${P.purple}"></ha-icon><b>${esc(x[1])}</b></span>`).join('')}</div></div>`;
    }
    set(R.querySelector('[data-main]'), html);
  }
  _hist(k) {
    const inks = this._inks(), tabs = inks.map((x, i) => ({key: 'ink:' + i, label: x.label, color: x.color, fmt: v => fr(v, 0) + ' %', spec: {entities: [x.id], agg: 'avg', conv: pn}}));
    if (tabs.length) histDialog(this, this._c.name || this._r.name, tabs, Math.max(0, tabs.findIndex(t => t.key === k)));
  }
}
const TXT = {text:{}};
const SEL = arr => ({select:{mode:'dropdown', options:arr.map(a => ({value:a[0], label:a[1]}))}});
const MAIN_KEYS = ['name','icon','subtitle','accent','entity','product_image','product_height','photo_bg','show_image_collapsed','collapsible','default_state','low_threshold','show_info'];
const LABELS = {
  name:'Titre', icon:'Icône', subtitle:'Sous-titre', accent:'Couleur d’accent', entity:'Une entité de l’imprimante (intégration IPP, auto si vide)', product_image:'Image / photo (chemin /local/…, URL ou média)', product_height:'Hauteur de l’image', photo_bg:'Fond de l’image', show_image_collapsed:'Image visible quand la carte est repliée',
  collapsible:'Carte repliable (clic sur l’en-tête)', default_state:'État initial', low_threshold:'Seuil d’encre faible (%)', show_info:'Afficher les informations (modèle, IP, emplacement…)'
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
  {type:'grid', name:'', schema:[{name:'low_threshold', selector:{number:{min:1, max:50, step:1, mode:'box', unit_of_measurement:'%'}}}, {name:'show_info', selector:{boolean:{}}}]}
];
const DFLT = {show_image_collapsed:false, accent:'cyan', photo_bg:'dark', product_height:120, default_state:'expanded', low_threshold:15};
const TRUEDEF = ['collapsible','show_info'];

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
customElements.define('neon-printer-card', NeonPrinterCard);
customElements.define('neon-printer-card-editor', NeonPrinterCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neon-printer-card', name: 'Neon Printer Card', description: 'Imprimante (IPP) : état, niveaux d\'encre, informations'});
})();
