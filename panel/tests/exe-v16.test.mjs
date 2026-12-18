import test from 'node:test';
import assert from 'node:assert/strict';
import {generateReply} from '../server/luiza-engine.mjs';
import {recentImageInput,recentImageReference} from '../server/wa-worker.mjs';
const defaults={preferences:{company_name:'Teste',assistant_name:'Clara',conversation_style:'natural'},catalog:[],knowledge:[],key:'mock',model:'mock'};
const result=(reply,sector=null)=>Response.json({choices:[{message:{content:JSON.stringify({reply,sector})}}]});
test('digital identity is honest on direct questions, not repeated on every greeting',async()=>{
 for(const body of ['Você é uma IA?', 'Vc é humana?', 'Estou falando com um robô?', 'Você é uma pessoa real?']){
  const x=await generateReply({...defaults,history:[{author_role:'client',body}],fetcher:()=>{throw Error('unnecessary model')}});
  assert.match(x.reply,/assistente de IA/);assert.match(x.reply,/Clara/);
 }
 const greeting=await generateReply({...defaults,history:[{author_role:'client',body:'Oi'}],fetcher:()=>{throw Error('unnecessary model')}});
 assert.match(greeting.reply,/Aqui é Clara, da Teste/);
 assert.doesNotMatch(greeting.reply,/digital|virtual|assistente/i);
});
test('explicit human request goes to support',async()=>{
 const x=await generateReply({...defaults,history:[{author_role:'client',body:'Quero falar com uma pessoa real'}],fetcher:()=>{throw Error('unnecessary model')}});
 assert.equal(x.sector,'SUPORTE');
});
test('company style and emoji preference are provided to the model',async()=>{
 const x=await generateReply({...defaults,preferences:{...defaults.preferences,conversation_style:'formal',reply_emoji:true},history:[{author_role:'client',body:'Quero entender seus serviços'}],fetcher:async(_url,opts)=>{
  const p=JSON.parse(opts.body).messages[0].content;assert.match(p,/Formal e cordial/);assert.match(p,/Emojis ocasionais/);assert.match(p,/Nunca alegue ser humana/);return result('Com prazer. Qual serviço você procura?');
 }});assert.match(x.reply,/Com prazer/);
});
test('duplicate question gets a single revision',async()=>{
 let n=0;const x=await generateReply({...defaults,history:[{author_role:'client',body:'O Instagram também'},{author_role:'ai',body:'Quais recursos você quer na sua página?'}],fetcher:async(_url,opts)=>{
  n++;return result(n===1?'Quais recursos você quer na sua página?':'Certo, incluiremos o Instagram. Você já tem uma identidade visual?');
 }});assert.equal(n,2);assert.match(x.reply,/Instagram/);
});
test('image input really reaches vision request as a private data URL',async()=>{
 const image='data:image/png;base64,iVBORw0KGgo=';
 const x=await generateReply({...defaults,imageInput:image,history:[{author_role:'client',body:'[Imagem]'}],fetcher:async(_url,opts)=>{
  const b=JSON.parse(opts.body);const content=b.messages[1].content;
  assert.ok(Array.isArray(content));assert.equal(JSON.parse(content[0].text).received_image,true);assert.equal(content[1].image_url.url,image);return result('A imagem está pouco nítida.');
 }});
 assert.equal(x.reply,'A imagem está pouco nítida.');
});
test('unavailable image remains honest; external media URL never reaches model',async()=>{
 const x=await generateReply({...defaults,imageInput:'https://evil.invalid/x',history:[{author_role:'client',body:'[Imagem]'}],fetcher:()=>{throw Error('unnecessary model')}});
 assert.match(x.reply,/Não consigo visualizar/);
});
test('image lookup is bounded to current conversation burst and matched channel',async()=>{
 const history=[{author_role:'client',body:'Veja esta referência',created_at:'2026-12-10T12:00:02Z'},{author_role:'client',body:'[Imagem]',wa_image_id:'1234567890',created_at:'2026-12-10T12:00:00Z'},{author_role:'ai',body:'Olá'}];
 const channel={phone_number_id:'9876543210',status:'active',channel_token:'test-only'};
 assert.equal(recentImageReference(history,channel.phone_number_id).image_id,'1234567890');
 let hits=0;assert.equal(await recentImageInput(history,channel.phone_number_id,[{...channel,phone_number_id:'1111111111'}],async()=>{hits++;throw Error('forbidden')}),null);assert.equal(hits,0);
 const url='https://api.coexy.com.br/functions/v1/meta-proxy/lookaside/example';
 const image=await recentImageInput(history,channel.phone_number_id,[channel],async(u)=>u===url?new Response(new Uint8Array([255,216,255,217]),{headers:{'content-type':'image/jpeg'}}):Response.json({url,mime_type:'image/jpeg',file_size:4}));
 assert.equal(image,'data:image/jpeg;base64,/9j/2Q==');
 assert.equal(recentImageReference([{author_role:'client',body:'Olá',created_at:'2026-12-10T13:00:00Z'},...history],channel.phone_number_id),null);
});
