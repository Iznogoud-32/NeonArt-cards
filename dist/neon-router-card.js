/* Neon Router Card — monitoring routeur / Freebox (WAN, LAN, débits, températures) — MIT */
(() => {
if (customElements.get('neon-router-card')) return;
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
.st2{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:14px;font-size:11px;font-weight:700;color:var(--c);background:color-mix(in srgb,var(--c) 14%,rgba(8,12,22,.58));border:1px solid color-mix(in srgb,var(--c) 45%,transparent);white-space:nowrap;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.st2[data-k]{cursor:pointer}
.body{padding:12px 12px 14px;display:flex;flex-direction:column;gap:12px}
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


const CSS2 = `
.col.sic .body{display:flex}.col.sic .body>:not(.prod):not(.ph){display:none}
.col .body{display:none}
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


/* ---------- unités ---------- */
const UNIT_BPS = {'B/s':1, 'kB/s':1e3, 'KB/s':1e3, 'MB/s':1e6, 'GB/s':1e9, 'bit/s':1 / 8, 'kbit/s':125, 'Mbit/s':125e3, 'Gbit/s':125e6};
const toBps = (v, unit) => { const f = UNIT_BPS[unit]; return v * (f === undefined ? 1e3 : f); };
const UN = {mbit:['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s'], mbyte:['o/s', 'Ko/s', 'Mo/s', 'Go/s']};
const fmtRate = (Bps, mode) => {
  const m = mode === 'mbyte' ? 'mbyte' : 'mbit', names = UN[m];
  if (!(Bps > 0)) return {v:'0', u:names[1]};
  const base = m === 'mbyte' ? Bps : Bps * 8; let i = 0; while (i < 3 && base >= Math.pow(1000, i + 1)) i++;
  const v = base / Math.pow(1000, i);
  return {v:fr(v, v < 10 ? 2 : v < 100 ? 1 : 0), u:names[i]};
};
const numOf = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; return parseFloat(s.state); };
const rateOf = s => { const v = numOf(s); return isNaN(v) ? NaN : toBps(v, (s.attributes || {}).unit_of_measurement || 'kB/s'); };
const fmtUptime = v => {
  if (!v) return '';
  const t = /^\d{4}-\d\d-\d\dT/.test(String(v)) ? Date.parse(v) : NaN; if (isNaN(t)) return String(v);
  const sec = (Date.now() - t) / 1000; if (!isFinite(sec) || sec < 0) return '';
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60);
  return d ? d + ' j ' + h + ' h' : h ? h + ' h ' + m + ' min' : m + ' min';
};
const tcol = t => t >= 80 ? P.red : t >= 70 ? P.amber : t >= 55 ? P.cyan : P.green;
const pn = v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; };

/* ---------- découverte du routeur (intégration Freebox + UPnP) ---------- */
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

class NeonRouterCard extends HTMLElement {
  constructor() { super(); this.attachShadow({mode: 'open'}); this._pk = {}; }
  static getStubConfig(hass) { const r = hass && discoverRouter(hass, {}); return {name: 'Routeur', entity: r ? r.tracker : ''}; }
  static getConfigElement() { return document.createElement('neon-router-card-editor'); }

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
      console.error('neon-router-card:', err);
      this.shadowRoot.innerHTML = '<ha-card style="padding:16px;color:#ff5a6a">neon-router-card : ' + esc(err && err.message || err) + '</ha-card>';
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
    R.innerHTML = `<style>${CSS}${CSS2}${ROUTER_CSS}</style><ha-card style="--acc:${col(c.accent)};--hh:${Number(c.hero_height) || 130}px">
      <div class="hero${c.collapsible ? ' clk' : ''}" data-hero><div class="bg np"></div><div class="shade"></div>
        <div class="top"><div class="ib"><ha-icon icon="${esc(c.icon || 'mdi:router-wireless')}"></ha-icon></div>
          <div class="tx"><div class="ttl">${esc(c.name || (this._r && this._r.name) || 'Routeur')}</div><div class="sub">${esc(c.subtitle || '')}</div></div><span data-st></span>${c.collapsible ? '<ha-icon class="chev" icon="mdi:chevron-down"></ha-icon>' : ''}</div>
        <div class="env" data-env></div></div>
      <div class="body">${c.product_image ? `<div class="prod${c.photo_bg === 'dark' ? ' dk' : ''}" style="--ph:${Number(c.product_height) || 140}px"><img data-prod alt=""></div>` : ''}
        <div data-main></div></div></ha-card>`;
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
    const set = (el, html) => { if (el && el.innerHTML !== html) el.innerHTML = html; };
    if (!r) { set(R.querySelector('[data-main]'), '<div class="empty">Routeur introuvable : choisis une entité du routeur dans l’éditeur (intégration Freebox).</div>'); set(R.querySelector('[data-env]'), ''); return; }
    const tr = S[r.tracker], at = (tr && tr.attributes) || {}, wan = S[r.wan], online = wan ? wan.state === 'on' : (tr ? tr.state === 'home' : true);
    const rx = rateOf(S[r.rate_down]), tx = rateOf(S[r.rate_up]), fd = fmtRate(rx, mode), fu = fmtRate(tx, mode);
    const upt = fmtUptime(at.uptime), ip = (S[r.ip] && S[r.ip].state !== 'unknown' && S[r.ip].state !== 'unavailable') ? S[r.ip].state : (at.IPv4 || '');
    const conn = String(at.connection_type || '').toUpperCase();
    const home = r.clients.filter(i => S[i] && S[i].state === 'home').length;
    const tl = r.temps.map(i => ({id: i, v: numOf(S[i])})).filter(x => !isNaN(x.v)), tmax = tl.length ? Math.max.apply(null, tl.map(x => x.v)) : NaN;
    /* badges */
    const st = `<span class="st2" data-k="wan" style="--c:${online ? P.green : P.red}">${online ? 'En ligne' : 'Hors ligne'}</span>`;
    const pills = `${conn ? `<span class="pill" style="--c:${P.cyan}"><ha-icon icon="mdi:web"></ha-icon><b>${esc(conn)}</b></span>` : ''}
      <span class="pill" data-k="down" style="--c:${P.cyan}"><ha-icon icon="mdi:arrow-down"></ha-icon><b>${fd.v}</b><small>${fd.u}</small></span>
      <span class="pill" data-k="up" style="--c:${P.magenta}"><ha-icon icon="mdi:arrow-up"></ha-icon><b>${fu.v}</b><small>${fu.u}</small></span>
      ${c.show_lan !== false && r.clients.length ? `<span class="pill" data-k="lan" style="--c:${P.purple}"><ha-icon icon="mdi:lan"></ha-icon><b>${home}</b><small>/ ${r.clients.length} appareils</small></span>` : ''}
      ${!isNaN(tmax) ? `<span class="pill" data-k="temp" style="--c:${tcol(tmax)}"><ha-icon icon="mdi:thermometer"></ha-icon><small>Temp</small><b>${fr(tmax, 0)} °C</b></span>` : ''}
      ${upt ? `<span class="pill" data-k="upt" style="--c:${P.blue}"><ha-icon icon="mdi:timer-outline"></ha-icon><small>Uptime</small><b>${esc(upt)}</b></span>` : ''}`;
    set(R.querySelector('[data-env]'), pills);
    set(R.querySelector('[data-st]'), st);
    /* WAN */
    const rb = S[r.reboot], wf = S[r.wifi], wfOn = wf && wf.state === 'on';
    const acts = (r.reboot ? this._ab('reboot', false, !rb || rb.state === 'unavailable') : '') + (r.wifi ? this._ab('wifi', wfOn, !wf || wf.state === 'unavailable', 'Wi-Fi ' + (wfOn ? '(activé)' : '(désactivé)'), wfOn ? 'mdi:wifi' : 'mdi:wifi-off') : '');
    const dn = fd.v + ' ' + fd.u, upx = fu.v + ' ' + fu.u;
    let html = `<div class="sect">Internet</div><div class="nodep">
      <div class="nbar"><div class="gt"><i class="led ${online ? 'on' : ''}" style="--lc:${online ? P.green : P.red}"></i><div class="nm"><span>${esc(r.name)}</span></div>${conn ? `<i class="bdg" style="--c:${P.cyan}">${esc(conn)}</i>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>
      <div class="g3">${this._m('Descendant', `${isNaN(rx) ? '—' : fd.v} <small style="font-size:10px">${isNaN(rx) ? '' : fd.u}</small>`, rx / this._peak('d', rx, c.max_down) * 100, P.cyan, '', 'rate|0')}${this._m('Montant', `${isNaN(tx) ? '—' : fu.v} <small style="font-size:10px">${isNaN(tx) ? '' : fu.u}</small>`, tx / this._peak('u', tx, c.max_up) * 100, P.magenta, '', 'rate|1')}</div>
      <div class="kv">${ip ? `<span><ha-icon icon="mdi:ip-network" style="color:${P.cyan}"></ha-icon><span class="ip">${esc(ip)}</span></span>` : ''}
        ${at.IPv6 ? `<span><ha-icon icon="mdi:numeric-6-box-outline" style="color:${P.blue}"></ha-icon><span class="ip" style="font-size:10.5px">${esc(at.IPv6)}</span></span>` : ''}
        ${at.firmware_version ? `<span><ha-icon icon="mdi:chip" style="color:${P.purple}"></ha-icon>FW <b>${esc(at.firmware_version)}</b></span>` : ''}
        ${r.raid && S[r.raid] && S[r.raid].state === 'on' ? `<span><ha-icon icon="mdi:alert" style="color:${P.red}"></ha-icon><b style="color:${P.red}">RAID dégradé</b></span>` : ''}</div></div>`;
    /* LAN */
    if (c.show_lan !== false && r.clients.length) {
      html += `<div class="sect list">Réseau local</div><div class="nodep" data-lan style="cursor:pointer" title="Voir les appareils"><div class="nbar"><div class="gt"><i class="led on" style="--lc:${P.purple}"></i><div class="nm"><span>${home} appareil${home > 1 ? 's' : ''} connecté${home > 1 ? 's' : ''}</span></div></div><ha-icon icon="mdi:chevron-right" style="color:#7b8ba0"></ha-icon></div>${this._m('Appareils', `${home} / ${r.clients.length}`, home / r.clients.length * 100, P.purple, '')}</div>`;
    }
    /* températures / ventilation / disques */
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

  /* ---------- historique ---------- */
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
    root.innerHTML = `<style>${HIST_CSS}${ROUTER_CSS}</style><div class="ov"><div class="dlg" style="--acc:${col(this._c.accent)}"><div class="dh"><div class="dt">Appareils · ${rows.filter(x => x.on).length} / ${rows.length}</div><button class="x" aria-label="Fermer">✕</button></div>
      ${rows.map(x => `<div class="lr${x.on ? ' on' : ''}" data-e="${esc(x.id)}"><i class="led ${x.on ? 'on' : ''}" style="--lc:${P.green}"></i><span>${esc(x.n)}</span><em>${x.on ? 'EN LIGNE' : 'HORS LIGNE'}</em></div>`).join('')}</div></div>`;
    root.querySelector('style').textContent += '.led{display:inline-block;width:8px;height:8px;border-radius:50%;background:#2a3446;flex:0 0 auto}.led.on{background:var(--lc);box-shadow:0 0 7px var(--lc)}';
    const onKey = e => { if (e.key === 'Escape') close(); }, close = () => { document.removeEventListener('keydown', onKey); host.remove(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('.x').addEventListener('click', close);
    root.querySelector('.ov').addEventListener('click', e => { if (e.target.classList.contains('ov')) close(); });
    root.querySelectorAll('.lr').forEach(el => el.addEventListener('click', () => { close(); moreInfo(this, el.dataset.e); }));
    document.body.appendChild(host);
  }

  /* ---------- actions ---------- */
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
    root.innerHTML = `<style>${CNF_CSS}</style><div class="ov"><div class="dlg" style="--c:${color}"><div class="dt">${title}</div><div class="dm">${msg}</div><div class="bt"><button data-n>Annuler</button><button class="ok" data-y>Confirmer</button></div></div></div>`;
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
class NeonRouterCardEditor extends HTMLElement {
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
customElements.define('neon-router-card', NeonRouterCard);
customElements.define('neon-router-card-editor', NeonRouterCardEditor);
window.customCards = window.customCards || [];
window.customCards.push({type: 'neon-router-card', name: 'Neon Router Card', description: 'Routeur / Freebox : WAN, débits, appareils, températures, ventilation, redémarrage, photo'});
})();
