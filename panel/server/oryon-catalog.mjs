// Copy to EXE AI panel/server. Only call after existing signed-in tenant / queue authorization.
const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const origins=new Set(["https://notafiscal26.netlify.app","https://jvgnotafiscal.netlify.app"]);
export async function readOryonCatalog({tenantId,query="",env={},fetcher=fetch}){
 if(!uuid(tenantId)||typeof env.EXEAI_ORYON_CONNECTIONS!=="string")return {state:"disabled",products:[]};
 let rows;try{rows=JSON.parse(env.EXEAI_ORYON_CONNECTIONS);}catch{return {state:"unavailable",products:[]};}
 if(!Array.isArray(rows)||rows.length>100)return {state:"unavailable",products:[]};
 const matches=rows.filter(r=>r?.tenantId===tenantId);
 if(!matches.length)return {state:"disabled",products:[]};
 const c=matches[0];if(matches.length!==1||!origins.has(c.origin)||typeof c.token!=="string"||!/^\w{64}$/.test(c.token)||!/^[0-9a-f]+$/.test(c.token))return {state:"unavailable",products:[]};
 try{
  const response=await fetcher(c.origin+"/api/integrations/exeai/catalog",{method:"POST",redirect:"error",cache:"no-store",headers:{"Authorization":"Bearer "+c.token,"x-exe-tenant":tenantId,"Content-Type":"application/json"},body:JSON.stringify({query:String(query).slice(0,100),limit:30}),signal:AbortSignal.timeout(3500)});
  if(!response.ok)return {state:"unavailable",products:[]};
  const body=await response.json();
  if(body?.ok!==true||body.version!=="oryon-exeai-v1"||body.readOnly!==true||!Array.isArray(body.products)||body.products.length>30)return {state:"unavailable",products:[]};
  const products=[];
  for(const p of body.products){
   if(p?.source!=="oryon"||p.kind!=="product"||typeof p.sku!=="string"||p.sku.length>40||typeof p.name!=="string"||p.name.length>160||typeof p.category!=="string"||p.category.length>80||
      !(p.price===null||typeof p.price==="number"&&Number.isFinite(p.price)&&p.price>0&&p.price<=999999999)||
      !(p.stock===null||typeof p.stock==="number"&&Number.isFinite(p.stock)&&p.stock>=0&&p.stock<=999999999))return {state:"unavailable",products:[]};
   products.push({kind:"product",sku:p.sku,name:p.name,category:p.category,price:p.price,stock:p.stock,details:"Consulta ORYON de leitura; confirme disponibilidade antes de fechar o pedido.",sector:"ATENDIMENTO"});
  }
  return {state:"ready",products};
 }catch{return {state:"unavailable",products:[]};}
}
export function mergeOryonCatalog(local,remote){
 const rows=Array.isArray(local)?local:[];
 if(remote?.state!=="ready")return rows;
 const skus=new Set(remote.products.map(p=>p.sku.toLowerCase()));
 return [...remote.products,...rows.filter(p=>typeof p?.sku!=="string"||!skus.has(p.sku.toLowerCase()))];
}

/** Use only the tenant from a claimed, authorized worker job. No customer query, message, phone or attachment leaves EXE AI. */
export async function resolveOryonCatalog({tenantId,local,env={},fetcher=fetch}){
 const remote=await readOryonCatalog({tenantId,env,query:"",fetcher});
 const safeLocal=Array.isArray(local)?local:[];
 // A configured ERP that is unavailable must not cause stale product prices or stock to be used.
 const catalog=remote.state==="unavailable"?safeLocal.filter(p=>p?.kind==="service"):mergeOryonCatalog(safeLocal,remote);
 return {state:remote.state,catalog};
}
