import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync('public/app.js','utf8');
const start=source.indexOf('async function dashboard(p,revision=rev)');
const end=source.indexOf('// Image data is fetched under the active user session',start);
assert.ok(start>=0&&end>start);
const dashboard=source.slice(start,end);
const marker=source.indexOf('// Read coalescing is session-local');
const cache=source.slice(marker,source.indexOf('async function count(',marker));
const ss=source.indexOf('async function sectors(p)'),se=source.indexOf('\n}\n',ss)+3;
const sectors=source.slice(ss,se);
const requestSource=source.slice(source.indexOf('async function request('),marker);
function defer(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}}
const settle=()=>new Promise(r=>setImmediate(r));
function node(tag,text=null,cls=''){return {tag,textContent:text,cls,children:[],attrs:{},append(...n){this.children.push(...n)},setAttribute(k,v){this.attrs[k]=v}}}
function walk(n,cls){return [n,...n.children.flatMap(x=>walk(x,cls))].filter(x=>x.cls===cls)}
function dash(role='admin'){
 const requests=[],tables=[],root=node('root');
 const c={rev:1,me:{role,display_name:'Tester',tenant_id:'tenant-test',user_id:'user-test',sector:'SUPORTE'},add(p,t,v,k){const n=node(t,v,k);p.append(n);return n},icon:n=>node('icon',n),btn(){},go(){},box(p,title){const n=node('box',title);p.append(n);return n},empty(p,v){p.append(node('empty',v))},clear(p){p.children=[]},scope:()=>({tenant_id:'eq.'+c.me.tenant_id}),isAdmin:()=>c.me.role==='admin',count(t,filters){const d=defer();requests.push({filters,...d});return d.promise},list(t,filters){const d=defer();requests.push({filters,...d});return d.promise},table(p,h,r){tables.push(r);p.append(node('table',r.length))}};
 vm.createContext(c);vm.runInContext(dashboard,c);return {c,root,requests,tables,run:()=>c.dashboard(root,1),metrics:()=>walk(root,'metric')};
}
test('dashboard attached before waiting',()=>assert.ok(source.includes("if(cur==='dashboard'){$('content').replaceChildren(fresh);await dashboard(fresh,ticket)}")));
test('six parallel requests; independent render',async()=>{const h=dash(),done=h.run();assert.equal(h.requests.length,6);assert.ok(h.metrics().every(n=>n.textContent==='…'));assert.ok(h.requests.every(x=>x.filters.tenant_id==='eq.tenant-test'));h.requests[5].resolve([{id:'test'}]);await settle();assert.equal(h.tables.length,1);h.requests[0].resolve(12);await settle();assert.equal(h.metrics()[0].textContent,'12');assert.equal(h.metrics()[1].textContent,'…');h.requests.slice(1,5).forEach(x=>x.resolve(0));await done;assert.equal(h.metrics()[1].textContent,'0');assert.ok(h.metrics().every(n=>n.attrs['aria-busy']==='false'))});
test('failure stays local and does not fake a zero',async()=>{const h=dash(),done=h.run();h.requests[0].reject(Error('offline'));h.requests[5].reject(Error('offline'));h.requests.slice(1,5).forEach(x=>x.resolve(3));await done;assert.equal(h.metrics()[0].textContent,'—');assert.equal(h.metrics()[1].textContent,'3');assert.equal(h.tables.length,0);assert.ok(JSON.stringify(h.root).includes('Atendimentos indisponíveis'))});
test('stale dashboard results after navigation or logout',async()=>{for(const kind of ['nav','logout']){const h=dash(),done=h.run();if(kind==='nav')h.c.rev++;else h.c.me=null;h.requests.slice(0,5).forEach(x=>x.resolve(9));h.requests[5].resolve([]);await done;assert.ok(h.metrics().every(x=>x.textContent==='…'));assert.equal(h.tables.length,0)}});
test('team sector and tenant filters',async()=>{const h=dash('team'),done=h.run();assert.equal(h.requests[2].filters.sector,'eq.SUPORTE');assert.equal(h.requests[3].filters.assigned_to,'eq.user-test');assert.ok(h.requests.every(x=>x.filters.tenant_id==='eq.tenant-test'));h.requests.slice(0,5).forEach(x=>x.resolve(0));h.requests[5].resolve([]);await done});
const params={select:'code,label,description',tenant_id:'eq.a',order:'code.asc'};
function harness(){let calls=[],now=1000,queue=[];const c={URLSearchParams,structuredClone,Date:{now:()=>now},token:'token-a',me:{active:true,user_id:'a1',tenant_id:'a',role:'admin',sector:'SUPORTE'},rev:1,qp:o=>new URLSearchParams(o).toString(),isStaff:()=>c.me?.role!=='client',request:path=>{calls.push(path);const d=defer();queue.push(d);return d.promise},scope:()=>({tenant_id:'eq.'+c.me.tenant_id})};vm.createContext(c);vm.runInContext(cache+'\n'+sectors,c);return {c,calls,queue,advance:n=>{now+=n},resolve:(i,r)=>queue[i].resolve({json:async()=>r})}}
test('coalescing and independent copies',async()=>{const h=harness(),a=h.c.list('luiza_sectors',params),b=h.c.list('luiza_sectors',{...params});assert.equal(h.calls.length,1);h.resolve(0,[{label:'Suporte'}]);const [x,y]=await Promise.all([a,b]);x[0].label='editado';assert.equal(y[0].label,'Suporte');assert.equal((await h.c.list('luiza_sectors',params))[0].label,'Suporte');assert.equal(h.calls.length,1)});
test('expiry and explicit invalidation',async()=>{const h=harness();let a=h.c.list('luiza_sectors',params);h.resolve(0,[{label:'A'}]);await a;h.advance(10001);a=h.c.list('luiza_sectors',params);assert.equal(h.calls.length,2);h.resolve(1,[]);await a;h.c.clearReferenceReads();a=h.c.list('luiza_sectors',params);assert.equal(h.calls.length,3);h.resolve(2,[]);await a});
test('tenant and session isolation',async()=>{const h=harness(),a=h.c.list('luiza_sectors',params);h.c.token='token-b';h.c.me={...h.c.me,user_id:'b1',tenant_id:'b'};const b=h.c.list('luiza_sectors',{...params,tenant_id:'eq.b'});assert.equal(h.calls.length,2);h.resolve(0,[{label:'private-a'}]);h.resolve(1,[{label:'private-b'}]);await assert.rejects(a,/Sessão alterada/);assert.equal((await b)[0].label,'private-b')});
test('knowledge without retention',async()=>{const h=harness(),a=h.c.list('luiza_knowledge',params),b=h.c.list('luiza_knowledge',params);assert.equal(h.calls.length,1);h.resolve(0,[]);await Promise.all([a,b]);const c=h.c.list('luiza_knowledge',params);assert.equal(h.calls.length,2);h.resolve(1,[]);await c});
test('live data is never cached',async()=>{const h=harness(),jobs=[];for(const [t,p] of [['luiza_messages',params],['luiza_catalog',{...params,select:'id,stock'}],['luiza_catalog',{...params,select:'*'}],['exe_customers',params],['luiza_sectors',{select:'code'}]])jobs.push(h.c.list(t,p),h.c.list(t,p));assert.equal(h.calls.length,10);h.queue.forEach((_,i)=>h.resolve(i,[]));await Promise.all(jobs)});
test('failed read not retained',async()=>{const h=harness(),a=h.c.list('luiza_sectors',params);h.queue[0].reject(Error('offline'));await assert.rejects(a,/offline/);const b=h.c.list('luiza_sectors',params);assert.equal(h.calls.length,2);h.resolve(1,[]);await b});
test('parallel sector counts and independent failures',async()=>{const h=harness(),pending=[],metrics=[];Object.assign(h.c,{add:(p,t,v,k)=>{const n={textContent:v,append(){}};if(k==='metric')metrics.push(n);return n},icon:()=>({}),count:(t,filters)=>{const d=defer();pending.push({filters,...d});return d.promise}});const a=h.c.sectors({});h.resolve(0,[{code:'A'},{code:'B'},{code:'C'}]);await settle();assert.equal(pending.length,3);pending[0].resolve(9);pending[1].reject(Error('offline'));pending[2].resolve(2);await a;assert.deepEqual(metrics.map(x=>x.textContent),['9','—','2']);assert.ok(pending.every(x=>x.filters.tenant_id==='eq.a'))});
test('stale sector count ignored',async()=>{const h=harness(),pending=[],metrics=[];Object.assign(h.c,{add:(p,t,v,k)=>{const n={textContent:v,append(){}};if(k==='metric')metrics.push(n);return n},icon:()=>({}),count:()=>{const d=defer();pending.push(d);return d.promise}});const a=h.c.sectors({});h.resolve(0,[{code:'A'}]);await settle();h.c.rev++;pending[0].resolve(5);await a;assert.equal(metrics[0].textContent,'…')});
test('writes invalidate reads during and after',async()=>{const h=harness();let finish;Object.assign(h.c,{API_BASE:'https://example.invalid',KEY:'test-key',AbortSignal,fetch:()=>new Promise(r=>{finish=r}),logout(){}});const a=h.c.list('luiza_sectors',params);h.resolve(0,[]);await a;vm.runInContext(requestSource.replace('async function request(','async function realRequest('),h.c);const mutation=h.c.realRequest('/rest/v1/luiza_sectors',{method:'PATCH'}),b=h.c.list('luiza_sectors',params),c=h.c.list('luiza_sectors',params);assert.equal(h.calls.length,3);h.resolve(1,[]);h.resolve(2,[]);await Promise.all([b,c]);finish({status:200,ok:true});await mutation;const d=h.c.list('luiza_sectors',params);assert.equal(h.calls.length,4);h.resolve(3,[]);await d});
test('old 401 cannot log out new session',async()=>{const h=harness();let finish,logouts=0;Object.assign(h.c,{API_BASE:'https://example.invalid',KEY:'test-key',AbortSignal,fetch:()=>new Promise(r=>{finish=r}),logout:()=>logouts++});vm.runInContext(requestSource.replace('async function request(','async function realRequest('),h.c);const a=h.c.realRequest('/rest/v1/luiza_sectors');h.c.token='token-new';finish({status:401,ok:false});await assert.rejects(a,/Sessão expirada/);assert.equal(logouts,0)});


const ownerSource=fs.readFileSync('public/gestao.js','utf8');
function snapshotContext(){
 const c=vm.createContext({structuredClone,token:'first',Date:{now:()=>c.now},now:0});
 vm.runInContext(ownerSource.slice(ownerSource.indexOf('const snapshots='),ownerSource.indexOf('async function request(')),c);
 return c;
}
test('Management returns isolated copies, expires and invalidates on changes',async()=>{
 const c=snapshotContext();let calls=0;const load=async()=>[{n:++calls}];
 const a=await c.snapshot('plans',load);a[0].n=100;
 assert.equal((await c.snapshot('plans',load))[0].n,1);
 c.now=10001;assert.equal((await c.snapshot('plans',load))[0].n,2);
 await c.changed(async()=>{});assert.equal((await c.snapshot('plans',load))[0].n,3);
 c.token='next';assert.equal((await c.snapshot('plans',load))[0].n,4)
});
test('Management rejects a late response from the previous login',async()=>{
 const c=snapshotContext(),d=defer(),pending=c.snapshot('companies',()=>d.promise);
 c.token='next';d.resolve([]);await assert.rejects(pending,/Sessão alterada/)
});
test('One dashboard RPC for all five cards, with tenant-scoped fallback on error',async()=>{
 for(const fail of [false,true]){
  const h=dash();let calls=0;
  h.c.dashboardCounts=async()=>{calls++;if(fail)throw Error('offline');return [9,2,3,1,4,3,5]};
  const done=h.run();await settle();assert.equal(calls,1);assert.equal(h.requests.length,fail?6:1);
  h.requests[0].resolve([]);h.requests.slice(1).forEach(r=>r.resolve(1));await done;
  assert.equal(h.metrics()[0].textContent,fail?'1':'9')
 }
});
test('Realtime keeps a fallback, coalesces invalidations, ignores other tenants and closes cleanly',()=>{
 let socket,updates=0;const timers=new Map(),listeners=new Map();
 class Socket{constructor(){socket=this;this.readyState=1}send(data){this.last=JSON.parse(data)}close(){this.onclose()}}
 const events={addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:k=>listeners.delete(k)};
 const c=vm.createContext({WebSocket:Socket,me:{tenant_id:'tenant-a'},API_BASE:'https://example.invalid',KEY:'test',token:'local',document:events,window:events,
 setTimeout:(fn,n)=>{timers.set(fn,n);return fn},clearTimeout:k=>timers.delete(k),setInterval:()=>1,clearInterval(){}});
 vm.runInContext(source.slice(source.indexOf('function watchInbox('),source.indexOf('async function dashboardCounts(')),c);
 const stop=c.watchInbox(()=>updates++);socket.onopen();
 assert.equal(socket.last.payload.config.postgres_changes[0].filter,'tenant_id=eq.tenant-a');
 const emit=(event,payload)=>socket.onmessage({data:JSON.stringify({topic:'realtime:inbox',event,payload})});
 assert.ok([...timers.values()].includes(5000));
 emit('system',{extension:'postgres_changes',status:'ok'});assert.ok([...timers.values()].includes(30000));
 const change=id=>emit('postgres_changes',{data:{record:{tenant_id:id}}});
 change('tenant-b');assert.ok(![...timers.values()].includes(190));
 change('tenant-a');change('tenant-a');
 for(const [fn,n] of timers)if(n===190){timers.delete(fn);fn()}
 assert.equal(updates,1);stop();assert.equal(timers.size,0);assert.equal(listeners.size,0)
});

test('Provider diagnostics use neutral wording and preserve actionable business errors',()=>{
 const c=vm.createContext({});
 vm.runInContext(source.slice(source.indexOf('function panelText('),source.indexOf('function note(')),c);
 for(const name of ['OPENAI_API_KEY','Coexy','Supabase','PostgREST','Netlify','ChatGPT','GPT-4']){
  assert.equal(c.panelText(name+' is unavailable','fallback'),'fallback');
  assert.doesNotMatch(c.error(Error(name)),/openai|coexy|supabase|postgres|netlify|chatgpt|gpt-/i);
 }
 assert.equal(c.error(Error('Revise o e-mail.')),'Revise o e-mail.');
});
test('EXE AI branding for client surfaces and explicit external processing information',()=>{
 const html=fs.readFileSync('public/painel.html','utf8');
 const status=fs.readFileSync('public/status/index.html','utf8');
 assert.doesNotMatch(html+status,/pelissar software|openai|coexy|supabase/i);
 const settings=source.slice(source.indexOf('async function prefs('),source.indexOf('async function legacy('));
 assert.doesNotMatch(settings,/openai|coexy|supabase|chatgpt/i);
 assert.match(settings,/serviço externo de IA/);
 assert.match(settings,/custo adicional/);
 assert.match(settings,/não envia mensagens aos clientes/);
});
