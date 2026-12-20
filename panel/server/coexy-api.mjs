const BASE='https://api.coexy.com.br/functions/v1';
const digits=x=>typeof x==='string'&&/^\d{5,40}$/.test(x);
const statusSet=new Set(['pending','active','disconnected','suspended']);
export const sendingEnabled=(env=process.env)=>env.COEXY_SEND_ENABLED==='true';
export async function readChannels(key,fetcher=fetch){
 if(typeof key!=='string'||!key.trim())throw Error('management_key_missing');
 const r=await fetcher(BASE+'/api/channels',{headers:{'x-api-key':key.trim(),Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(6500)});
 if(!r.ok){await r.body?.cancel();throw Error('management_http_'+r.status)}
 const x=await r.json();
 const rows=Array.isArray(x)?x:Array.isArray(x?.channels)?x.channels:Array.isArray(x?.data)?x.data:Array.isArray(x?.data?.channels)?x.data.channels:null;
 if(!rows||rows.length>1000)throw Error('management_invalid_response');
 return rows.filter(c=>c&&typeof c==='object'&&digits(c.phone_number_id));
}
export function safeReason(error){
 const s=String(error?.message||'');
 return /^(management_key_missing|management_http_\d{3}|management_invalid_response|channel_unavailable|channel_token_missing|invalid_destination|invalid_message|provider_http_\d{3}(?:_code_\d{1,9}(?:_subcode_\d{1,9})?)?|provider_confirmation_missing|openai_http_\d{3}|openai_invalid_response|openai_key_missing|database_http_\d{3}|database_confirmation_missing)$/.test(s)?s:'connection_error';
}
export async function inspectCoexy(key,authorized,fetcher=fetch){
 try{
  const rows=await readChannels(key,fetcher);
  const details=authorized.map(c=>{const found=rows.filter(x=>x.phone_number_id===c.phone_number_id);const row=found.length===1?found[0]:null;return {phoneNumberId:c.phone_number_id,enabled:!!c.enabled,matched:!!row,status:row&&statusSet.has(row.status)?row.status:'unknown',tokenAvailable:!!(row&&typeof row.channel_token==='string'&&row.channel_token.trim())}});
  const good=details.filter(c=>c.enabled&&c.matched&&c.status==='active'&&c.tokenAvailable).length;
  return {state:good?'ok':'error',detail:'Management API autenticada; '+good+' canal(is) habilitado(s), ativo(s) e com token disponível.',channels:details};
 }catch(e){return {state:'error',detail:'Management API: '+safeReason(e)}}
}
// Persist only bounded, numeric provider error codes; never raw payloads or credentials.
export async function providerErrorReason(response){
 const fallback='provider_http_'+response.status;
 let reader;
 try{
  if(!response.body||typeof response.body.getReader!=='function')return fallback;
  reader=response.body.getReader();
  const chunks=[];let bytes=0;
  while(true){const x=await reader.read();if(x.done)break;bytes+=x.value.byteLength;if(bytes>16384){await reader.cancel();return fallback}chunks.push(x.value)}
  const joined=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){joined.set(chunk,offset);offset+=chunk.byteLength}
  const data=JSON.parse(new TextDecoder().decode(joined));
  const candidates=[data?.error,data?.details?.error,data?.meta_error?.error,data?.meta_error,data?.details,data];
  const numeric=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=999999999?String(v):typeof v==='string'&&/^\d{1,9}$/.test(v)?v:null;
  for(const item of candidates){if(!item||typeof item!=='object'||Array.isArray(item))continue;const code=numeric(item.code),sub=numeric(item.error_subcode);if(code!==null)return fallback+'_code_'+code+(sub!==null?'_subcode_'+sub:'')}
  return fallback;
 }catch{return fallback}finally{try{reader?.releaseLock()}catch{}}
}

export async function sendText(channel,job,fetcher=fetch){
 if(!channel||channel.status!=='active'||channel.phone_number_id!==job.phone_number_id)throw Error('channel_unavailable');
 const token=typeof channel.channel_token==='string'?channel.channel_token.trim():'';
 if(!token)throw Error('channel_token_missing');
 if(!digits(job.phone_number_id)||typeof job.phone!=='string'||!/^\d{7,20}$/.test(job.phone)||typeof job.id!=='string'||!/^[0-9a-f-]{36}$/i.test(job.id))throw Error('invalid_destination');
 const names={FINANCEIRO:'FINANCEIRO',TECNICO:'TÉCNICO',SUPORTE:'SUPORTE'};
 const author=String(job.author_name||'').replace(/[\r\n*]/g,' ').slice(0,100);
 if(typeof job.body!=='string'||!job.body.trim())throw Error('invalid_message');
 const text=job.kind==='ai'&&job.omit_signature===true?job.body:job.kind==='human'?'*'+(author==='Lucas - CEO'?author:(names[job.author_sector]||'ATENDIMENTO')+' — '+author)+'*\n\n'+job.body:['ai','proposal'].includes(job.kind)?'*'+(author&&author!=='Luiza'?author:'Luiza - Atendimento')+'*\n\n'+job.body:job.body;
 if(typeof text!=='string'||!text.trim()||text.length>4096)throw Error('invalid_message');
 if(job.qrLink && (job.kind!=='ai'||!job.pix||text.length>1024||job.qrLink!=='https://zbqyqdabnsgptgnffoum.supabase.co/functions/v1/exe-pix-qr/'+job.pix.token+'.png'))throw Error('invalid_message');
 const links=text.match(/https?:\/\/\S+/gi)||[];
 const preview=job.kind==='ai'&&links.length===1&&['https://pelissarsoftware.site/','https://pelissarsoftware.site/portfolio/','https://exeai26.netlify.app/','https://exeai26.netlify.app/demo'].includes(links[0]);
 const r=await fetcher(BASE+'/meta-proxy/'+job.phone_number_id+'/messages',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},redirect:'error',body:JSON.stringify({messaging_product:'whatsapp',recipient_type:'individual',to:job.phone,...(job.qrLink?{type:'image',image:{link:job.qrLink,caption:text}}:{type:'text',text:{body:text,preview_url:preview}}),idempotency_key:'luiza-'+job.id}),signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error(await providerErrorReason(r));
 const x=await r.json();
 const id=x?.messages?.[0]?.id;
 if(typeof id!=='string'||!id||id.length>512||/[\x00-\x1f\x7f]/.test(id))throw Error('provider_confirmation_missing');
 return id;
}
