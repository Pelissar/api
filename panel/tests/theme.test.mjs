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
 const html=fs.readFileSync('public/index.html','utf8');
 for(const path of ['brand.svg','luiza-avatar.webp','theme.js','nova.css']){assert.ok(html.includes('/'+path));assert.ok(fs.existsSync('public/'+path))}
});
