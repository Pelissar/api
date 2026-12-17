import test from 'node:test';
import assert from 'node:assert/strict';
import {generateReply} from '../server/luiza-engine.mjs';
import {runQueueBatch} from '../server/wa-worker.mjs';
const old={id:'old',status:'PRICED',title:'Loja',created_at:'2026-12-17T10:00:00Z'};
const msg=(body,at,author_role='client')=>({body,author_role,created_at:'2026-12-17T'+at+':00Z'});
const input={preferences:{company_name:'Empresa'},key:'test',model:'mock',channel:'whatsapp',catalog:[],knowledge:[],proposalEnabled:true,existingProposal:old,proposalSent:true,quoteContext:{id:'old',sent:true,matches_current:true,price:960}};
const fake=(answer,inspect)=>async(_,init)=>{inspect?.(JSON.parse(JSON.parse(init.body).messages[1].content));return Response.json({choices:[{message:{content:JSON.stringify(answer)}}]})};
const draft={reply:'Vou solicitar a conferência.',proposal:{title:'Controle de estoque',scope:'Gestão de estoque com cadastro de produtos'}};
const history=[msg('Só isso','10:09'),msg('Precisa de mais algum recurso?', '10:08','ai'),msg('Quero outro orçamento para um sistema de estoque com cadastro de produtos','10:07'),msg('Proposta da loja de R$ 960','10:05','ai')];
test('a follow-up can create a new draft without borrowing a previous offer',async()=>{
 const r=await generateReply({...input,history,fetcher:fake(draft,d=>{assert.equal(d.new_inquiry,true);assert.equal(d.proposal_context,null);assert.doesNotMatch(JSON.stringify(d),/960/);assert.equal(d.conversation.length,3)})});
 assert.deepEqual(r.proposal,{...draft.proposal,after_proposal_id:'old'});
});
test('a gap alone never authorizes a duplicate draft',async()=>{
 const r=await generateReply({...input,history:[msg('Qual é o prazo?','15:00'),history.at(-1)],fetcher:fake(draft)});assert.equal(r.proposal,null);
});
test('a request before the creation timestamp cannot open another draft',async()=>{
 const r=await generateReply({...input,existingProposal:{...old,created_at:'2026-12-17T10:08:30Z'},history:[msg('Mais detalhes','10:10'),...history],fetcher:fake(draft)});assert.equal(r.proposal,null);
});
test('the engine never infers which of multiple offers to price',async()=>{
 const r=await generateReply({...input,existingProposal:{...old,multiple:true},history:[msg('Qual valor da proposta?','11:00')],fetcher:()=>assert.fail()});assert.equal(r.sector,'SUPORTE');assert.doesNotMatch(r.reply,/960/);
});
test('complaints can be handled locally and do not reassign an existing queue',async()=>{
 for(const pendingSector of [null,'TECNICO']){const r=await generateReply({...input,pendingSector,history:[msg('Estou insatisfeito, ninguém me responde','11:00')],fetcher:()=>assert.fail()});assert.equal(r.sector,pendingSector?null:'SUPORTE')}
});
test('returning customer marker does not transmit registration data',async()=>{
 await generateReply({...input,existingProposal:null,customerProfile:{full_name:'PRIVATE_NAME'},history:[msg('Quais serviços vocês oferecem?','11:00')],fetcher:fake({reply:'Como posso ajudar?'},d=>{assert.equal(d.returning_customer,true);assert.ok(!JSON.stringify(d).includes('PRIVATE_NAME'))})});
});
test('simulated load with 30 jobs, one lookup per batch and distinct dispatch keys',async()=>{
 const env={SUPABASE_SERVICE_ROLE_KEY:'fake',COEXY_SEND_ENABLED:'true',COEXY_API_KEY:'fake'};
 const queue=Array.from({length:30},()=>crypto.randomUUID());const keys=new Set();let channels=0,completed=0;
 const fetcher=async(url,opts)=>{
  if(url.endsWith('/api/channels')){channels++;return Response.json([{status:'active',phone_number_id:'11111',channel_token:'fake'}])}
  const obj=JSON.parse(opts.body);
  if(url.endsWith('/luiza_wa_claim'))return Response.json({id:queue.pop(),kind:'human',body:'mock',lease:'mock'});
  if(url.endsWith('/luiza_wa_prepare'))return Response.json({id:obj.p_id,kind:'human',phone_number_id:'11111',phone:'55111111111',body:'mock'});
  if(url.endsWith('/messages')){keys.add(obj.idempotency_key);return Response.json({messages:[{id:obj.idempotency_key}]})}
  if(url.endsWith('/luiza_wa_finish')){assert.equal(obj.p_error,null);completed++;return Response.json(true)}
  assert.fail('Unexpected request');
 };
 const results=await Promise.all(Array.from({length:10},()=>runQueueBatch({env,fetcher})));assert.ok(results.every(r=>r.state==='accepted'));assert.equal(channels,10);assert.equal(completed,30);assert.equal(keys.size,30);
});
import vm from 'node:vm';
import fs from 'node:fs';
test('monitor is admin-only, links to the waiting chat, and does not repeat a browser alert',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const node=()=>({children:[],append(n){this.children.push(n)},replaceChildren(...v){this.children=v},setAttribute(){}});
 const root=node();let route,notifications=0;
 const c={me:{user_id:'demo',tenant_id:'tenant',role:'team'},$:()=>root,window:{Notification:{}},Notification:class{static permission='granted';constructor(){notifications++}},document:{createElement:node},go:(...v)=>{route=v},localStorage:{getItem(){return 'yes'}}};
 vm.runInNewContext(app.slice(app.indexOf('const isAdmin='),app.indexOf('function field('))+app.slice(app.indexOf('let currentHealth='),app.indexOf('const workerLabels=')),c);
 const h={attention_count:1,attention:[{thread_id:'test',issue:'late',created_at:'2026-01-01T00:00:00Z'}],problem:'coexy_402',avg_seconds:9.1,p90_seconds:12,failed:1,sent:4};
 c.updateMonitor(h);assert.equal(root.children.length,0);assert.equal(notifications,0);
 c.me.role='admin';c.updateMonitor(h);c.updateMonitor(h);
 const walk=x=>[x,...x.children.flatMap(walk)];const items=walk(root);
 assert.equal(notifications,1);assert.match(JSON.stringify(root),/402/);assert.match(JSON.stringify(root),/20%/);
 items.find(x=>x.textContent==='Abrir conversa').onclick();assert.deepEqual(route,['chat','test']);
 c.updateMonitor({...h,attention:[],attention_count:0,problem:null});assert.doesNotMatch(JSON.stringify(root),/402/);
});
