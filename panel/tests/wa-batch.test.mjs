import test from 'node:test';
import assert from 'node:assert/strict';
import {runQueueBatch} from '../server/wa-worker.mjs';
const env={COEXY_SEND_ENABLED:'true',COEXY_API_KEY:'test',SUPABASE_SERVICE_ROLE_KEY:'test'};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
test('batch performs one channel lookup and at most three parallel claims',async()=>{
 let channels=0,claims=0,active=0,peak=0;
 const fetcher=async(url)=>{if(url.endsWith('/api/channels')){channels++;return json([])}if(url.endsWith('/luiza_wa_claim')){claims++;active++;peak=Math.max(peak,active);await new Promise(r=>setTimeout(r,15));active--;return json(null)}throw Error('unexpected request')};
 assert.deepEqual(await runQueueBatch({env,fetcher,max:100}),{state:'empty'});
 assert.equal(channels,1);assert.equal(claims,3);assert.equal(peak,3);
});
test('402 blocks all claims without consuming job attempts',async()=>{
 let calls=0;
 const fetcher=async(url)=>{calls++;assert.ok(url.endsWith('/api/channels'));return json({},402)};
 assert.deepEqual(await runQueueBatch({env,fetcher}),{state:'unavailable',reason:'management_http_402'});assert.equal(calls,1);
});
test('disabled batch makes no requests',async()=>{
 assert.deepEqual(await runQueueBatch({env:{...env,COEXY_SEND_ENABLED:'false'},fetcher:()=>{throw Error('unexpected')}}),{state:'disabled'});
});
test('an available channel can process three separate prepared jobs',async()=>{
 let claims=0, sends=0;const ids=['a','b','c'].map(x=>x.repeat(8)+'-'+x.repeat(4)+'-'+x.repeat(4)+'-'+x.repeat(4)+'-'+x.repeat(12));
 const fetcher=async(url,opts)=>{if(url.endsWith('/api/channels'))return json([{phone_number_id:'12345',status:'active',channel_token:'test'}]);if(url.endsWith('/luiza_wa_claim')){let id=ids[claims++];return json({id,lease:'lease',kind:'human',body:'Teste'})}if(url.endsWith('/luiza_wa_prepare')){const b=JSON.parse(opts.body);return json({id:b.p_id,phone_number_id:'12345',phone:'5511111111111',body:'Teste',kind:'human',author_name:'Atendente'})}if(url.endsWith('/messages')){sends++;const b=JSON.parse(opts.body);assert.ok(ids.some(id=>b.idempotency_key==='luiza-'+id));return json({messages:[{id:'provider-'+sends}]})}if(url.endsWith('/luiza_wa_finish'))return json(true);throw Error('unexpected')};
 assert.equal((await runQueueBatch({env,fetcher})).state,'accepted');assert.equal(sends,3);
});
