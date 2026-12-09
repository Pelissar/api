// Server-only company and account administration. Never trust a caller-supplied actor.
const ORIGINS=new Set(['https://pelissaria.netlify.app','https://deploy-preview-1--pelissaria.netlify.app']);
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AUTH=/^Bearer [A-Za-z0-9._-]{20,8192}$/;
const SECTORS=new Set(['SUPORTE','TECNICO','FINANCEIRO']);
const ROLES=new Set(['admin','team','client']);
const clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
const knownErrors={
 EXE_TEAM_LIMIT:[409,'Esta empresa já possui cinco usuários de equipe ativos. Desative um acesso antes de cadastrar outro.'],
 EXE_DENIED:[403,'Você não tem permissão para esta operação.'],
 EXE_INVALID:[400,'Confira os dados informados.'],
 EXE_SLUG_EXISTS:[409,'Já existe uma empresa com esse identificador.'],
 EXE_EMAIL_EXISTS:[409,'Este e-mail já está cadastrado. Não é possível vincular uma conta existente a outra empresa.']
};
function headers(origin){return {'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type','Vary':'Origin'}}
const respond=(origin,status,body)=>new Response(JSON.stringify(body),{status,headers:headers(origin)});
class ManagementError extends Error{constructor(status,message){super(message);this.status=status}}
async function limitedJSON(req){
 if(!req.body||!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))throw new ManagementError(400,'Dados inválidos.');
 if(Number(req.headers.get('content-length')||0)>12000)throw new ManagementError(413,'Dados muito extensos.');
 const reader=req.body.getReader(),parts=[];let total=0;
 try{for(;;){const x=await reader.read();if(x.done)break;total+=x.value.byteLength;if(total>12000)throw new ManagementError(413,'Dados muito extensos.');parts.push(x.value)}}finally{try{await reader.cancel()}catch{}}
 const bytes=new Uint8Array(total);let o=0;for(const b of parts){bytes.set(b,o);o+=b.length}
 try{const x=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(!x||Array.isArray(x)||typeof x!=='object')throw Error();return x}catch{throw new ManagementError(400,'Dados inválidos.')}
}
export function createManagementHandler({env,fetcher=fetch}){
 return async function(req){
  const origin=req.headers.get('origin')||'';
  if(!ORIGINS.has(origin))return new Response(null,{status:403,headers:{'Cache-Control':'no-store'}});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers(origin),'Access-Control-Max-Age':'600'}});
  if(req.method!=='POST')return respond(origin,405,{message:'Método não permitido.'});
  const auth=req.headers.get('authorization')||'';
  if(!AUTH.test(auth))return respond(origin,401,{message:'Entre novamente.'});
  const base=env.SUPABASE_URL,anon=env.SUPABASE_ANON_KEY,service=env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!anon||!service)return respond(origin,503,{message:'Gestão indisponível.'});
  const adminHeaders={apikey:service,'Content-Type':'application/json',Accept:'application/json',...(service.startsWith('eyJ')?{Authorization:'Bearer '+service}:{})};
  try{
   const body=await limitedJSON(req);
   const userResponse=await fetcher(base+'/auth/v1/user',{headers:{apikey:anon,Authorization:auth},redirect:'error',signal:AbortSignal.timeout(7000)});
   if(!userResponse.ok){await userResponse.body?.cancel();throw new ManagementError(userResponse.status===401||userResponse.status===403?401:503,'Não foi possível validar sua sessão.')}
   const actor=(await userResponse.json()).id;
   if(!UUID.test(actor||''))throw new ManagementError(401,'Sessão inválida.');
   const rpc=async(action,data={})=>{
    const res=await fetcher(base+'/rest/v1/rpc/exe_manage',{method:'POST',headers:adminHeaders,body:JSON.stringify({p_actor:actor,p_action:action,p_data:data}),redirect:'error',signal:AbortSignal.timeout(9000)});
    if(!res.ok){const x=await res.json().catch(()=>({}));const known=knownErrors[x.message];if(known)throw new ManagementError(...known);throw new ManagementError(res.status===403?403:503,'Operação de gestão não confirmada.')}
    return res.json();
   };
   const action=body.action, data=body.data&&typeof body.data==='object'&&!Array.isArray(body.data)?body.data:{};
   const access=await rpc('access');
   if(action==='access')return respond(origin,200,{data:access});
   if(!access?.admin)throw new ManagementError(403,'Somente administradores podem gerenciar acessos.');
   if(action==='list_companies'||action==='create_company'){
    if(!access.owner)throw new ManagementError(403,'Somente o proprietário da plataforma pode gerenciar empresas.');
    if(action==='list_companies')return respond(origin,200,{data:await rpc(action)});
    return respond(origin,201,{data:await rpc(action,{name:clean(data.name,120),slug:clean(data.slug,60).toLowerCase()})});
   }
   const tenant=clean(data.tenant_id,120)||access.tenant_id;
   if(!access.owner&&tenant!==access.tenant_id)throw new ManagementError(403,'Empresa não autorizada.');
   if(action==='list_users')return respond(origin,200,{data:await rpc(action,{tenant_id:tenant})});
   if(action==='update_user'){
    if(!UUID.test(data.user_id||'')||typeof data.active!=='boolean')throw new ManagementError(400,'Confira os dados do acesso.');
    return respond(origin,200,{data:await rpc(action,{tenant_id:tenant,user_id:data.user_id,display_name:clean(data.display_name,100),sector:clean(data.sector,20)||null,active:data.active})});
   }
   if(action!=='create_user')throw new ManagementError(400,'Ação inválida.');
   const email=clean(data.email,254).toLowerCase(),name=clean(data.display_name,100),role=data.role,sector=role==='team'?clean(data.sector,20):null;
   const pass=typeof data.password==='string'?data.password:'',provision=data.provision_id;
   if(name.length<2||!email.includes('@')||!ROLES.has(role)||(role==='admin'&&!access.owner)||(role==='team'&&!SECTORS.has(sector))||!UUID.test(provision||'')||pass.length<12||new TextEncoder().encode(pass).length>72)throw new ManagementError(400,'Confira e-mail, nome, perfil, setor e senha inicial (mínimo de 12 caracteres, até 72 bytes).');
   const provisionData={tenant_id:tenant,email,display_name:name,role,sector,provision_id:provision};
   // Database checks authorization and prevents claiming an existing user's email.
   let check=await rpc('check_create',provisionData),uid=check?.user_id;
   if(!check?.allowed)throw new ManagementError(403,'Acesso não autorizado.');
   if(!uid){
    const create=await fetcher(base+'/auth/v1/admin/users',{method:'POST',headers:adminHeaders,body:JSON.stringify({email,password:pass,email_confirm:true,app_metadata:{exe_provision_id:provision,exe_tenant_id:tenant,exe_actor_id:actor}}),redirect:'error',signal:AbortSignal.timeout(12000)});
    if(!create.ok){
     await create.body?.cancel();
     // A previous request may have created the exact same account; recover only by the actor-bound marker.
     check=await rpc('check_create',provisionData);uid=check?.user_id;
     if(!uid)throw new ManagementError(create.status===429?429:400,create.status===429?'Limite temporário de criação de contas. Tente novamente.':'Não foi possível criar o login. Confira o e-mail e a política de senhas.');
    }else{const x=await create.json();uid=x?.id||x?.user?.id;}
   }
   if(!UUID.test(uid||''))throw new ManagementError(503,'Criação não confirmada. Repita o envio neste mesmo formulário.');
   // Do not delete a possibly committed user on an ambiguous network failure. Same form ID safely retries.
   const saved=await rpc('attach_user',{...provisionData,user_id:uid});
   if(saved?.user_id!==uid)throw new ManagementError(503,'Vínculo não confirmado. Repita o envio neste mesmo formulário.');
   return respond(origin,201,{data:saved});
  }catch(e){return respond(origin,e instanceof ManagementError?e.status:503,{message:e instanceof ManagementError?e.message:'Operação não confirmada. Tente novamente no mesmo formulário.'})}
 };
}
