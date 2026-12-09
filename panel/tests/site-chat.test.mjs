import test from 'node:test';
import assert from 'node:assert/strict';
import {createSiteHandler,validateSiteRequest} from '../functions/site-chat.mjs';
const origin='https://pelissarsoftware.site',id='12345678-1234-4123-8123-123456789012',tid='22345678-1234-4123-8123-123456789012',session='a'.repeat(64);
const sample={action:'send',session,request_id:id,message:'Olá',human:false};
const transcript={status:'OPEN',sector:'ATENDIMENTO',paused:false,assigned_name:null,messages:[{id,author_role:'client',author_name:'Visitante do site',body:'Olá',created_at:'2026-12-09T12:00:00Z'}]};
const req=(p,from=origin,method='POST')=>new Request('https://pelissaria.netlify.app/.netlify/functions/site-chat',{method,headers:{Origin:from,'Content-Type':'application/json'},...(method==='POST'?{body:JSON.stringify(p)}:{})});
function fixture({fail=false,disabled=false}={}){
 const calls=[];const env={SUPABASE_SERVICE_ROLE_KEY:'test-secret-server',OPENAI_API_KEY:'mock-openai'};
 const fetcher=async(url,opts)=>{
  const p=opts.body?JSON.parse(opts.body):null;calls.push({url,p});
  if(url.includes('/luiza_preferences?'))return Response.json([{ai_enabled:true,auto_site_enabled:!disabled,company_name:'Pelissar Software'}]);
  if(p.p_action==='send')return Response.json({state:'ok',chat:transcript,generate:true,thread_id:tid,tenant_id:'tenant-public',source_id:id});
  if(p.p_action==='finish')return Response.json({state:'ok',chat:{...transcript,messages:[...transcript.messages,{id:tid,author_role:'ai',author_name:'Luiza',body:p.p_body,created_at:'2026-12-09T12:00:01Z'}]}});
  if(p.p_action==='fail')return Response.json({state:'ok',chat:{...transcript,sector:'SUPORTE',status:'TRANSFERRED',paused:true}});
  if(p.p_action==='read')return Response.json({state:'missing'});
  throw Error('unexpected fetch');
 };
 const generate=async({history,knowledge,catalog})=>{assert.equal(history[0].body,'Olá');assert.ok(knowledge.length>0);assert.equal(catalog.length,0);if(fail)throw Error('mock');return{reply:'Olá, sou a Luiza.',sector:null}};
 return{calls,handler:createSiteHandler({env,fetcher,generate})};
}
test('strict validation and human request',()=>{assert.equal(validateSiteRequest({...sample,session:'bad'}),null);assert.equal(validateSiteRequest({...sample,message:'a'.repeat(1601)}),null);assert.equal(validateSiteRequest({...sample,action:'finish'}),null);assert.equal(validateSiteRequest({...sample,human:true}).message,'Quero falar com um atendente humano.');});
test('origin rejected, preflight permitted',async()=>{const {handler,calls}=fixture();assert.equal((await handler(req(sample,'https://invalid.example'))).status,403);const r=await handler(req(null,origin,'OPTIONS'));assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),origin);assert.equal(calls.length,0)});
test('real shared engine integration contract, no secret or raw session in response',async()=>{const {handler,calls}=fixture();const r=await handler(req(sample),{ip:'203.0.113.1'});assert.equal(r.status,200);const out=await r.json();assert.equal(out.chat.messages[1].author_name,'Luiza');assert.equal(out.chat.messages[1].body,'Olá, sou a Luiza.');assert.equal(calls[0].p.p_hash.length,64);assert.notEqual(calls[0].p.p_hash,session);assert.equal(calls[0].p.p_ip.length,64);assert.ok(!JSON.stringify(out).includes('test-secret-server'));assert.ok(!JSON.stringify(out).includes('tenant-public'));assert.equal(calls.at(-1).p.p_action,'finish');});
test('failed model hands off instead of faking reply',async()=>{const {handler,calls}=fixture({fail:true});const r=await handler(req(sample));const out=await r.json();assert.equal(out.chat.status,'TRANSFERRED');assert.equal(out.chat.messages.length,1);assert.equal(calls.at(-1).p.p_action,'fail');});
test('read does not generate',async()=>{const {handler,calls}=fixture();const r=await handler(req({action:'read',session}));assert.equal((await r.json()).state,'missing');assert.equal(calls.length,1);});
