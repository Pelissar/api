import test from 'node:test';
import assert from 'node:assert/strict';
import {generateReply,quickReply} from '../server/luiza-engine.mjs';
test('configured assistant name and role are passed to model',async()=>{
 const answer=await generateReply({preferences:{company_name:'Empresa',assistant_name:'Clara',assistant_title:'Comercial'},history:[{author_role:'client',body:'Gostaria de saber sobre os serviços'}],catalog:[],knowledge:[],key:'mock',model:'mock',fetcher:async(_url,opts)=>{
  const prompt=JSON.parse(opts.body).messages[0].content;
  assert.match(prompt,/identidade configurada pela empresa é "Clara"; cargo "Comercial"/);
  return new Response(JSON.stringify({choices:[{message:{content:'{"reply":"Olá, sou Clara, atendente virtual.","sector":null}'}}]}));
 }});
 assert.equal(answer.sector,null);
 assert.equal(answer.reply,'Aqui é Clara, da Empresa.');
});

const pref={assistant_name:'Luiza',company_name:'Pelissar Software'};
const article={title:'Portfólio — EXE AI',content:'https://pelissarsoftware.site/ https://pelissarsoftware.site/portfolio/ https://exeai26.netlify.app/ https://exeai26.netlify.app/demo'};
const msg=(body,author_role='client')=>({author_role,body});
function fast(body,opts={}){return quickReply({history:[msg(body)],preferences:pref,knowledge:[article],...opts})}
test('only approved links for the right company, without a model call',()=>{
 for(const [query,url] of [['Me manda o link do site de vocês','https://pelissarsoftware.site/'],['Quero ver o portfólio','https://pelissarsoftware.site/portfolio/'],['Me passa o site da EXE AI','https://exeai26.netlify.app/'],['Tem uma imagem da EXE AI?','https://exeai26.netlify.app/demo']]){
  assert.ok(fast(query).reply.endsWith(url));
  assert.equal(fast(query,{knowledge:[]}),null);
  assert.equal(fast(query,{preferences:{company_name:'Outra'}}),null);
 }
 for(const q of ['Quanto custa o site de vocês?', 'Não manda o link da EXE AI', 'Me manda o link de pagamento da EXE AI','Quero fazer um site para minha loja virtual'])assert.equal(fast(q),null);
});
test('short replies and identity checks keep the conversation natural',()=>{
 assert.match(fast('Oi, tudo joia?').reply,/Aqui é Luiza, da Pelissar Software/);
 assert.match(fast('Oi, vc é uma IA?').reply,/assistente de IA/);
 assert.equal(fast('vlw').reply,'Por nada!');
 assert.doesNotMatch(fast('',{history:[msg('Boa noite'),msg('Oi, aqui é Luiza','ai')]}).reply,/Luiza|digital|virtual/);
 assert.equal(fast('',{history:[msg('Oi'),msg('Quero um ERP')]}),null);
});
test('drop redundant virtual introductions but keep the actual product answer',async()=>{
 const x=await generateReply({preferences:pref,history:[msg('Como funciona a loja virtual?')],catalog:[],knowledge:[],key:'test',model:'mock',fetcher:async()=>Response.json({choices:[{message:{content:JSON.stringify({reply:'Olá! Sou a Luiza, assistente virtual da Pelissar Software. Sua loja virtual pode receber pedidos.',sector:null})}}]})});
 assert.equal(x.reply,'Sua loja virtual pode receber pedidos.');
});
