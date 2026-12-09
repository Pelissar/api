const URL="https://zbqyqdabnsgptgnffoum.supabase.co", KEY="sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY";
const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default async function handler(req){
 if(req.method!=='GET')return reply(405,{error:'method_not_allowed'});
 const auth=req.headers.get('authorization')||'';
 if(!/^Bearer [A-Za-z0-9._-]{20,4096}$/.test(auth))return reply(401,{error:'unauthorized'});
 const headers={apikey:KEY,Authorization:auth};
 try{
  const u=await fetch(URL+'/auth/v1/user',{headers,signal:AbortSignal.timeout(6000)});
  if(!u.ok)return reply(401,{error:'unauthorized'});
  const t=await fetch(URL+'/rest/v1/Tenant?select=id&slug=eq.default&limit=1',{headers,signal:AbortSignal.timeout(6000)});
  if(!t.ok)return reply(403,{error:'forbidden'});
  const data=await t.json();
  if(!Array.isArray(data)||data.length!==1)return reply(403,{error:'forbidden'});
  return reply(200,{coexyConfigured:Boolean(process.env.COEXY_API_KEY?.trim()),openaiConfigured:Boolean(process.env.OPENAI_API_KEY?.trim())});
 }catch{return reply(503,{error:'verification_unavailable'})}
}
