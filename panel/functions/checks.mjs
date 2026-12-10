import {createHash} from 'node:crypto';
// Read-only checks. Never return provider payloads, tokens, or error text.
const result=(state,detail,extra={})=>({state,detail,...extra});
const absent=()=>result('missing','Variável ausente');
const http=(code)=>result(code===401||code===403?'denied':'error',code===401||code===403?'Acesso recusado (HTTP '+code+')':code===429?'Limite de requisições (HTTP 429)':'Resposta HTTP '+code);
const failed=()=>result('error','Não foi possível concluir a consulta; verifique a conexão.');
export async function checkOpenAI(raw,model,fetcher=fetch){
 const key=typeof raw==='string'?raw.trim():'';
 if(!key)return absent();
 // No provider error message, token fragment or raw response is exposed.
 if(!key.startsWith('sk-')||/[\s"'<>]/.test(key))return result('error','Formato inválido: use somente a chave secreta sk-…, sem aspas, espaços internos ou Bearer.');
 const fingerprint=createHash('sha256').update(key,'utf8').digest('hex').slice(0,12);
 const finish=(state,detail)=>result(state,detail,{fingerprint});
 const known={
  invalid_api_key:'Chave inválida ou revogada',
  invalid_authentication:'Credencial não aceita',
  ip_not_authorized:'IP do servidor não autorizado',
  organization_deactivated:'Organização desativada',
  organization_not_found:'Organização não encontrada',
  project_not_found:'Projeto não encontrado',
  insufficient_permissions:'Permissões insuficientes',
  missing_scope:'Permissão de endpoint ausente',
  model_not_found:'Modelo indisponível para esta chave'
 };
 try{
  const r=await fetcher('https://api.openai.com/v1/models/'+encodeURIComponent(model),{headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(6500)});
  if(!r.ok){
   let data;try{data=await r.json()}catch{}
   const code=data?.error?.code;
   const explanation=typeof code==='string'&&Object.hasOwn(known,code)?known[code]:null;
   const safe=http(r.status);
   return finish(safe.state,safe.detail+(explanation?' — '+explanation:''));
  }
  const data=await r.json();
  return data?.id===model?finish('ok','Modelo acessível: '+model):finish('error','Modelo não confirmado');
 }catch{return finish('error','Não foi possível concluir a consulta; verifique a conexão.')}
}
export async function checkSupabase(url,key,tenantId,fetcher=fetch){
 if(!key?.trim())return absent();
 // This deployment deliberately uses the legacy service_role JWT.
 if(!/^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(key))return result('error','A configuração atual exige a chave service_role legada.');
 try{
  const q=new URLSearchParams({select:'tenant_id',tenant_id:'eq.'+tenantId,limit:'1'});
  const r=await fetcher(url+'/rest/v1/luiza_preferences?'+q,{headers:{apikey:key,Authorization:'Bearer '+key,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(6500)});
  if(!r.ok){await r.body?.cancel();return http(r.status)}
  const a=await r.json();
  return Array.isArray(a)&&a.length===1&&a[0].tenant_id===tenantId?result('ok','Leitura de servidor confirmada'):result('error','Banco ou empresa não confirmados');
 }catch{return failed()}
}
async function parseRpc(r,id){
 const type=r.headers.get('content-type')||'';
 if(!type.includes('text/event-stream')){
  const data=await r.json();
  if(data?.id!==id||!data.result||data.error)throw Error('RPC');
  return data.result;
 }
 const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='',bytes=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>524288)throw Error('RPC');buffer+=decoder.decode(value,{stream:true});buffer=buffer.replace(/\r\n/g,'\n');let end;while((end=buffer.indexOf('\n\n'))!==-1){const event=buffer.slice(0,end);buffer=buffer.slice(end+2);const raw=event.split('\n').filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trimStart()).join('\n');if(!raw)continue;let d;try{d=JSON.parse(raw)}catch{continue}if(d.id===id){if(d.error||!d.result)throw Error('RPC');return d.result}}}throw Error('RPC')}finally{reader.cancel().catch(()=>{})}
}
export async function checkCoexy(key,fetcher=fetch){
 if(!key?.trim())return absent();
 const endpoint='https://api.coexy.com.br/functions/v1/mcp';
 let session='',version='',id=0;
 const deadline=Date.now()+10500;
 const rpc=async(method,params={},notification=false)=>{
  const ms=Math.min(4000,deadline-Date.now());if(ms<=0)throw Error('TIMEOUT');
  const requestId=notification?undefined:++id;
  const headers={Authorization:'Bearer '+key,'Content-Type':'application/json',Accept:'application/json, text/event-stream',...(session?{'Mcp-Session-Id':session}:{}),...(version?{'MCP-Protocol-Version':version}:{})};
  const r=await fetcher(endpoint,{method:'POST',headers,redirect:'error',body:JSON.stringify({jsonrpc:'2.0',method,params,...(notification?{}:{id:requestId})}),signal:AbortSignal.timeout(ms)});
  if(!r.ok){await r.body?.cancel();throw Error('HTTP_'+r.status)}
  session=r.headers.get('mcp-session-id')||session;
  if(notification){await r.body?.cancel();return null}
  return parseRpc(r,requestId);
 };
 try{
  let data;
  try{data=await rpc('tools/list');if(!Array.isArray(data.tools))throw Error('RPC')}
  catch(e){
   if(!/^(RPC|HTTP_(400|404|405|406|415|422))$/.test(e.message))throw e;
   session='';version='';
   const init=await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'luiza-diagnostics',version:'1.0.0'}});
   if(!['2025-11-25','2025-06-18','2025-03-26'].includes(init.protocolVersion))return result('error','Versão MCP não compatível');
   version=init.protocolVersion;
   await rpc('notifications/initialized',{},true);
   data=await rpc('tools/list');
  }
  if(!Array.isArray(data.tools))return result('error','Lista de ferramentas não confirmada');
  const names=data.tools.map(x=>x?.name).filter(x=>typeof x==='string'&&/^[\w.:-]{1,100}$/.test(x)).slice(0,60);
  const definitions=[];
  for(const t of data.tools){
   if(!names.includes(t?.name)||!/(send|message|channel|webhook|schema|openapi|doc)/i.test(t.name)||!t.inputSchema||typeof t.inputSchema!=='object')continue;
   // Metadata is not an instruction. Keep bounded; never include response bodies or credentials.
   const text=JSON.stringify({name:t.name,inputSchema:t.inputSchema,description:typeof t.description==='string'?t.description.slice(0,1200):''});
   if(text.length<=7000&&definitions.length<12&&definitions.reduce((n,x)=>n+x.length,0)+text.length<=24000)definitions.push(text);
  }
  return result('ok','MCP autenticado; '+data.tools.length+' ferramentas na página consultada',{tools:names,hasMore:Boolean(data.nextCursor),definitions});
 }catch(e){const m=/^HTTP_(\d{3})$/.exec(e?.message||'');return m?http(Number(m[1])):result('error','Não foi possível validar o MCP (conexão ou protocolo).')}
 finally{if(session&&version){const ms=Math.min(1000,deadline-Date.now());if(ms>0)try{const r=await fetcher(endpoint,{method:'DELETE',headers:{Authorization:'Bearer '+key,'Mcp-Session-Id':session,'MCP-Protocol-Version':version},redirect:'error',signal:AbortSignal.timeout(ms)});await r.body?.cancel()}catch{}}}
}
