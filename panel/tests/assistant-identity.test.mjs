import test from 'node:test';
import assert from 'node:assert/strict';
import {generateReply} from '../server/luiza-engine.mjs';
test('configured assistant name and role are passed to model',async()=>{
 const answer=await generateReply({preferences:{company_name:'Empresa',assistant_name:'Clara',assistant_title:'Comercial'},history:[{author_role:'client',body:'Gostaria de saber sobre os serviços'}],catalog:[],knowledge:[],key:'mock',model:'mock',fetcher:async(_url,opts)=>{
  const prompt=JSON.parse(opts.body).messages[0].content;
  assert.match(prompt,/identidade configurada pela empresa é "Clara"; cargo "Comercial"/);
  return new Response(JSON.stringify({choices:[{message:{content:'{"reply":"Olá, sou Clara, atendente virtual.","sector":null}'}}]}));
 }});
 assert.equal(answer.sector,null);
});
