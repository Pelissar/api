// Compile a network-isolated product preview from the actual portal renderer.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const app=await fs.readFile('public/app.js','utf8');
// Stamp both portals from the same release number before deriving the demo.
const {version}=JSON.parse(await fs.readFile('package.json','utf8'));
assert.match(version,/^\d+\.\d+\.\d+$/);
const series=version.split('.').slice(0,2).join('.');
async function stampPortal(path){
 const original=await fs.readFile(path,'utf8');
 const html=original
  .replace(/(<div class="visual-caption">[^<]*<span>)\d+\.\d+(<\/span>)/,(_,before,after)=>before+series+after)
  .replace(/(<div class="version">EXE AI <span>V)\d+\.\d+\.\d+(<\/span>)/,(_,before,after)=>before+version+after);
 assert.ok(html.includes('<span>V'+version+'</span>')&&html.includes('<span>'+series+'</span>'),'Release markers missing in '+path);
 if(html!==original)await fs.writeFile(path,html);
 return html;
}
const panel=await stampPortal('public/painel.html');
await stampPortal('public/gestao.html');
const fixture=await fs.readFile('scripts/demo-fixture.js','utf8');
function section(start,end){const a=app.indexOf(start),b=app.indexOf(end,a+start.length);assert.ok(a>=0&&b>a,'Demo extraction anchor missing: '+start);return app.slice(a,b)}
const views=['dashboard','chat','history','crm','proposals'];
let nav=section('let sidebarStatusAt=','// Image data is fetched');
// Keep provider diagnostics in the operational dashboard only.
nav=nav.replace(/^ const problem=\{[^\n]+\}\[h\.problem\];$/m," const problem=h.problem?'Não foi possível atualizar o atendimento na demonstração.':null;");
nav=nav.replace("for(const key of items){const b=btn","for(const key of items){if(!demoViews.includes(key))continue;const b=btn");
assert.ok(nav.includes("if(!demoViews.includes(key))continue"),'Navigation guard not inserted');
nav=nav.replace("function go(v,thread=null,forceNav=false){","function go(v,thread=null,forceNav=false){if(!demoViews.includes(v)){note('Disponível no painel completo.');return;}");
assert.ok(nav.includes("if(!demoViews.includes(v))"),'View guard not inserted');
const body=[
 "'use strict';\nconst demoViews="+JSON.stringify(views)+";\n",
 section('const $=','async function request('),
 fixture,'function clearReferenceReads(){}\n',nav,
 section('async function chat(p,history,revision){','async function catalog(p,kind)'),
 "\ncontract={level:3,seats:5};me=demoIdentity;currentCompanyName='Empresa demonstrativa';assistantName='EXE AI';assistantTitle='Atendimento';$('login').remove();$('shell').hidden=false;const start=new URLSearchParams(location.search).get('view');const route=demoViews.includes(start)?start:'dashboard';go(route,route==='chat'?'demo-t1':null,true);\n"
].join('\n');
assert.ok(!/\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\.supabase\.co|sb_publishable_|\.netlify\/functions\//.test(body),'Network client leaked into isolated preview');
assert.ok(!body.includes("token=d.access_token"),'Login code leaked');
new Function(body);
const html=panel.replace('<link rel="stylesheet" href="/company-help.css"><script src="/company-help.js" defer></script>','').replace('<script src="/exe-pix.js" defer></script>','').replace('<title>EXE AI | Acesso empresarial</title>','<title>EXE AI | Demonstração do painel</title>')
.replace('<script src="/app.js" defer></script>','<link rel="stylesheet" href="/demo.css"><meta http-equiv="Content-Security-Policy" content="connect-src \'none\'; form-action \'none\'; object-src \'none\'"><script src="/demo-app.js" defer></script>')
.replace(/<body([^>]*)>/,(_m,attrs)=>{assert.ok(!/\bclass\s*=/.test(attrs),'Unexpected body class');return '<body'+attrs+' class="exe-demo"><div class="demo-ribbon"><strong>Demonstração · interface real da EXE AI</strong><span>Dados fictícios • sem envio de mensagens • somente leitura</span></div>'})
.replace('<main id="login" class="login">','<main id="login" class="login" hidden>')
.replaceAll('href="/"','href="/demo.html"')
.replace('Acesso seguro ao ambiente empresarial da EXE AI.','Demonstração da interface real com dados fictícios e sem conexão com a operação.');
assert.ok(html.includes('/demo-app.js')&&!html.includes('src="/app.js"'));
assert.ok(html.includes('class="exe-demo"')&&html.includes('class="demo-ribbon"')&&html.includes('data-exe-ui="v5"')&&html.includes('/exe-enterprise-v5.css'),'Demo design markers missing');
await fs.writeFile('public/demo-app.js',body);
await fs.writeFile('public/demo.html',html);
console.log('Demo generated from the actual portal renderer; network clients excluded.');
