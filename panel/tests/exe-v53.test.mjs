import test from 'node:test';
import assert from 'node:assert/strict';
import {runQueue} from '../server/wa-worker.mjs';
import {parseMeta} from '../server/coexy-webhook.mjs';
const env={COEXY_SEND_ENABLED:'true',COEXY_API_KEY:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock',OPENAI_API_KEY:'mock'};
const channel={status:'active',phone_number_id:'12345',channel_token:'mock'};
const job={id:crypto.randomUUID(),lease:crypto.randomUUID(),source_id:crypto.randomUUID(),thread_id:crypto.randomUUID(),kind:'ai',tenant_id:'company'};
const json=x=>Response.json(x);
async function simulate(body,{taken=false,late=false,enabled=true,level=3}={}){
 const events=[],sent=[],model=[],cap=enabled?1:0;
 const data={
  luiza_preferences:[{auto_whatsapp_enabled:true,ai_enabled:true,wa_pdf_limit:cap,wa_audio_limit:cap,wa_search_limit:cap}],
  luiza_threads:[{sector:'ATENDIMENTO',status:'OPEN',wa_phone_number_id:'12345',ai_paused:false,assigned_to:taken?'admin':null}],
  luiza_messages:[{id:job.source_id,body,author_role:'client',created_at:new Date().toISOString()},{id:'old',body:'PRIVATE HISTORY',author_role:'ai'}],
  luiza_catalog:[],luiza_knowledge:[],exe_proposals:[],luiza_wa_claim:{...job,plan_level:level},luiza_wa_finish:true,exe_v53_settle:true,exe_recall_context:[],exe_quote_context:null
 };
 const pdf=body.startsWith('[Documento]'),type=pdf?'application/pdf':'audio/ogg';
 const fetcher=async(url,opt)=>{
  const name=new URL(url).pathname.split('/').at(-1);
  events.push(name);
  if(Object.hasOwn(data,name))return json(data[name]);
  if(name==='exe_v53_reserve')return json({allowed:true,kind:JSON.parse(opt.body).p_kind,media_id:'99999',phone_number_id:'12345',request_id:job.source_id});
  if(name==='99999')return json({mime_type:type,url:'https://api.coexy.com.br/functions/v1/meta-proxy/lookaside/media'});
  if(name==='media')return new Response(pdf?'%PDF-1.7 fake':'OggS fake',{headers:{'Content-Type':type}});
  if(name==='transcriptions')return json({text:'Preciso de ajuda com cadastro'});
  if(name==='responses'){
   model.push(JSON.parse(opt.body));
   return json({status:'completed',output:[{type:'web_search_call',status:'completed'},{type:'message',role:'assistant',content:[{type:'output_text',text:pdf?'Manual do cadastro':'Referência pública',annotations:[{type:'url_citation',url:'https://example.org/docs',end_index:18}]}]}]});
  }
  if(name==='completions'){
   model.push(JSON.parse(opt.body));
   return json({choices:[{message:{content:JSON.stringify({reply:'Qual parte do cadastro?',sector:null,proposal:null})}}]});
  }
  if(name==='luiza_wa_prepare')return json(late?null:{...job,phone_number_id:'12345',phone:'11999999999',body:JSON.parse(opt.body).p_body});
  if(name==='messages'){sent.push(JSON.parse(opt.body).text.body);return json({messages:[{id:'wamid.mock'}]})}
  throw Error('unexpected '+name);
 };
 const result=await runQueue({env,channels:[channel],fetcher});
 return {events,sent,model,state:result.state};
}
test('new audio and PDF metadata accepted without remote URLs',()=>{
 const messages=['audio','document'].map((type,i)=>({id:'test-message-'+i,from:'5511999999999',type,timestamp:String(Math.floor(Date.now()/1000)),[type]:{id:'99999',mime_type:i?'application/pdf':'audio/ogg',url:'https://untrusted.invalid'}}));
 const {items}=parseMeta({object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value:{metadata:{phone_number_id:'12345'},messages}}]}]});
 assert.deepEqual(items.map(m=>m.exe_media_kind),['audio','pdf']);
 assert.ok(!JSON.stringify(items).includes('untrusted'));
});
for(const [body,kind] of [['[Áudio]','audio'],['[Documento]','pdf']]){
 test(kind+' routes only the new attachment and sends once',async()=>{
  const r=await simulate(body);
  assert.equal(r.state,'accepted');assert.equal(r.sent.length,1);assert.match(r.sent[0],/cadastro/);
  assert.equal(JSON.parse(r.model.at(-1).messages[1].content).current_attachment.kind,kind);
  assert.ok(!JSON.stringify(r.model).includes('PRIVATE HISTORY'));
  assert.equal(r.events.filter(x=>x==='exe_v53_reserve').length,1);
 });
}
test('search sends the public question only and returns sources',async()=>{
 const r=await simulate('/pesquisar manual do Windows');
 assert.equal(r.state,'accepted');assert.match(r.sent[0],/example.org/);
 assert.equal(r.model.length,1);assert.equal(r.model[0].input,'manual do Windows');
 assert.ok(!JSON.stringify(r.model).includes('PRIVATE HISTORY'));
});
test('human takeover before or during processing suppresses the automatic reply',async()=>{
 for(const opts of [{taken:true},{late:true}]){
  const r=await simulate('[Áudio]',opts);assert.equal(r.state,'cancelled');assert.equal(r.sent.length,0);
  if(opts.taken)assert.ok(!r.events.includes('exe_v53_reserve'));
 }
});
test('zero cap and sensitive searches never trigger paid tools',async()=>{
 for(const body of ['[Áudio]','[Documento]','/pesquisar manual do Windows','/pesquisar meu cpf 12345678901']){
  const r=await simulate(body,{enabled:body.includes('cpf')});assert.equal(r.state,'accepted');
  assert.ok(!r.events.includes('exe_v53_reserve'));assert.equal(r.model.length,0);
 }
});
test('ordinary messages use no new RPC or media request',async()=>{
 const r=await simulate('Como cadastrar um produto?');assert.equal(r.state,'accepted');
 assert.ok(!r.events.some(x=>x.includes('v53')||x==='media'||x==='responses'));
});

test('short greetings skip secondary customer, quote and memory reads',async()=>{
 const r=await simulate('Oi');
 assert.equal(r.state,'accepted');assert.equal(r.model.length,0);
 assert.ok(!r.events.some(x=>['exe_recall_context','exe_quote_context','exe_customers'].includes(x)));
});
for (const level of [1,2]) for (const body of ['[Áudio]','[Documento]','/pesquisar manual de instalação']){
 test('Plano '+level+' bloqueia recurso avançado '+body,async()=>{
  const r=await simulate(body,{level});
  assert.equal(r.state,'accepted');
  assert.ok(!r.events.some(x=>['exe_v53_reserve','exe_pix_context','responses','transcriptions'].includes(x)));
  assert.equal(r.events.includes('luiza_catalog'),level===2);
  assert.equal(r.events.includes('exe_proposals'),level===2)
 })
}
