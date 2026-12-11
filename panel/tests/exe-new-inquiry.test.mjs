
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateReply} from '../server/luiza-engine.mjs';

const history=[
 {author_role:'client',body:'Então queria fazer um site para minha empresa',created_at:'2026-12-11T12:58:00Z'},
 {author_role:'ai',body:'Trabalhamos com desenvolvimento de soluções digitais sob medida.',created_at:'2026-12-11T12:57:00Z'},
 {author_role:'client',body:'Queria saber com o que vocês trabalham',created_at:'2026-12-11T12:56:30Z'},
 {author_role:'ai',body:'Olá! Tudo bem? Como posso ajudar hoje?',created_at:'2026-12-11T12:56:20Z'},
 {author_role:'client',body:'Olá',created_at:'2026-12-11T12:56:00Z'},
 {author_role:'ai',body:'O investimento de R$ 15.000,00 foi apresentado na proposta.',created_at:'2026-12-10T20:30:00Z'}
];
const common={preferences:{company_name:'Empresa demonstrativa'},history,catalog:[],knowledge:[],memory:[{role:'ai',message:'Proposta antiga: R$ 15.000,00'}],proposalEnabled:true,existingProposal:{id:'old',status:'PRICED'},quoteContext:{id:'old',sent:true,matches_current:false,price_changed:true,price:15000},proposalSent:true,key:'mock',model:'mock',channel:'whatsapp'};
const reply=(opts,answer,validate)=>generateReply({...common,...opts,fetcher:async(_url,o)=>{
 if(validate)validate(JSON.parse(o.body));
 return Response.json({choices:[{message:{content:JSON.stringify(answer)}}]});
}});
test('new conversation excludes old quote and historical context',async()=>{
 const r=await reply({}, {reply:'O valor de [valor anterior não confirmado] é o que foi apresentado na proposta.',sector:'FINANCEIRO',proposal:null},p=>{
 const d=JSON.parse(p.messages[1].content);assert.equal(d.new_inquiry,true);assert.equal(d.proposal_context,null);assert.equal(d.historical_context.length,0);assert.doesNotMatch(JSON.stringify(d),/15\.000/);
 });
 assert.equal(r.sector,null);assert.match(r.reply,/site institucional/);assert.doesNotMatch(r.reply,/valor anterior/);
});
test('reject old-quote claim and premature finance routing',async()=>{
 const r=await reply({}, {reply:'A proposta já foi enviada. Vou encaminhar para o financeiro.',sector:'FINANCEIRO',proposal:null});
 assert.equal(r.sector,null);assert.match(r.reply,/site institucional/);
});
test('preserve valid model response',async()=>{
 const r=await reply({}, {reply:'Você prefere um site institucional ou uma loja virtual?',sector:null,proposal:null});
 assert.equal(r.reply,'Você prefere um site institucional ou uma loja virtual?');
});
test('explicit reference can resume and verify an old quote',async()=>{
 const r=await reply({history:[{author_role:'client',body:'Quanto é o valor da proposta?',created_at:'2026-12-11T12:58:00Z'},history.at(-1)]},{reply:'wrong',sector:null});
 assert.match(r.reply,/alterado depois do envio/);assert.equal(r.sector,'FINANCEIRO');
});
test('internal price marker never reaches customers without a proposal either',async()=>{
 const r=await reply({history:[{author_role:'client',body:'Gostaria de saber o prazo',created_at:'2026-12-11T12:58:00Z'}],proposalEnabled:false,existingProposal:null},{reply:'[valor anterior não confirmado]',sector:null});
 assert.doesNotMatch(r.reply,/valor anterior/);assert.equal(r.sector,null);
});
