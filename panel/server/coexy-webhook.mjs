import {mediaReference} from './exe-multimedia.mjs';
import {createHmac,timingSafeEqual,createHash} from 'node:crypto';
export const MAX_BODY=2097152;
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
function imageReference(m){const id=m?.type==='image'?String(m.image?.id??''):'';return digits(id,5,40)?{image_id:id}:{}}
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
    if(['reaction','sticker','system'].includes(m.type)){ignored++;continue}
    const body=bodyText(m);if(!body)throw Error('message');
    if(body==='[Mensagem não textual recebida]'&&m.type!=='text'){
     const type=/^[a-z_]{1,36}$/.test(m.type||'')?m.type:'unknown';
     console.info(JSON.stringify({component:'wa-ignored',type}));ignored++;continue;
    }
    let provider_at=null;
    if(m.timestamp!=null){const t=String(m.timestamp);if(!/^\d{1,12}$/.test(t))throw Error('timestamp');const d=new Date(Number(t)*1000);if(!Number.isFinite(d.getTime()))throw Error('timestamp');provider_at=d.toISOString()}
    items.push({phone_number_id:pn,provider_message_id:m.id,phone:m.from,customer_name:contacts.get(m.from)||m.from,body,provider_at,...imageReference(m),...mediaReference(m)});
   }
  }
 }
 return {items,ignored};
}

const isoTime=x=>{if(x==null||!/^\d{1,12}$/.test(String(x)))return null;const d=new Date(Number(x)*1000);return Number.isFinite(d.getTime())?d.toISOString():null};
const idOf=x=>digits(String(x??''),5,40)?String(x):null;
const phoneOf=x=>{const v=String(x??'').replace(/[\s()+-]/g,'');return digits(v,7,20)?v:null};
const messageId=x=>typeof x==='string'&&x.length>0&&x.length<=512&&!/[\x00-\x1f\x7f]/.test(x);
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function parseAux(payload){
 const history=[],events=[],statuses=[];let skipped=0;
 const status=(pn,m,when)=>{if(pn&&messageId(m?.id)&&['sent','delivered','read','failed'].includes(m.status)&&when)statuses.push({phone_number_id:pn,provider_message_id:m.id,status:m.status,occurred_at:when});else skipped++};
 for(const e of payload.entry){
  for(const ch of e.changes){
   const v=ch?.value;if(!v||typeof v!=='object')continue;
   const type=ch.field,waba=idOf(v.waba_info?.waba_id)||idOf(e.id),pn=idOf(v.metadata?.phone_number_id)||idOf(v.phone_number_id);
   const occurred=isoTime(e.time), base={type,waba_id:waba,phone_number_id:pn,occurred_at:occurred};
   if(type==='messages'){
    for(const s of Array.isArray(v.statuses)?v.statuses:[])status(pn,s,isoTime(s?.timestamp));
   }else if(type==='phone_number_name_update'){
    const name=str(v.requested_verified_name,150),decision=str(v.decision,100),reason=str(v.rejection_reason,300),display=phoneOf(v.display_phone_number);
    events.push({...base,display_phone:display,key:digest([type,waba,v,e.time]),summary:[name,decision,reason].filter(Boolean).join(' · ')||'Atualização do nome comercial',name,decision});
   }else if(type==='account_update'||type==='account_alerts'){
    const alert=v.alert&&typeof v.alert==='object'?v.alert:v;
    const summary=[str(v.event,150),str(v.account_status,150),str(v.ban_info?.waba_ban_state,100),str(alert.alert_type,150),str(alert.alert_description,700),str(alert.alert_severity,100)].filter(Boolean).join(' · ');
    events.push({...base,key:digest([type,waba,v,e.time]),summary:summary||'Evento de conta recebido pela Meta'});
   }else if(type==='history'){
    const business=phoneOf(v.metadata?.display_phone_number);
    for(const chunk of Array.isArray(v.history)?v.history:[]){
     const meta=chunk?.metadata||{},progress=Number(meta.progress);
     events.push({...base,key:digest([type,pn,chunk]),summary:'Histórico recebido'+(Number.isFinite(progress)?' · '+progress+'%':'')+(meta.phase!=null?' · Fase '+str(String(meta.phase),12):''),progress:Number.isInteger(progress)&&progress>=0&&progress<=100?progress:null});
     for(const thread of Array.isArray(chunk?.threads)?chunk.threads:[]){
      const contact=phoneOf(thread?.id);
      if(!contact||!pn||!business||contact===business){skipped++;continue}
      for(const m of Array.isArray(thread.messages)?thread.messages:[]){
       const from=phoneOf(m?.from),to=phoneOf(m?.to),when=isoTime(m?.timestamp);
       const direction=from===contact?'inbound':from===business&&(!to||to===contact)?'outbound':null;
       if(!direction||!when||!messageId(m?.id)){skipped++;continue}
       const body=bodyText(m)||'[Mensagem sem texto disponível]';
       history.push({phone_number_id:pn,waba_id:waba,provider_message_id:m.id,phone:contact,direction,body,provider_at:when,...imageReference(m)});
       if(direction==='outbound'&&['sent','delivered','read','failed'].includes(m.history_context?.status))status(pn,{id:m.id,status:m.history_context.status},when);
      }
     }
    }
    for(const err of Array.isArray(v.errors)?v.errors:[]){
     events.push({...base,key:digest([type,pn,err]),summary:'Histórico não compartilhado ou indisponível · '+[str(String(err?.code??''),30),str(err?.title,300)].filter(Boolean).join(' · ')});
    }
   }
  }
 }
 if(history.length>400||events.length>100||statuses.length>400)throw Error('aux_limit');
 return {history,events,statuses,skipped};
}

const json=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function handleWebhook(req,{env=process.env,fetcher=fetch}={}){
 if(req.method!=='POST')return json(405,{error:'method_not_allowed'});
 const cfg=config(env);if(!cfg.ready)return json(503,{error:'webhook_not_configured'});
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return json(415,{error:'unsupported_media_type'});
 let raw;try{raw=await readLimited(req)}catch(e){return json(e?.message==='large'?413:400,{error:'invalid_body'})}
 if(!verifySignature(raw,req.headers.get(cfg.header),cfg.secret,cfg.format))return json(401,{error:'invalid_signature'});
 let parsed,extra;
 try{
  const payload=JSON.parse(raw.toString('utf8'));
  if(['channel_status_update','channel_health_update'].includes(payload?.event))return json(200,{received:0,accepted:0,duplicates:0,ignored:1});
  parsed=parseMeta(payload);extra=parseAux(payload);
 }catch(e){return json(e?.message==='aux_limit'?413:400,{error:e?.message==='aux_limit'?'history_batch_too_large':'invalid_meta_payload'})}
 const rpc=async(name,body)=>{
  const r=await fetcher(DB+'/rest/v1/rpc/'+name,{method:'POST',redirect:'error',headers:{apikey:cfg.service,Authorization:'Bearer '+cfg.service,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(5500)});
  if(!r.ok){await r.body?.cancel();throw Error('db')}
  return r.json();
 };
 try{
  const [live,aux]=await Promise.all([
   parsed.items.length?rpc(parsed.items.some(i=>i.exe_media_id)?'exe_v5_media_ingest':'luiza_coexy_ingest',{p_items:parsed.items}):{accepted:0,duplicates:0,ignored:0},
   extra.history.length||extra.events.length||extra.statuses.length?rpc('luiza_coexy_aux',{p_history:extra.history,p_events:extra.events,p_statuses:extra.statuses}):{history:0,events:0,statuses:0,aux_ignored:0}
  ]);
  if(!live||!['accepted','duplicates','ignored'].every(k=>Number.isInteger(live[k])&&live[k]>=0)||live.accepted+live.duplicates+live.ignored!==parsed.items.length||!aux||!['history','events','statuses','aux_ignored'].every(k=>Number.isInteger(aux[k])&&aux[k]>=0))return json(503,{error:'database_confirmation_missing'});
  return json(live.ignored?409:200,{received:parsed.items.length,accepted:live.accepted,duplicates:live.duplicates,ignored:live.ignored+parsed.ignored,history:aux.history,events:aux.events,statuses:aux.statuses,aux_ignored:aux.aux_ignored+extra.skipped,...(live.ignored?{error:'channel_not_enabled_or_stale_message'}:{})});
 }catch{return json(503,{error:'database_unavailable'})}
}

