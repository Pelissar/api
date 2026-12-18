import test from 'node:test';
import assert from 'node:assert/strict';
import {readChannels,inspectCoexy,sendText,sendingEnabled,providerErrorReason,safeReason} from '../server/coexy-api.mjs';
const pn='99999999999',job={id:'00000000-0000-4000-8000-000000000001',phone_number_id:pn,phone:'99999999999',kind:'human',body:'Resposta teste',author_sector:'SUPORTE',author_name:'Teste'},channel={phone_number_id:pn,status:'active',channel_token:'mock-private-channel-token'};
const res=(value,code=200)=>new Response(JSON.stringify(value),{status:code});
test('Management uses x-api-key and returns only scoped metadata',async()=>{const x=await inspectCoexy('mock-management-key',[{phone_number_id:pn,enabled:true}],async(url,opts)=>{assert.equal(url,'https://api.coexy.com.br/functions/v1/api/channels');assert.equal(opts.headers['x-api-key'],'mock-management-key');return res([channel])});assert.equal(x.state,'ok');assert.equal(x.channels[0].tokenAvailable,true);assert.equal(JSON.stringify(x).includes(channel.channel_token),false)});
test('Management does not confirm ambiguous channel',async()=>{const x=await inspectCoexy('mock-key',[{phone_number_id:pn,enabled:true}],async()=>res([channel,channel]));assert.equal(x.state,'error')});
test('send uses exact documented proxy and channel token with stable idempotency',async()=>{const id=await sendText(channel,job,async(url,opts)=>{assert.equal(url,'https://api.coexy.com.br/functions/v1/meta-proxy/'+pn+'/messages');assert.equal(opts.headers.Authorization,'Bearer '+channel.channel_token);const b=JSON.parse(opts.body);assert.equal(b.idempotency_key,'luiza-'+job.id);assert.equal(b.to,job.phone);assert.equal(b.text.body,'*SUPORTE — Teste*\n\nResposta teste');return res({messages:[{id:'wamid.mock'}]})});assert.equal(id,'wamid.mock')});
test('reject mismatched channel, missing confirmation and disabled gate',async()=>{let hits=0;await assert.rejects(()=>sendText({...channel,phone_number_id:'123456789'},job,async()=>{hits++;return res({})}),/channel_unavailable/);assert.equal(hits,0);await assert.rejects(()=>sendText(channel,job,async()=>res({})),/provider_confirmation_missing/);assert.equal(sendingEnabled({}),false);assert.equal(sendingEnabled({COEXY_SEND_ENABLED:'true'}),true)});

test('WhatsApp automatic replies use Luiza - Atendimento; human labels remain unchanged',async()=>{
 const cases=[
  [{...job,kind:'ai',author_name:'Luiza'},'*Luiza - Atendimento*\n\nResposta teste'],
  [{...job,kind:'human',author_name:'Lucas - CEO'},'*Lucas - CEO*\n\nResposta teste'],
  [job,'*SUPORTE — Teste*\n\nResposta teste']
 ];
 for(const [input,expected] of cases){
  await sendText(channel,input,async(url,opts)=>{
   const b=JSON.parse(opts.body);
   assert.equal(b.text.body,expected);
   assert.equal(b.idempotency_key,'luiza-'+job.id);
   return res({messages:[{id:'wamid.mock'}]});
  });
 }
});
test('empty automatic reply cannot send a header alone',async()=>{
 let hits=0;
 await assert.rejects(()=>sendText(channel,{...job,kind:'ai',body:'   '},async()=>{hits++;return res({})}),/invalid_message/);
 assert.equal(hits,0);
});

test('custom tenant identity is used for automatic WhatsApp headers',async()=>{
 await sendText(channel,{...job,kind:'ai',author_name:'Clara - Comercial'},async(_url,opts)=>{
  assert.equal(JSON.parse(opts.body).text.body,'*Clara - Comercial*\n\nResposta teste');
  return res({messages:[{id:'wamid.mock'}]});
 });
});

test('provider rejection keeps only safe numeric details',async()=>{
 const reason=await providerErrorReason(res({error:{code:131030,error_subcode:42,message:'Private message, phone, credential'}},400));
 assert.equal(reason,'provider_http_400_code_131030_subcode_42');
 assert.equal(safeReason(Error(reason)),reason);
 assert.equal(await providerErrorReason(res({error:'private details'},400)),'provider_http_400');
 await assert.rejects(()=>sendText(channel,job,async()=>res({error:{code:131042}},400)),/provider_http_400_code_131042/);
 assert.equal(await providerErrorReason(new Response('x'.repeat(20000),{status:400})),'provider_http_400');
});

test('optional natural WhatsApp replies omit repeated signatures; other kinds retain labels',async()=>{
 await sendText(channel,{...job,kind:'ai',omit_signature:true,author_name:'Luiza - Atendimento'},async(_url,opts)=>{
  assert.equal(JSON.parse(opts.body).text.body,'Resposta teste');
  return res({messages:[{id:'wamid.mock'}]});
 });
 await sendText(channel,{...job,kind:'human',omit_signature:true},async(_url,opts)=>{
  assert.equal(JSON.parse(opts.body).text.body,'*SUPORTE — Teste*\n\nResposta teste');
  return res({messages:[{id:'wamid.mock'}]});
 });
});

test('preview limited to a single official public link in an automated reply',async()=>{
 for(const [body,preview] of [['Site\nhttps://pelissarsoftware.site/',true],['https://exeai26.netlify.app/demo',true],['https://pelissarsoftware.site/portfolio/',true],['https://pelissarsoftware.site/aprovar/?id=123',false],['https://exeai26.netlify.app/ https://other.example',false],['https://exeai26.netlify.app.fake.example/',false]]){
  await sendText(channel,{...job,kind:'ai',body},async(_,opts)=>{
   const data=JSON.parse(opts.body);assert.equal(data.text.preview_url,preview);assert.equal(data.type,'text');
   return Response.json({messages:[{id:'wamid.test'}]});
  });
 }
});