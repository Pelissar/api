import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const home=fs.readFileSync('public/index.html','utf8'),panel=fs.readFileSync('public/painel.html','utf8'),app=fs.readFileSync('public/app.js','utf8'),js=fs.readFileSync('public/home.js','utf8'),management=fs.readFileSync('public/gestao.js','utf8'),privatePage=fs.readFileSync('public/gestao.html','utf8');
test('public and corporate portals never link to private administration',()=>{
 assert.match(home,/id="plan-list"/);assert.match(home,/href="\/painel\.html"/);
 for(const source of [home,panel,app])assert.ok(!/gestao\.html|area=gestao|Gestão EXE AI|ownerViews|platformOwner|list_companies|provision_company/.test(source));
 assert.ok(!home.includes('id="login-form"'));assert.match(panel,/id="login-form"/);assert.match(panel,/noindex,nofollow/);assert.match(privatePage,/noindex,nofollow/);assert.match(privatePage,/src="\/gestao\.js"/);
 for(const f of ['home.css','home.js','demo.css','brand.svg','primeiro-acesso.html','primeiro-acesso.js'])assert.ok(fs.existsSync('public/'+f));
});
test('home reads only public active plans',()=>{
 assert.match(js,/\/rest\/v1\/exe_plans\?/);assert.match(js,/active:'eq.true'/);assert.ok(!js.includes('exe_platform_costs'));assert.ok(!js.includes('innerHTML'));assert.match(js,/wa\.me\/5518920087819/);
});
test('administration has no operation renderer or data requests',()=>{
 assert.match(management,/access\?\.owner!==true/);assert.match(management,/provision_company/);assert.match(management,/E-mail do login da empresa/);assert.ok(!/luiza_threads|luiza_preferences|luiza_messages|exe_customers|exe_proposals|Abrir operação/.test(management));assert.match(app,/seats>=5/);
});
test('product preview uses real compiled application without network access',()=>{
 const demo=fs.readFileSync('public/demo.html','utf8'),script=fs.readFileSync('public/demo-app.js','utf8');
 assert.match(home,/id="product-demo"/);assert.match(home,/sandbox="allow-scripts"/);assert.ok(!home.includes('exe-atendimento-photo.svg'));assert.ok(demo.includes("connect-src 'none'"));assert.ok(!script.includes('supabase.co'));assert.ok(!script.includes('sb_publishable_'));assert.match(script,/async function dashboard\(p\)/);assert.match(script,/async function proposalsPage\(p\)/);assert.ok(!script.includes('provision_company'));
});
