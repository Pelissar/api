import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const home=fs.readFileSync('public/index.html','utf8'),panel=fs.readFileSync('public/painel.html','utf8'),app=fs.readFileSync('public/app.js','utf8'),js=fs.readFileSync('public/home.js','utf8'),management=fs.readFileSync('public/gestao.js','utf8'),privatePage=fs.readFileSync('public/gestao.html','utf8');
test('public and corporate portals never link to private administration',()=>{
 assert.match(home,/id="plan-list"/);assert.match(home,/href="\/painel\.html"/);
 for(const source of [home,panel,app])assert.ok(!/gestao\.html|area=gestao|Gestão EXE AI|ownerViews|platformOwner|list_companies|provision_company/.test(source));
 assert.ok(!home.includes('id="login-form"'));assert.match(panel,/id="login-form"/);assert.match(panel,/noindex,nofollow/);assert.match(privatePage,/noindex,nofollow/);assert.match(privatePage,/src="\/gestao\.js"/);
 for(const f of ['home.css','home.js','demo.css','brand.svg','primeiro-acesso.html','primeiro-acesso.js'])assert.ok(fs.existsSync('public/'+f));
});
test('home reads only public active plans',()=>{
 assert.match(js,/\/rest\/v1\/exe_plans\?/);assert.match(js,/active:'eq.true'/);assert.ok(!js.includes('exe_platform_costs'));assert.ok(!js.includes('innerHTML'));assert.match(js,/wa\.me\/5518920087819/);
});
test('administration has no operation renderer or data requests',()=>{
 assert.match(management,/access\?\.owner!==true/);assert.match(management,/provision_company/);assert.match(management,/E-mail do login da empresa/);assert.ok(!/luiza_threads|luiza_preferences|luiza_messages|exe_customers|exe_proposals|Abrir operação/.test(management));assert.match(app,/seats>=5/);
});
test('product preview uses real compiled application without network access',()=>{
 const demo=fs.readFileSync('public/demo.html','utf8'),script=fs.readFileSync('public/demo-app.js','utf8');
 assert.match(home,/id="product-demo"/);assert.match(home,/sandbox="allow-scripts"/);assert.ok(!home.includes('exe-atendimento-photo.svg'));assert.ok(demo.includes("connect-src 'none'"));assert.ok(!script.includes('supabase.co'));assert.ok(!script.includes('sb_publishable_'));assert.match(script,/async function dashboard\(p,revision=rev\)/);assert.match(script,/async function proposalsPage\(p\)/);assert.ok(!script.includes('provision_company'));
});


test('the approved EXE AI brand is shared across home, access and panels',()=>{
 for(const page of ['index.html','painel.html','gestao.html','primeiro-acesso.html','demo.html']){
  const html=fs.readFileSync('public/'+page,'utf8');
  assert.ok(html.includes('/brand-v4.webp'),page+' must use the approved logo');
  assert.ok(html.includes('/exe-favicon-v4.png'),page+' must use the updated favicon');
  assert.ok(html.includes('/exe-touch-v4.png'),page+' must use the updated touch icon');
  assert.ok(!html.includes('/brand.svg')&&!html.includes('/exe-favicon-v3'),page+' must not reference legacy branding');
 }
 assert.ok(app.includes('/brand-v4.webp')&&!app.includes('/brand.svg'));
 const logo=fs.readFileSync('public/brand-v4.webp');
 assert.equal(logo.subarray(0,4).toString(),'RIFF');
 assert.equal(logo.subarray(8,12).toString(),'WEBP');
 for(const file of ['exe-favicon-v4.png','exe-touch-v4.png']){
  const icon=fs.readFileSync('public/'+file);
  assert.equal(icon.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const size=file.includes('touch')?180:32;
  assert.equal(icon.readUInt32BE(16),size);assert.equal(icon.readUInt32BE(20),size);
 }
});

test('recovery reports rate limiting and prevents repeated requests without disabling provider protection',async()=>{
 const script=fs.readFileSync('public/primeiro-acesso.js','utf8');
 const elements=new Map();
 const element=id=>{if(!elements.has(id))elements.set(id,{textContent:'',value:'',hidden:false,focus(){}});return elements.get(id);};
 const button={disabled:false},timers=[],requests=[];
 element('reset-email').value='tester@example.invalid';
 let status=429;
 vm.runInNewContext(script,{
  document:{getElementById:element},location:{hash:'',origin:'https://exeai26.netlify.app',pathname:'/primeiro-acesso.html'},
  URLSearchParams,encodeURIComponent,AbortSignal,TextEncoder,
  history:{replaceState(){}},setTimeout:(fn,ms)=>timers.push({fn,ms}),
  fetch:async(url,opts)=>{requests.push({url,opts});return Response.json({}, {status});}
 });
 const event={preventDefault(){},submitter:button};
 const submit=element('request-form').onsubmit;
 await submit(event);
 assert.equal(requests.length,1);
 assert.match(element('activation-status').textContent,/Limite temporário/);
 assert.equal(button.disabled,true);
 assert.equal(timers[0].ms,60000);
 await submit(event);
 assert.equal(requests.length,1);
 timers.shift().fn();assert.equal(button.disabled,false);
 status=200;await submit(event);
 assert.equal(requests.length,2);
 assert.equal(new URL(requests[1].url).searchParams.get('redirect_to'),'https://exeai26.netlify.app/primeiro-acesso.html');
 assert.match(element('activation-status').textContent,/Se o e-mail estiver cadastrado/);
 assert.equal(button.disabled,true);
 assert.equal(timers[0].ms,60000);
});

test('recovery callbacks from the home page route only to the fixed recovery page',()=>{
 const script=fs.readFileSync('public/auth-callback.js','utf8');
 assert.match(home,/src="\/auth-callback\.js\?/);
 const run=hash=>{
  let redirected=null,cleared=false;
  vm.runInNewContext(script,{
   URLSearchParams,
   location:{hash,pathname:'/',replace:v=>{redirected=v}},
   history:{replaceState:()=>{cleared=true}}
  });
  return {redirected,cleared};
 };
 const mock='mock.token.'+'a'.repeat(30);
 const ok=run('#type=recovery&access_token='+mock+'&refresh_token=private&redirect_to=https://untrusted.invalid');
 assert.equal(ok.redirected,'/primeiro-acesso.html#type=recovery&access_token='+mock);
 assert.equal(ok.cleared,true);
 assert.deepEqual(run('#error=access_denied&error_code=otp_expired&error_description=ignored'),{redirected:'/primeiro-acesso.html#error=access_denied&error_code=otp_expired',cleared:true});
 assert.deepEqual(run('#planos'),{redirected:null,cleared:false});
 assert.deepEqual(run('#type=signup&access_token='+mock),{redirected:null,cleared:false});
});
test('expired recovery displays a local explanation without contacting the API',()=>{
 const script=fs.readFileSync('public/primeiro-acesso.js','utf8'),elements=new Map();
 const element=id=>{if(!elements.has(id))elements.set(id,{textContent:'',value:'',hidden:false,focus(){}});return elements.get(id)};
 let calls=0,cleared=false;
 vm.runInNewContext(script,{
  document:{getElementById:element},location:{hash:'#error=access_denied&error_code=otp_expired',origin:'https://exeai26.netlify.app',pathname:'/primeiro-acesso.html'},
  URLSearchParams,encodeURIComponent,AbortSignal,TextEncoder,
  history:{replaceState(){cleared=true}},setTimeout(){},fetch:()=>{calls++;throw Error('unexpected network call')}
 });
 assert.equal(calls,0);assert.equal(cleared,true);
 assert.match(element('activation-status').textContent,/já foi utilizado ou expirou/);
});

test('only private management renders integrations and corporate admin can edit staff credentials and own name',()=>{
 assert.ok(!app.includes('async function integrations(p)'));
 assert.ok(!app.includes("['luiza','knowledge','integrations']"));
 assert.match(management,/managementApi\('list_integrations'/);
 assert.match(management,/Gerenciar integrações desta empresa/);
 assert.match(app,/accountApi\('profile_name'/);
 assert.match(app,/Nova senha \(opcional\)/);
 assert.match(app,/email:mail\.value\.trim\(\)\.toLowerCase\(\)/);
});

test('learning review stays inside company knowledge and requires explicit review',()=>{
 assert.match(app,/if\(isAdmin\(\)\)await learningReview\(p\)/);
 assert.match(app,/rpc\('exe_learning_review',\{p_action:'approve'/);
 assert.match(app,/if\(!reviewed.checked\)/);
 assert.ok(!management.includes('exe_learning_review'));
});

test('company and management portals show the package release',()=>{
 const {version}=JSON.parse(fs.readFileSync('package.json','utf8'));
 for(const html of [panel,privatePage]){
  assert.ok(html.includes('<span>V'+version+'</span>'));
  assert.ok(html.includes('<span>'+version.split('.').slice(0,2).join('.')+'</span>'));
 }
});
