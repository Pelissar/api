import test from 'node:test';
import assert from 'node:assert/strict';
import {generateReply} from '../server/luiza-engine.mjs';
test('pending sector stays assigned to its queue while Luiza answers',async()=>{
 const answer=await generateReply({preferences:{company_name:'Teste'},history:[{author_role:'client',body:'Outra dúvida'}],catalog:[],knowledge:[],pendingSector:'SUPORTE',key:'mock',model:'mock',fetcher:async(url,options)=>{
  const b=JSON.parse(options.body);assert.match(b.messages[0].content,/já foi encaminhada ao setor SUPORTE/);
  return new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({reply:'Posso te ajudar com isso.',sector:'FINANCEIRO'})}}]}));
 }});
 assert.equal(answer.reply,'Posso te ajudar com isso.');assert.equal(answer.sector,null);
});
