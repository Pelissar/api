import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
test('theme toggles and persists without accessing session tokens',()=>{
 let domReady,clicked,saved;const meta={};const root={dataset:{}};const label={};const button={setAttribute(){},querySelector:()=>label,addEventListener:(_,f)=>clicked=f};
 const env={document:{documentElement:root,querySelector:()=>meta,querySelectorAll:()=>[button],addEventListener:(_,f)=>domReady=f},localStorage:{getItem:()=> 'light',setItem:(key,value)=>saved=[key,value]}};
 vm.runInNewContext(fs.readFileSync('public/theme.js','utf8'),env);
 assert.equal(root.dataset.theme,'light');domReady();clicked();assert.equal(root.dataset.theme,'dark');assert.equal(saved[0],'luiza-ai-theme');assert.equal(saved[1],'dark');
});
test('all declared theme files are local and present',()=>{
 const html=fs.readFileSync('public/painel.html','utf8');
 for(const path of ['brand.svg','theme.js','nova.css','style.css']){assert.ok(html.includes('/'+path));assert.ok(fs.existsSync('public/'+path))}
});

test('enterprise branding replaces legacy platform branding and exposes responsive controls',()=>{
 const html=fs.readFileSync('public/painel.html','utf8');
 assert.match(html,/<title>EXE AI/);assert.ok(!html.includes('luiza-avatar.webp'));
 for(const id of ['nav-compact','menu-open','menu-close','content','ai-side-status'])assert.match(html,new RegExp('id="'+id+'"'));
 const app=fs.readFileSync('public/app.js','utf8');assert.match(app,/assistant_name:agent\.value\.trim\(\)/);assert.match(app,/assistant_title:title\.value\.trim\(\)/);
});

test('EXE AI uses unique favicon paths and local mobile icon',()=>{
 const html=fs.readFileSync('public/painel.html','utf8');
 for(const file of ['exe-favicon-v3.svg','exe-favicon-v3.png','exe-touch-v3.png','favicon.ico'])assert.ok(fs.existsSync('public/'+file));
 assert.match(html,/rel="icon" type="image\/svg\+xml" sizes="any" href="\/exe-favicon-v3.svg"/);
 assert.ok(!html.includes('rel="icon" href="/brand.svg"'));
});
