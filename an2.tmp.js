const fs=require('fs'),acorn=require('acorn');
const name=process.argv[2];
const V=[];
for(const f of fs.readdirSync('src')){const code=fs.readFileSync('src/'+f,'utf8');const ast=acorn.parse(code,{ecmaVersion:'latest'});const body=ast.body.find(s=>s.type==='ExpressionStatement').expression.callee.body.body;
for(const s of body){if(s.type==='VariableDeclaration'&&s.declarations.length==1&&s.declarations[0].id.name===name){V.push([f,code.slice(s.start,s.end)])}}}
const lines=V.map(([f,t])=>new Set(t.split('\n').map(l=>l.trim())));
const all=new Set();lines.forEach(s=>s.forEach(l=>all.add(l)));
const common=[...all].filter(l=>lines.every(s=>s.has(l)));
console.log(name,'variants files',V.length,'total lines',all.size,'common',common.length);
V.forEach(([f,t],i)=>{const own=[...lines[i]].filter(l=>!common.includes(l));console.log(f,t.length,'lines',lines[i].size,'own',own.length, own.slice(0,3).map(x=>x.slice(0,70)).join(' | '))});
