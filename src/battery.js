/* NeonArt Battery Card — suivi des piles (niveaux, alertes, historique) — MIT */
(() => {
if (customElements.get('neonart-battery-card')) return;
const P = {cyan:'#22e3ff', magenta:'#ff3ea5', green:'#2bff88', amber:'#ffb547', purple:'#b57cff', red:'#ff5a6a', blue:'#4d8bff', grey:'#7b8ba0'};
const col = c => (c && P[c]) ? P[c] : (c || P.cyan);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const fr = (v, d) => (v === null || v === undefined || isNaN(v)) ? '—' : Number(v).toLocaleString('fr-FR', {minimumFractionDigits: d || 0, maximumFractionDigits: d || 0});
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* tailles de police augmentées de deux crans (+2 px) */
const FS = s => String(s).replace(/font-size:\s*(\d+(?:\.\d+)?)px/g, (m, v) => 'font-size:' + (+v + 2) + 'px');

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
const EDITOR_CSS = `.hx-up{display:flex;align-items:center;gap:10px;margin:0 0 12px}.hx-up button{cursor:pointer;border:1px solid var(--primary-color);background:transparent;color:var(--primary-color);border-radius:8px;padding:8px 12px;font:inherit}.hx-up span{font-size:12px;color:var(--secondary-text-color)}.hx-ed{display:block}.hx-ed ha-form{display:block;margin-bottom:6px}`;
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
const reOf = v => { if (!v) return null; try { return new RegExp(v, 'i'); } catch (e) { return null; } };
const arr = v => v == null || v === '' ? [] : (Array.isArray(v) ? v : String(v).split(',').map(x => x.trim()).filter(Boolean));
const batIcon = p => isNaN(p) ? 'mdi:battery-unknown' : p < 10 ? 'mdi:battery-alert-variant-outline' : p >= 95 ? 'mdi:battery' : 'mdi:battery-' + Math.max(10, Math.floor(p / 10) * 10);
/* capteurs de batterie : liste explicite, ou filtres plateforme / modèle / nom d'appareil */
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
const numOf = s => { if (!s || s.state === 'unavailable' || s.state === 'unknown') return NaN; return parseFloat(s.state); };
const pn = v => { const x = parseFloat(v); return isNaN(x) ? NaN : x; };

const TXT = {text:{}};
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
const TRUEDEF = ['collapsible'];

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
})();
