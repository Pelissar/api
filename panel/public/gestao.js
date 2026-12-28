'use strict';
const URL="https://zbqyqdabnsgptgnffoum.supabase.co",KEY="sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY";
const $=id=>document.getElementById(id);
const paths={
 helpdesk:['M3 14v-2a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-5M3 11h4v7H5a2 2 0 0 1-2-2zM21 11h-4v7h3'],
 upgrades:['M5 18 18 5M7 5h11v11'],
 news:['M3 5h18v14H3zM6 9h12M6 12h7M6 15h10'],
 support:['M3 4h18v13H9l-6 4zM7 9h10M7 13h6'],
 blog:['M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5'],
 operations:['M3 21h18M4 21V7h8v14M12 21V3h8v18'],
 plans:['M3 6h18v12H3zM3 10h18M6 15h4'],
 costs:['M4 20h16M6 16l4-5 3 2 5-7M14 6h4v4'],
 companies:['M3 21h18M4 21V7h8v14M12 21V3h8v18M7 11h2m-2 4h2m6-8h2m-2 4h2m-2 4h2'],
 access:['M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M13 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M17 10h5m-2.5-2.5v5'],
 proposals:['M6 3h9l5 5v13H6z','M15 3v6h5M9 13h7M9 17h5'],
 dashboard:['M3 3h7v7H3z','M14 3h7v7h-7z','M3 14h7v7H3z','M14 14h7v7h-7z'],
 chat:['M21 11.5a8.4 8.4 0 0 1-8.5 8.5H4l2.4-4.2A8.5 8.5 0 1 1 21 11.5Z','M8 10h8M8 14h5'],
 history:['M3 12a9 9 0 1 0 2.6-6.4L3 8','M3 3v5h5M12 7v5l3 2'],
 products:['M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Z','m3 7.5 9 4.5 9-4.5M12 12v9M7.5 5.25l9 4.5'],
 services:['M7 7V5h10v2M3 8h18v12H3z','M3 12h18M10 12v2h4v-2'],
 stock:['m3 9 9-6 9 6v12H3z','M7 21v-8h10v8M7 17h10'],
 knowledge:['M4 5h7a3 3 0 0 1 3 3v12a3 3 0 0 0-3-3H4z','M14 8a3 3 0 0 1 3-3h3v12h-3a3 3 0 0 0-3 3M7 9h4M7 13h4'],
 sectors:['M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6z','M12 8v4M6 16v-4h12v4'],
 team:['M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M16 15a4 4 0 0 1 5 4v2','M13 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM16 4a3.5 3.5 0 0 1 0 7'],
 crm:['M3 5h18v14H3z','M7 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 16v-1a3 3 0 0 1 6 0v1M14 10h4M14 14h4'],
 clients:['M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2','M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z'],
 luiza:['M8 3v3m8-3v3M8 18v3m8-3v3M3 8h3m-3 8h3m12-8h3m-3 8h3','M6 6h12v12H6zM10 10h4v4h-4z'],
 integrations:['m8 12-2 2a4 4 0 0 0 6 6l4-4a4 4 0 0 0 0-6M16 12l2-2a4 4 0 0 0-6-6L8 8a4 4 0 0 0 0 6','m9 15 6-6'],
 legacy:['M4 4h16v16H4zM8 8h8M8 12h8M8 16h5'],
 profile:['M4 20h16M7 20v-2a5 5 0 0 1 10 0v2','M15.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z'],
 refresh:['M20 7v5h-5M4 17v-5h5','M19 12a7 7 0 0 0-12-5M5 12a7 7 0 0 0 12 5'],
 logout:['M10 4H4v16h6M9 12h12m-4-4 4 4-4 4'],
 menu:['M4 6h16M4 12h16M4 18h16'],close:['m6 6 12 12M18 6 6 18'],
 done:['m5 12 5 5 9-10'],queue:['M5 5h14v14H5zM8 9h8M8 13h6'],
 arrow:['M5 12h14m-6-6 6 6-6 6'],
 empty:['M4 7h16v13H4zM4 7l3-4h10l3 4M8 12h8'],
};
function icon(name){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('fill','none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width','1.65');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');s.setAttribute('aria-hidden','true');s.setAttribute('class','icon');for(const d of paths[name]||paths.empty){const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);s.append(p)}return s}


let token='',refreshToken='',sessionTimer=null,view='companies',rev=0,selectedCompany=null,selectedIntegrationCompany=null;
const pages={helpdesk:['Suporte às empresas','Responda às dúvidas e aos relatos de erro dos clientes.'],upgrades:['Upgrades','Solicitações de mudança de plano.'],news:['Status e avisos','Comunicados, incidentes e histórico de atualizações da EXE AI.'],support:['Suporte do site','Conversas públicas da EXE AI, separadas das empresas atendidas.'],blog:['Blog da EXE AI','Crie, revise e publique artigos sem gerar um novo deploy.'],companies:['Empresas cadastradas','Cadastro, contratos e responsáveis das empresas.'],plans:['Planos comerciais','Gerencie os planos publicados.'],costs:['Custos e precificação','Parâmetros internos e simulação de margem.'],integrations:['Integrações das empresas','Gerencie conexões técnicas e canais de WhatsApp.'],profile:['Minha conta','Segurança do seu acesso administrativo.']};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==null&&text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e};
const add=(p,tag,text,cls)=>{const e=el(tag,text,cls);p.append(e);return e};
const clear=p=>p.replaceChildren();
const qp=o=>new URLSearchParams(o).toString();
const dt=v=>{if(!v)return '—';const s=String(v),d=new Date(/Z$|[+-]\d\d:\d\d$/.test(s)?s:s+'Z');return Number.isNaN(d.valueOf())?'—':d.toLocaleString('pt-BR')};
const money=v=>v===null||v===undefined?'Sob consulta':Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function box(p,title,description){const b=add(p,'section',null,'box');add(b,'h2',title);if(description)add(b,'p',description);return b}
function empty(p,text){const e=add(p,'div',null,'empty');e.append(icon('empty'));add(e,'span',text)}
function badge(p,t,kind=''){add(p,'span',t,'badge '+kind)}
function btn(p,text,fn,cls=''){const b=add(p,'button',text,cls);b.type='button';b.onclick=fn;return b}
function field(p,title,type='text',value='',wide=false){const l=add(p,'label',null,wide?'wide':'');add(l,'span',title);const f=add(l,type==='textarea'?'textarea':'input');if(type!=='textarea')f.type=type;f.value=value??'';return f}
function select(p,title,opts,value,wide=false){const l=add(p,'label',null,wide?'wide':'');add(l,'span',title);const s=add(l,'select');for(const [v,n]of opts){const o=add(s,'option',n);o.value=v}if(value!==undefined)s.value=value;return s}
function check(p,title,checked){const l=add(p,'label',null,'check wide');const c=add(l,'input');c.type='checkbox';c.checked=Boolean(checked);add(l,'span',title);return c}
function stat(p,title,value,name){const c=add(p,'div',null,'card metric-card');const i=add(c,'div',null,'metric-icon');i.append(icon(name));add(c,'small',title);add(c,'div',value,'metric')}
function info(p,k,v,kind=''){const r=add(p,'div',null,'row');add(r,'strong',k);badge(r,v,kind)}
function table(p,heads,items,render){if(!items.length){empty(p,'Nenhum registro encontrado.');return}const wrap=add(p,'div',null,'table-wrap'),t=add(wrap,'table'),hr=add(add(t,'thead'),'tr');for(const h of heads)add(hr,'th',h);const body=add(t,'tbody');for(const item of items){const tr=add(body,'tr');render(tr,item)}}
const cell=(r,v)=>add(r,'td',v);
function error(e){return e?.message||'Não foi possível concluir a operação.'}
function note(t){$('notice').textContent=t||''}

// Session-only snapshots for short return visits. Never cache access checks or user records.
const snapshots=new Map();
let cacheVersion=0,writing=0;
function invalidate(){snapshots.clear();cacheVersion++}
async function changed(work){
 invalidate();writing++;
 try{return await work()}finally{writing--;invalidate()}
}
async function snapshot(key,load){
 const session=token,version=cacheVersion;
 if(!session||writing)return load();
 let entry=snapshots.get(key);
 if(!entry||entry.session!==session||Date.now()>=entry.until){
  entry={session,until:Infinity};
  snapshots.set(key,entry);
  entry.job=load().then(data=>{entry.until=Date.now()+10000;return data}).catch(error=>{
   if(snapshots.get(key)===entry)snapshots.delete(key);
   throw error;
  });
 }
 const value=await entry.job;
 if(session!==token)throw Error('Sessão alterada.');
 if(version!==cacheVersion)return load();
 return structuredClone(value);
}
async function request(path,opts={}){if(!token)throw Error('Entre novamente.');const session=token,h={apikey:KEY,Authorization:'Bearer '+session,Accept:'application/json',...(opts.headers||{})};if(opts.body)h['Content-Type']='application/json';const r=await fetch(URL+path,{...opts,headers:h,signal:AbortSignal.timeout(15000)});if(session!==token)throw Error('Sessão alterada.');if(r.status===401){logout();throw Error('Sessão expirada. Entre novamente.')}if(!r.ok){let body;try{body=await r.json()}catch{};const msg=body?.code==='23505'?'Já existe um registro com estes dados.':body?.code==='23503'?'Conta ou cadastro relacionado não encontrado.':body?.code==='42501'?'Ação não permitida para sua conta ou para o responsável atual da conversa.':'Não foi possível concluir ('+r.status+').';throw Error(msg)}return r}
async function list(t,params){
 const path='/rest/v1/'+t+'?'+qp(params),load=async()=> (await request(path)).json();
 return ['exe_plans','exe_company_plans','exe_platform_costs'].includes(t)?snapshot(path,load):load()
}
async function count(t,params={}){const r=await request('/rest/v1/'+t+'?'+qp({select:'id',limit:'1',...params}),{headers:{Prefer:'count=exact'}});const n=r.headers.get('content-range')?.split('/').pop();if(n===undefined||n==='*')throw Error('Contagem não disponível.');return Number(n)}
async function rpc(name,body){const run=async()=> (await request('/rest/v1/rpc/'+name,{method:'POST',body:JSON.stringify(body)})).json().catch(()=>null);return body.action==='queue'?run():changed(run)}
function write(...args){return changed(()=>saveRows(...args))}
async function saveRows(t,method,filters,body){const res=await request('/rest/v1/'+t+(filters?'?'+qp(filters):''),{method,headers:{Prefer:'return=representation'},body:JSON.stringify(body)});const rows=await res.json();if(!Array.isArray(rows)||rows.length!==1)throw Error('Alteração não confirmada.');return rows[0]}

function managementApi(action,data={}){
 const run=()=>callManagement(action,data);
 if(action==='list_companies')return snapshot(action,run);
 return action==='access'||action.startsWith('list_')||action==='integration_diagnose'?run():changed(run);
}
async function callManagement(action,data={}){
 const session=token;if(!session)throw Error('Entre novamente.');
 const r=await fetch(URL+'/functions/v1/exe-management',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+session,'Content-Type':'application/json'},body:JSON.stringify({action,data}),cache:'no-store',signal:AbortSignal.timeout(40000)});
 const x=await r.json().catch(()=>({}));if(token!==session)throw Error('Sessão alterada.');if(!r.ok)throw Error(x.message||'Não foi possível concluir ('+r.status+').');return x.data
}

function companySlug(name){return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,'')}


function logout(){supportAlerts?.stop();invalidate();const access=token;token='';refreshToken='';clearTimeout(sessionTimer);rev++;selectedCompany=null;selectedIntegrationCompany=null;clear($('content'));$('shell').hidden=true;$('login').hidden=false;$('password').value='';$('login-error').textContent='';if(access)fetch(URL+'/auth/v1/logout',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+access}}).catch(()=>{})}
function scheduleRefresh(expires){clearTimeout(sessionTimer);sessionTimer=setTimeout(async()=>{const old=refreshToken;if(!old)return;try{const r=await fetch(URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:old}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();const d=await r.json();if(refreshToken!==old)return;invalidate();token=d.access_token;refreshToken=d.refresh_token;const access=await managementApi('access');if(!access?.owner)throw Error();supportAlerts?.renew();scheduleRefresh(d.expires_in)}catch{logout()}},Math.max(15,(Number(expires)||3600)-60)*1000)}
$('login-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;$('login-error').textContent='';try{
 const r=await fetch(URL+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value.trim(),password:$('password').value}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Confira suas credenciais.');
 const d=await r.json();if(!d.access_token)throw Error('Sessão inválida.');token=d.access_token;refreshToken=d.refresh_token||'';$('password').value='';
 // Overlap independent, RLS-protected reads. Nothing renders before the owner check.
 const accessCheck=managementApi('access');
 void directoryData().catch(()=>{});
 const access=await accessCheck;if(access?.owner!==true){logout();throw Error('Conta não autorizada.')}
 scheduleRefresh(d.expires_in);$('login').hidden=true;$('shell').hidden=false;$('top-account-name').textContent=d.user?.email||'Administrador';const p=$('profile');clear(p);add(p,'div','E','avatar');const q=add(p,'div');add(q,'strong','Gestão EXE AI');add(q,'small','Acesso administrativo');buildNav();startSupportAlerts(URL,d.user.id);go('companies');
}catch(err){if(token)logout();$('login-error').textContent=error(err)}finally{b.disabled=false}};
function buildNav(){const n=$('nav');clear(n);for(const [label,items]of [['CENTRAL DE OPERAÇÕES',['companies','helpdesk','support','news']],['GESTÃO COMERCIAL',['plans','upgrades','costs','blog']],['INFRAESTRUTURA',['integrations']],['CONTA',['profile']]]){add(n,'div',label,'nav-group');for(const key of items){const b=btn(n,'',()=>go(key),'nav-button');b.dataset.page=key;b.append(icon(key));add(b,'span',pages[key][0])}}}
function setMenu(open){$('sidebar').classList.toggle('open',open);$('menu-overlay').hidden=!open;$('menu-open').setAttribute('aria-expanded',String(open));}
function go(v){if(!Object.hasOwn(pages,v)||!token)return;view=v;setMenu(false);render()}
$('refresh').onclick=()=>{invalidate();render()};$('logout').onclick=logout;$('global-search').hidden=true;
function setCompact(value){$('shell').classList.toggle('compact-nav',value);$('nav-compact').setAttribute('aria-pressed',String(value));$('nav-compact').setAttribute('aria-label',value?'Expandir menu':'Recolher menu');$('nav-compact').title=value?'Expandir menu':'Recolher menu';try{localStorage.setItem('exe-nav-compact',value?'1':'0')}catch{}}
try{setCompact(localStorage.getItem('exe-nav-compact')==='1')}catch{}
$('nav-compact').onclick=()=>setCompact(!$('shell').classList.contains('compact-nav'));
$('menu-open').onclick=()=>setMenu(true);$('menu-close').onclick=()=>setMenu(false);$('menu-overlay').onclick=()=>setMenu(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
for(const [id,name,label]of [['menu-open','menu',null],['nav-compact','menu',null],['menu-close','close',null],['refresh','refresh','Atualizar'],['logout','logout','Sair da conta']]){const b=$(id);b.replaceChildren(icon(name));if(label)add(b,'span',label);}
$('password-toggle').onclick=()=>{const p=$('password'),b=$('password-toggle'),show=p.type==='password';p.type=show?'text':'password';b.textContent=show?'Ocultar':'Mostrar';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha')};

function recordView(page,start){
 const name='EXE AI / '+page;
 $('refresh').title='Atualizar · última carga em '+Math.round(performance.now()-start)+' ms';
 try{performance.clearMeasures(name);performance.measure(name,{start})}catch{}
}
async function render(){if(!token)return;const ticket=++rev,started=performance.now(),page=view;note('');$('title').textContent=pages[view][0];$('subtitle').textContent=pages[view][1];$('breadcrumb').textContent='EXE AI · GESTÃO PRIVADA';document.querySelectorAll('.nav-button').forEach(b=>{const on=b.dataset.page===view;b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});const temp=el('div');temp.setAttribute('role','status');add(temp,'progress').setAttribute('aria-label','Carregando');empty(temp,'Carregando '+pages[view][0]+'…');$('content').replaceChildren(temp);const fresh=el('div');try{if(view==='helpdesk')await companyHelp(fresh,true,ticket);else if(view==='upgrades')await upgradesPage(fresh,ticket);else if(view==='news')await newsPage(fresh,ticket);else if(view==='support')await supportPage(fresh,ticket);else if(view==='blog')await blogPage(fresh);else if(view==='companies')await companiesPage(fresh);else if(view==='plans')await plansPage(fresh);else if(view==='costs')await costsPage(fresh);else if(view==='integrations')await integrationsPage(fresh);else profilePage(fresh);if(ticket===rev){$('content').replaceChildren(fresh);recordView(page,started)}}catch(e){if(ticket===rev){note(error(e));clear($('content'));empty($('content'),'Não foi possível carregar esta página.')}}}
function profilePage(p){const b=box(p,'Minha conta','O acesso administrativo é independente dos ambientes das empresas.');btn(b,'Alterar minha senha',()=>location.href='/primeiro-acesso.html','secondary');btn(b,'Sair',logout,'ghost')}
const planFields='id,slug,name,summary,monthly_price,monthly_replies,features,featured,active,display_order';
async function plansPage(p){
 const rows=await list('exe_plans',{select:planFields,order:'display_order.asc,name.asc'});
 const b=box(p,'Catálogo comercial','Adicione, edite, oculte ou remova planos. A home pública consulta este catálogo. Limites são ofertas comerciais, não bloqueio automático de consumo nesta versão.');
 btn(b,'+ Novo plano',()=>edit(null),'primary');const tableArea=add(b,'div');const editor=add(p,'div');
 function draw(){clear(tableArea);table(tableArea,['Plano','Mensalidade','Respostas IA/mês','Destaque','Visibilidade',''],rows,(r,x)=>{const n=cell(r,x.name);add(n,'small',x.slug,'sub');cell(r,money(x.monthly_price));cell(r,Number(x.monthly_replies).toLocaleString('pt-BR'));badge(cell(r,''),x.featured?'Destaque':'Normal','neutral');badge(cell(r,''),x.active?'Publicado':'Oculto',x.active?'':'warn');const a=cell(r,'');btn(a,'Editar',()=>edit(x),'secondary');btn(a,x.active?'Ocultar':'Publicar',async()=>{try{Object.assign(x,await write('exe_plans','PATCH',{id:'eq.'+x.id},{active:!x.active}));draw();note('Visibilidade atualizada.')}catch(e){note(error(e))}},'ghost');})}
 draw();
 function edit(x){clear(editor);const b=box(editor,x?'Editar plano':'Cadastrar plano');const f=add(b,'form',null,'formgrid');const name=field(f,'Nome do plano','text',x?.name);name.required=true;name.maxLength=80;const slug=field(f,'Identificador','text',x?.slug);slug.required=true;slug.pattern='[a-z0-9][a-z0-9-]{1,49}';slug.maxLength=50;if(!x)name.oninput=()=>{if(!slug.dataset.manual)slug.value=companySlug(name.value).slice(0,50)};slug.oninput=()=>slug.dataset.manual='1';const desc=field(f,'Descrição','textarea',x?.summary,true);desc.maxLength=600;const price=field(f,'Mensalidade R$','number',x?.monthly_price??0);price.min=0;price.step='.01';price.required=true;const quota=field(f,'Respostas IA por mês','number',x?.monthly_replies??1000);quota.min=1;quota.max=1000000;quota.required=true;const order=field(f,'Ordem','number',x?.display_order??10);order.min=0;order.max=10000;order.required=true;const features=field(f,'Benefícios (um por linha)','textarea',(x?.features||[]).join('\n'),true);features.maxLength=1600;const featured=check(f,'Destacar plano na home',x?.featured);const active=check(f,'Publicar na home',x?.active??false);const actions=add(f,'div',null,'actions wide');const save=add(actions,'button','Salvar plano','primary');save.type='submit';btn(actions,'Cancelar',()=>clear(editor),'ghost');if(x)btn(actions,'Remover plano',async()=>{if(!confirm('Remover este plano? Se estiver vinculado a uma empresa, o banco impedirá a exclusão. Você também pode ocultá-lo.'))return;try{const res=await request('/rest/v1/exe_plans?'+qp({id:'eq.'+x.id}),{method:'DELETE',headers:{Prefer:'return=representation'}});const d=await res.json();if(d.length!==1)throw Error('Exclusão não confirmada.');rows.splice(rows.indexOf(x),1);draw();clear(editor);note('Plano removido.')}catch(e){note(error(e)+' Se houver empresa vinculada, oculte o plano.')}},'ghost');
 f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const data={name:name.value.trim(),slug:slug.value.trim(),summary:desc.value.trim(),monthly_price:Number(price.value),monthly_replies:Number(quota.value),features:features.value.split('\n').map(x=>x.trim()).filter(Boolean),featured:featured.checked,active:active.checked,display_order:Number(order.value)};if(data.features.length>16)throw Error('Use até 16 benefícios.');const saved=await write('exe_plans',x?'PATCH':'POST',x?{id:'eq.'+x.id}:null,data);if(x)Object.assign(x,saved);else rows.push(saved);rows.sort((a,b)=>a.display_order-b.display_order);draw();edit(x||saved);note('Plano salvo. A home pública usará os novos dados.')}catch(e){note(error(e))}finally{save.disabled=false}};if(editor.isConnected)editor.scrollIntoView({behavior:'smooth',block:'start'})}
}
async function costsPage(p){
 const [costRows,plans]=await Promise.all([list('exe_platform_costs',{select:'*',singleton:'eq.true',limit:'1'}),list('exe_plans',{select:planFields,order:'display_order.asc'})]);const x=costRows[0];if(!x)throw Error('Parâmetros de custo indisponíveis.');
 const b=box(p,'Parâmetros de custo internos','A OpenAI cobra por tokens e a Meta por mensagens entregues. Informe o custo real da Coexy ou use uma reserva. Estes dados não são publicados na home.');
 const f=add(b,'form',null,'formgrid');const model=field(f,'Modelo de referência','text',x.model);model.required=true;model.maxLength=80;
 const defs=[['input_usd_m','Entrada USD / milhão de tokens',.000001,0],['output_usd_m','Saída USD / milhão de tokens',.000001,0],['usd_brl','Câmbio de planejamento (R$/USD)',.0001,.0001],['input_tokens','Tokens de entrada por resposta',1,1],['output_tokens','Tokens de saída por resposta',1,1],['coexy_monthly','Coexy real por número/mês (R$)',.01,0],['coexy_reserve','Reserva Coexy por número/mês (R$)',.01,0],['meta_service','Meta serviço por mensagem (R$)',.00001,0],['meta_free','Franquia Meta serviço por número/mês',1,0],['overhead_brl','Reserva infraestrutura/suporte por empresa (R$)',.01,0]];
 const inputs={};for(const [key,label,step,min] of defs){const i=field(f,label,'number',x[key]??'');i.min=String(min);i.step=String(step);i.required=key!=='coexy_monthly';inputs[key]=i}
 add(f,'p','Simulação: 1 canal, uma mensagem de serviço por resposta IA. Mensagens humanas, templates, impostos, taxas e custos reais podem alterar o resultado. O modelo indicado não altera o processador.','sub wide');
 const btns=add(f,'div',null,'actions wide');const save=add(btns,'button','Salvar parâmetros','primary');save.type='submit';const forecast=box(p,'Simulação por plano','Custo aproximado e saldo antes de impostos, usando a franquia integral.');const result=add(forecast,'div');
 const values=()=>Object.fromEntries(defs.map(([k])=>[k,inputs[k].value===''&&k==='coexy_monthly'?null:Number(inputs[k].value)]));
 function draw(){clear(result);const v=values(),co=v.coexy_monthly??v.coexy_reserve;if(v.coexy_monthly===null)add(result,'p','Coexy não confirmado: reserva de '+money(co)+' por empresa.','notice');table(result,['Plano','OpenAI','Meta serviço','Coexy','Reserva infra','Custo estimado','Saldo antes de impostos'],plans,(r,p)=>{const n=Number(p.monthly_replies),ai=n*(v.input_tokens*v.input_usd_m+v.output_tokens*v.output_usd_m)/1000000*v.usd_brl,meta=Math.max(0,n-v.meta_free)*v.meta_service,total=ai+meta+co+v.overhead_brl;cell(r,p.name);cell(r,money(ai));cell(r,money(meta));cell(r,money(co));cell(r,money(v.overhead_brl));cell(r,money(total));cell(r,money(Number(p.monthly_price)-total));})}
 for(const i of Object.values(inputs))i.oninput=draw;draw();f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await write('exe_platform_costs','PATCH',{singleton:'eq.true'},{...values(),model:model.value.trim(),updated_at:new Date().toISOString()});draw();note('Parâmetros salvos.')}catch(e){note(error(e))}finally{save.disabled=false}};
}



function directoryData(){return Promise.all([managementApi('list_companies'),list('exe_plans',{select:'id,name,active',order:'display_order.asc'}),list('exe_company_plans',{select:'*'})])}
async function companiesPage(p){
 const [companies,plans,bindings]=await directoryData();
 if(!Array.isArray(companies))throw Error('Lista de empresas indisponível.');
 const binding=c=>bindings.find(x=>x.tenant_id===c.id);
 const hero=add(p,'section',null,'card management-hero');const copy=add(hero,'div');add(copy,'span','ADMINISTRAÇÃO DA PLATAFORMA','eyebrow');add(copy,'h2','Empresas e acessos');add(copy,'p','Crie empresas com o primeiro administrador, acompanhe planos e contratos. Cada empresa mantém seu ambiente operacional privado.');btn(hero,'+ Cadastrar empresa',()=>companyEditor(),'primary');
 const metrics=add(p,'div',null,'grid management-metrics');stat(metrics,'Empresas cadastradas',companies.length,'companies');stat(metrics,'Empresas ativas',companies.filter(x=>binding(x)?.status==='ACTIVE').length,'done');stat(metrics,'Administradores ativos',companies.reduce((n,x)=>n+Number(x.admins||0),0),'access');stat(metrics,'Em implantação',companies.filter(x=>!binding(x)||binding(x).status==='SETUP').length,'queue');
 const editor=add(p,'div'),directory=box(p,'Empresas cadastradas','Acompanhe somente informações administrativas e comerciais.');const search=add(directory,'input');search.placeholder='Buscar empresa';search.setAttribute('aria-label','Buscar empresa');const rows=add(directory,'div'),detail=add(p,'section',null,'company-detail');let generation=0;
 function draw(){clear(rows);const term=search.value.trim().toLowerCase();table(rows,['Empresa','Plano contratado','Situação comercial','Administrador','Acessos ativos',''],companies.filter(c=>[c.name,c.slug].join(' ').toLowerCase().includes(term)),(r,c)=>{const n=cell(r,c.name);add(n,'div',c.slug,'sub');const x=binding(c);if(x?.is_test)badge(n,'Ambiente de teste','warn');cell(r,plans.find(y=>y.id===x?.plan_id)?.name||'Sem plano');badge(cell(r,''),{SETUP:'Implantação',ACTIVE:'Ativo',PAUSED:'Pausado'}[x?.status]||'Implantação',x?.status==='ACTIVE'?'':'neutral');badge(cell(r,''),Number(c.admins)>0?'Configurado':'Pendente',Number(c.admins)>0?'':'warn');cell(r,String(c.users||0));btn(cell(r,''),'Gerenciar cadastro',()=>openCompany(c),'secondary')})}
 search.oninput=draw;draw();
 function companyEditor(){
  clear(editor);const b=box(editor,'Nova empresa','A empresa e o primeiro administrador são cadastrados juntos. O responsável recebe instruções para definir sua própria senha.');const f=add(b,'form',null,'formgrid');
  const name=field(f,'Nome da empresa','text','');name.required=true;name.maxLength=120;const slug=field(f,'Identificador interno','text','');slug.required=true;slug.maxLength=60;slug.pattern='[a-z0-9][a-z0-9-]{1,58}[a-z0-9]';
  const identification=pixCompanyFields(f);
  let manual=false;slug.oninput=()=>manual=true;name.oninput=()=>{if(!manual)slug.value=companySlug(name.value)};
  const plan=select(f,'Plano contratado',[['','A definir'],...plans.filter(x=>x.active).map(x=>[x.id,x.name])],'',true);
  add(f,'h3','Primeiro administrador','wide');const admin=field(f,'Nome do administrador','text','');admin.required=true;admin.maxLength=100;
  const email=field(f,'E-mail do login da empresa','email','');email.required=true;email.maxLength=254;email.autocomplete='off';
  add(f,'p','O e-mail deve pertencer ao responsável da empresa. Nenhuma senha ou link de autenticação é exibido nesta área. O administrador poderá cadastrar até cinco atendentes ativos no próprio portal.','notice wide');
  const buttons=add(f,'div',null,'actions wide');const save=add(buttons,'button','Cadastrar empresa e administrador','primary');save.type='submit';btn(buttons,'Cancelar',()=>clear(editor),'ghost');
  let provisionId=crypto.randomUUID(),lastIdentity='';
  f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{
   const data={...identification(),name:name.value.trim(),slug:slug.value.trim(),display_name:admin.value.trim(),email:email.value.trim().toLowerCase(),plan_id:plan.value||null};const identity=JSON.stringify(data);if(lastIdentity&&lastIdentity!==identity)provisionId=crypto.randomUUID();lastIdentity=identity;
   const c=await managementApi('provision_company',{...data,provision_id:provisionId});if(!c?.id)throw Error('Cadastro não confirmado. Repita o envio neste formulário.');
   selectedCompany=c.id;await render();note(c.activation==='requested'?'Empresa e login cadastrados. A solicitação de primeiro acesso foi enviada ao serviço de e-mail.':'Empresa e login cadastrados. O envio de e-mail está pendente; o administrador pode solicitar o primeiro acesso no portal. Confira o serviço de e-mail.');
  }catch(e){note(error(e))}finally{save.disabled=false}};
  editor.scrollIntoView({behavior:'smooth',block:'start'});
 }
 async function openCompany(c){
  selectedCompany=c.id;const ticket=++generation;clear(detail);add(detail,'p','Carregando cadastro…','sub');
  try{const admins=await managementApi('list_users',{tenant_id:c.id});if(ticket!==generation)return;clear(detail);const current=binding(c);const config=box(detail,c.name+' · contrato','Salvar altera o acesso da empresa. Para reduzir o plano, ajuste antes as vagas ativas e mantenha apenas Suporte no Essencial.');const form=add(config,'form',null,'formgrid');
   const plan=select(form,'Plano contratado',[['','Sem plano'],...plans.map(x=>[x.id,x.name+(x.active?'':' (oculto)')])],current?.plan_id||'');
   const state=select(form,'Situação comercial',[['SETUP','Implantação'],['ACTIVE','Ativo'],['PAUSED','Pausado (sem IA e módulos do plano)']],current?.status||'SETUP');const test=check(form,'Ambiente de teste',current?.is_test||false);
   const save=add(form,'button','Salvar contrato','primary wide');save.type='submit';form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const data={plan_id:plan.value||null,status:state.value,is_test:test.checked};const old=binding(c);const saved=await write('exe_company_plans',old?'PATCH':'POST',old?{tenant_id:'eq.'+c.id}:null,old?{...data,updated_at:new Date().toISOString()}:{...data,tenant_id:c.id});if(old)Object.assign(old,saved);else bindings.push(saved);draw();note('Configuração comercial salva.')}catch(err){note(error(err))}finally{save.disabled=false}};
   btn(config,'Gerenciar integrações desta empresa',()=>{selectedIntegrationCompany=c.id;go('integrations')},'secondary');
   void pixPanel(detail,c.id,true);void edUpload(detail,c.id);
   const section=box(detail,'Administrador da empresa','A conta é individual. A senha só é definida e recuperada pelo responsável, no portal empresarial.');
   if(admins.length){table(section,['Responsável','E-mail','Situação'],admins.filter(a=>a.role==='admin'),(r,a)=>{cell(r,a.display_name);cell(r,a.email);badge(cell(r,''),a.active?'Ativo':'Desativado',a.active?'':'warn')})}
   else{const a=add(section,'form',null,'formgrid');const n=field(a,'Nome do responsável','text','');n.required=true;n.maxLength=100;const mail=field(a,'E-mail do responsável','email','');mail.required=true;mail.maxLength=254;const create=add(a,'button','Criar primeiro administrador','primary wide');create.type='submit';let provision=crypto.randomUUID(),identity='';a.onsubmit=async e=>{e.preventDefault();create.disabled=true;try{const d={tenant_id:c.id,display_name:n.value.trim(),email:mail.value.trim().toLowerCase(),role:'admin',sector:null};const k=JSON.stringify(d);if(identity&&identity!==k)provision=crypto.randomUUID();identity=k;const saved=await managementApi('create_user',{...d,provision_id:provision});await render();note(saved.activation==='requested'?'Login criado; solicitação de primeiro acesso registrada.':'Login criado; envio de e-mail pendente.')}catch(err){note(error(err))}finally{create.disabled=false}}}
  }catch(e){if(ticket===generation){clear(detail);add(box(detail,c.name),'p',error(e),'error')}}
 }
 const current=companies.find(c=>c.id===selectedCompany);if(current)void openCompany(current);
}

async function integrationsPage(p){
 const companies=await managementApi('list_companies');
 if(!Array.isArray(companies))throw Error('Lista de empresas indisponível.');
 const panel=box(p,'Integrações das empresas','Apenas o proprietário da EXE AI pode vincular números, habilitar canais e testar as conexões. Os clientes não têm acesso a esta configuração. As credenciais permanecem nos servidores.');
 const company=select(panel,'Selecione a empresa',[['','Selecione…'],...companies.filter(c=>c.active).map(c=>[c.id,c.name])],selectedIntegrationCompany||'',true);
 const area=add(p,'div');
 let ticket=0;
 const alive=()=>p.isConnected||view==='integrations';
 async function show(){
  const id=company.value,run=++ticket;selectedIntegrationCompany=id||null;clear(area);
  if(!id){empty(area,'Selecione uma empresa para gerenciar seus canais.');return;}
  add(area,'p','Consultando conexões…','sub');
  try{
   const data=await managementApi('list_integrations',{tenant_id:id});
   if(run!==ticket||!alive())return;clear(area);
   const overview=box(area,'Estado da operação técnica','Estado do processador compartilhado e da automação da empresa selecionada.');
   function showState(data){
   for(const item of overview.querySelectorAll('[data-worker]'))item.remove();
   const live=add(overview,'div');live.dataset.worker='yes';
   info(live,'Automação WhatsApp',data.automation?.ai_enabled&&data.automation?.auto_whatsapp_enabled?'Ativada':'Desativada');
   info(live,'Processador',data.worker?.enabled?'Habilitado':'Desabilitado','neutral');
   info(live,'Último resultado',data.worker?.last_state||'Sem execução','neutral');
   info(live,'Fila pendente',String(data.queue?.queued||0),'neutral');
   info(live,'Em processamento',String(data.queue?.running||0),'neutral');
   info(live,'Falhas registradas',String(data.queue?.failed||0),'neutral');
   if(data.worker?.last_run_at)add(live,'p','Última execução: '+dt(data.worker.last_run_at),'sub');
   if(data.worker?.last_reason)add(live,'p','Diagnóstico do processador: '+data.worker.last_reason,'sub');
   if(data.worker?.last_reason==='management_http_402')add(live,'p','A Coexy recusou a operação (HTTP 402). Confira saldo, assinatura ou limite no provedor. Após 15 minutos, a equipe deve revisar as respostas de IA retidas.','error');
   else if(data.worker?.last_state==='unavailable')add(live,'p','Integração temporariamente indisponível; novas tentativas são feitas automaticamente.','error');
   }
   showState(data);
   let updating=false;
   const timer=setInterval(async()=>{
    if(!overview.isConnected||run!==ticket||view!=='integrations'||!token){clearInterval(timer);return}
    if(updating||document.hidden)return;
    updating=true;
    try{const next=await managementApi('list_integrations',{tenant_id:id});if(overview.isConnected&&run===ticket)showState(next)}
    catch{const live=overview.querySelector('[data-worker]');if(live)live.textContent='Indicadores temporariamente indisponíveis.'}
    finally{updating=false}
   },30000);
   const diagnosis=box(area,'Diagnóstico de conexões','Consultas somente leitura à OpenAI, ao Supabase e à Coexy, utilizando as credenciais reais do processador. Não envia mensagens.');
   const result=add(diagnosis,'div');
   btn(diagnosis,'Testar conexões',async e=>{const b=e.currentTarget;b.disabled=true;clear(result);add(result,'p','Verificando APIs…','sub');try{
    const x=await managementApi('integration_diagnose',{tenant_id:id});if(run!==ticket)return;clear(result);
    for(const [name,key] of [['OpenAI','openai'],['Supabase','supabase'],['Coexy','coexy']])info(result,name,x[key]?.detail||'Sem retorno',x[key]?.state==='ok'?'':'warn');
    for(const c of x.coexy?.channels||[])info(result,'Canal '+c.phoneNumberId,c.matched?c.status+(c.tokenAvailable?' · credencial disponível':' · credencial pendente'):'Não localizado',c.matched&&c.status==='active'&&c.tokenAvailable?'':'warn');
    add(result,'p','Verificado em '+dt(x.checkedAt)+'.','sub');
   }catch(err){clear(result);add(result,'p',error(err),'error')}finally{b.disabled=false}},'primary');
   const hook=box(area,'Webhook de WhatsApp','O endereço recebe eventos autenticados da Coexy.');
   const endpoint=field(hook,'URL do webhook','text','https://exeai26.netlify.app/.netlify/functions/webhook',true);endpoint.readOnly=true;
   btn(hook,'Copiar URL',async()=>{try{await navigator.clipboard.writeText(endpoint.value);note('URL copiada.')}catch{endpoint.select();note('Copie a URL selecionada.')}},'secondary');
   const hookResult=add(hook,'div');
   btn(hook,'Verificar configuração do webhook',async e=>{const b=e.currentTarget;b.disabled=true;clear(hookResult);try{const r=await fetch('/.netlify/functions/status',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Diagnóstico do webhook indisponível ('+r.status+').');const x=await r.json();info(hookResult,'Assinatura do webhook',x.webhook?.ready?'Configurada':'Pendente',x.webhook?.ready?'':'warn');info(hookResult,'Envio Netlify',x.sendEnabled?'Habilitado':'Desabilitado','neutral');}catch(err){add(hookResult,'p',error(err),'error')}finally{b.disabled=false}},'secondary');
   const channels=box(area,'Canais da empresa','O Phone number ID é único e não pode ser transferido por este formulário. Um novo canal inicia desativado e deve ser validado antes de ser habilitado.');
   const editArea=add(area,'div');
   btn(channels,'+ Vincular número validado',()=>edit(null),'primary');
   table(channels,['Nome','Phone number ID','Número','Situação','Último recebimento',''],data.channels||[],(r,x)=>{cell(r,x.label);cell(r,x.phone_number_id);cell(r,x.display_phone||'—');badge(cell(r,''),x.enabled?'Habilitado':'Desativado',x.enabled?'':'neutral');cell(r,dt(x.last_received_at));btn(cell(r,''),'Editar canal',()=>edit(x),'secondary')});
   function edit(x){
    clear(editArea);const b=box(editArea,x?'Editar canal':'Vincular número','Confirme a autorização da empresa. Nenhuma chave é inserida ou exibida nesta tela.');
    const f=add(b,'form',null,'formgrid'),label=field(f,'Nome do canal','text',x?.label||'',true);label.required=true;label.maxLength=120;
    const phone=field(f,'Phone number ID (Meta)','text',x?.phone_number_id||'',true);phone.required=true;phone.pattern='[0-9]{5,40}';phone.maxLength=40;phone.readOnly=Boolean(x);
    const number=x?null:field(f,'WhatsApp empresarial com DDD','tel','',true);
    if(number){number.required=true;number.maxLength=22}
    const enabled=x?check(f,'Habilitar recebimento e envio neste canal',x.enabled):null;
    const confirmOwner=x?null:check(f,'Confirmo que este número pertence à empresa selecionada e que tenho autorização para vinculá-lo.',false);
    const actions=add(f,'div',null,'actions wide'),save=add(actions,'button',x?'Salvar canal':'Validar e vincular','primary');save.type='submit';btn(actions,'Cancelar',()=>clear(editArea),'ghost');
    f.onsubmit=async e=>{e.preventDefault();if(run!==ticket||company.value!==id)return;if(!x&&!confirmOwner.checked){note('Confirme a autorização do número.');return;}save.disabled=true;try{
     const payload=x?{tenant_id:id,id:x.id,label:label.value.trim(),enabled:enabled.checked}:{tenant_id:id,label:label.value.trim(),phone_number_id:phone.value.trim(),display_phone:number.value.trim(),confirmed:true};
     await managementApi(x?'update_integration':'link_integration',payload);await show();note(x?'Canal atualizado.':'Número validado e vinculado; habilite após conferir o webhook.');
    }catch(err){note(error(err))}finally{save.disabled=false}};editArea.scrollIntoView({behavior:'smooth',block:'start'});
   }
   const metadata=box(area,'Eventos da Meta','Somente metadados administrativos dos canais, sem conversas dos clientes.');
   for(const x of data.channels||[]){const b=add(metadata,'div',null,'integration-meta');add(b,'strong',x.label);info(b,'WABA',x.waba_id||'Não confirmado','neutral');info(b,'Nome aprovado',x.verified_name||'Aguardando evento','neutral');info(b,'Histórico',x.history_progress==null?'Aguardando':x.history_progress+'%','neutral');}
   table(metadata,['Evento','Descrição','Data'],data.events||[],(r,x)=>{cell(r,x.event_type);cell(r,x.summary);cell(r,dt(x.occurred_at))});
  }catch(e){if(run===ticket){clear(area);add(area,'p',error(e),'error');}}
 }
 company.onchange=show;void show();
}


async function blogPage(parent){
 const endpoint=URL+'/rest/v1/exe_blog_articles';
 async function articles(query,method='GET',payload){
  if(!token)throw Error('Sessão encerrada.');
  const res=await fetch(endpoint+'?'+new URLSearchParams(query),{
   method,cache:'no-store',signal:AbortSignal.timeout(15000),
   headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'return=representation'},
   body:payload?JSON.stringify(payload):undefined
  });
  if(!res.ok)throw Error(res.status===409?'Endereço já cadastrado. Escolha outro.':'Falha no blog. Verifique sua sessão e os campos.');
  return res.json();
 }
 const editor=box(parent,'Editor de artigos','Separe parágrafos com uma quebra de linha. Use ## antes dos subtítulos. As alterações públicas podem levar alguns minutos.');
 const library=box(parent,'Publicações','Somente artigos publicados ficam visíveis para visitantes.');
 let original='',busySaving=false;
 function editorForm(record={}){
  if(busySaving)return;
  if(original&&original!==valuesNow()&&!confirm('Descartar as alterações ainda não salvas?'))return;
  clear(editor);
  add(editor,'h2',record.slug?'Editar artigo':'Novo artigo');
  add(editor,'p','Cada parágrafo ocupa uma linha. Comece subtítulos com ## e um espaço. O site pode levar até seis minutos para atualizar.');
  const form=add(editor,'form',null,'formgrid');
  const title=field(form,'Título','text',record.title,true), slug=field(form,'Endereço após /blog/','text',record.slug,true);
  const summary=field(form,'Resumo para a busca','textarea',record.summary,true);
  const body=field(form,'Artigo','textarea',record.body,true);body.rows=16;
  slug.readOnly=!!record.slug;slug.pattern='[a-z0-9]+(-[a-z0-9]+)*';
  for(const [input,min,max] of [[title,8,110],[summary,40,220],[slug,3,88],[body,200,50000]]){
   input.minLength=min;input.maxLength=max;input.required=true;
   add(input.parentElement,'small',min+' a '+max+' caracteres');
  }
  title.oninput=()=>{if(!record.slug&&!slug.dataset.changed)slug.value=title.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,88).replace(/^-+|-+$/g,'')};
  slug.oninput=()=>{slug.dataset.changed='yes'};
  form.onsubmit=e=>e.preventDefault();
  const controls=add(form,'div',null,'wide actions'),feedback=add(form,'p',null,'wide');
  feedback.setAttribute('role','status');
  const preview=add(editor,'article');preview.hidden=true;
  btn(controls,'Prévia',()=>{
   clear(preview);preview.hidden=false;add(preview,'h2',title.value);add(preview,'p',summary.value);
   for(const line of body.value.split('\n'))add(preview,line.startsWith('## ')?'h3':'p',line.replace(/^## /,''));
   preview.scrollIntoView({block:'nearest'});
  },'ghost');
  async function save(published){
   if(busySaving||!form.reportValidity())return;
   const data={title:title.value.trim(),body:body.value.trim(),summary:summary.value.trim(),published};
   if([data.title,data.body,data.summary,slug.value].some((v,i)=>v.length<[8,200,40,3][i])||slug.value==='index'){feedback.textContent='Revise o tamanho dos campos e o endereço.';return}
   if((published||record.published)&&!confirm(published?'Publicar estas alterações no site?':'Retirar este artigo do site e salvar como rascunho?'))return;
   busySaving=true;feedback.textContent='Salvando…';
   const inputs=[...form.elements];inputs.forEach(i=>i.disabled=true);
   let saved;
   try{
    const result=record.slug?await articles({slug:'eq.'+record.slug,updated_at:'eq.'+record.updated_at},'PATCH',{...data,updated_at:new Date().toISOString()}):await articles({},'POST',{...data,slug:slug.value});
    saved=result[0];if(!saved)throw Error('O artigo mudou em outra sessão. Copie seu texto antes de atualizar.');
   }catch(err){feedback.textContent=err.message}
   finally{busySaving=false;inputs.forEach(i=>i.disabled=false)}
   if(saved){original='';editorForm(saved);note(published?'Artigo publicado.':'Rascunho salvo.');await listPosts().catch(()=>note('Artigo salvo. Atualize a lista.'))}
  }
  btn(controls,record.published?'Retirar do site':'Salvar rascunho',()=>save(false),'secondary');
  btn(controls,record.published?'Publicar alterações':'Publicar',()=>save(true),'primary');
  original=valuesNow();
 }
 function valuesNow(){return JSON.stringify([...editor.querySelectorAll('input,textarea')].map(el=>el.value))}
 async function listPosts(){
  const items=await articles({select:'slug,title,published,updated_at',order:'updated_at.desc'});
  clear(library);add(library,'h2','Publicações');btn(library,'Novo artigo',()=>{editorForm();editor.scrollIntoView()},'secondary');
  for(const item of items){
   const line=add(library,'section',null,'box');add(line,'h3',item.title);
   add(line,'p',(item.published?'Publicado':'Rascunho')+' · '+dt(item.updated_at));
   btn(line,'Editar',async()=>{try{const [post]=await articles({slug:'eq.'+item.slug,select:'*'});if(post){editorForm(post);editor.scrollIntoView()}}catch(e){note(e.message)}},'ghost');
   if(item.published){const a=add(line,'a',' Ver no site ↗');a.href='https://exeai.com.br/blog/'+item.slug+'/';a.target='_blank';a.rel='noopener noreferrer'}
  }
 }
 editorForm();await listPosts();
}

async function upgradesPage(p,ticket){
 const data=await rpc('exe_subscription',{action:'queue'});
 const current=()=>token&&view==='upgrades'&&ticket===rev;
 if(!current())return;
 const top=box(p,'Pedidos de upgrade','Aprove somente após confirmar as condições comerciais com a empresa. A aprovação libera os recursos imediatamente e não processa pagamentos.');
 btn(top,'Atualizar pedidos',()=>go('upgrades'),'secondary');
 if(!data?.length){empty(p,'Nenhum upgrade pendente.');return}
 for(const item of data){
  const b=box(p,item.company,item.current+' → '+item.target+' · '+money(item.price)+'/mês · '+Number(item.quota).toLocaleString('pt-BR')+' respostas de IA · '+dt(item.created));
  const bar=add(b,'div',null,'actions');
  async function decide(action){
   if(!current()||!confirm((action==='approve'?'Confirmar contratação e liberar ':'Recusar o pedido de ')+item.target+' para '+item.company+'?'))return;
   yes.disabled=no.disabled=true;
   try{await rpc('exe_subscription',{action,ref:item.id});if(current())go('upgrades')}
   catch{if(current()){yes.disabled=no.disabled=false;note('Atualize os pedidos. O contrato, preço ou pedido pode ter mudado.')}} 
  }
  const yes=btn(bar,'Aprovar upgrade',()=>decide('approve'),'primary');
  const no=btn(bar,'Recusar',()=>decide('decline'),'secondary')
 }
}

async function newsPage(parent,ticket){
 const kinds=[['notice','Aviso'],['release','Atualização • Changelog'],['incident','Incidente ou manutenção']];
 const services=[['all','Todos os serviços'],['site','Site'],['panel','Painel'],['ai','Inteligência artificial'],['meta','WhatsApp Business · Meta'],['data','Dados']];
 const states=[['warn','Instabilidade'],['down','Indisponível'],['maintenance','Em manutenção'],['resolved','Resolvido']];
 const current=()=>token&&view==='news'&&ticket===rev;
 async function api(data){
  if(!current())throw Error('Sessão encerrada.');
  const r=await fetch('/.netlify/functions/health',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data),signal:AbortSignal.timeout(16000)});
  if(!r.ok)throw Error(r.status===409?'A lista mudou. Reabra a seção antes de salvar.':r.status===422?'Limite de 200 registros. Remova um registro antigo.':r.status===403?'Acesso exclusivo da gestão. Verifique a sessão.':'Não foi possível salvar. Confira os campos e tente novamente.');
  return r.json()
 }
 let data=await api({op:'list'}),busy=false;
 const top=box(parent,'Central de comunicação','Avisos e atualizações aparecem na página pública de status. Incidentes publicados afetam o indicador do serviço até serem resolvidos ou retirados.');
 const link=add(top,'a','Ver página pública ↗','secondary');link.href='https://exeai.com.br/status/';link.target='_blank';link.rel='noopener';
 const editor=add(parent,'div'),list=add(parent,'div');
 async function save(payload){
  if(busy)return;
  busy=true;
  try{
   data=await api({...payload,version:data.version});
   if(current()){draw();edit();note(payload.op==='delete'?'Registro excluído.':payload.published?'Publicado na central de status.':'Rascunho salvo.')}
  }catch(e){if(current())note(e.message)}finally{busy=false}
 }
 function edit(item={}){
  clear(editor);
  const card=box(editor,item.id?'Editar publicação':'Nova publicação');
  const f=add(card,'form',null,'formgrid');
  const kind=select(f,'Categoria',kinds,item.kind),service=select(f,'Serviço',services,item.service);
  const state=select(f,'Situação',states,item.state,true);
  const update=()=>{state.parentElement.hidden=kind.value!=='incident'};
  kind.onchange=update;update();
  const title=field(f,'Título','text',item.title,true),body=field(f,'Mensagem pública','textarea',item.body,true);
  title.required=body.required=true;title.maxLength=110;body.maxLength=1800;body.rows=5;
  const actions=add(f,'div',null,'actions wide');
  const submit=add(actions,'button',item.published?'Atualizar publicação':'Publicar','primary');submit.type='submit';
  btn(actions,item.published?'Retirar do ar e salvar rascunho':'Salvar rascunho',()=>persist(false),'secondary');
  if(item.id)btn(actions,'Cancelar',()=>edit(),'ghost');
  function persist(published){
   if(!f.reportValidity()||!title.value.trim()||!body.value.trim())return;
   if(!published&&item.published&&!confirm('Retirar esta publicação da página pública?'))return;
   save({op:'save',id:item.id,kind:kind.value,service:service.value,state:kind.value==='incident'?state.value:'info',title:title.value,body:body.value,published})
  }
  f.onsubmit=e=>{e.preventDefault();persist(true)}
 }
 function draw(){
  clear(list);add(list,'h2','Histórico e rascunhos');
  for(const i of data.items){
   const b=box(list,i.title,[i.published?'Publicado':'Rascunho',Object.fromEntries(kinds)[i.kind],Object.fromEntries(services)[i.service],Object.fromEntries(states)[i.state],i.date.length===10?i.date.split('-').reverse().join('/'):dt(i.date)].filter(Boolean).join(' · '));
   add(b,'p',i.body);
   const a=add(b,'div',null,'actions');
   btn(a,'Editar',()=>{if(!busy){edit(i);editor.scrollIntoView({block:'start'})}},'secondary');
   if(i.kind==='incident'&&i.state!=='resolved'&&i.published)btn(a,'Marcar como resolvido',()=>{if(confirm('Publicar a resolução deste incidente?'))save({...i,op:'save',state:'resolved'})},'secondary');
   btn(a,'Excluir',()=>{if(confirm('Excluir definitivamente “'+i.title+'”?'))save({op:'delete',id:i.id})},'ghost')
  }
 }
 edit();draw()
}
async function supportPage(parent,ticket){
 const current=()=>Boolean(token)&&view==='support'&&rev===ticket;
 let cursor='',active='',selectedVersion=-1,rows=[],working=false,polling=false;
 const identity=add(parent,'details',null,'box');
 add(identity,'summary','Apresentação da empresa e do criador');
 const card=field(identity,'Resposta sobre o criador e a propriedade (até 340 caracteres)','textarea','',true);
 card.maxLength=340;card.placeholder='Lucas Pelissar, desenvolvedor da EXE AI pela Pelissar Software.';
 const save=btn(identity,'Salvar apresentação',async()=>{
  save.disabled=true;
  try{await call('identity',{text:card.value});note('Apresentação atualizada.')}catch(e){note(e.message)}finally{save.disabled=false}
 },'secondary');
 const area=add(parent,'div',null,'site-inbox');
 const left=add(area,'div',null,'box'),right=add(area,'div',null,'box');
 const total=add(left,'h2','Conversas'),list=add(left,'div',null,'site-tickets');
 const title=add(right,'h2','Escolha uma conversa');
 const history=add(right,'div',null,'site-history');
 const commands=add(right,'div',null,'site-actions');
 const compose=add(right,'form',null,'site-compose');
 const message=field(compose,'Mensagem da equipe','textarea','',true);
 message.maxLength=1500;message.required=true;
 const send=add(compose,'button','Enviar resposta','primary');send.type='submit';
 compose.hidden=true;
 const labels={ia:'IA ativa',fila:'Aguardando equipe',equipe:'Com a equipe',encerrado:'Encerrado'};
 async function call(op,data={}){
  if(!current())throw Error('Atendimento encerrado.');
  const r=await fetch('/.netlify/functions/site-support',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({op,...data}),cache:'no-store',signal:AbortSignal.timeout(16000)});
  if(!r.ok)throw Error(r.status===409?'Esta conversa mudou. Confira o histórico antes de responder.':r.status===403?'Acesso exclusivo da gestão. Verifique sua sessão.':'Não foi possível atualizar o suporte. Tente novamente.');
  return r.json()
 }
 function show(data){
  if(data.id!==active||data.version<selectedVersion||!current())return;
  selectedVersion=data.version;title.textContent=labels[data.state]+' · '+data.id.slice(0,7);
  clear(history);clear(commands);
  for(const m of data.messages){
   const line=add(history,'div',null,'site-row '+m.role);
   add(line,'small',({cliente:'Visitante',ia:'IA',equipe:'Equipe'})[m.role]+' · '+new Date(m.at).toLocaleString('pt-BR'));
   add(line,'p',m.text)
  }
  history.scrollTop=history.scrollHeight;compose.hidden=data.state==='encerrado';
  if(!compose.hidden){
   if(data.state!=='equipe')btn(commands,'Assumir conversa',()=>action('claim'),'secondary');
   if(data.state!=='ia')btn(commands,'Retomar IA',()=>action('resume'),'secondary');
   btn(commands,'Encerrar',()=>{if(confirm('Encerrar esta conversa?'))action('close')},'ghost')
  }
 }
 async function choose(id){
  if(working||id===active)return;
  if(message.value&&!confirm('Descartar a resposta ainda não enviada?'))return;
  message.value='';active=id;selectedVersion=-1;compose.hidden=true;clear(history);clear(commands);title.textContent='Carregando…';draw();
  try{show(await call('view',{id}))}catch(e){if(id===active){active='';note(e.message)}}
 }
 function draw(){
  total.textContent='Conversas · '+rows.length;clear(list);
  if(!rows.length)add(list,'p','Nenhuma mensagem do site até o momento.');
  for(const row of rows){
   const b=btn(list,'',()=>choose(row.id),row.id===active?'secondary':'ghost');
   add(b,'strong',labels[row.state]+(row.last==='cliente'?' · Nova mensagem':''));
   add(b,'span',row.subject);add(b,'small',new Date(row.updated).toLocaleString('pt-BR'))
  }
 }
 async function refresh(first=false){
  if(!current()||polling||working)return;
  polling=true;
  try{
   const data=await call('list',{cursor});if(!current()||data.unchanged)return;cursor=data.cursor||'';
   if(first)card.value=data.creator||'';
   rows=data.tickets;draw();
   const chosen=rows.find(r=>r.id===active);
   if(chosen&&chosen.version>selectedVersion&&!working)show(await call('view',{id:active}));
  }catch(e){if(current())note(e.message)}finally{polling=false}
 }
 async function action(op){
  if(working||!active)return;
  working=true;send.disabled=message.disabled=true;
  try{const data=await call(op,{id:active,text:op==='reply'?message.value.trim():'',version:selectedVersion});show(data);if(op==='reply')message.value='';note('')}
  catch(e){if(current())note(e.message)}
  finally{working=false;send.disabled=message.disabled=false;await refresh()}
 }
 compose.onsubmit=e=>{e.preventDefault();if(message.value.trim())action('reply')};
 await refresh(true);
 async function next(){if(!current())return;if(!document.hidden)await refresh();if(current())setTimeout(next,15000)}
 if(current())setTimeout(next,15000);
}
