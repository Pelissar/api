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
