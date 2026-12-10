import {createHmac} from 'node:crypto';
import {generateReply} from '../server/luiza-engine.mjs';

const DB='https://zbqyqdabnsgptgnffoum.supabase.co';
const ORIGINS=new Set(['https://pelissarsoftware.site','https://www.pelissarsoftware.site','https://pelissarsoft.netlify.app']);
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const TOKEN=/^[a-f0-9]{64}$/;
const PUBLIC_KNOWLEDGE=[
 {title:'Pelissar Software',content:'Desenvolvimento de sites profissionais, software personalizado, sistemas empresariais, aplicativos, lojas e cardápios digitais, automação e consultoria em segurança digital. Projetos sob medida, orçamento mediante avaliação do escopo. Site oficial https://pelissarsoftware.site/.'},
 {title:'Auto Pro',content:'Pelissar Auto Pro é um software de gestão para oficinas mecânicas, disponível para comercialização. Consulte demonstração, licença e valor com a equipe.'},
 {title:'ORYON ERP Fiscal',content:'ORYON ERP Fiscal está em desenvolvimento; recursos fiscais dependem de homologação e configuração. Não afirme que emissão fiscal está disponível em produção.'},
 {title:'FoodNex',content:'FoodNex é um PDV para restaurantes em desenvolvimento, com gestão de pedidos, mesas e cardápio digital. Não prometa disponibilidade ou datas de lançamento.'},
 {title:'Orçamento e atendimento',content:'Orçamentos personalizados no formulário do site. Contato comercial WhatsApp (18) 92008-7819. Se desejar falar com uma pessoa, encaminhe para SUPORTE. Não invente valores, descontos, prazos, estoque ou ações realizadas.'}
];
const msg={
 missing:'Ainda não há uma conversa.',expired:'Esta sessão expirou. Inicie outra conversa.',
 closed:'O atendimento foi encerrado. Inicie outro se precisar.',limited:'Limite temporário de mensagens atingido. Aguarde ou utilize o WhatsApp comercial.'
};
export const config={rateLimit:{windowLimit:40,windowSize:60,aggregateBy:['ip','domain']}};
function response(origin,status,data){
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Origin','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'};
 if(ORIGINS.has(origin))headers['Access-Control-Allow-Origin']=origin;
 return new Response(status===204?null:JSON.stringify(data),{status,headers});
}
export function validateSiteRequest(p){
 if(!p||typeof p!=='object'||Array.isArray(p)||typeof p.session!=='string'||!TOKEN.test(p.session)||!['read','send'].includes(p.action))return null;
 if(p.action==='read')return{action:'read',session:p.session};
 if(typeof p.request_id!=='string'||!UUID.test(p.request_id)||typeof p.human!=='boolean'||typeof p.message!=='string')return null;
 const message=p.human?'Quero falar com um atendente humano.':p.message.trim();
 if(!message||message.length>1600||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(message))return null;
 return{action:'send',session:p.session,request_id:p.request_id,message,human:p.human};
}
async function readBody(req){
 if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')||!req.body)throw Error('invalid_body');
 if(Number(req.headers.get('content-length')||0)>8192)throw Error('invalid_body');
 const reader=req.body.getReader();let bytes=0;const chunks=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>8192){await reader.cancel();throw Error('invalid_body');}chunks.push(value);}}
 finally{reader.releaseLock();}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
}
function safeChat(c){
 if(!c||typeof c.status!=='string'||typeof c.sector!=='string'||!Array.isArray(c.messages))return null;
 return{status:c.status,sector:c.sector,assigned_name:typeof c.assigned_name==='string'?c.assigned_name.slice(0,120):null,paused:c.paused===true,messages:c.messages.filter(m=>m&&UUID.test(m.id)&&['ai','client','admin','team','system'].includes(m.author_role)&&typeof m.body==='string'&&typeof m.author_name==='string'&&typeof m.created_at==='string').map(m=>({id:m.id,author_role:m.author_role,author_name:m.author_name.slice(0,120),body:m.body.slice(0,6000),created_at:m.created_at}))};
}
export function createSiteHandler({env=process.env,fetcher=fetch,generate=generateReply}={}){
 return async function handler(req,context={}){
  const origin=req.headers.get('origin')||'';
  if(!ORIGINS.has(origin))return response(origin,403,{message:'Origem não autorizada.'});
  if(req.method==='OPTIONS')return response(origin,204);
  if(req.method!=='POST')return response(origin,405,{message:'Método não permitido.'});
  let p;try{p=validateSiteRequest(await readBody(req));}catch{}
  if(!p)return response(origin,400,{message:'Confira os dados da mensagem.'});
  const service=env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if(!service)return response(origin,503,{message:'Atendimento temporariamente indisponível. Utilize o WhatsApp comercial.'});
  const hash=(type,value)=>createHmac('sha256',service).update('luiza-site-v1:'+type+':'+value).digest('hex');
  const sessionHash=hash('session',p.session),ipHash=hash('ip',typeof context.ip==='string'&&context.ip?context.ip:'unknown');
  async function db(path,payload){
   const headers={apikey:service,Accept:'application/json'};
   if(service.startsWith('eyJ'))headers.Authorization='Bearer '+service;
   if(payload)headers['Content-Type']='application/json';
   const r=await fetcher(DB+path,{method:payload?'POST':'GET',headers,...(payload?{body:JSON.stringify(payload)}:{}),redirect:'error',signal:AbortSignal.timeout(5500)});
   if(!r.ok){try{await r.body?.cancel();}catch{}throw Error('db_unavailable');}
   return r.json();
  }
  const rpc=(action,extra={})=>db('/rest/v1/rpc/luiza_site_chat',{p_action:action,p_hash:sessionHash,...extra});
  function result(row){
   const state=row?.state;
   if(!['ok','missing','expired','closed','limited'].includes(state))return response(origin,503,{message:'Atendimento temporariamente indisponível.'});
   return response(origin,state==='limited'?429:200,{state,chat:safeChat(row.chat),...(msg[state]?{message:msg[state]}:{})});
  }
  try{
   if(p.action==='read')return result(await rpc('read'));
   let saved=await rpc('send',{p_ip:ipHash,p_id:p.request_id,p_body:p.message,p_human:p.human});
   if(saved?.state!=='ok'||saved.generate!==true)return result(saved);
   const source=saved.source_id,thread=saved.thread_id;
   if(!UUID.test(source)||source!==p.request_id||!UUID.test(thread)||typeof saved.tenant_id!=='string')throw Error('invalid_claim');
   const initial=safeChat(saved.chat);
   if(!initial)throw Error('invalid_chat');
   const finish=(action,body=null,sector=null)=>rpc(action,{p_id:source,p_body:body,p_sector:sector});
   try{
    const key=env.OPENAI_API_KEY?.trim();
    if(!key)throw Error('openai_unavailable');
    const rows=await db('/rest/v1/luiza_preferences?'+new URLSearchParams({select:'assistant_name,assistant_title,company_name,tone,greeting_policy,response_style,unknown_policy,handoff_rules,max_reply_chars,ai_enabled,auto_site_enabled,conversation_style,reply_emoji',tenant_id:'eq.'+saved.tenant_id,limit:'1'}));
    const prefs=rows?.[0];
    if(!prefs?.ai_enabled||!prefs?.auto_site_enabled)throw Error('ai_disabled');
    const history=initial.messages.slice(-24).reverse();
    const answer=await generate({preferences:{...prefs,max_reply_chars:Math.min(Number(prefs.max_reply_chars)||1200,1200),instructions:'Atendimento público do site: use somente as informações públicas fornecidas. Não peça senhas, códigos de verificação, documentos ou dados de pagamento.'},history,catalog:[],knowledge:PUBLIC_KNOWLEDGE,channel:'web',key,model:env.OPENAI_MODEL||'gpt-4o-mini',fetcher,maxCompletionTokens:500});
    return result(await finish('finish',answer.reply,answer.sector));
   }catch{
    // Keep the actual saved customer message. Do not synthesize an AI reply.
    // The database checks ownership again before handing off.
    try{return result(await finish('fail'));}catch{return response(origin,200,{state:'ok',chat:initial,message:'Mensagem registrada. Não foi possível confirmar a resposta automática; solicite atendimento humano.'});}
   }
  }catch{return response(origin,503,{message:'Não foi possível confirmar a mensagem. Tente novamente.'});}
 };
}
export default createSiteHandler();
