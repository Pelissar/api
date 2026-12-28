import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {handleWebhook,parseMeta,parseAux,verifySignature,webhookConfiguration} from '../server/coexy-webhook.mjs';
const env={COEXY_WEBHOOK_SECRET:'test-only-secret-123456789',COEXY_WEBHOOK_SIGNATURE_HEADER:'x-test-signature',COEXY_WEBHOOK_SIGNATURE_FORMAT:'sha256-prefix',SUPABASE_SERVICE_ROLE_KEY:'mock-server-key'};
const payload={object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value:{metadata:{phone_number_id:'999999999999'},contacts:[{wa_id:'99999999999',profile:{name:'Contato teste'}}],messages:[{from:'99999999999',id:'test-message-id',type:'text',text:{body:'Teste'},timestamp:String(Math.floor(Date.now()/1000))}]}}]}]};
const signed=(body)=>'sha256='+createHmac('sha256',env.COEXY_WEBHOOK_SECRET).update(body).digest('hex');
const req=(obj,signature=null)=>{const body=JSON.stringify(obj);return new Request('https://test.invalid/webhook',{method:'POST',headers:{'content-type':'application/json','x-test-signature':signature??signed(body)},body})};
test('signature verifies exact bytes',()=>{const b=Buffer.from(JSON.stringify(payload));assert.equal(verifySignature(b,signed(b),env.COEXY_WEBHOOK_SECRET,'sha256-prefix'),true);assert.equal(verifySignature(Buffer.concat([b,Buffer.from(' ')]),signed(b),env.COEXY_WEBHOOK_SECRET,'sha256-prefix'),false)});
test('fails closed without explicit configuration',()=>{assert.equal(webhookConfiguration({...env,COEXY_WEBHOOK_SIGNATURE_FORMAT:''}).ready,false)});
test('Meta parser ignores statuses and echoes',()=>{const p=structuredClone(payload);p.entry[0].changes.push({field:'messages',value:{statuses:[{id:'outbound'}]}},{field:'smb_message_echoes',value:{}});const d=parseMeta(p);assert.equal(d.items.length,1);assert.equal(d.items[0].body,'Teste');assert.equal(d.ignored,2)});
test('invalid signature never invokes database',async()=>{let calls=0;const r=await handleWebhook(req(payload,'sha256='+'0'.repeat(64)),{env,fetcher:async()=>{calls++;throw Error()}});assert.equal(r.status,401);assert.equal(calls,0)});
test('valid signature stores normalized messages',async()=>{const r=await handleWebhook(req(payload),{env,fetcher:async(url,opts)=>{assert.match(url,/rpc\/luiza_coexy_ingest$/);assert.equal(JSON.parse(opts.body).p_items[0].provider_message_id,'test-message-id');return new Response(JSON.stringify({accepted:1,duplicates:0,ignored:0}),{status:200})}});assert.equal(r.status,200);assert.equal((await r.json()).accepted,1)});
test('unknown channels not confirmed as accepted',async()=>{const r=await handleWebhook(req(payload),{env,fetcher:async()=>new Response(JSON.stringify({accepted:0,duplicates:0,ignored:1}),{status:200})});assert.equal(r.status,409)});
test('duplicate is acknowledged without new message',async()=>{const r=await handleWebhook(req(payload),{env,fetcher:async()=>new Response(JSON.stringify({accepted:0,duplicates:1,ignored:0}),{status:200})});assert.equal(r.status,200);assert.equal((await r.json()).duplicates,1)});

test('hex-or-prefix verifies both encodings, rejects malformed or altered signatures',()=>{
 const raw=Buffer.from(JSON.stringify(payload)),secret=env.COEXY_WEBHOOK_SECRET,signature=signed(raw);
 assert.equal(webhookConfiguration({...env,COEXY_WEBHOOK_SIGNATURE_FORMAT:'hex-or-prefix'}).ready,true);
 assert.equal(verifySignature(raw,signature,secret,'hex-or-prefix'),true);
 assert.equal(verifySignature(raw,signature.slice(7),secret,'hex-or-prefix'),true);
 for(const invalid of ['sha1='+signature.slice(7),'sha256='+signature,'sha256='+'0'.repeat(64),signature+', '+signature,''])assert.equal(verifySignature(raw,invalid,secret,'hex-or-prefix'),false);
 assert.equal(verifySignature(Buffer.concat([raw,Buffer.from(' ')]),signature,secret,'hex-or-prefix'),false);
 assert.equal(verifySignature(raw,signature,'another-test-secret','hex-or-prefix'),false);
});
test('hex-or-prefix remains explicit and does not relax configured strict modes',()=>{
 const raw=Buffer.from(JSON.stringify(payload)),sig=signed(raw),secret=env.COEXY_WEBHOOK_SECRET;
 assert.equal(verifySignature(raw,sig,secret,'hex'),false);
 assert.equal(verifySignature(raw,sig.slice(7),secret,'sha256-prefix'),false);
 assert.equal(verifySignature(raw,sig,secret,''),false);
});

test('historical inbound and outbound isolated from live processing',()=>{
 const p={object:'whatsapp_business_account',entry:[{id:'999999999999',changes:[{field:'history',value:{metadata:{phone_number_id:'999999999998',display_phone_number:'15550001111'},history:[{metadata:{phase:1,progress:100,chunk_order:2},threads:[{id:'5511999999999',messages:[{id:'wamid.a',from:'5511999999999',timestamp:'1749600000',type:'text',text:{body:'Cliente'}},{id:'wamid.b',from:'15550001111',to:'5511999999999',timestamp:'1749600000',type:'text',text:{body:'Empresa'},history_context:{status:'read'}}]}]}]}}]}]};
 assert.equal(parseMeta(p).items.length,0);
 const x=parseAux(p);assert.deepEqual(x.history.map(m=>m.direction),['inbound','outbound']);assert.equal(x.events[0].progress,100);assert.equal(x.statuses[0].status,'read');
});
test('signed account alerts and name updates are persisted without enqueue',async()=>{
 const p={object:'whatsapp_business_account',entry:[{id:'999999999999',changes:[{field:'account_alerts',value:{alert_type:'TEST',alert_description:'Test alert'}},{field:'phone_number_name_update',value:{display_phone_number:'15550001111',decision:'APPROVED',requested_verified_name:'Teste'}},{field:'account_update',value:{event:'VERIFIED_ACCOUNT'}}]}]};
 const r=await handleWebhook(req(p),{env,fetcher:async(url,opts)=>{assert.match(url,/rpc\/luiza_coexy_aux$/);const x=JSON.parse(opts.body);assert.equal(x.p_events.length,3);assert.equal(x.p_history.length,0);return new Response(JSON.stringify({history:0,events:3,statuses:0,aux_ignored:0}),{status:200})}});
 assert.equal(r.status,200);assert.equal((await r.json()).events,3);
});

test('live image keeps the provider media ID and caption, not a URL',()=>{
 const p=structuredClone(payload),m=p.entry[0].changes[0].value.messages[0];
 m.type='image';m.image={id:'123456789012345',mime_type:'image/jpeg',caption:'Foto do produto',url:'https://untrusted.invalid/'};
 const result=parseMeta(p).items[0];assert.equal(result.image_id,'123456789012345');assert.equal(result.body,'[Imagem]\nFoto do produto');assert.ok(!('url' in result));
 m.image.id='../../invalid';assert.equal(parseMeta(p).items[0].image_id,undefined);
});


test('technical events, reactions and stickers do not open conversations or trigger replies',async()=>{
 const p=structuredClone(payload),rows=p.entry[0].changes[0].value.messages;
 for(const type of ['system','unknown','unsupported','reaction','sticker'])rows.push({...rows[0],type});
 assert.equal(parseMeta(p).items.length,1);
 rows.shift();
 let calls=0;
 const res=await handleWebhook(req(p),{env,fetcher:async()=>{calls++;throw Error()}});
 assert.equal(res.status,200);assert.equal(calls,0);assert.equal((await res.json()).ignored,5);
});
