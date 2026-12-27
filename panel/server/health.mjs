import {allowed,origins,db,apikey} from './site-help.mjs';
import {randomUUID} from 'node:crypto';
const send=(code,data)=>Response.json(data,{status:code,headers:{'Cache-Control':'private, no-store'}});
const seed=[
 {id:'central',kind:'release',title:'Central de status e avisos',body:'Consulte os serviços, acompanhe incidentes e veja o histórico de melhorias nesta página.',service:'site',state:'info',date:'2026-12-27',published:true},
 {id:'support',kind:'release',title:'Suporte inteligente e plano personalizado',body:'Tire dúvidas no chat, chame a equipe ou solicite uma proposta conforme o volume de atendimento da sua empresa.',service:'site',state:'info',date:'2026-12-27',published:true}
];
export function metaState(xml){
 const titles=[...xml.matchAll(/<item\b[^>]*>[\s\S]*?<title>([\s\S]*?)<\/title>/gi)].map(m=>m[1].replace(/<!\[CDATA\[|\]\]>/g,'').trim());
 if(!/<rss\b/i.test(xml)||!/<\/rss>/i.test(xml)||titles.length!==(xml.match(/<item\b/gi)||[]).length)return 'unknown';
 if(!titles.length)return /<channel>[\s\S]*?<title>WhatsApp Business (?:Platform|API) Status<\/title>[\s\S]*?<\/channel>/i.test(xml)?'clear':'unknown';
 if(titles.some(t=>/^\[(investigating|identified|monitoring|ongoing|disruption|active|unresolved|update)/i.test(t)))return 'warn';
 return titles.every(t=>/^\[resolved\]/i.test(t))?'clear':'unknown'
}
export async function measure(get=fetch,env=process.env){
 const probe=async(url,headers,parse)=>{
  try{
   const r=await get(url,{headers,signal:AbortSignal.timeout(4800),redirect:'follow'});
   if(r.status>=500||r.status===429)return 'warn';
   if(!r.ok)return 'unknown';
   return await parse(r)
  }catch{return 'unknown'}
 };
 const feed=async path=>probe('https://metastatus.com/outage-events-feed-'+path+'.rss',{Accept:'application/rss+xml, application/xml, text/xml'},async r=>metaState(await r.text()));
 const whatsapp=async()=>{const first=await feed('whatsapp-business-api');return first==='unknown'?feed('waba'):first};
 const model=env.OPENAI_MODEL||'gpt-4o-mini';
 const [data,ai,meta]=await Promise.all([
  probe(db+'/rest/v1/exe_plans?select=name&active=eq.true&limit=1',{apikey},async r=>Array.isArray(await r.json())?'ok':'unknown'),
  env.OPENAI_API_KEY?probe('https://api.openai.com/v1/models/'+encodeURIComponent(model),{Authorization:'Bearer '+env.OPENAI_API_KEY},async r=>(await r.json()).id?'ok':'unknown'):'unknown',
  whatsapp()
 ]);
 return {data,ai,meta,at:Date.now()}
}
export async function serve(req,store,auth=allowed,check=measure){
 const admin=req.method==='POST';
 if(admin){
  if(!origins.includes(req.headers.get('origin'))||!req.headers.get('content-type')?.startsWith('application/json')||!await auth(req))return send(403,{});
 }else if(req.method!=='GET')return send(405,{});
 const old=await store.getWithMetadata('news',{type:'json'});
 let items=old?.data.items??seed,version=old?.data.version??0;
 if(!admin){
  let checks=await store.get('checks-v2',{type:'json'});
  if(!checks||Date.now()-checks.at>=300000){
   checks=await check();
   await store.setJSON('checks-v2',checks)
  }
  return send(200,{checks,items:items.filter(i=>i.published)})
 }
 const input=await req.json().catch(()=>null);
 if(!input)return send(400,{});
 if(input.op==='list')return send(200,{items,version});
 if(input.version!==version)return send(409,{});
 const {id,kind,state,service,published,op}=input;
 const prior=items.find(i=>i.id===id);
 if(id&&!prior)return send(404,{});
 if(op==='delete'&&prior)items=items.filter(i=>i!==prior);
 else if(op==='save'){
  const title=typeof input.title==='string'&&input.title.trim(),body=typeof input.body==='string'&&input.body.trim();
  if(!title||!body||title.length>110||body.length>1800||typeof published!=='boolean'||!['notice','release','incident'].includes(kind)||!['site','panel','ai','meta','data','all'].includes(service)||!(kind==='incident'?['warn','down','maintenance','resolved']:['info']).includes(state))return send(400,{});
  if(!prior&&items.length>=200)return send(422,{});
  const date=new Date().toISOString();
  items=[{id:prior?.id||randomUUID(),title,body,kind,service,state,published,date},...items.filter(i=>i!==prior)]
 }else return send(400,{});
 const result=await store.setJSON('news',{items,version:version+1},old?{onlyIfMatch:old.etag}:{onlyIfNew:true});
 return result.modified?send(200,{items,version:version+1}):send(409,{})
}
