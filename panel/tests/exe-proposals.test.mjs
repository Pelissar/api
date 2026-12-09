import test from 'node:test';
import assert from 'node:assert/strict';
import {generateReply} from '../server/luiza-engine.mjs';
const common={preferences:{company_name:'Teste',max_reply_chars:850},history:[{author_role:'client',body:'Somente'},{author_role:'ai',body:'Gostaria de incluir mais detalhes?'},{author_role:'client',body:'Quero uma página com WhatsApp e Instagram'}],catalog:[],knowledge:[],channel:'whatsapp',key:'mock',model:'mock'};
test('proposal is structured and ignores AI-generated prices',async()=>{
 const r=await generateReply({...common,proposalEnabled:true,fetcher:async(_u,o)=>{
  assert.match(JSON.parse(o.body).messages[0].content,/FLUXO DE PROPOSTA/);
  return Response.json({choices:[{message:{content:JSON.stringify({reply:'Aguarde a equipe.',sector:'SUPORTE',proposal:{title:'Página institucional',scope:'Página com WhatsApp e Instagram.',price:50}})}}]});
 }});
 assert.deepEqual(r.proposal,{title:'Página institucional',scope:'Página com WhatsApp e Instagram.'});
});
test('confirmation after draft does not repeat questions or invoke AI again',async()=>{
 const r=await generateReply({...common,proposalEnabled:true,existingProposal:{id:'test',status:'DRAFT'},fetcher:()=>{throw Error('unexpected request')}});
 assert.equal(r.proposal,null);assert.equal(r.sector,null);assert.ok(!r.reply.includes('?'));
});
test('preview cannot generate a persistent proposal',async()=>{
 const r=await generateReply({...common,fetcher:async()=>Response.json({choices:[{message:{content:JSON.stringify({reply:'Olá',sector:null,proposal:{title:'Teste',scope:'Teste'}})}}]})});
 assert.equal(r.proposal,undefined);
});

test('a yes response to a new question is not swallowed by quote acknowledgement',async()=>{
 let called=false;
 const r=await generateReply({...common,history:[{author_role:'client',body:'Sim'}],proposalEnabled:true,existingProposal:{id:'test',status:'DRAFT'},fetcher:async()=>{called=true;return Response.json({choices:[{message:{content:'{"reply":"Entendi.","sector":null,"proposal":null}'}}]})}});
 assert.equal(called,true);assert.equal(r.reply,'Entendi.');
});
