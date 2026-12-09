import test from 'node:test';
import assert from 'node:assert/strict';
import {createManagementHandler} from '../server/exe-management.mjs';
const owner='00000000-0000-4000-8000-000000000001',uid='00000000-0000-4000-8000-000000000002',pid='00000000-0000-4000-8000-000000000003';
const env={SUPABASE_URL:'https://db.example.invalid',SUPABASE_ANON_KEY:'mock-public',SUPABASE_SERVICE_ROLE_KEY:'mock-service'};
const req=(action,data={},auth='Bearer '+'x'.repeat(100),origin='https://pelissaria.netlify.app')=>new Request('https://test.invalid',{method:'POST',headers:{origin,authorization:auth,'content-type':'application/json'},body:JSON.stringify({action,data,actor:uid})});
test('unauthenticated requests and foreign origins cannot reach Auth admin',async()=>{
 let hits=0;const h=createManagementHandler({env,fetcher:async()=>{hits++;return Response.json({})}});
 assert.equal((await h(req('create_user',{},''))).status,401);
 assert.equal((await h(req('create_user',{},'Bearer '+'x'.repeat(100),'https://evil.invalid'))).status,403);
 assert.equal(hits,0);
});
test('tenant administrator cannot create another company or target another tenant',async()=>{
 let hits=0;const h=createManagementHandler({env,fetcher:async(url,opts)=>{hits++;if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});assert.equal(JSON.parse(opts.body).p_action,'access');return Response.json({owner:false,admin:true,tenant_id:'a'})}});
 assert.equal((await h(req('create_company',{name:'Teste',slug:'teste'}))).status,403);
 assert.equal((await h(req('list_users',{tenant_id:'b'}))).status,403);assert.equal(hits,4);
});
test('authorized owner provisions real auth account and passes only safe profile to RPC',async()=>{
 let sequence=[];const password='mock-password-only-123';
 const h=createManagementHandler({env,fetcher:async(url,opts)=>{
  if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});
  if(url.endsWith('/auth/v1/admin/users')){sequence.push('auth');const b=JSON.parse(opts.body);assert.equal(b.password,password);assert.equal(b.app_metadata.exe_actor_id,owner);assert.equal(b.app_metadata.exe_tenant_id,'new');return Response.json({id:uid})}
  const b=JSON.parse(opts.body);assert.equal(b.p_actor,owner);assert.ok(!opts.body.includes(password));sequence.push(b.p_action);
  if(b.p_action==='access')return Response.json({owner:true,admin:true,tenant_id:'a'});
  if(b.p_action==='check_create')return Response.json({allowed:true});
  assert.equal(b.p_data.user_id,uid);assert.equal(b.p_data.provision_id,pid);return Response.json({user_id:uid,email:'new@example.invalid',role:'admin'});
 }});
 const r=await h(req('create_user',{tenant_id:'new',display_name:'Admin Teste',email:'new@example.invalid',password,role:'admin',provision_id:pid}));
 assert.equal(r.status,201);assert.deepEqual(sequence,['access','check_create','auth','attach_user']);assert.ok(!(await r.text()).includes(password));
});
test('retry resumes exact marked account without creating another login',async()=>{
 const h=createManagementHandler({env,fetcher:async(url,opts)=>{if(url.endsWith('/auth/v1/user'))return Response.json({id:owner});assert.ok(!url.includes('/admin/users'));const b=JSON.parse(opts.body);return Response.json(b.p_action==='access'?{owner:true,admin:true,tenant_id:'a'}:b.p_action==='check_create'?{allowed:true,user_id:uid}:{user_id:uid})}});
 assert.equal((await h(req('create_user',{display_name:'Teste',email:'new@example.invalid',password:'mock-password-only-123',role:'admin',provision_id:pid}))).status,201);
});
