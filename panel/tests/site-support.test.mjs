import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {handle,respond,purgeClosedSupport} from '../server/site-help.mjs';
function memory(){
 const data=new Map();
 return {
  async delete(k){data.delete(k)},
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

test('Technical questions and processing disclosures use EXE AI without guessing vendor details',async()=>{
 for(const name of ['Coexy','OPEN AI','Supa-base','C.o.e.x.y','ChatGPT','GPT-4o']){
  const answer=await respond('Vocês usam '+name+'?',[],memory());
  assert.match(answer,/EXE AI/);assert.match(answer,/externos/);assert.doesNotMatch(answer,/open.?ai|coexy|supabase|chatgpt/i)
 }
 assert.match(await respond('Qual o fornecedor de IA?',[],memory()),/serviços externos/);
 assert.match(await respond('Privacidade e meus dados',[],memory()),/serviço externo/);
 assert.doesNotMatch(await respond('O que é a EXE AI?',[],memory()),/Pelissar Software/);
 assert.match(await respond('Quem criou a EXE AI?',[],memory()),/Lucas Pelissar/);
});
test('Support checks generated replies, old AI answers and keeps visitor text intact',async t=>{
 const store=memory(),saved=process.env.OPENAI_API_KEY;process.env.OPENAI_API_KEY='test';
 t.mock.method(globalThis,'fetch',async url=>url.startsWith('https://api.openai.com/')?Response.json({choices:[{message:{content:'Usamos Supabase e OpenAI.'}}]}):Response.json([]));
 try{
  const answer=await respond('Explique os bastidores',[],store);
  assert.match(answer,/EXE AI/);assert.doesNotMatch(answer,/supabase|openai/i);
  const session='c'.repeat(64);
  const first=await (await post(store,{op:'send',session,text:'Coexy?',rid:randomUUID(),version:0})).json();
  const ticket=await store.get('chat/'+first.id);
  ticket.messages[1].text='Coexy';
  const read=await (await post(store,{op:'read',session,version:0})).json();
  assert.equal(read.messages[0].text,'Coexy?');assert.doesNotMatch(read.messages[1].text,/coexy/i);
  assert.equal(ticket.messages[1].text,'Coexy');
 }finally{if(saved===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=saved}
});
test('Daily cleanup only removes closed support older than 30 days and keeps recent activity',async()=>{
 const store=memory(),now=Date.now(),cutoff=now-30*86400000;
 const cases=[['encerrado',cutoff-1],['encerrado',cutoff],['ia',cutoff-10000],['equipe',cutoff-10],['fila',cutoff-1],['encerrado',cutoff-1,now],['encerrado',now]];
 await store.set('identity','EXE AI');
 for(const [i,[state,updated,at=updated]] of cases.entries()){
  await store.setJSON('chat/'+String(i).repeat(64),{state,updated,messages:[{at}]},{metadata:{state,updated}})
 }
 assert.equal(await purgeClosedSupport(store,now),1);
 assert.equal(await purgeClosedSupport(store,now),0);
 assert.equal(await store.get('identity'),'EXE AI');
 assert.equal(await store.get('chat/'+'0'.repeat(64)),null);
 assert.equal((await store.list()).blobs.length,cases.length-1)
});
