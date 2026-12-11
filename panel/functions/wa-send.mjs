import {observeQueueDrain} from '../server/queue-observability.mjs';
const URL="https://zbqyqdabnsgptgnffoum.supabase.co", KEY="sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY";
import {sendingEnabled} from '../server/coexy-api.mjs';
import {drainQueue} from '../server/wa-worker.mjs';
const reply=(code,data)=>new Response(JSON.stringify(data),{status:code,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
export default async function handler(req,context){
 if(req.method!=='POST')return reply(405,{message:'Método não permitido.'});
 if(!sendingEnabled())return reply(409,{message:'Envio WhatsApp ainda não habilitado no servidor.'});
 const auth=req.headers.get('authorization')||'';if(!/^Bearer [A-Za-z0-9._-]{20,4096}$/.test(auth))return reply(401,{message:'Entre novamente.'});
 let x;try{const raw=await req.text();if(raw.length>18000)return reply(413,{message:'Mensagem muito grande.'});x=JSON.parse(raw)}catch{return reply(400,{message:'Dados inválidos.'})}
 if(!uuid(x?.thread_id)||!uuid(x?.request_id)||typeof x?.body!=='string'||!x.body.trim()||x.body.trim().length>3500)return reply(400,{message:'Mensagem inválida (até 3500 caracteres).'});
 try{
  const r=await fetch(URL+'/rest/v1/rpc/luiza_wa_enqueue',{method:'POST',headers:{apikey:KEY,Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({p_thread:x.thread_id,p_body:x.body.trim(),p_request:x.request_id}),signal:AbortSignal.timeout(8000)});
  if(!r.ok){let data;try{data=await r.json()}catch{};return reply(r.status===401?401:r.status===403?403:409,{message:data?.message==='whatsapp_24h_window_closed'?'A janela de 24 horas encerrou. Aguarde uma nova mensagem do cliente.':r.status===403?'Somente o responsável pode enviar mensagens.':'Não foi possível colocar a mensagem na fila.'})}
  const id=await r.json();if(id!==x.request_id)return reply(503,{message:'Fila não confirmada.'});
  if(typeof context?.waitUntil==='function')context.waitUntil(observeQueueDrain('manual',()=>drainQueue()));
  return reply(202,{state:'queued',id});
 }catch{return reply(503,{message:'Servidor indisponível. Tente novamente com a mesma mensagem.'})}
}
