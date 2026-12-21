import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aftercare,assessReceipt,delivery,machineCode} from '../server/ed-aftercare.mjs';
import {epsonStep} from '../server/epsondesk.mjs';
import {quickReply} from '../server/luiza-engine.mjs';
const j={id:'job',source_id:'m',lease:'lease',tenant_id:crypto.randomUUID(),ed_sale:'sale',ed_phase:'receipt'};
const message=(body,props={})=>({id:'m',author_role:'client',body,created_at:'2026-12-20T22:01:00Z',...props});
const expected={holder:'João Exemplo',bank:'Banco Exemplo',issued:'2026-12-20T22:00:00Z',time:'2026-12-20T22:02:00Z',txid:'EDTEST',cents:2590,pn:'12345'};
const readout={recipient:'JOAO EXEMPLO',bank:'Banco Exemplo S.A.',cents:2590,date:'2026-12-20',time:'19:01:32',status:'efetivado',txid:'EDTEST',e2e:'E'+'1'.repeat(31)};
const ask=(hist,ctx={},assistant_name='Luiza')=>epsonStep({hist,rpc:async()=>({sales:true,enabled:true,...ctx}),j,preferences:{assistant_name}});
test('product knowledge in an old support chat does not trigger checkout',async()=>{
 const q=message('Luzia você já tá com o conteúdo de reset Epson?');
 for(const sales of [true,false]){
  const a=await ask([q],{sales});
  assert.match(a.reply,/Sim!.*EpsonDesk/);assert.doesNotMatch(a.reply,/aguarde|pagar|pix|R\$/i);
  assert.equal(a.sector,null);assert.equal(a.step.stage,'done');
 }
 const fix=message('Errei o nome Luiza');
 for(const history of [[fix,{author_role:'ai',body:'A equipe já foi chamada e pode orientar você sobre o EpsonDesk.'},q],[fix,q]]){
  const a=await ask(history);assert.match(a.reply,/Luiza.*EpsonDesk/);assert.doesNotMatch(a.reply,/Luzia|pix|pagar/i);
 }
 const x=quickReply({history:[fix],preferences:{assistant_name:'Ana'},pendingSector:'SUPORTE'});
 assert.match(x.reply,/Ana/);assert.doesNotMatch(x.reply,/Luiza|Luzia/);
});
test('technical instructions follow the question, pricing stays separate',async()=>{
 const prev={author_role:'ai',body:'Sim! Conheço o EpsonDesk.'};
 for(const [q,re] of [['Como faço o reset?',/backup/],['Como ler os contadores?',/Ler contadores/],['Como instalar?',/Instalar-EpsonDesk/]]){
  const a=await ask([message(q),prev]);assert.match(a.reply,re);assert.doesNotMatch(a.reply,/R\$|pix/i);
 }
 assert.match((await ask([message('Quanto custa o reset Epson?')])).reply,/25,90.*55,90/);
});
test('receipt checks compare merchant, time, value and reference without storing raw names',()=>{
 const a=assessReceipt(readout,expected);assert.equal(a.e2e,readout.e2e);
 for(const k of ['bank','timing','amount','recipient','reference'])assert.equal(a[k],'confere');
 assert.doesNotMatch(JSON.stringify(a),/exemplo/i);
 for(const [key,data] of [['bank',{bank:'Outro'}],['recipient',{recipient:'Outro'}],['amount',{cents:5590}],['timing',{date:'2026-12-19'}],['timing',{time:'20:45'}],['reference',{txid:'EDOTHER'}]])
  assert.equal(assessReceipt({...readout,...data},expected)[key],'divergente');
 assert.equal(assessReceipt({...readout,date:'2026-02-31'},expected).timing,'ilegível');
 assert.equal(assessReceipt({...readout,txid:'***'},expected).reference,'ilegível');
 assert.equal(assessReceipt({},expected).status,'ilegível');
});
test('payment text alone requests a receipt and cannot release a download',async()=>{
 const hist=[message('Já paguei')];
 assert.match((await aftercare({j,hist})).reply,/comprovante.*imagem.*PDF/);
 assert.equal(await aftercare({j:{},hist}),null);
 assert.equal(await aftercare({j,hist:[message('Ainda não paguei')]}),null);
 assert.match((await aftercare({j:{...j,ed_phase:'review'},hist})).reply,/extrato/);
});
for(const pdf of [true,false])test((pdf?'PDF':'photo')+' is transcribed but never approves a credit',async()=>{
 const hist=[pdf?message('[Documento] pix.pdf'):message('[Imagem]',{wa_image_id:'123456'})];
 const channels=[{phone_number_id:expected.pn,channel_token:'mock',status:'active'}];
 const type=pdf?'application/pdf':'image/jpeg';
 for(const status of ['efetivado','agendado','offline']){
  let report;
  const rpc=async(name,args)=>{
   assert.equal(name,'exe_ed_inspect');
   if(args.p_report){report=args.p_report;return {recorded:true}}
   return {...expected,...(pdf?{pdf:'123456'}:{image:'123456'})};
  };
  const fetcher=async(url,opts)=>{
   if(url.endsWith('/123456'))return Response.json({mime_type:type,url:'https://api.coexy.com.br/functions/v1/meta-proxy/lookaside/file'});
   if(url.endsWith('/file'))return new Response(pdf?'%PDF-1.7':new Uint8Array([255,216,255,10]),{headers:{'Content-Type':type}});
   if(status==='offline')throw Error('offline');
   const payload=JSON.parse(opts.body);assert.equal(payload.store,false);
   assert.equal(payload.input[1].content[0].type,pdf?'input_file':'input_image');
   return Response.json({status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify({...readout,status})}]}]});
  };
  const a=await aftercare({j,hist,channels,rpc,fetcher,key:'fake'});
  assert.equal(a.sector,'FINANCEIRO');assert.doesNotMatch(a.reply,/https:|pagamento confirmado/i);
  assert.equal(report.status,status==='offline'?'ilegível':status);
  if(status==='agendado')assert.match(a.reply,/não mostra/);
 }
});
test('delivery strictly uses authorized tenant path, private URL and instructions for each archive',async()=>{
 for(const ext of ['zip','rar']){
  const path=j.tenant_id+'/'+crypto.randomUUID()+'/EpsonDesk.'+ext;
  const args={prepared:{},j,rpc:async()=>({path,plan:'lifetime',name:'Clara - Suporte'}),service:'private',url:'https://test.invalid',fetcher:async(url,opts)=>{
   assert.equal(JSON.parse(opts.body).expiresIn,86400);
   return Response.json({signedURL:'/object/sign/exe-epsondesk/'+path+'?token=demo'});
  }};
  const a=await delivery(args);
  for(const s of ['Clara','Suporte','24 horas','vitalícia',ext.toUpperCase(),'manual','Copiar código','ID da máquina','.pellic'])assert.ok(a.body.includes(s));
  await assert.rejects(delivery({...args,j:{...j,tenant_id:crypto.randomUUID()}}));
  await assert.rejects(delivery({...args,rpc:async()=>null}));
  await assert.rejects(delivery({...args,fetcher:async()=>Response.json({signedURL:'https://elsewhere.invalid'})}));
 }
});
test('machine ID collected in support only after delivery, with exact case preserved',async()=>{
 for(const bad of [readout.e2e,'12345678901','000201BRGOVBCBPIX','https://site.invalid/123456','Obrigado','L3250','XP-1234'])assert.equal(machineCode(bad),null);
 for(const [message,id] of [['ID da máquina: Aa-9cDeF','Aa-9cDeF'],['ID: 12345678','12345678'],['ID-AbC1234','ID-AbC1234']])assert.equal(machineCode(message),id);
 const hist=[message('ED-123aBc')];
 let calls=0;
 const rpc=async(name,params)=>{calls++;assert.equal(name,'exe_ed_machine');assert.equal(params.p_source,'m');return true};
 assert.equal(await aftercare({j,hist,rpc}),null);assert.equal(calls,0);
 const active={...j,ed_phase:'activate'};
 const a=await aftercare({j:active,hist,rpc});assert.equal(calls,1);assert.match(a.reply,/Suporte.*pellic/);
 const photo=await aftercare({j:active,hist:[message('[Imagem]',{wa_image_id:'123456'})],rpc});
 assert.match(photo.reply,/texto/);assert.equal(calls,1);
});
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('management upload, operator approval gates and support handoff are visible to the right roles',async()=>{
 class Element{
  constructor(tag){this.tag=tag;this.nodes=[];this.isConnected=true}
  append(...children){this.nodes.push(...children)}
  all(){return [this,...this.nodes.flatMap(n=>n.all())]}
 }
 const s=readFileSync('public/gestao.js','utf8');
 const runtime=vm.createContext({document:{createElement:tag=>new Element(tag)},URLSearchParams,isAdmin:()=>true});
 vm.runInContext(s.slice(s.indexOf('const el='),s.indexOf('function stat('))+readFileSync('public/exe-pix.js','utf8'),runtime);
 const view=async(order,upload=false)=>{
  const root=new Element('main');
  runtime.rpc=async()=>order;
  if(upload)await runtime.edUpload(root,'example');
  else await runtime.edOrderPanel(root,{id:'test'},async()=>{});
  return root.all().map(x=>x.textContent||'').join(' ');
 };
 const order={model:'L3250',plan:'monthly',cents:2590,sale:'sale',file:true,receipt:'proof',report:assessReceipt(readout,expected)};
 assert.match(await view({},true),/Enviar e ativar pacote/);
 assert.match(await view(order),/Confirmar crédito e enviar download/);
 for(const patch of [{file:false},{receipt:null},{report:null},{report:{status:'agendado'}},{report:{timing:'divergente'}}])
  assert.doesNotMatch(await view({...order,...patch}),/Confirmar crédito/);
 const adminReview={...order,reported:true,bank_review:true,report:{...order.report,bank:'divergente',reference:'divergente'}};
 const review=await view(adminReview);
 assert.match(review,/Recebimento informado pela administração/);
 assert.match(review,/Confirme|Confirmar crédito e enviar download/);
 assert.match(review,/Verifiquei o banco de destino/);
 runtime.isAdmin=()=>false;
 assert.doesNotMatch(await view(adminReview),/Confirmar crédito/);
 runtime.isAdmin=()=>true;
 assert.match(await view({...order,paid:true,delivery:'ACCEPTED',machine:'ABC-1234'}),/Copiar ID da máquina/);
});

test('only authenticated order state acknowledges an administrator report, never a copied phrase',async()=>{
 const rpc=async()=>assert.fail('no delivery or financial action from text');
 for(const q of ['E agroa?', 'Pagamento recebido!', 'Manda o pix','Como ativar?']){
  const hist=[message(q)];
  const reported=await aftercare({j:{...j,ed_phase:'reported'},hist,rpc});
  assert.match(reported.reply,/equipe já informou/i);
  assert.doesNotMatch(reported.reply,/conferindo|https:|pode pagar|pagamento confirmado/i);
  const review=await aftercare({j:{...j,ed_phase:'review'},hist,rpc});
  assert.match(review.reply,/conferindo/);
 }
});
test('payee bank abbreviations and swapped bank/merchant identifiers are interpreted separately',()=>{
 const txid='ED'+'A'.repeat(20),e2e='E'+'1'.repeat(31);
 for(const bank of ['BCO DO BRASIL S.A.','001 - Bco do Brasil S.A. - BB','BB']){
  const r=assessReceipt({...readout,bank,txid:e2e,e2e:txid},{...expected,bank:'BB',txid});
  assert.equal(r.bank,'confere');assert.equal(r.e2e,e2e);assert.equal(r.reference,'confere');
 }
 const other={...expected,bank:'BB',txid};
 assert.equal(assessReceipt({...readout,txid:e2e,e2e:null},other).reference,'ilegível');
 assert.equal(assessReceipt({...readout,txid:'ED '+txid.slice(2)},other).reference,'confere');
 assert.equal(assessReceipt({...readout,txid:'ED'+'B'.repeat(20)},other).reference,'divergente');
 assert.equal(assessReceipt({...readout,bank:'Banco Brasileiro'},other).bank,'divergente');
});
