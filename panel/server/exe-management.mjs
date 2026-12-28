import {readChannels,inspectCoexy} from './coexy-api.mjs';
// Server-only company and account administration. Never trust a caller-supplied actor.
const ORIGINS=new Set(['https://pelissaria.netlify.app','https://deploy-preview-1--pelissaria.netlify.app','https://exeai26.netlify.app','https://deploy-preview-1--exeai26.netlify.app']);
function allowedOrigins(extra){const result=new Set(ORIGINS);for(const entry of String(extra||'').split(',')){try{const u=new URL(entry.trim());if(u.protocol==='https:'&&u.origin===entry.trim())result.add(u.origin)}catch{}}return result}
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AUTH=/^Bearer [A-Za-z0-9._-]{20,8192}$/;
const SECTORS=new Set(['SUPORTE','TECNICO','FINANCEIRO']);
const ROLES=new Set(['admin','team','client']);
const clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
const knownErrors={
 EXE_IDENTITY_EXISTS:[409,'O CPF, CNPJ ou WhatsApp já pertence a uma empresa cadastrada. Abra a ficha existente.'],
 EXE_IDENTITY_INVALID:[400,'Confira o CPF ou CNPJ, o nome legal e o WhatsApp com DDD.'],
 EXE_CHANNEL_EXISTS:[409,'Este número já está vinculado a uma empresa.'],
 EXE_ADMIN_EXISTS:[409,'Esta empresa já possui administrador. A recuperação de senha deve ser feita pelo próprio responsável.'],
 EXE_ADMIN_REQUIRED:[400,'Cadastre a empresa junto com o primeiro administrador.'],
 EXE_SEPARATE_IDENTITY:[403,'Este login não pode ser vinculado à operação.'],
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
 const origins=allowedOrigins(env.EXE_ALLOWED_ORIGINS);
 return async function(req){
  const origin=req.headers.get('origin')||'';
  if(!origins.has(origin))return new Response(null,{status:403,headers:{'Cache-Control':'no-store'}});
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
   const rpc=async(action,data={},extra=false)=>{
    const res=await fetcher(base+'/rest/v1/rpc/'+(extra?'exe_management_extra':'exe_manage'),{method:'POST',headers:adminHeaders,body:JSON.stringify({p_actor:actor,p_action:action,p_data:data}),redirect:'error',signal:AbortSignal.timeout(9000)});
    if(!res.ok){const x=await res.json().catch(()=>({}));const known=knownErrors[x.message];if(known)throw new ManagementError(...known);throw new ManagementError(res.status===403?403:503,'Operação de gestão não confirmada.')}
    return res.json();
   };
   const action=body.action, data=body.data&&typeof body.data==='object'&&!Array.isArray(body.data)?body.data:{};
   const access=await rpc('access');
   if(action==='access')return respond(origin,200,{data:access});
   if(!access?.admin)throw new ManagementError(403,'Sua conta não possui permissão para gerenciar acessos.');
   const initialPassword=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('')+'Aa!7';
   const emailSetup=async email=>{
    try{
     const result=await fetcher(base+'/auth/v1/recover?redirect_to='+encodeURIComponent(origin+'/primeiro-acesso.html'),{method:'POST',headers:{apikey:anon,'Content-Type':'application/json'},body:JSON.stringify({email}),redirect:'error',signal:AbortSignal.timeout(12000)});
     await result.body?.cancel();return result.ok?'requested':'pending';
    }catch{return 'pending'}
   };
   const provisionAuth=async({email,tenant,provision,password,check})=>{
    if(check?.user_id)return check.user_id;
    const created=await fetcher(base+'/auth/v1/admin/users',{method:'POST',headers:adminHeaders,body:JSON.stringify({email,password,email_confirm:true,app_metadata:{exe_provision_id:provision,exe_tenant_id:tenant,exe_actor_id:actor}}),redirect:'error',signal:AbortSignal.timeout(12000)});
    if(!created.ok){await created.body?.cancel();return null;}
    const x=await created.json();return x?.id||x?.user?.id;
   };
   if(action==='list_companies'||action==='create_company'||action==='provision_company'){
    if(!access.owner)throw new ManagementError(403,'Você não tem permissão para esta operação.');
    if(action==='list_companies')return respond(origin,200,{data:await rpc(action)});
    if(action==='create_company')throw new ManagementError(400,'Informe também os dados do primeiro administrador.');
    const company={legal_name:clean(data.legal_name,120),tax_id:clean(data.tax_id,18),business_phone:clean(data.business_phone,22),name:clean(data.name,120),slug:clean(data.slug,60).toLowerCase(),display_name:clean(data.display_name,100),email:clean(data.email,254).toLowerCase(),plan_id:data.plan_id||null,provision_id:data.provision_id};
    if(!company.legal_name||!/^([0-9]{11}|[0-9]{14})$/.test(company.tax_id.replace(/[.\/ -]/g,''))||! /^(55)?[1-9]\d{9,10}$/.test(company.business_phone.replace(/[()+ -]/g,'')))throw new ManagementError(400,'Informe o titular, CPF ou CNPJ e WhatsApp da empresa.');
    if(company.name.length<2||company.display_name.length<2||!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(company.slug)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(company.email)||!UUID.test(company.provision_id||'')||(company.plan_id&&!UUID.test(company.plan_id)))throw new ManagementError(400,'Informe empresa, identificador, nome e e-mail do administrador e plano válido.');
    if('password' in data)throw new ManagementError(400,'A senha é definida pelo responsável da empresa.');
    let prepared=await rpc('prepare_company',company);
    if(!prepared?.id||!UUID.test(prepared.id))throw new ManagementError(503,'Cadastro não confirmado. Repita o envio neste mesmo formulário.');
    let uid=prepared.user_id;
    if(!prepared.completed&&!uid){
     uid=await provisionAuth({email:company.email,tenant:prepared.id,provision:company.provision_id,password:initialPassword(),check:prepared});
     if(!uid){prepared=await rpc('prepare_company',company);uid=prepared.user_id;}
    }
    if(!UUID.test(uid||''))throw new ManagementError(503,'Não foi possível criar o login. Repita o envio neste mesmo formulário.');
    const saved=prepared.completed?prepared:await rpc('finish_company',{...company,user_id:uid});
    if(saved?.id!==prepared.id||saved?.user_id!==uid||!saved.completed)throw new ManagementError(503,'Cadastro não confirmado. Repita o envio neste mesmo formulário.');
    const activation=await emailSetup(company.email);
    return respond(origin,201,{data:{id:saved.id,name:company.name,slug:company.slug,admin_email:company.email,activation}});
   }
   if(['list_integrations','integration_diagnose','update_integration','link_integration'].includes(action)){
    if(access.owner!==true)throw new ManagementError(403,'As integrações são exclusivas da gestão EXE AI.');
    const tenant=clean(data.tenant_id,120);
    if(!tenant)throw new ManagementError(400,'Selecione a empresa.');
    const args={tenant_id:tenant};
    const summary=await rpc('list_integrations',args,true);
    if(action==='list_integrations')return respond(origin,200,{data:summary});
    if(action==='integration_diagnose'){
     const model=clean(env.OPENAI_MODEL,100)||'gpt-4o-mini';
     const openai=async()=>{
      if(!env.OPENAI_API_KEY?.trim())return {state:'missing',detail:'Credencial pendente no servidor'};
      try{
       const r=await fetcher('https://api.openai.com/v1/models/'+encodeURIComponent(model),{headers:{Authorization:'Bearer '+env.OPENAI_API_KEY.trim()},redirect:'error',signal:AbortSignal.timeout(6500)});
       if(!r.ok){await r.body?.cancel();return {state:'error',detail:'Consulta ao modelo recusada (HTTP '+r.status+')'};}
       const x=await r.json();
       return x?.id===model?{state:'ok',detail:'Modelo acessível: '+model}:{state:'error',detail:'Modelo não confirmado'};
      }catch{return {state:'error',detail:'Consulta indisponível'};}
     };
     const [oa,coexy]=await Promise.all([openai(),inspectCoexy(env.COEXY_API_KEY,summary.channels||[],fetcher)]);
     return respond(origin,200,{data:{openai:oa,coexy,supabase:{state:'ok',detail:'Leitura privada confirmada'},checkedAt:new Date().toISOString()}});
    }
    const label=clean(data.label,120);
    if(!label||/[\x00-\x1f\x7f]/.test(label))throw new ManagementError(400,'Informe o nome do canal.');
    const verifyChannel=async phone=>{
     let rows;try{rows=await readChannels(env.COEXY_API_KEY,fetcher)}catch{throw new ManagementError(503,'Não foi possível validar a conexão Coexy.')};
     const matches=rows.filter(c=>c.phone_number_id===phone&&c.status==='active'&&typeof c.channel_token==='string'&&c.channel_token.trim());
     if(matches.length!==1)throw new ManagementError(400,'O número precisa estar ativo e confirmado na conta vinculada.');
     return matches[0];
    };
    if(action==='link_integration'){
     const phone=clean(data.phone_number_id,40);
     if(!/^\d{5,40}$/.test(phone)||data.confirmed!==true)throw new ManagementError(400,'Informe o Phone number ID e confirme a titularidade da empresa.');
     const verified=await verifyChannel(phone);
     const digits=v=>String(v||'').replace(/[^0-9]/g,'').replace(/^([0-9]{10,11})$/,'55$1');
     const number=digits(data.display_phone);
     const official=verified.display_phone_number||verified.display_phone||verified.phone_number;
     if(!/^55[1-9][0-9]{9,10}$/.test(number)||(official&&digits(official)!==number))throw new ManagementError(400,'Confira o número do WhatsApp vinculado ao canal.');
     return respond(origin,201,{data:await rpc(action,{...args,label,phone_number_id:phone,display_phone:number,confirmed:true},true)});
    }
    if(!UUID.test(data.id||'')||typeof data.enabled!=='boolean')throw new ManagementError(400,'Confira o canal selecionado.');
    const channel=(summary.channels||[]).find(c=>c.id===data.id);
    if(!channel)throw new ManagementError(403,'Canal não autorizado para esta empresa.');
    if(data.enabled&&!channel.enabled)await verifyChannel(channel.phone_number_id);
    return respond(origin,200,{data:await rpc(action,{...args,id:channel.id,label,enabled:data.enabled},true)});
   }
   const tenant=clean(data.tenant_id,120)||access.tenant_id;
   if(!tenant||(!access.owner&&tenant!==access.tenant_id))throw new ManagementError(403,'Empresa não autorizada.');
   if(action==='list_users')return respond(origin,200,{data:await rpc(action,{tenant_id:tenant})});
   if(action==='profile_name'){
    if(access.owner)throw new ManagementError(403,'Use a conta empresarial.');
    const display_name=clean(data.display_name,100);
    if(display_name.length<2||/[\x00-\x1f\x7f]/.test(display_name))throw new ManagementError(400,'Informe um nome válido.');
    return respond(origin,200,{data:await rpc(action,{tenant_id:tenant,display_name},true)});
   }
   if(action==='update_user'){
    if(!UUID.test(data.user_id||'')||typeof data.active!=='boolean')throw new ManagementError(400,'Confira os dados do acesso.');
    const profile={tenant_id:tenant,user_id:data.user_id,display_name:clean(data.display_name,100),sector:clean(data.sector,20)||null,active:data.active};
    const hasEmail=Object.hasOwn(data,'email'),hasPassword=Object.hasOwn(data,'password')&&data.password!=='';
    if(access.owner){
     if(hasEmail||hasPassword)throw new ManagementError(403,'As credenciais do administrador da empresa pertencem ao responsável.');
     return respond(origin,200,{data:await rpc(action,profile)});
    }
    const email=hasEmail?clean(data.email,254).toLowerCase():null;
    const password=hasPassword?data.password:null;
    if(hasEmail&&(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))throw new ManagementError(400,'Informe um e-mail válido.');
    if(hasPassword&&(typeof password!=='string'||password.length<12||new TextEncoder().encode(password).length>72))throw new ManagementError(400,'Use uma senha com pelo menos 12 caracteres e no máximo 72 bytes.');
    const target=await rpc('check_user_edit',{...profile,...(hasEmail?{email}:{})},true);
    if(target?.user_id!==profile.user_id||!['team','client'].includes(target.role))throw new ManagementError(403,'Acesso não autorizado.');
    const credentials={};
    if(hasEmail&&email!==String(target.email||'').toLowerCase()){credentials.email=email;credentials.email_confirm=true;}
    if(hasPassword)credentials.password=password;
    let changed=false;
    if(Object.keys(credentials).length){
     const response=await fetcher(base+'/auth/v1/admin/users/'+encodeURIComponent(profile.user_id),{method:'PUT',headers:adminHeaders,body:JSON.stringify(credentials),redirect:'error',signal:AbortSignal.timeout(12000)});
     if(!response.ok){await response.body?.cancel();throw new ManagementError(response.status===429?429:response.status===422||response.status===409?409:400,'Não foi possível atualizar as credenciais. Confira o e-mail e a política de senhas.');}
     const updated=await response.json().catch(()=>null);
     if((updated?.id||updated?.user?.id)!==profile.user_id)throw new ManagementError(503,'Alteração de credenciais não confirmada. Consulte o cadastro antes de repetir.');
     changed=true;
     try{await rpc('revoke_user_sessions',{tenant_id:tenant,user_id:profile.user_id},true);}
     catch{throw new ManagementError(503,'Credenciais atualizadas, mas o encerramento das sessões não foi confirmado. Consulte o cadastro e tente novamente.');}
    }
    try{return respond(origin,200,{data:{...await rpc(action,profile),credentials_updated:changed}});}
    catch(e){if(changed)throw new ManagementError(409,'Credenciais atualizadas. Não foi possível salvar os demais dados; revise o cadastro e tente salvar novamente.');throw e;}
   }
   if(action!=='create_user')throw new ManagementError(400,'Ação inválida.');
   const email=clean(data.email,254).toLowerCase(),name=clean(data.display_name,100),role=data.role,sector=role==='team'?clean(data.sector,20):null;
   const privateAdmin=access.owner&&role==='admin';
   if(access.owner&&!privateAdmin||!access.owner&&role==='admin')throw new ManagementError(403,'Perfil não permitido.');
   if(privateAdmin&&'password' in data)throw new ManagementError(400,'A senha é definida pelo responsável da empresa.');
   const pass=privateAdmin?initialPassword():(typeof data.password==='string'?data.password:''),provision=data.provision_id;
   if(name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!ROLES.has(role)||(role==='team'&&!SECTORS.has(sector))||!UUID.test(provision||'')||pass.length<12||new TextEncoder().encode(pass).length>72)throw new ManagementError(400,'Confira e-mail, nome, perfil, setor e credenciais.');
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
   return respond(origin,201,{data:privateAdmin?{...saved,activation:await emailSetup(email)}:saved});
  }catch(e){return respond(origin,e instanceof ManagementError?e.status:503,{message:e instanceof ManagementError?e.message:'Operação não confirmada. Tente novamente no mesmo formulário.'})}
 };
}

