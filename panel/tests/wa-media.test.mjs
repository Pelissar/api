import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchImage,createMediaHandler} from '../server/wa-media.mjs';
const channel={status:'active',phone_number_id:'999999999999',channel_token:'mock-channel-secret'};
const ref={phone_number_id:channel.phone_number_id,image_id:'1234567890123'};
const url='https://api.coexy.com.br/functions/v1/meta-proxy/lookaside/mock';
const jpeg=new Uint8Array([255,216,255,217]);
const env={SUPABASE_URL:'https://test.invalid',SUPABASE_ANON_KEY:'anon-public',COEXY_API_KEY:'mock-management'};
const origin='https://pelissaria.netlify.app',auth='Bearer '+ 'x'.repeat(100),id='00000000-0000-4000-8000-000000000001';
const req=(token=auth,o=origin)=>new Request('https://test.invalid/media?message_id='+id,{headers:{origin:o,authorization:token}});
test('photo download uses channel token in both documented requests and verifies type',async()=>{
 let calls=0;const result=await fetchImage(channel,ref,async(u,opts)=>{calls++;assert.equal(opts.headers.Authorization,'Bearer '+channel.channel_token);assert.equal(opts.redirect,'error');return calls===1?Response.json({url,mime_type:'image/jpeg',file_size:jpeg.length}):new Response(jpeg,{headers:{'Content-Type':'image/jpeg'}})});
 assert.equal(calls,2);assert.equal(result.type,'image/jpeg');assert.deepEqual(result.bytes,jpeg);
});
test('untrusted download URL cannot receive a channel token',async()=>{
 let calls=0;await assert.rejects(()=>fetchImage(channel,ref,async()=>{calls++;return Response.json({url:'https://evil.invalid/lookaside',mime_type:'image/jpeg'})}),/invalid_media/);assert.equal(calls,1);
});
test('rejects non-image content and oversized file',async()=>{
 await assert.rejects(()=>fetchImage(channel,ref,async()=>Response.json({url,mime_type:'image/jpeg',file_size:6000000})),/too_large/);
 let calls=0;await assert.rejects(()=>fetchImage(channel,ref,async()=>++calls===1?Response.json({url,mime_type:'image/jpeg'}):new Response('not image',{headers:{'content-type':'image/jpeg'}})),/invalid_media/);
});
test('unauthorized message never contacts Coexy',async()=>{
 let calls=0;const handler=createMediaHandler({env,fetcher:async(u,opts)=>{calls++;assert.match(u,/rpc\/luiza_image_access$/);assert.equal(opts.headers.Authorization,auth);return Response.json(null)}});
 assert.equal((await handler(req())).status,404);assert.equal(calls,1);
 assert.equal((await handler(req(''))).status,401);assert.equal(calls,1);
 assert.equal((await handler(req(auth,'https://evil.invalid'))).status,403);assert.equal(calls,1);
});
test('authorized photo response contains only image bytes and private headers',async()=>{
 const handler=createMediaHandler({env,fetcher:async(u)=>u.includes('/rpc/')?Response.json(ref):u.endsWith('/api/channels')?Response.json([channel]):u===url?new Response(jpeg,{headers:{'Content-Type':'image/jpeg'}}):Response.json({url,mime_type:'image/jpeg'})});
 const res=await handler(req());assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'private, no-store');assert.equal(res.headers.get('content-type'),'image/jpeg');assert.deepEqual(new Uint8Array(await res.arrayBuffer()),jpeg);
});

test('production EXE AI domain is authorized for the authenticated image endpoint',async()=>{
 const h=createMediaHandler({env,fetcher:async()=>Response.json(null)});
 assert.equal((await h(req(auth,'https://exeai26.netlify.app'))).status,404);
});


import {runQueue,socialPhoto,greetingCard} from '../server/wa-worker.mjs';
test('social photo filter excludes typed greetings, questions and payment captions',async()=>{
 for(const caption of ['','Bom dia! 🌻','Boa tarde','Boa noite 🙏','Feliz Natal'])assert.equal(socialPhoto({body:'[Imagem]\n'+caption,wa_image_id:'123456'}),true);
 for(const caption of ['Bom dia, quanto custa?', 'comprovante Pix','pedido 123'])assert.equal(socialPhoto({body:'[Imagem]\n'+caption,wa_image_id:'123456'}),false);
 assert.equal(socialPhoto({body:'Bom dia!'}),false);
 for(const result of ['{"greeting":false}','{"greeting":"true"}','invalid'])assert.equal(await greetingCard('image','key',async()=>Response.json({choices:[{message:{content:result}}]})),false);
});
test('image-only greeting cancels the leased job without a reply or Pix workflow',async()=>{
 let checks=0,cancels=0;
 const fetcher=async(u,opt)=>{
  const path=new URL(u).pathname.split('/').pop();
  const rows={luiza_wa_claim:{kind:'ai',source_id:'src',thread_id:'thread',tenant_id:'test',id:'job',lease:'lease',plan_level:3,ed_sale:'sale'},luiza_preferences:[{ai_enabled:true,auto_whatsapp_enabled:true,media_analysis_enabled:true}],luiza_messages:[{author_role:'client',id:'src',body:'[Imagem]',wa_image_id:ref.image_id}],luiza_threads:[{sector:'ATENDIMENTO',status:'OPEN',wa_phone_number_id:channel.phone_number_id}],luiza_catalog:[],exe_proposals:[],luiza_knowledge:[]};
  if(Object.hasOwn(rows,path))return Response.json(rows[path]);
  if(path===ref.image_id)return Response.json({url,mime_type:'image/jpeg',file_size:jpeg.length});
  if(u===url)return new Response(jpeg,{headers:{'Content-Type':'image/jpeg'}});
  if(path==='completions'){checks++;return Response.json({choices:[{message:{content:'{"greeting":true}'}}]})}
  if(path==='luiza_wa_prepare'){assert.equal(JSON.parse(opt.body).p_body,null);cancels++;return Response.json(null)}
  throw Error('Unexpected '+path);
 };
 const result=await runQueue({env:{COEXY_SEND_ENABLED:'true',COEXY_API_KEY:'mock',OPENAI_API_KEY:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock'},channels:[channel],fetcher});
 assert.deepEqual([result.state,checks,cancels],['cancelled',1,1]);
});
