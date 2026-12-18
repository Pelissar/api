import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runQueue} from '../server/wa-worker.mjs';
const env={COEXY_SEND_ENABLED:'true',COEXY_API_KEY:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock'};
const channel={status:'active',phone_number_id:'12345',channel_token:'test'};
const id=crypto.randomUUID(),lease=crypto.randomUUID();
const body='Conversa encerrada automaticamente após 2 horas sem resposta. Se precisar de mais alguma coisa, é só mandar um oi por aqui.';
async function simulate(cancel){
 const sent=[],calls=[];
 const fetcher=async(url,opt)=>{
  const path=new URL(url).pathname.split('/').at(-1);
  calls.push(path);
  const payload=JSON.parse(opt.body);
  switch(path){
   case 'luiza_wa_claim': return Response.json({id,lease,kind:'closure',body});
   case 'luiza_wa_prepare': return Response.json(cancel?null:{id,kind:'closure',phone:'5511999999999',phone_number_id:'12345',body:payload.p_body,omit_signature:true});
   case 'messages': sent.push(payload);return Response.json({messages:[{id:'wamid.test'}]});
   case 'luiza_wa_finish': return Response.json(payload.p_provider_id==='wamid.test'&&payload.p_lease===lease);
   default: throw Error('Unexpected '+path);
  }
 };
 const r=await runQueue({env,channels:[channel],fetcher});
 return {...r,sent,calls};
}
test('WhatsApp closure is sent verbatim once with no assistant signature or model request',async()=>{
 const r=await simulate(false);
 assert.equal(r.state,'accepted');
 assert.deepEqual(r.calls,['luiza_wa_claim','luiza_wa_prepare','messages','luiza_wa_finish']);
 assert.equal(r.sent[0].text.body,body);
 assert.equal(r.sent[0].idempotency_key,'luiza-'+id);
});
test('reopened or expired conversation cancels the pending notice before provider contact',async()=>{
 const r=await simulate(true);
 assert.equal(r.state,'cancelled');assert.equal(r.sent.length,0);
 assert.deepEqual(r.calls,['luiza_wa_claim','luiza_wa_prepare']);
});
test('active inbox excludes ended chats before pagination and keeps both owner actions',()=>{
 const s=readFileSync('public/app.js','utf8');
 assert.ok(s.includes("staff&&!history?{status:'not.in.(RESOLVED,CLOSED)'}"));
 assert.ok(s.includes("'Concluir atendimento',()=>route('resolve')"));
 assert.ok(s.includes("'Encerrar atendimento',()=>route('close')"));
});
