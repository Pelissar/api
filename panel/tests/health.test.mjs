import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
function memory(){
 const data=new Map();
 return {
  async get(k){return data.get(k)?.data||null},
  async getWithMetadata(k){return structuredClone(data.get(k)||null)},
  async getMetadata(k){return data.get(k)},
  async list(){return {blobs:[...data.keys()].filter(k=>k.startsWith('chat/')).map(key=>({key}))}},
  async set(k,v){data.set(k,{data:v})},
  async setJSON(k,v,o={}){
   if((o.onlyIfNew&&data.has(k))||(o.onlyIfMatch&&o.onlyIfMatch!==data.get(k)?.etag))return {modified:false};
   data.set(k,{data:v,metadata:o.metadata,etag:randomUUID()});return {modified:true}
  }
 }
}
import {serve,measure,metaState} from '../server/health.mjs';
const post=data=>new Request('https://exeai.com.br/.netlify/functions/health',{method:'POST',headers:{origin:'https://exeai.com.br','Content-Type':'application/json'},body:JSON.stringify(data)});
const get=new Request('https://exeai.com.br/.netlify/functions/health');
test('Somente a gestão publica, rascunhos ficam privados e edições concorrentes falham',async()=>{
 const store=memory();
 let n=0;
 const read=async()=>await (await serve(get,store,null,async()=>({at:Date.now(),n:++n}))).json();
 const write=data=>serve(post(data),store,async()=>true);
 const draft={op:'save',kind:'incident',state:'warn',title:'Atrasos',service:'meta',body:'Investigando',published:false,version:0};
 assert.equal((await serve(post(draft),store,async()=>false)).status,403);
 assert.equal((await write({...draft,service:'invalid'})).status,400);
 const {items}=await (await write(draft)).json(),id=items[0].id;
 assert.equal((await read()).items.length,2);
 assert.equal((await write(draft)).status,409);
 assert.equal((await write({...draft,id,version:1,published:true})).status,200);
 assert.equal((await read()).items[0].state,'warn');
 await write({...draft,id,version:2,published:true,state:'resolved'});
 assert.equal((await read()).items[0].state,'resolved');
 await write({op:'delete',id,version:3});
 assert.equal((await read()).items.length,2);assert.equal(n,1)
});
test('Meta exige um feed válido e diferencia incidentes de resoluções',()=>{
 const feed=state=>'<rss><item><title><![CDATA[['+state+']: Cloud API]]></title></item></rss>';
 assert.equal(metaState('<rss version="2.0"><channel><title>WhatsApp Business Platform Status</title></channel></rss>'),'clear');
 assert.equal(metaState('<rss><channel></channel></rss>'),'unknown');
 assert.equal(metaState(feed('Investigating')),'warn');
 assert.equal(metaState(feed('Resolved')),'clear');
 assert.equal(metaState('<html>Denied</html>'),'unknown');
 assert.equal(metaState(feed('other')),'unknown')
});
test('Falhas independentes e erros sem detalhes internos',async()=>{
 const out=await measure(async url=>{
  if(url.includes('openai'))throw Error('private');
  if(url.includes('metastatus'))return new Response('denied',{status:403});
  if(url.includes('painel'))return new Response('unavailable',{status:503});
  return url.includes('supabase')?Response.json([]):new Response('EXE AI')
 },{OPENAI_API_KEY:'private'});
 assert.deepEqual({...out,at:0},{data:'ok',ai:'unknown',meta:'unknown',at:0})
});
import {readFileSync} from 'node:fs';
test('A geração da página inicial mantém os atalhos da central',()=>{
 const home=readFileSync('public/index.html','utf8');
 for(const path of ['/status/','/status/#avisos','/status/#novidades'])assert.ok(home.includes('href="'+path+'"'))
});
