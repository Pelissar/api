import {brcode} from './brcode.mjs';
import {png} from './png.mjs';
// A random bearer capability is scoped to one approved, unexpired order.
// The server never accepts a CPF, amount, recipient or redirect from a URL.
const url=Deno.env.get('SUPABASE_URL');
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
Deno.serve(async (req:Request)=>{
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
 const missing=()=>new Response(null,{status:404,headers});
 const m=new URL(req.url).pathname.match(/\/([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})\.png$/);
 if(!key||!url||!m||!['GET','HEAD'].includes(req.method))return missing();
 try{
  const r=await fetch(url+'/rest/v1/rpc/exe_pix_qr',{method:'POST',headers:{Authorization:'Bearer '+key,apikey:key,'Content-Type':'application/json'},body:JSON.stringify({p_token:m[1]}),redirect:'error',signal:AbortSignal.timeout(5000)});
  if(!r.ok)return missing();
  const data=await r.json();
  if(!data)return missing();
  const image=await png(brcode(data));
  return new Response(req.method==='HEAD'?null:image,{headers:{...headers,'Content-Type':'image/png','Content-Length':String(image.length)}});
 }catch{return missing()}
});
