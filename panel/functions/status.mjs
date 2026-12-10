// Platform-owner-only technical configuration. Never return credentials.
const URL="https://zbqyqdabnsgptgnffoum.supabase.co",KEY="sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY";
import {webhookConfiguration} from '../server/coexy-webhook.mjs';
import {sendingEnabled} from '../server/coexy-api.mjs';
const reply=(code,data)=>new Response(JSON.stringify(data),{status:code,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export function createStatusHandler({env=process.env,fetcher=fetch}={}){
 return async function(req){
  if(req.method!=='GET')return reply(405,{error:'method_not_allowed'});
  const auth=req.headers.get('authorization')||'',service=env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if(!/^Bearer [A-Za-z0-9._-]{20,8192}$/.test(auth))return reply(401,{error:'unauthorized'});
  if(!service)return reply(503,{error:'verification_unavailable'});
  try{
   const user=await fetcher(URL+'/auth/v1/user',{headers:{apikey:KEY,Authorization:auth},redirect:'error',signal:AbortSignal.timeout(6000)});
   if(!user.ok){await user.body?.cancel();return reply(401,{error:'unauthorized'});}
   const actor=(await user.json()).id;
   if(!/^[0-9a-f-]{36}$/i.test(actor||''))return reply(401,{error:'unauthorized'});
   const access=await fetcher(URL+'/rest/v1/rpc/exe_manage',{method:'POST',headers:{apikey:service,...(service.startsWith('eyJ')?{Authorization:'Bearer '+service}:{}),'Content-Type':'application/json'},body:JSON.stringify({p_actor:actor,p_action:'access',p_data:{}}),redirect:'error',signal:AbortSignal.timeout(6000)});
   if(!access.ok){await access.body?.cancel();return reply(403,{error:'forbidden'});}
   if((await access.json())?.owner!==true)return reply(403,{error:'forbidden'});
   return reply(200,{coexyConfigured:Boolean(env.COEXY_API_KEY?.trim()),openaiConfigured:Boolean(env.OPENAI_API_KEY?.trim()),serviceConfigured:true,webhook:webhookConfiguration(env),sendEnabled:sendingEnabled(env)});
  }catch{return reply(503,{error:'verification_unavailable'});}
 };
}
export default createStatusHandler();
