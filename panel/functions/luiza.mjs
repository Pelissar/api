import {generateReply} from '../server/luiza-engine.mjs';
const URL="https://zbqyqdabnsgptgnffoum.supabase.co", KEY="sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY";
const reply=(code,obj)=>new Response(JSON.stringify(obj),{status:code,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const sectors=['FINANCEIRO','TECNICO','SUPORTE'];
function params(o){return new URLSearchParams(o).toString()}
async function call(path,credential,opts={}){const {apiKey=KEY,bearer=credential}=opts;const r=await fetch(URL+path,{method:opts.method||'GET',headers:{apikey:apiKey,Authorization:'Bearer '+bearer,Accept:'application/json',...(opts.body?{'Content-Type':'application/json'}:{})},...(opts.body?{body:JSON.stringify(opts.body)}:{}),signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error('db_'+r.status);return r.json()}
const list=(t,q,credential,opts)=>call('/rest/v1/'+t+'?'+params(q),credential,opts);
export default async function handler(req){
 if(req.method!=='POST')return reply(405,{message:'Método não permitido.'});
 const auth=req.headers.get('authorization')||'';
 if(!/^Bearer [A-Za-z0-9._-]{20,4096}$/.test(auth))return reply(401,{message:'Entre novamente.'});
 const token=auth.slice(7);
 let body;try{const raw=await req.text();if(raw.length>16000)return reply(413,{message:'Requisição muito grande.'});body=JSON.parse(raw)}catch{return reply(400,{message:'Dados inválidos.'})}
 const preview=body?.mode==='preview';
 if(!body||(!preview&&(!uuid(body.thread_id)||!['draft','auto'].includes(body.mode)))||(preview&&(typeof body.prompt!=='string'||!body.prompt.trim()||body.prompt.length>1600)))return reply(400,{message:'Dados inválidos.'});
 try{
  const user=await call('/auth/v1/user',token);
  if(!uuid(user.id))return reply(401,{message:'Sessão inválida.'});
  const profiles=await list('luiza_accounts',{select:'user_id,tenant_id,role,sector,active',user_id:'eq.'+user.id,limit:'1'},token);
  const actor=profiles[0];if(!actor?.active)return reply(403,{message:'Acesso não autorizado.'});
  const auto=body.mode==='auto';
  if(preview&&actor.role!=='admin'||auto&&actor.role!=='client'||!preview&&!auto&&!['admin','team'].includes(actor.role))return reply(403,{message:'Acesso não autorizado.'});
  let thread=null;
  if(!preview){
   [thread]=await list('luiza_threads',{select:'id,tenant_id,customer_id,channel,sector,ai_paused,status,assigned_to',id:'eq.'+body.thread_id,limit:'1'},token);
   if(!thread||thread.tenant_id!==actor.tenant_id||(auto&&thread.channel!=='web')||['RESOLVED','CLOSED'].includes(thread.status))return reply(403,{message:'Atendimento não autorizado.'});
   if(auto&&(thread.customer_id!==user.id||thread.assigned_to||!((thread.sector==='ATENDIMENTO'&&!thread.ai_paused)||(thread.status==='TRANSFERRED'&&['FINANCEIRO','TECNICO','SUPORTE'].includes(thread.sector)))))return reply(200,{state:'skipped'});
   if(!auto&&(thread.assigned_to!==user.id||(thread.sector==='ATENDIMENTO'&&actor.role!=='admin')||!thread.ai_paused||(actor.role==='team'&&actor.sector!==thread.sector)))return reply(403,{message:'Assuma a conversa encaminhada antes de solicitar sugestões.'});
  }
  const key=process.env.OPENAI_API_KEY?.trim();
  const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!key?.trim()){if(auto)return reply(200,{state:'skipped'});return reply(409,{message:'Cadastre OPENAI_API_KEY no servidor.'})}
  if(auto&&!service?.trim())return reply(200,{state:'skipped'});
  const credential=auto?service:token,options=auto?{apiKey:service,bearer:service}:{};
  const contract=await call('/rest/v1/rpc/exe_subscription',token,{method:'POST',body:{action:'read'}});
  if(!contract?.level||contract.status!=='ACTIVE'||contract.used>=contract.quota)return auto?reply(200,{state:'skipped'}):reply(403,{message:'Verifique o plano e a franquia em Meu plano.'});
  const [preferences]=await list('luiza_preferences',{select:'assistant_name,assistant_title,company_name,tone,instructions,ai_enabled,auto_web_enabled,greeting_policy,response_style,unknown_policy,handoff_rules,business_hours,max_reply_chars,conversation_style,reply_emoji',tenant_id:'eq.'+actor.tenant_id,limit:'1'},credential,options);
  if(!preferences||(!preview&&(!preferences.ai_enabled||auto&&!preferences.auto_web_enabled)))return auto?reply(200,{state:'skipped'}):reply(409,{message:'Ative as sugestões no menu Luiza IA.'});
  let source=null;
  if(auto){source=await call('/rest/v1/rpc/luiza_ai_claim',service,{...options,method:'POST',body:{p_thread:thread.id,p_user:user.id}});if(!source)return reply(200,{state:'skipped'})}
  const [history,catalog,knowledge]=await Promise.all([
    preview?Promise.resolve([{author_role:'client',body:body.prompt.trim()}]):list('luiza_messages',{select:'id,author_role,author_name,body,created_at',thread_id:'eq.'+thread.id,internal:'eq.false',order:'created_at.desc,id.desc',limit:'24'},credential,options),
    contract.level<2?[]:list('luiza_catalog',{select:'kind,name,sku,category,description,details,price,stock,lead_time,sector',tenant_id:'eq.'+actor.tenant_id,active:'eq.true',order:'updated_at.desc',limit:'500'},credential,options),
    list('luiza_knowledge',{select:'title,content',tenant_id:'eq.'+actor.tenant_id,active:'eq.true',order:'updated_at.desc',limit:'200'},credential,options)
  ]);
  if(!history.length||auto&&history[0].id!==source)return reply(200,{state:'skipped'});
  // Only retrieve the authorized conversation after the existing ownership checks.
  // Memory must never prevent a reply; service access is not exposed to the browser.
  const memory=!preview&&thread&&service?.trim()?await call('/rest/v1/rpc/exe_recall_context',service,{apiKey:service,bearer:service,method:'POST',body:{p_thread:thread.id,p_tenant:actor.tenant_id,p_query:String(history.find(m=>m.author_role==='client')?.body||'').slice(0,1600),p_exclude:history.map(m=>m.id).filter(Boolean)}}).catch(()=>[]):[];
  const {reply:generated,sector:requestedSector}=await generateReply({preferences,history,catalog,knowledge,memory,channel:thread?.channel||'web',pendingSector:auto&&thread?.status==='TRANSFERRED'?thread.sector:null,key});
  const sector=contract.level<2&&requestedSector?'SUPORTE':requestedSector;
  if(!auto)return reply(200,{reply:generated,sector});
  const saved=await call('/rest/v1/rpc/luiza_ai_finish',service,{...options,method:'POST',body:{p_thread:thread.id,p_source:source,p_body:generated,p_sector:sector}});
  return reply(200,{state:saved?'replied':'skipped'});
 }catch(e){return reply(503,{message:'O serviço da Luiza está temporariamente indisponível. O atendimento permanece registrado.'})}
}
