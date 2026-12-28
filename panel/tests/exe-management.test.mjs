import test from 'node:test';
import assert from 'node:assert/strict';
import {createManagementHandler} from '../server/exe-management.mjs';
const owner='00000000-0000-4000-8000-000000000001',uid='00000000-0000-4000-8000-000000000002',pid='00000000-0000-4000-8000-000000000003',tenant='00000000-0000-4000-8000-000000000004';
const env={SUPABASE_URL:'https://db.example.invalid',SUPABASE_ANON_KEY:'mock-public',SUPABASE_SERVICE_ROLE_KEY:'mock-service'};
const req=(action,data={},auth='Bearer '+'x'.repeat(100),origin='https://pelissaria.netlify.app')=>new Request('https://test.invalid',{method:'POST',headers:{origin,authorization:auth,'content-type':'application/json'},body:JSON.stringify({action,data,actor:uid})});
const company={legal_name:'Empresa Teste',tax_id:'11222333000181',business_phone:'11900000000',name:'Empresa Teste',slug:'empresa-teste',display_name:'Admin Teste',email:'new@example.invalid',plan_id:null,provision_id:pid};
test('unauthenticated and foreign origins cannot reach Auth admin',async()=>{let hits=0;const h=createManagementHandler({env,fetcher:async()=>{hits++;return Response.json({})}});assert.equal((await h(req('provision_company',company,''))).status,401);assert.equal((await h(req('provision_company',company,'Bearer '+'x'.repeat(100),'https://evil.invalid'))).status,403);assert.equal(hits,0)});
test('tenant cannot create company or access other tenant',async()=>{let hits=0;const h=createManagementHandler({env,fetcher:async(url,opts)=>{hits++;if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});assert.equal(JSON.parse(opts.body).p_action,'access');return Response.json({owner:false,admin:true,tenant_id:'a'})}});assert.equal((await h(req('provision_company',company))).status,403);assert.equal((await h(req('list_users',{tenant_id:'b'}))).status,403);assert.equal(hits,4)});
test('company plus first administrator provisioned together with unrevealed random password',async()=>{const seq=[];let generated;const h=createManagementHandler({env,fetcher:async(url,opts)=>{
 if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});
 if(url.endsWith('/auth/v1/admin/users')){seq.push('auth');const b=JSON.parse(opts.body);generated=b.password;assert.ok(generated.length>=40);assert.equal(b.app_metadata.exe_actor_id,owner);assert.equal(b.app_metadata.exe_tenant_id,tenant);return Response.json({id:uid})}
 if(url.includes('/auth/v1/recover?')){seq.push('email');assert.equal(JSON.parse(opts.body).email,company.email);assert.match(decodeURIComponent(url),/primeiro-acesso.html/);return Response.json({})}
 const b=JSON.parse(opts.body);assert.equal(b.p_actor,owner);assert.ok(!('password' in b.p_data));seq.push(b.p_action);
 if(b.p_action==='access')return Response.json({owner:true,admin:true,tenant_id:null});
 if(b.p_action==='prepare_company')return Response.json({id:tenant,user_id:null,completed:false});
 assert.equal(b.p_action,'finish_company');assert.equal(b.p_data.user_id,uid);assert.equal(b.p_data.provision_id,pid);return Response.json({id:tenant,user_id:uid,completed:true})
 }});const r=await h(req('provision_company',company));assert.equal(r.status,201);assert.deepEqual(seq,['access','prepare_company','auth','finish_company','email']);const body=await r.json();assert.equal(body.data.activation,'requested');assert.ok(!JSON.stringify(body).includes(generated));assert.ok(!('user_id' in body.data))});
test('retries reuse existing provision and report email delivery failure without exposing secrets',async()=>{const h=createManagementHandler({env,fetcher:async(url,opts)=>{if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});assert.ok(!url.includes('/admin/users'));if(url.includes('/auth/v1/recover?'))return Response.json({}, {status:429});const b=JSON.parse(opts.body);return Response.json(b.p_action==='access'?{owner:true,admin:true,tenant_id:null}:{id:tenant,user_id:uid,completed:true})}});const r=await h(req('provision_company',company));assert.equal(r.status,201);assert.equal((await r.json()).data.activation,'pending')});
test('owner cannot supply a customer administrator password or create team accounts',async()=>{const h=createManagementHandler({env,fetcher:async(url,opts)=>{if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});assert.equal(JSON.parse(opts.body).p_action,'access');return Response.json({owner:true,admin:true,tenant_id:null})}});assert.equal((await h(req('provision_company',{...company,password:'not-allowed'}))).status,400);assert.equal((await h(req('create_user',{tenant_id:tenant,role:'admin',password:'not-allowed'}))).status,400);assert.equal((await h(req('create_user',{tenant_id:tenant,role:'team'}))).status,403)});

test('new EXE AI domains permit CORS without weakening private management authentication',async()=>{
 let hits=0;
 const h=createManagementHandler({env,fetcher:async(url,opts)=>{
  hits++;
  if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});
  assert.equal(JSON.parse(opts.body).p_actor,owner);
  assert.equal(JSON.parse(opts.body).p_action,'access');
  return Response.json({owner:true,admin:true,tenant_id:null});
 }});
 for(const origin of ['https://exeai26.netlify.app','https://deploy-preview-1--exeai26.netlify.app']){
  const preflight=await h(new Request('https://test.invalid',{method:'OPTIONS',headers:{origin,'access-control-request-method':'POST','access-control-request-headers':'authorization,apikey,content-type'}}));
  assert.equal(preflight.status,204);
  assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
  assert.equal((await h(req('access',{},'',origin))).status,401);
  const access=await h(req('access',{},'Bearer '+'x'.repeat(100),origin));
  assert.equal(access.status,200);
  assert.equal((await access.json()).data.owner,true);
 }
 assert.equal(hits,4);
 for(const origin of ['https://exeai26.netlify.app.evil.invalid','https://other-site.netlify.app','http://exeai26.netlify.app']){
  const preflight=await h(new Request('https://test.invalid',{method:'OPTIONS',headers:{origin}}));
  assert.equal(preflight.status,403);
  assert.equal(preflight.headers.get('access-control-allow-origin'),null);
 }
 assert.equal(hits,4);
});

test('technical integration actions reject corporate admins before provider or private RPC',async()=>{
 const calls=[];
 const h=createManagementHandler({env,fetcher:async(url,opts)=>{
  if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});
  calls.push(JSON.parse(opts.body).p_action);return Response.json({owner:false,admin:true,tenant_id:tenant});
 }});
 for(const action of ['list_integrations','update_integration','link_integration','integration_diagnose'])
  assert.equal((await h(req(action,{tenant_id:tenant}))).status,403);
 assert.deepEqual(calls,['access','access','access','access']);
});
test('corporate admin credential changes check scoped account before Auth API and revoke sessions',async()=>{
 const calls=[];
 const h=createManagementHandler({env,fetcher:async(url,opts)=>{
  if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});
  const body=JSON.parse(opts.body);if(url.includes('/auth/v1/admin/users/')){
   calls.push('auth-update');assert.equal(url.split('/').at(-1),uid);assert.equal(body.email,'staff@example.invalid');assert.equal(body.email_confirm,true);assert.equal(body.password,'test-password-123');return Response.json({id:uid});
  }
  calls.push(body.p_action);assert.ok(!Object.hasOwn(body.p_data,'password'));
  if(body.p_action==='access')return Response.json({owner:false,admin:true,tenant_id:tenant});
  if(body.p_action==='check_user_edit')return Response.json({user_id:uid,role:'team',email:'old@example.invalid'});
  return Response.json({updated:true});
 }});
 const r=await h(req('update_user',{tenant_id:tenant,user_id:uid,display_name:'Staff test',sector:'SUPORTE',active:true,email:'staff@example.invalid',password:'test-password-123'}));
 assert.equal(r.status,200);assert.deepEqual(calls,['access','check_user_edit','auth-update','revoke_user_sessions','update_user']);
 assert.equal((await r.json()).data.credentials_updated,true);
});
test('admin can update only own profile name through actor-bound RPC',async()=>{
 const h=createManagementHandler({env,fetcher:async(url,opts)=>{
  if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});
  const b=JSON.parse(opts.body);if(b.p_action==='access')return Response.json({owner:false,admin:true,tenant_id:tenant});
  assert.equal(b.p_actor,owner);assert.equal(b.p_action,'profile_name');assert.deepEqual(b.p_data,{tenant_id:tenant,display_name:'Novo nome'});return Response.json({updated:true,display_name:'Novo nome'});
 }});
 assert.equal((await h(req('profile_name',{tenant_id:tenant,user_id:uid,display_name:'Novo nome'}))).status,200);
});

