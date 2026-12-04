/* Assemblage des modules src/*.js en un seul fichier (utilisable dans Node et dans un navigateur). */
function bundle(acorn, walk, sources, opts) {
  opts = opts || {};
  const files = opts.order || Object.keys(sources);
  /* ---------- analyse ---------- */
  const mods = files.map(name => {
    const code = sources[name];
    const ast = acorn.parse(code, {ecmaVersion: 'latest', sourceType: 'script'});
    const top = ast.body.filter(s => s.type !== 'EmptyStatement');
    const iife = top.find(s => s.type === 'ExpressionStatement' && s.expression.type === 'CallExpression' && /FunctionExpression$/.test(s.expression.callee.type));
    if (!iife || top.length !== 1) throw new Error(name + ' : le fichier doit contenir un seul module (() => { … })();');
    const body = iife.expression.callee.body.body;
    const head = (code.slice(0, iife.start).match(/\/\*[\s\S]*?\*\//) || [''])[0];
    const stmts = body.map(s => ({node: s, text: code.slice(s.start, s.end)}));
    const declNames = s => {
      const n = s.node;
      if (n.type === 'VariableDeclaration') return n.declarations.flatMap(d => d.id.type === 'Identifier' ? [d.id.name] : []);
      if ((n.type === 'ClassDeclaration' || n.type === 'FunctionDeclaration') && n.id) return [n.id.name];
      return [];
    };
    const tops = new Set(); stmts.forEach(s => declNames(s).forEach(x => tops.add(x)));
    /* unités : une déclaration + les affectations statiques qui la suivent (X.prop = …) */
    const units = [];
    stmts.forEach(s => {
      const names = declNames(s), n = s.node;
      const owner = n.type === 'ExpressionStatement' && n.expression.type === 'AssignmentExpression' && n.expression.left.type === 'MemberExpression'
        && n.expression.left.object.type === 'Identifier' && tops.has(n.expression.left.object.name) ? n.expression.left.object.name : null;
      if (owner) { const u = [...units].reverse().find(u => u.names.includes(owner)); if (u) { u.parts.push(s); return; } }
      units.push({names, parts: [s], decl: names.length > 0 && (n.type === 'VariableDeclaration' ? n.declarations.length === 1 : true)});
    });
    units.forEach((u, i) => {
      u.idx = i; u.text = u.parts.map(p => p.text).join('\n');
      const refs = new Set();
      u.parts.forEach(p => walk.fullAncestor(p.node, (node, st, anc) => {
        if (node.type !== 'Identifier' || !tops.has(node.name)) return;
        const par = anc[anc.length - 2];
        if (par && par.type === 'MemberExpression' && par.property === node && !par.computed) return;
        if (par && (par.type === 'Property' || par.type === 'MethodDefinition' || par.type === 'PropertyDefinition') && par.key === node && !par.computed && !(par.type === 'Property' && par.shorthand)) return;
        refs.add(node.name);
      }));
      u.names.forEach(x => refs.delete(x));
      u.deps = [...refs];
    });
    return {name, head, units};
  });

  /* ---------- mise en commun ---------- */
  const key = u => u.names.join(',');
  const variants = new Map(); /* nom -> Map(texte -> [modules]) */
  mods.forEach(m => m.units.filter(u => u.decl).forEach(u => {
    const k = key(u); if (!variants.has(k)) variants.set(k, new Map());
    const v = variants.get(k); if (!v.has(u.text)) v.set(u.text, []); v.get(u.text).push(m.name);
  }));
  const core = new Map(); /* nom -> {text, users:Set} */
  variants.forEach((v, k) => {
    let best = null; v.forEach((users, text) => { if (users.length >= 2 && (!best || users.length > best.users.size)) best = {text, users: new Set(users)}; });
    if (best) core.set(k, best);
  });
  const unitOf = (m, k) => m.units.find(u => u.decl && key(u) === k);
  let changed = true;
  while (changed) {
    changed = false;
    core.forEach((c, k) => {
      c.users.forEach(mn => {
        const m = mods.find(x => x.name === mn), u = unitOf(m, k);
        const ok = u.deps.every(d => { const dk = m.units.find(x => x.decl && x.names.includes(d)); if (!dk) return false; const cc = core.get(key(dk)); return !!cc && cc.users.has(mn); });
        if (!ok) { c.users.delete(mn); changed = true; }
      });
      if (c.users.size < 2) { core.delete(k); changed = true; }
    });
  }
  /* ordre du socle : dépendances d'abord, sinon ordre d'apparition */
  const pos = new Map(); mods.forEach((m, mi) => m.units.forEach(u => { const k = key(u); if (core.has(k) && core.get(k).users.has(m.name) && !pos.has(k)) pos.set(k, mi * 1e4 + u.idx); }));
  const deps = new Map(); core.forEach((c, k) => { const mn = [...c.users][0], m = mods.find(x => x.name === mn), u = unitOf(m, k); deps.set(k, u.deps.map(d => key(m.units.find(x => x.decl && x.names.includes(d)))).filter(d => core.has(d) && d !== k)); });
  const done = new Set(), out = [], visiting = new Set();
  const visit = k => { if (done.has(k) || visiting.has(k)) return; visiting.add(k); deps.get(k).slice().sort((a, b) => pos.get(a) - pos.get(b)).forEach(visit); visiting.delete(k); done.add(k); out.push(k); };
  [...core.keys()].sort((a, b) => pos.get(a) - pos.get(b)).forEach(visit);

  /* ---------- assemblage ---------- */
  let js = `/* Hestia Neon Cards ${opts.version || ''} — cartes Lovelace néon pour Home Assistant — MIT\n * Fichier généré par build.js à partir de src/ : ne pas modifier directement. */\n(() => {\n`;
  js += '/* ===== socle commun ===== */\n' + out.map(k => core.get(k).text).join('\n') + '\n';
  const stats = [];
  mods.forEach(m => {
    const keep = m.units.filter(u => !(u.decl && core.has(key(u)) && core.get(key(u)).users.has(m.name)));
    const body = keep.flatMap(u => u.parts).sort((x, y) => x.node.start - y.node.start).map(p => p.text).join('\n');
    stats.push([m.name, m.units.length, m.units.length - keep.length]);
    js += `\n/* ===== ${m.name}${m.head ? ' — ' + m.head.replace(/^\/\*\s*|\s*\*\/$/g, '').replace(/\s*—\s*MIT$/, '') : ''} ===== */\ntry { (() => {\n${body}\n})(); } catch (e) { console.error('hestia-neon-cards [${m.name}]', e); }\n`;
  });
  js += '})();\n';

  if (opts.test) {
    const names = new Set((js.match(/customElements\.define\(\s*['"`]([a-z0-9-]+)['"`]/g) || []).map(s => s.match(/['"`]([a-z0-9-]+)['"`]/)[1]));
    (js.match(/\[\s*'(neon-[a-z0-9-]+)'\s*,\s*N[A-Z]/g) || []).forEach(s => names.add(s.match(/'(neon-[a-z0-9-]+)'/)[1]));
    js = js.replace(/(['"`])((?:neon|hestia)-[a-z0-9-]+)\1/g, (m, q, n) => names.has(n) || names.has(n.replace(/-editor$/, '')) ? q + n.replace(/^(neon|hestia)-/, '$1x-') + q : m);
  }
  return {js, core: out.length, stats};
}
if (typeof module !== 'undefined') module.exports = bundle;
