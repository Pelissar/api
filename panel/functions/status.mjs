const URL="https://zbqyqdabnsgptgnffoum.supabase.co",KEY="sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY";
import {checkOpenAI,checkSupabase,checkCoexy} from './checks.mjs';
import {webhookConfiguration} from '../server/coexy-webhook.mjs';
import {inspectCoexy,sendingEnabled} from '../server/coexy-api.mjs';
const reply=(code,data)=>new Response(JSON.stringify(data),{status:code,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default async function handler(req){
 if(!['GET','POST'].includes(req.method))return reply(405,{error:'method_not_allowed'});
 const auth=req.headers.get('authorization')||'';
 if(!/^Bearer [A-Za-z0-9._-]{20,4096}$/.test(auth))return reply(401,{error:'unauthorized'});
 const headers={apikey:KEY,Authorization:auth};
 try{
  const u=await fetch(URL+'/auth/v1/user',{headers,signal:AbortSignal.timeout(6000)});
  if(!u.ok)return reply(401,{error:'unauthorized'});
  const data=await u.json();const id=encodeURIComponent(data.id);
  const t=await fetch(URL+'/rest/v1/luiza_accounts?select=role,active,tenant_id&user_id=eq.'+id+'&limit=1',{headers,signal:AbortSignal.timeout(6000)});
  if(!t.ok)return reply(403,{error:'forbidden'});
  const a=await t.json();if(!Array.isArray(a)||a[0]?.role!=='admin'||!a[0]?.active)return reply(403,{error:'forbidden'});
  if(req.method==='POST'){
   const model=process.env.OPENAI_MODEL?.trim()||'gpt-4o-mini';
   const cr=await fetch(URL+'/rest/v1/luiza_coexy_channels?select=phone_number_id,enabled&tenant_id=eq.'+encodeURIComponent(a[0].tenant_id),{headers,signal:AbortSignal.timeout(6000)});
   if(!cr.ok)return reply(503,{error:'channel_mapping_unavailable'});
   const authorized=await cr.json();
   const [openai,supabase,coexy]=await Promise.all([checkOpenAI(process.env.OPENAI_API_KEY,model),checkSupabase(URL,process.env.SUPABASE_SERVICE_ROLE_KEY,a[0].tenant_id),inspectCoexy(process.env.COEXY_API_KEY,authorized)]);
   return reply(200,{openai,supabase,coexy,checkedAt:new Date().toISOString()});
  }
  return reply(200,{coexyConfigured:Boolean(process.env.COEXY_API_KEY?.trim()),openaiConfigured:Boolean(process.env.OPENAI_API_KEY?.trim()),serviceConfigured:Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),webhook:webhookConfiguration(),sendEnabled:sendingEnabled()});
 }catch{return reply(503,{error:'verification_unavailable'})}
}
