import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const home=fs.readFileSync('public/index.html','utf8'),panel=fs.readFileSync('public/painel.html','utf8'),app=fs.readFileSync('public/app.js','utf8'),js=fs.readFileSync('public/home.js','utf8');
test('public home and authenticated corporate portal have separate entrypoints',()=>{
 assert.match(home,/id="plan-list"/);assert.match(home,/href="\/painel\.html"/);assert.match(home,/href="\/painel\.html\?area=gestao"/);
 assert.ok(!home.includes('id="login-form"'));assert.match(panel,/id="login-form"/);assert.match(panel,/noindex,nofollow/);
 for(const f of ['home.css','home.js','exe-atendimento-photo.svg','brand.svg'])assert.ok(fs.existsSync('public/'+f));
});
test('home reads active plans and never exposes private cost configuration',()=>{
 assert.match(js,/\/rest\/v1\/exe_plans\?/);assert.match(js,/active:'eq.true'/);assert.ok(!js.includes('exe_platform_costs'));assert.ok(!js.includes('innerHTML'));assert.match(js,/wa\.me\/5518920087819/);
});
test('platform administration remains separate and team has five active seats',()=>{
 assert.match(app,/ownerViews\.has\(v\)&&!platformOwner/);assert.match(app,/filter:'admin'/);assert.match(app,/seats>=5/);assert.match(app,/exe_company_plans/);
});
