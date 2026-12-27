import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {handle,respond} from '../server/site-help.mjs';
function memory(){
 const data=new Map();
 return {
  async get(k){return data.get(k)?.data||null},
  async getWithMetadata(k){return structuredClone(data.get(k)||null)},
  async getMetadata(k){return data.get(k)},
  async list(){return {blobs:[...data.keys()].filter(k=>k.startsWith('chat/')).map(key=>({key}))}},
  async set(k,v){data.set(k,{data:v})},
  async setJSON(k,v,o){
   if((o.onlyIfNew&&data.has(k))||(o.onlyIfMatch&&o.onlyIfMatch!==data.get(k)?.etag))return {modified:false};
   data.set(k,{data:v,metadata:o.metadata,etag:randomUUID()});return {modified:true}
  }
 }
}
const post=(store,data,isOwner=false)=>handle(new Request('https://exeai.com.br/.netlify/functions/site-support',{method:'POST',headers:{Origin:'https://exeai.com.br','Content-Type':'application/json'},body:JSON.stringify(data)}),store,async()=>isOwner);
test('Website help, staff takeover, reply, resume and isolation',async()=>{
 const store=memory(),session='a'.repeat(64);
 const first={op:'send',session,text:'Quem criou a EXE AI?',rid:randomUUID(),version:0};
 const a=await (await post(store,first)).json();
 assert.match(a.messages[1].text,/Pelissar Software/);
 assert.notEqual(a.id,session);
 assert.equal((await (await post(store,first)).json()).version,1);
 assert.equal((await post(store,{op:'read',session:a.id})).status,404);
 assert.equal((await post(store,{op:'list'})).status,403);
 assert.equal((await post(store,{op:'claim',id:a.id,version:1})).status,403);
 const wait=await (await post(store,{op:'human',session,rid:randomUUID(),version:1,text:'Chamar equipe'})).json();
 assert.equal(wait.state,'fila');
 const admin=async(op,version,text)=>post(store,{op,id:a.id,version,text},true);
 assert.equal((await (await admin('list')).json()).tickets[0].state,'fila');
 assert.equal((await admin('claim',1)).status,409);
 assert.equal((await (await admin('claim',2)).json()).state,'equipe');
 const step=await (await post(store,{op:'send',session,rid:randomUUID(),version:3,text:'Olá'})).json();
 assert.equal(step.messages.at(-1).role,'cliente');
 await admin('reply',4,'Olá, sou da equipe.');
 const read=await (await post(store,{op:'read',session,version:4})).json();
 assert.equal(read.messages.at(-1).text,'Olá, sou da equipe.');
 assert.equal((await (await admin('resume',5)).json()).state,'ia');
 assert.equal((await (await admin('close',6)).json()).state,'encerrado');
 assert.equal((await post(store,{...first,rid:randomUUID(),version:7})).status,409);
});
test('Custom plan has no invented price; public facts use current catalog',async t=>{
 const store=memory();
 assert.match(await respond('Plano personalizado',[],store),/sob consulta/);
 t.mock.method(globalThis,'fetch',async()=>Response.json([{name:'Essencial',monthly_price:399,monthly_replies:1000}]));
 assert.match(await respond('Planos e preços',[],store),/399,00/);
});
test('AI answers only from the commercial support context',async t=>{
 const store=memory(),saved=process.env.OPENAI_API_KEY;process.env.OPENAI_API_KEY='test';
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  if(!url.startsWith('https://api.openai.com/'))return Response.json([]);
  const body=JSON.parse(opts.body);
  assert.equal(body.store,false);
  assert.match(body.messages[0].content,/Pelissar Software/);
  return Response.json({choices:[{message:{content:'Para clínicas, organize a recepção.'}}]})
 });
 try{assert.match(await respond('Como usar a plataforma para clínicas?',[],store),/organize a recepção/)}
 finally{if(saved===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=saved}
});
