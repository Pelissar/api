import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('public/demo-app.js','utf8');
class Element {
 value='';get lastElementChild(){return this.children.at(-1)} children=[]; dataset={}; style={}; textContent='';
 classList={add(){},remove(){},toggle(){},contains(){return false}};
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 setAttribute(){} removeAttribute(){} remove(){} addEventListener(){} focus(){} contains(){return false}
 querySelector(){return new Element()} querySelectorAll(){return []}
 getClientRects(){return []}
 scrollIntoView(){}
 get text(){return [this.textContent,...this.children.map(x=>x?.text??x)].join(' ')}
}
for(const name of ['dashboard','chat','crm','proposals','history']){
 test('Offline demo renders '+name,async()=>{
  const ids=new Map();
  const document={createElement:()=>new Element(),createElementNS:()=>new Element(),getElementById(id){if(!ids.has(id))ids.set(id,new Element());return ids.get(id)},querySelectorAll:()=>[],addEventListener(){},body:new Element(),documentElement:new Element()};
  const context={document,location:{search:'?view='+name},URLSearchParams,matchMedia:()=>({matches:false}),setInterval(){},clearInterval(){},setTimeout(){},clearTimeout(){},console};
  context.window=context;
  vm.runInNewContext(source,context);
  await new Promise(resolve=>setImmediate(resolve));
  const text=ids.get('content').text.trim();
  assert.doesNotMatch(text,/Não foi possível carregar|Carregando informações|is not defined/);
  assert.ok(text.length>50,text);
  assert.doesNotMatch(text,/openai|coexy|supabase|chatgpt|netlify/i);
 });
}

test('Generated demonstration uses EXE AI branding',()=>{
 const html=readFileSync('public/demo.html','utf8');
 assert.match(html,/EXE AI/);
 assert.doesNotMatch(html,/openai|coexy|supabase|chatgpt/i);
});
