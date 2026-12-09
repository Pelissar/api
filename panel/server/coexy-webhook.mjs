import {createHmac,timingSafeEqual} from 'node:crypto';
export const MAX_BODY=524288;
const DB='https://zbqyqdabnsgptgnffoum.supabase.co';
function config(env){
 const secret=env.COEXY_WEBHOOK_SECRET||'';
 const header=(env.COEXY_WEBHOOK_SIGNATURE_HEADER||'').trim().toLowerCase();
 const format=(env.COEXY_WEBHOOK_SIGNATURE_FORMAT||'').trim();
 const service=(env.SUPABASE_SERVICE_ROLE_KEY||'').trim();
 const secretConfigured=secret.length>=16,headerConfigured=/^[a-z0-9-]{1,100}$/.test(header),formatConfigured=['hex','sha256-prefix','hex-or-prefix'].includes(format);
 return {secret,header,format,service,secretConfigured,headerConfigured,formatConfigured,ready:secretConfigured&&headerConfigured&&formatConfigured&&Boolean(service)};
}
export function webhookConfiguration(env=process.env){const c=config(env);return {secretConfigured:c.secretConfigured,headerConfigured:c.headerConfigured,formatConfigured:c.formatConfigured,ready:c.ready};}
export function verifySignature(raw,signature,secret,format){
 if(typeof signature!=='string'||!secret)return false;
 let value=signature.trim();
 if(format==='sha256-prefix'){if(!value.startsWith('sha256='))return false;value=value.slice(7)}
 else if(format==='hex-or-prefix'){if(value.startsWith('sha256='))value=value.slice(7)}
 else if(format!=='hex')return false;
 if(!/^[0-9a-fA-F]{64}$/.test(value))return false;
 return timingSafeEqual(createHmac('sha256',secret).update(raw).digest(),Buffer.from(value,'hex'));
}
async function readLimited(req){
 const declared=req.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX_BODY))throw Error('large');
 if(!req.body)throw Error('empty');
 const reader=req.body.getReader(),parts=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY)throw Error('large');parts.push(Buffer.from(value))}return Buffer.concat(parts,size)}
 finally{try{await reader.cancel()}catch{}}
}
const digits=(x,min,max)=>typeof x==='string'&&new RegExp('^\\d{'+min+','+max+'}$').test(x);
const str=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
function bodyText(m){
 const type=str(m.type,40);
 if(type==='text')return str(m.text?.body,6000);
 if(type==='button')return str(m.button?.text,6000)||'[Resposta a botão]';
 if(type==='interactive')return str(m.interactive?.button_reply?.title||m.interactive?.list_reply?.title,6000)||'[Resposta interativa]';
 const media={image:'Imagem',video:'Vídeo',document:'Documento',audio:'Áudio',sticker:'Figurinha',location:'Localização',contacts:'Contato',reaction:'Reação'};
 if(Object.hasOwn(media,type)){const cap=str(m[type]?.caption,5500);return '['+media[type]+']'+(cap?'\n'+cap:'')}
 return '[Mensagem não textual recebida]';
}
export function parseMeta(payload){
 if(!payload||payload.object!=='whatsapp_business_account'||!Array.isArray(payload.entry)||payload.entry.length>100)throw Error('payload');
 const items=[];let ignored=0;
 for(const e of payload.entry){
  if(!e||!Array.isArray(e.changes)||e.changes.length>100)throw Error('payload');
  for(const ch of e.changes){
   // Status updates and coexistence echoes are not incoming customer messages.
   if(ch?.field!=='messages'){ignored++;continue}
   const v=ch.value;if(!v||typeof v!=='object')throw Error('payload');
   if(v.messages===undefined){ignored++;continue}
   if(!Array.isArray(v.messages))throw Error('payload');
   if(!v.messages.length)continue;
   const pn=v.metadata?.phone_number_id;if(!digits(pn,5,40))throw Error('channel');
   const contacts=new Map();
   for(const c of Array.isArray(v.contacts)?v.contacts.slice(0,100):[])if(digits(c?.wa_id,7,20))contacts.set(c.wa_id,str(c.profile?.name,120));
   for(const m of v.messages){
    if(items.length>=50||!m||!digits(m.from,7,20)||typeof m.id!=='string'||m.id.length<1||m.id.length>512||/[\x00-\x1f\x7f]/.test(m.id))throw Error('message');
    const body=bodyText(m);if(!body)throw Error('message');
    let provider_at=null;
    if(m.timestamp!=null){const t=String(m.timestamp);if(!/^\d{1,12}$/.test(t))throw Error('timestamp');const d=new Date(Number(t)*1000);if(!Number.isFinite(d.getTime()))throw Error('timestamp');provider_at=d.toISOString()}
    items.push({phone_number_id:pn,provider_message_id:m.id,phone:m.from,customer_name:contacts.get(m.from)||m.from,body,provider_at});
   }
  }
 }
 return {items,ignored};
}
const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function handleWebhook(req,{env=process.env,fetcher=fetch}={}){
 if(req.method!=='POST')return json(405,{error:'method_not_allowed'});
 const cfg=config(env);if(!cfg.ready)return json(503,{error:'webhook_not_configured'});
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return json(415,{error:'unsupported_media_type'});
 let raw;try{raw=await readLimited(req)}catch(e){return json(e?.message==='large'?413:400,{error:'invalid_body'})}
 if(!verifySignature(raw,req.headers.get(cfg.header),cfg.secret,cfg.format))return json(401,{error:'invalid_signature'});
 let parsed;try{const payload=JSON.parse(raw.toString('utf8'));if(['channel_status_update','channel_health_update'].includes(payload?.event))return json(200,{received:0,accepted:0,duplicates:0,ignored:1});parsed=parseMeta(payload)}catch{return json(400,{error:'invalid_meta_payload'})}
 if(!parsed.items.length)return json(200,{received:0,accepted:0,duplicates:0,ignored:parsed.ignored});
 try{
  const r=await fetcher(DB+'/rest/v1/rpc/luiza_coexy_ingest',{method:'POST',redirect:'error',headers:{apikey:cfg.service,Authorization:'Bearer '+cfg.service,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({p_items:parsed.items}),signal:AbortSignal.timeout(5500)});
  if(!r.ok){await r.body?.cancel();return json(503,{error:'database_unavailable'})}
  const v=await r.json();
  if(!v||!['accepted','duplicates','ignored'].every(k=>Number.isInteger(v[k])&&v[k]>=0)||v.accepted+v.duplicates+v.ignored!==parsed.items.length)return json(503,{error:'database_confirmation_missing'});
  return json(v.ignored?409:200,{received:parsed.items.length,accepted:v.accepted,duplicates:v.duplicates,ignored:v.ignored+parsed.ignored,...(v.ignored?{error:'channel_not_enabled_or_stale_message'}:{})});
 }catch{return json(503,{error:'database_unavailable'})}
}
