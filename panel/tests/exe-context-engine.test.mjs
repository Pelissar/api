// Integration tests: run inside the complete patched checkout, with a mocked model.
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateReply} from '../server/luiza-engine.mjs';
const client=body=>({author_role:'client',body});
const ai=body=>({author_role:'ai',body});
const common={preferences:{company_name:'Empresa teste',assistant_name:'Eva',max_reply_chars:1200},catalog:[{name:'Auto Pro',sku:'AP-100',price:120,stock:0},{name:'FOODNEX',price:220}],knowledge:[{title:'Garantia',content:'Consultar equipe.'}],key:'test',model:'mock'};
function model(assertInput){return async(_url,opts)=>{const {messages}=JSON.parse(opts.body);const data=JSON.parse(messages[1].content);assertInput(data,messages[0].content);return Response.json({choices:[{message:{content:'{"reply":"Vou conferir essa informação.","sector":null}'}}]});};}
test('patched engine passes current matching product and commercial values to model',async()=>{const r=await generateReply({...common,history:[client('Qual é o preço do AP-100?')],fetcher:model((d,p)=>{assert.equal(d.catalog.length,1);assert.equal(d.catalog[0].name,'Auto Pro');assert.equal(d.catalog[0].price,120);assert.equal(d.catalog[0].stock,0);assert.match(p,/seleções parciais por relevância/)})});assert.match(r.reply,/conferir/)});
test('patched engine uses the immediately preceding subject for short questions',async()=>{await generateReply({...common,history:[client('E o preço?'),ai('Sobre o Auto Pro')],fetcher:model(d=>assert.deepEqual(d.catalog.map(x=>x.name),['Auto Pro']))})});
test('patched engine keeps latest and older memory separate and excludes private notes',async()=>{await generateReply({...common,history:[client('Qual o preço do FOODNEX?'),{...ai('NOTA-PRIVADA-DE-TESTE'),internal:true},client('Auto Pro')],memory:[{role:'client',message:'Assunto antigo'}],fetcher:model(d=>{assert.deepEqual(d.catalog.map(x=>x.name),['FOODNEX']);assert.ok(d.current_customer_messages.includes('Qual o preço do FOODNEX?'));assert.equal(d.historical_context[0].message,'Assunto antigo');assert.ok(!JSON.stringify(d.conversation).includes('NOTA-PRIVADA-DE-TESTE'))})})});
test('local greeting avoids a model request',async()=>{const r=await generateReply({...common,history:[client('Olá')],fetcher:()=>{throw Error('unexpected request')}});assert.match(r.reply,/Eva/)});
