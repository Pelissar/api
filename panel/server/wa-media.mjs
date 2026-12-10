import {readChannels} from './coexy-api.mjs';
const PROXY='https://api.coexy.com.br/functions/v1/meta-proxy';
export const MAX_IMAGE=5*1024*1024;
const TYPES=new Set(['image/jpeg','image/png','image/webp']);
const ORIGINS=new Set(['https://pelissaria.netlify.app','https://deploy-preview-1--pelissaria.netlify.app','https://exeai26.netlify.app','https://deploy-preview-1--exeai26.netlify.app']);
function allowedOrigins(extra){const result=new Set(ORIGINS);for(const entry of String(extra||'').split(',')){try{const u=new URL(entry.trim());if(u.protocol==='https:'&&u.origin===entry.trim())result.add(u.origin)}catch{}}return result}
const ID=/^\d{5,40}$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AUTH=/^Bearer [A-Za-z0-9._-]{20,8192}$/;
const MIME=v=>String(v||'').split(';')[0].trim().toLowerCase();
function cors(origin){return {'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey','Vary':'Origin','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}}
function failure(origin,status,code){return new Response(JSON.stringify({error:code}),{status,headers:{...cors(origin),'Content-Type':'application/json'}})}
async function boundedBytes(response,max){
 const len=response.headers.get('content-length');if(len!==null&&(!/^\d+$/.test(len)||Number(len)>max)){await response.body?.cancel();throw Error('too_large')}
 if(!response.body)throw Error('missing_body');
 const reader=response.body.getReader(),chunks=[];let size=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)throw Error('too_large');chunks.push(value)}}finally{try{await reader.cancel()}catch{}}
 const out=new Uint8Array(size);let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length}return out
}
function matchesImage(bytes,type){if(type==='image/jpeg')return bytes.length>=4&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;if(type==='image/png')return bytes.length>=8&&[137,80,78,71,13,10,26,10].every((x,i)=>bytes[i]===x);if(type==='image/webp')return bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';return false}
function allowedDownload(url){try{const x=new URL(url);return x.protocol==='https:'&&x.hostname==='api.coexy.com.br'&&!x.port&&!x.username&&!x.password&&!x.hash&&x.pathname.startsWith('/functions/v1/meta-proxy/lookaside/')}catch{return false}}
export async function fetchImage(channel,reference,fetcher=fetch){
 if(channel.status!=='active'||channel.phone_number_id!==reference.phone_number_id||!ID.test(reference.image_id))throw Error('channel_unavailable');
 const key=channel.channel_token;if(typeof key!=='string'||!key.trim())throw Error('channel_unavailable');
 const headers={Authorization:'Bearer '+key.trim()};
 const meta=await fetcher(PROXY+'/'+reference.image_id,{headers,redirect:'error',signal:AbortSignal.timeout(7000)});
 if(!meta.ok){await meta.body?.cancel();throw Error(meta.status===404||meta.status===410?'expired':'provider_unavailable')}
 const info=JSON.parse(new TextDecoder().decode(await boundedBytes(meta,16384)));
 const type=MIME(info.mime_type);
 if(!TYPES.has(type)||!allowedDownload(info.url))throw Error('invalid_media');
 if(info.file_size!=null&&(!Number.isFinite(Number(info.file_size))||Number(info.file_size)>MAX_IMAGE))throw Error('too_large');
 const file=await fetcher(info.url,{headers,redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!file.ok){await file.body?.cancel();throw Error(file.status===404||file.status===410?'expired':'provider_unavailable')}
 if(MIME(file.headers.get('content-type'))!==type){await file.body?.cancel();throw Error('invalid_media')}
 const bytes=await boundedBytes(file,MAX_IMAGE);if(!matchesImage(bytes,type))throw Error('invalid_media');
 return {bytes,type}
}
export function createMediaHandler({env,fetcher=fetch}){
 const origins=allowedOrigins(env.EXE_ALLOWED_ORIGINS);
 return async req=>{
  const origin=req.headers.get('origin')||'';
  if(!origins.has(origin))return new Response(null,{status:403,headers:{'Cache-Control':'no-store'}});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors(origin),'Access-Control-Max-Age':'600'}});
  if(req.method!=='GET')return failure(origin,405,'method_not_allowed');
  const auth=req.headers.get('authorization')||'',id=new URL(req.url).searchParams.get('message_id');
  if(!AUTH.test(auth))return failure(origin,401,'unauthorized');
  if(!UUID.test(id||''))return failure(origin,400,'invalid_message');
  const url=env.SUPABASE_URL,anon=env.SUPABASE_ANON_KEY,coexy=env.COEXY_API_KEY;
  if(!url||!anon||!coexy)return failure(origin,503,'not_configured');
  try{
   // Forward the caller JWT to the security-invoker RPC; service role is not used.
   const access=await fetcher(url+'/rest/v1/rpc/luiza_image_access',{method:'POST',headers:{apikey:anon,Authorization:auth,'Content-Type':'application/json'},body:JSON.stringify({p_message:id}),redirect:'error',signal:AbortSignal.timeout(6500)});
   if(!access.ok){await access.body?.cancel();return failure(origin,access.status===401?401:access.status===403?404:503,'image_unavailable')}
   const ref=await access.json();
   if(!ref||!ID.test(ref.image_id)||!ID.test(ref.phone_number_id))return failure(origin,404,'image_unavailable');
   const channels=(await readChannels(coexy,fetcher)).filter(c=>c.phone_number_id===ref.phone_number_id);
   if(channels.length!==1)return failure(origin,503,'channel_unavailable');
   const img=await fetchImage(channels[0],ref,fetcher);
   return new Response(img.bytes,{status:200,headers:{...cors(origin),'Content-Type':img.type,'Content-Length':String(img.bytes.length),'Content-Disposition':'inline; filename="foto-whatsapp"'}});
  }catch(e){const code=['expired','too_large','invalid_media','channel_unavailable','provider_unavailable'].includes(e?.message)?e.message:'image_unavailable';return failure(origin,code==='expired'?410:code==='too_large'?413:code==='invalid_media'?415:502,code)}
 }
}
