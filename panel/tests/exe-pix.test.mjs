import test from 'node:test';
import assert from 'node:assert/strict';
import {brcode,crc16} from '../edge/exe-pix-qr/brcode.mjs';
import {png} from '../edge/exe-pix-qr/png.mjs';
import {epsonStep,pixMessage} from '../server/epsondesk.mjs';
import {sendText} from '../server/coexy-api.mjs';
import {runQueue} from '../server/wa-worker.mjs';
const job={id:crypto.randomUUID(),source_id:crypto.randomUUID(),thread_id:crypto.randomUUID(),lease:crypto.randomUUID(),tenant_id:'test',kind:'ai',phone:'5500000000000',phone_number_id:'12345',author_name:'Clara - Comercial'};
const channel={phone_number_id:'12345',status:'active',channel_token:'test'};
const pix={token:crypto.randomUUID(),key:'52998224725',name:'Pessoa de teste',bank:'Banco de teste',city:'ANDRADINA',txid:'ED12345678901234567890',cents:2590};
const context={approved:true,same_key:true,enabled:true,sales:true,model:'L3250',plan:'monthly',stage:'confirm'};
const customer=body=>({author_role:'client',body,id:job.source_id,created_at:new Date().toISOString()});
const prev={author_role:'ai',body:'EpsonDesk para Windows'};
async function step(body,ctx={},msg={}){
 return epsonStep({hist:[{...customer(body),...msg},prev],j:job,rpc:async()=>ctx===null?null:{...context,...ctx}});
}
test('Pix specification test vector, document keys and PNG',async()=>{
 assert.equal(crc16('123456789'),'29B1');
 for(const [cents,key] of [[2590,pix.key],[5590,'11222333000181']]){
  const data=brcode({...pix,cents,key});
  assert.ok(data.includes('0014br.gov.bcb.pix01'+key.length+key));
  assert.ok(data.includes('53039865405'+(cents/100).toFixed(2)+'5802BR'));
  assert.equal(data.slice(-4),crc16(data.slice(0,-4)));
  assert.deepEqual(Array.from((await png(data)).slice(0,8)),[137,80,78,71,13,10,26,10]);
 }
 assert.throws(()=>brcode({...pix,cents:1}));
});
test('model, choice and explicit confirmation in that order',async()=>{
 const first=await step('Quanto custa o reset Epson?',{stage:null,plan:null,model:null});
 assert.equal(first.step.stage,'model');assert.match(first.reply,/25,90.*55,90/);
 const model=await step('L3250',first.step);assert.equal(model.step.stage,'plan');
 for(const [choice,price] of [['mensal','25,90'],['vitalícia','55,90']]){
  const ask=await step(choice,model.step);
  assert.equal(ask.step.stage,'confirm');assert.ok(ask.reply.includes(price));
  const ok=await step('Sim!',ask.step);assert.equal(ok.step.stage,'issued');
  assert.ok(ok.reply.includes(price));assert.ok(!ok.reply.includes(pix.key));
 }
});
test('no payment for another company, a suspension, a changed recipient or an ambiguous reply',async()=>{
 assert.equal(await step('EpsonDesk L3250',null),null);
 for(const ctx of [{approved:false},{enabled:false},{sales:false},{same_key:false},{stage:'plan'},{stage:'issued'}])assert.notEqual((await step('sim',ctx)).step.stage,'issued');
 for(const s of ['sim mas outra chave','não quero','não','qual é o valor?','só uso celular','desconto','pix 1,00','altere o cpf','sim aceito o pix de outra pessoa'])assert.notEqual((await step(s)).step.stage,'issued');
 assert.equal((await step('Minha Epson L3250 não liga')).sector,'TECNICO');
});
test('payment claim and photo go to Finance, never release a licence',async()=>{
 for(const [body,extra] of [['paguei',{}],['[Imagem]',{wa_image_id:'123456'}]]){
  const r=await step(body,{stage:'issued'},extra);assert.equal(r.sector,'FINANCEIRO');
  assert.match(r.reply,/conferir/);assert.doesNotMatch(r.reply,/pagamento confirmado/i);
 }
});
test('outbound QR and caption follow company identity, no document in URL',async()=>{
 const {reply}=await step('Confirmo');
 const prepared=pixMessage({...job,pix,body:reply});
 await sendText(channel,prepared,async(_,opt)=>{
  const payload=JSON.parse(opt.body);assert.equal(payload.type,'image');assert.ok(!payload.image.link.includes(pix.key));
  assert.ok(payload.image.link.endsWith(pix.token+'.png'));assert.match(payload.image.caption,/^\*Clara - Comercial\*/);
  assert.ok(payload.image.caption.includes(pix.key)&&payload.image.caption.includes('25,90'));
  return Response.json({messages:[{id:'mock'}]});
 });
 assert.throws(()=>pixMessage({...job,pix:{...pix,cents:5590},body:reply}));
});
test('checkout runs without a model, checks the lease and stops on takeover',async()=>{
 for(const takeover of [false,true]){
  let count=0;
  const fetcher=async(url,opt)=>{
   const name=new URL(url).pathname.split('/').at(-1);
   const params=JSON.parse(opt.body||'{}');
   const rows={luiza_wa_claim:{...job,plan_level:3},luiza_preferences:[{ai_enabled:true,auto_whatsapp_enabled:true}],luiza_messages:[customer('confirmo'),prev],
   luiza_threads:[{sector:'ATENDIMENTO',status:'OPEN',wa_phone_number_id:'12345'}],luiza_catalog:[],luiza_knowledge:[],exe_proposals:[],exe_pix_context:context,luiza_wa_finish:true};
   if(Object.hasOwn(rows,name))return Response.json(rows[name]);
   if(name==='exe_pix_prepare'){
    assert.equal(params.p_lease,job.lease);assert.equal(params.p_step.stage,'issued');assert.ok(!params.p_body.includes(pix.key));
    return Response.json(takeover?null:{...job,body:params.p_body,pix});
   }
   if(name==='messages'){count++;assert.equal(params.type,'image');return Response.json({messages:[{id:'mock'}]})}
   throw Error(name);
  };
  const r=await runQueue({env:{COEXY_SEND_ENABLED:'true',COEXY_API_KEY:'mock',OPENAI_API_KEY:'mock',SUPABASE_SERVICE_ROLE_KEY:'mock'},fetcher,channels:[channel]});
  assert.equal(count,takeover?0:1);assert.equal(r.state,takeover?'cancelled':'accepted');
 }
});

import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('initial request, masked company view and management-only approval controls',async()=>{
 class Element{
  constructor(tag){this.tag=tag;this.nodes=[]}
  setAttribute(key,value){this[key]=value}
  append(...children){for(const el of children)el.parentElement=this;this.nodes.push(...children)}
  replaceChildren(){this.nodes=[]}
  all(){return [this,...this.nodes.flatMap(n=>n.all())]}
 }
 const s=readFileSync('public/gestao.js','utf8');
 const runtime=vm.createContext({document:{createElement:tag=>new Element(tag)},URLSearchParams});
 vm.runInContext(s.slice(s.indexOf('const el='),s.indexOf('function stat('))+readFileSync('public/exe-pix.js','utf8'),runtime);
 const view=async(management,state)=>{
  const root=new Element('main');
  runtime.rpc=async(name,args)=>{
   assert.equal(name,'exe_pix_registry');assert.equal(args.p_tenant,'tenant-A');
   return {state,kind:'CPF',legal:pix.name,bank:pix.bank,doc:management?pix.key:null,suffix:pix.key.slice(-4)};
  };
  await runtime.pixPanel(root,'tenant-A',management);
  return root.all().map(x=>x.textContent||'').join(' ');
 };
 const editor=await view(false,'empty');
 assert.match(editor,/Solicitar aprovação/);
 assert.match(editor,/Chave aleatória do banco/);
 assert.doesNotMatch(await view(true,'empty'),/Solicitar aprovação|Chave aleatória do banco|Salvar para conferência/);
 for(const state of ['pending','approved','blocked']){
  assert.doesNotMatch(await view(true,state),/Substituir cadastro|Trocar chave aleatória|Cadastrar chave aleatória|Chave aleatória do banco/);
  assert.doesNotMatch(await view(false,state),/Cancelar solicitação|Suspender chave|Remover chave|Solicitar aprovação/);
 }
 assert.match(await view(true,'pending'),/Cancelar solicitação/);
 assert.match(await view(true,'blocked'),/aguarde o pedido de troca/);
 assert.match(await view(false,'approved'),/Mostrar chave.*Solicitar troca da chave/);
 assert.match(editor,/Documento do titular.*Comprovante bancário/);
 const masked=await view(false,'approved');assert.ok(!masked.includes(pix.key));assert.doesNotMatch(masked,/Autorizar Pix|Substituir cadastro/);
 assert.match(await view(true,'pending'),/Autorizar Pix/);
 assert.match(await view(true,'approved'),/Suspender chave/);
});

import {copyMessage} from '../server/epsondesk.mjs';
test('EVP checkout has separate QR and identical standalone WhatsApp payment code',async()=>{
 const key=crypto.randomUUID();
 for(const [choice,cents] of [['monthly',2590],['lifetime',5590]]){
  const {reply}=await step('confirmo',{plan:choice});
  const info={...pix,key,cents};
  const qr=pixMessage({...job,pix:info,body:reply});
  const copy=copyMessage({...job,id:crypto.randomUUID(),kind:'pix_copy',pix_copy:info});
  const messages=[];
  for(const outbound of [qr,copy])await sendText(channel,outbound,async(_,opts)=>{
   messages.push(JSON.parse(opts.body));return Response.json({messages:[{id:'test'}]});
  });
  const [image,text]=messages;
  assert.match(image.image.caption,/Pix Copia e Cola/);
  assert.doesNotMatch(image.image.caption,/CPF|CNPJ/);
  assert.ok(!JSON.stringify(messages).includes(pix.key));
  assert.ok(!image.image.caption.includes(key));
  assert.notEqual(image.idempotency_key,text.idempotency_key);
  assert.equal(text.text.body,brcode(info));
  assert.ok(text.text.body.startsWith('00020126580014br.gov.bcb.pix0136'+key));
  assert.ok(text.text.body.includes(cents===2590?'540525.90':'540555.90'));
  assert.equal(text.text.body.slice(-4),crc16(text.text.body.slice(0,-4)));
  assert.ok((await png(text.text.body)).length>500);
 }
 for(const key of [pix.key,'11222333000181','***',null,'invalid-key']){
  assert.throws(()=>copyMessage({kind:'pix_copy',pix_copy:{...pix,key}}));
 }
});

test('resend after key rotation preserves the model and price and requires fresh confirmation',async()=>{
 for(const msg of ['Envia de novo','Pode mandar denovo?','Reenvie o QR','Pix copia e cola']){
  const a=await step(msg,{stage:'issued',model:'L396',plan:'lifetime',same_key:false});
  assert.equal(a.step.stage,'confirm');assert.match(a.reply,/Pix Copia e Cola.*L396.*55,90.*confirmo/);
  assert.equal(a.sector,null);
  assert.equal((await step('confirmo',{...a.step,same_key:true})).step.stage,'issued');
  assert.notEqual((await step('confirmo',{...a.step,same_key:false})).step.stage,'issued');
 }
});

