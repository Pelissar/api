'use strict';
const URL="https://zbqyqdabnsgptgnffoum.supabase.co", KEY="sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY";
const $=id=>document.getElementById(id);
const paths={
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

let assistantName='Luiza',assistantTitle='Atendimento';
const sectorNames={ATENDIMENTO:'Atendimento inicial',FINANCEIRO:'Financeiro',TECNICO:'Técnico',SUPORTE:'Suporte',ADMINISTRACAO:'Administração'};
const stateNames={NEW:'Novo',OPEN:'Em atendimento',WAITING:'Aguardando',TRANSFERRED:'Transferido',RESOLVED:'Resolvido',CLOSED:'Fechado'};
const labels={admin:'Administrador',team:'Equipe',client:'Cliente'};
const pages={operations:['▣','Central de Operações','Selecione o ambiente empresarial.'],companies:['▣','Gestão EXE AI','Cadastre empresas e crie os administradores.'],plans:['▣','Planos comerciais','Gerencie o catálogo público.'],costs:['▣','Custos e precificação','Simule os custos e a margem de cada plano.'],proposals:['▣','Propostas comerciais','Revise os rascunhos gerados pelo assistente e defina valores antes de enviar.'],dashboard:['◫','Visão geral','Acompanhe os indicadores e a operação da sua empresa.'],chat:['◎','Caixa de entrada','Gerencie conversas, automação e encaminhamentos em um só lugar.'],history:['◷','Histórico','Consulte atendimentos e as transferências registradas.'],products:['▣','Produtos','Cadastre os produtos e o conhecimento comercial.'],services:['◇','Serviços','Descreva os serviços, valores, prazos e setores.'],stock:['▤','Estoque','Controle a disponibilidade real e consulte as movimentações.'],knowledge:['✧','Base de conhecimento','Ensine o assistente sobre sua empresa com informações verificadas.'],sectors:['▦','Setores','Organize filas e responsabilidades da sua equipe.'],team:['♙','Equipe','Autorize contas individuais para cada setor.'],crm:['♧','Cadastro de clientes','Gerencie contatos comerciais, dados cadastrais e propostas.'],clients:['♧','Acessos de clientes','Gerencie o acesso ao portal de atendimento.'],luiza:['✦','Assistente virtual','Identidade, comportamento e automação por canal.'],integrations:['⌁','Integrações','Gerencie o estado das conexões externas.'],legacy:['↗','Histórico WhatsApp','Consulte as conversas armazenadas no módulo anterior.'],profile:['○','Meu perfil','Confira os dados e as permissões da sua conta.']};
let initialSearch='',platformOwner=false,selectedCompany=null,currentCompanyName='';
const managementViews=new Set(['companies','plans','costs']);const ownerViews=new Set(['operations',...managementViews]);
let token='',refreshToken='',me=null,view='dashboard',rev=0,selected=null,chatRefresh=null,sessionTimer=null,busy=false;
const isAdmin=()=>me?.role==='admin',isStaff=()=>me&&me.role!=='client';
const canCRM=()=>isAdmin()||(me?.role==='team'&&['SUPORTE','FINANCEIRO'].includes(me.sector));
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==null&&text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e};
const add=(p,tag,text,cls)=>{const e=el(tag,text,cls);p.append(e);return e};
const clear=p=>p.replaceChildren();
const qp=o=>new URLSearchParams(o).toString();
const scope=()=>({tenant_id:'eq.'+me.tenant_id});
const dt=v=>{if(!v)return '—';const s=String(v),d=new Date(/Z$|[+-]\d\d:\d\d$/.test(s)?s:s+'Z');return Number.isNaN(d.valueOf())?'—':d.toLocaleString('pt-BR')};
const money=v=>v===null||v===undefined?'Sob consulta':Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const labelSector=v=>sectorNames[v]||v||'—';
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
async function request(path,opts={}){if(!token)throw Error('Entre novamente.');const h={apikey:KEY,Authorization:'Bearer '+token,Accept:'application/json',...(opts.headers||{})};if(opts.body)h['Content-Type']='application/json';const r=await fetch(URL+path,{...opts,headers:h,signal:AbortSignal.timeout(15000)});if(r.status===401){logout();throw Error('Sessão expirada. Entre novamente.')}if(!r.ok){let body;try{body=await r.json()}catch{};const msg=body?.code==='23505'?'Já existe um registro com estes dados.':body?.code==='23503'?'Conta ou cadastro relacionado não encontrado.':body?.code==='42501'?'Ação não permitida para sua conta ou para o responsável atual da conversa.':'Não foi possível concluir ('+r.status+').';throw Error(msg)}return r}
async function list(t,params){return (await request('/rest/v1/'+t+'?'+qp(params))).json()}
async function count(t,params={}){const r=await request('/rest/v1/'+t+'?'+qp({select:'id',limit:'1',...params}),{headers:{Prefer:'count=exact'}});const n=r.headers.get('content-range')?.split('/').pop();if(n===undefined||n==='*')throw Error('Contagem não disponível.');return Number(n)}
async function rpc(name,body){return (await request('/rest/v1/rpc/'+name,{method:'POST',body:JSON.stringify(body)})).json().catch(()=>null)}
async function write(t,method,filters,body){const res=await request('/rest/v1/'+t+(filters?'?'+qp(filters):''),{method,headers:{Prefer:'return=representation'},body:JSON.stringify(body)});const rows=await res.json();if(!Array.isArray(rows)||rows.length!==1)throw Error('Alteração não confirmada.');return rows[0]}
async function localApi(path,body){const r=await fetch('/.netlify/functions/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(48000)});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.message||'Integração indisponível ('+r.status+').');return data}
function logout(){platformOwner=false;selectedCompany=null;currentCompanyName='';assistantName='Luiza';assistantTitle='Atendimento';$('shell').classList.remove('chat-active');sidebarStatusAt=0;$('ai-side-status').hidden=true;setMenu(false);rev++;clearInterval(chatRefresh);clearTimeout(sessionTimer);chatRefresh=null;sessionTimer=null;const access=token;token='';refreshToken='';me=null;selected=null;view='dashboard';clear($('content'));$('shell').hidden=true;$('login').hidden=false;$('password').value='';$('login-error').textContent='';if(access)fetch(URL+'/auth/v1/logout',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+access}}).catch(()=>{})}
$('logout').onclick=logout;
function scheduleRefresh(expires){clearTimeout(sessionTimer);sessionTimer=setTimeout(async()=>{if(!refreshToken)return;const old=refreshToken;try{const r=await fetch(URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:old}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();const d=await r.json();if(refreshToken!==old)return;token=d.access_token;refreshToken=d.refresh_token;scheduleRefresh(d.expires_in)}catch{if(refreshToken===old)logout()}},Math.max(15,(Number(expires)||3600)-60)*1000)}
$('login-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;$('login-error').textContent='';try{const r=await fetch(URL+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value.trim(),password:$('password').value}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Confira seu e-mail, senha e confirmação da conta.');const d=await r.json();if(!d.access_token)throw Error('Sessão inválida.');token=d.access_token;refreshToken=d.refresh_token||'';$('password').value='';const profiles=await list('luiza_accounts',{select:'user_id,tenant_id,display_name,role,sector,active',user_id:'eq.'+d.user.id,limit:'1'});if(!profiles.length||!profiles[0].active){const id=d.user.id;logout();throw Error('Conta ainda não autorizada. Informe ao administrador seu ID: '+id)}me=profiles[0];platformOwner=false;try{const access=await managementApi('access');platformOwner=access?.owner===true}catch{}currentCompanyName='';try{const prefs=(await list('luiza_preferences',{select:'company_name',...scope(),limit:'1'}))[0];currentCompanyName=prefs?.company_name||''}catch{}scheduleRefresh(d.expires_in);$('login').hidden=true;$('shell').hidden=false;go(me.role==='client'?'chat':platformOwner?(new URLSearchParams(location.search).get('area')==='gestao'?'companies':'operations'):'dashboard',null,true)}catch(e){$('login-error').textContent=error(e)}finally{b.disabled=false}};
let sidebarStatusAt=0,sidebarStatusBusy=false;
const workerLabels={not_configured:'Credenciais pendentes',unavailable:'Integração indisponível',disabled:'Processador desativado',accepted:'Envio confirmado',empty:'Fila sem pendências',cancelled:'Atendimento interrompido',unconfirmed:'Envio não confirmado',error:'Falha no processador',idle:'Aguardando processamento'};
const workerReasons={missing_openai_and_coexy:'OPENAI_API_KEY e COEXY_API_KEY ausentes no Supabase.',missing_openai_key:'OPENAI_API_KEY ausente no Supabase.',missing_coexy_key:'COEXY_API_KEY ausente no Supabase.'};
async function refreshAiSidebar(force=false){
 const pane=$('ai-side-status');
 if(!isStaff()||ownerViews.has(view)){pane.hidden=true;return}
 if(sidebarStatusBusy||(!force&&Date.now()-sidebarStatusAt<30000))return;
 const user=me.user_id;sidebarStatusBusy=true;sidebarStatusAt=Date.now();
 try{
  const s=await rpc('luiza_worker_status',{p_thread:null});if(!me||me.user_id!==user)return;
  assistantName=s.assistant_name||'Luiza';assistantTitle=s.assistant_title||'Atendimento';
  clear(pane);pane.hidden=false;
  const head=add(pane,'div',null,'ai-side-head');const img=add(head,'img');img.src='/brand.svg';img.alt='';
  const body=add(head,'div');add(body,'strong',assistantName+' · '+assistantTitle);add(body,'small',s.ai_enabled&&s.auto_whatsapp_enabled?'WhatsApp automático ativo':'Automação WhatsApp desativada');
  const status=add(pane,'div',workerLabels[s.worker_state]||'Processador: estado não confirmado','ai-worker-label');status.classList.toggle('problem',['not_configured','unavailable','error','unconfirmed','disabled'].includes(s.worker_state)||!s.worker_enabled);
  if(isAdmin()){const edit=btn(pane,'Configurar assistente',()=>go('luiza'),'ghost');edit.setAttribute('aria-label','Configurar automação')}
 }catch{if(me?.user_id===user){clear(pane);pane.hidden=false;add(pane,'small','Estado da IA indisponível.')}}finally{sidebarStatusBusy=false}
}

function buildNav(){
 $('top-account-name').textContent=platformOwner&&managementViews.has(view)?'Gestão EXE AI':me.display_name;
 const p=$('profile');clear(p);add(p,'div',me.display_name[0]?.toUpperCase()||'E','avatar');const a=add(p,'div');add(a,'strong',me.display_name);add(a,'small',platformOwner&&ownerViews.has(view)?'Proprietário da plataforma':me.role==='team'?labelSector(me.sector):labels[me.role]);
 const label=$('sidebar').querySelector('.workspace-label span');if(label)label.textContent=managementViews.has(view)?'GESTÃO DA PLATAFORMA':view==='operations'?'EMPRESAS CADASTRADAS':currentCompanyName||'CENTRAL DE OPERAÇÕES';
 const n=$('nav');clear(n);let groups;
 if(platformOwner&&ownerViews.has(view)){groups=[['CENTRAL DE OPERAÇÕES',['operations']],['GESTÃO EXE AI',['companies','plans','costs']],['MINHA EMPRESA · '+(currentCompanyName||'AMBIENTE DE TESTE'),['dashboard','profile']]];$('ai-side-status').hidden=true;}
 else {groups=isAdmin()?[['CENTRAL DE OPERAÇÕES',['dashboard','chat','history']],['GESTÃO COMERCIAL',['crm','proposals','products','services','stock']],['AUTOMAÇÃO',['luiza','knowledge','integrations']],['MINHA EMPRESA',['sectors','team','clients',...(platformOwner?['legacy']:[]),'profile']]]:me.role==='team'?[['CENTRAL DE OPERAÇÕES',['dashboard','chat','history']],['CONHECIMENTO',[...(canCRM()?['crm','proposals']:[]),'products','services','knowledge','profile']]]:[['MEU ATENDIMENTO',['chat','history','profile']]];if(platformOwner)groups.unshift(['PLATAFORMA EXE AI',['operations','companies']]);sidebarStatusAt=0;refreshAiSidebar();}
 for(const [name,items]of groups){add(n,'div',name,'nav-group');for(const key of items){const b=btn(n,'',()=>go(key),'nav-button');b.dataset.page=key;b.title=pages[key][1];b.setAttribute('aria-label',pages[key][1]);b.append(icon(key));add(b,'span',me.role==='client'&&key==='chat'?'Meu chat':pages[key][1])}}
}
function setMenu(open){const sidebar=$('sidebar'),trigger=$('menu-open');sidebar.classList.toggle('open',open);$('menu-overlay').hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open&&matchMedia('(max-width:800px)').matches)$('menu-close').focus();else if(!open&&sidebar.contains(document.activeElement)&&matchMedia('(max-width:800px)').matches)trigger.focus()}
function go(v,thread=null,forceNav=false){if(ownerViews.has(v)&&!platformOwner)return;const mode=x=>ownerViews.has(x)?(x==='operations'?'directory':'management'):'operation';const changed=mode(view)!==mode(v);view=v;selected=thread;if(forceNav||changed)buildNav();setMenu(false);render()}
$('refresh').onclick=()=>render();
$('global-search').onsubmit=e=>{e.preventDefault();if(!me)return;initialSearch=$('global-query').value.trim();go('chat')};
document.addEventListener('keydown',e=>{if(me&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&$('global-query').getClientRects().length){e.preventDefault();$('global-query').focus()}});
function setCompact(value){$('shell').classList.toggle('compact-nav',value);$('nav-compact').setAttribute('aria-pressed',String(value));$('nav-compact').setAttribute('aria-label',value?'Expandir menu':'Recolher menu');$('nav-compact').title=value?'Expandir menu':'Recolher menu';try{localStorage.setItem('exe-nav-compact',value?'1':'0')}catch{}}
try{setCompact(localStorage.getItem('exe-nav-compact')==='1')}catch{}
$('nav-compact').onclick=()=>setCompact(!$('shell').classList.contains('compact-nav'));
$('menu-open').onclick=()=>setMenu(true);$('menu-close').onclick=()=>setMenu(false);$('menu-overlay').onclick=()=>setMenu(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
for(const [id,name,label]of [['menu-open','menu',null],['nav-compact','menu',null],['menu-close','close',null],['refresh','refresh','Atualizar'],['logout','logout','Sair da conta']]){const b=$(id);b.replaceChildren(icon(name));if(label)add(b,'span',label);}
$('password-toggle').onclick=()=>{const p=$('password'),b=$('password-toggle'),show=p.type==='password';p.type=show?'text':'password';b.textContent=show?'Ocultar':'Mostrar';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha')};
async function render(){if(!me)return;clearInterval(chatRefresh);chatRefresh=null;const ticket=++rev;const cur=view;$('shell').classList.toggle('chat-active',cur==='chat'||cur==='history');note('');$('title').textContent=me.role==='client'&&cur==='chat'?'Meu atendimento':pages[cur][1];$('subtitle').textContent=pages[cur][2];document.querySelectorAll('.nav-button').forEach(b=>{const active=b.dataset.page===cur;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});$('breadcrumb').textContent=managementViews.has(cur)?'GESTÃO EXE AI · PROPRIETÁRIO':cur==='operations'?'CENTRAL DE OPERAÇÕES · EMPRESAS':me.role==='client'?'PORTAL DO CLIENTE':'CENTRAL DE OPERAÇÕES · '+(currentCompanyName||'MINHA EMPRESA');$('global-search').hidden=ownerViews.has(cur);const root=el('div');empty(root,'Carregando informações…');$('content').replaceChildren(root);const fresh=el('div');try{if(ownerViews.has(cur)){if(!platformOwner)throw Error('Acesso reservado ao proprietário.');if(cur==='companies')await companiesPage(fresh);else if(cur==='operations')await operationDirectory(fresh);else if(cur==='plans')await plansPage(fresh);else await costsPage(fresh)}else if(cur==='dashboard')await dashboard(fresh);else if(cur==='chat'||cur==='history')await chat(fresh,cur==='history',ticket);else if(cur==='products'||cur==='services')await catalog(fresh,cur==='products'?'product':'service');else if(cur==='proposals')await proposalsPage(fresh);else if(cur==='crm')await customersPage(fresh);else if(cur==='stock')await stock(fresh);else if(cur==='knowledge')await knowledge(fresh);else if(cur==='sectors')await sectors(fresh);else if(cur==='team'||cur==='clients')await accounts(fresh,cur==='team'?'team':'client');else if(cur==='luiza')await prefs(fresh);else if(cur==='integrations')await integrations(fresh);else if(cur==='legacy')await legacy(fresh);else profile(fresh);if(rev===ticket)$('content').replaceChildren(fresh)}catch(e){if(rev===ticket){note(error(e));clear($('content'));empty($('content'),'Não foi possível carregar esta página.')}}}
async function dashboard(p){
 const hero=add(p,'section',null,'card hero');const a=add(hero,'div');add(a,'span','VISÃO OPERACIONAL','eyebrow');add(a,'h2','Bem-vindo, '+me.display_name.split(' ')[0]+'.');add(a,'p','Gerencie sua operação, acompanhe as filas e mantenha o contexto de cada cliente em uma central unificada.');btn(a,'Abrir caixa de entrada',()=>go('chat'),'primary');add(hero,'div',null,'hero-art').append(icon('luiza'));
 const [all,aiCount,queue,mine,done]=await Promise.all([
 count('luiza_threads',scope()),
 count('luiza_threads',{...scope(),sector:'eq.ATENDIMENTO',ai_paused:'eq.false',assigned_to:'is.null',status:'not.in.(RESOLVED,CLOSED)'}),
 count('luiza_threads',{...scope(),...(isAdmin()?{}:{sector:'eq.'+me.sector}),status:'eq.TRANSFERRED',assigned_to:'is.null'}),
 count('luiza_threads',{...scope(),assigned_to:'eq.'+me.user_id,status:'not.in.(RESOLVED,CLOSED)'}),
 count('luiza_threads',{...scope(),status:'in.(RESOLVED,CLOSED)'})]);
 const g=add(p,'div',null,'grid');stat(g,'Conversas registradas',all,'chat');stat(g,'Atendimento automatizado',aiCount,'luiza');stat(g,'Aguardando setor',queue,'queue');stat(g,'Sob minha responsabilidade',mine,'profile');stat(g,'Encerradas',done,'done');
 const b=box(p,'Atendimentos recentes','Histórico atualizado a partir do banco de dados da empresa.');
 const rows=await list('luiza_threads',{select:'id,customer_name,subject,sector,status,assigned_name,channel,updated_at',...scope(),order:'updated_at.desc',limit:'12'});
 table(b,['Cliente / assunto','Canal','Setor','Responsável','Situação',''],rows,(r,x)=>{const c=cell(r,x.customer_name);add(c,'div',x.subject,'sub');cell(r,x.channel==='whatsapp'?'WhatsApp':'Web');cell(r,labelSector(x.sector));cell(r,x.assigned_name||(x.sector==='ATENDIMENTO'?assistantName:'Não atribuído'));badge(cell(r,''),stateNames[x.status]||x.status,'neutral');btn(cell(r,''),'Abrir',()=>go(['RESOLVED','CLOSED'].includes(x.status)?'history':'chat',x.id))});
 if(isAdmin()){const c=box(p,'Configuração da operação','Gerencie as conexões, os dados comerciais e o comportamento do assistente.');const a=add(c,'div',null,'actions');btn(a,'Integrações',()=>go('integrations'),'secondary');btn(a,'Configurar assistente',()=>go('luiza'),'secondary');btn(a,'Base de conhecimento',()=>go('knowledge'),'ghost')}
}

// Image data is fetched under the active user session and is never embedded as a public URL.
function renderWhatsAppPhoto(parent,m,stillCurrent){
 const frame=add(parent,'div',null,'wa-photo');const control=btn(frame,'Carregar foto',load,'ghost wa-photo-control');const hint=add(frame,'small','Imagem recebida pelo WhatsApp','wa-photo-hint');let busy=false,loaded=false,observer;
 async function load(){
  if(busy||loaded||!stillCurrent()||!frame.isConnected)return;busy=true;observer?.disconnect();control.disabled=true;control.textContent='Carregando foto…';
  let objectUrl;
  try{
   const res=await fetch(URL+'/functions/v1/exe-media?message_id='+encodeURIComponent(m.id),{headers:{apikey:KEY,Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(28000)});
   if(!res.ok){const err=await res.json().catch(()=>({}));throw Error(res.status===410?'A foto expirou no WhatsApp. Solicite o reenvio.':res.status===413?'Foto acima do limite de 5 MB.':err.error==='not_configured'?'Integração de mídia não configurada.':'Não foi possível carregar a foto.')}
   const blob=await res.blob();if(!['image/jpeg','image/png','image/webp'].includes(blob.type)||blob.size>5*1024*1024)throw Error('Formato de imagem não suportado.');
   if(!stillCurrent()||!frame.isConnected)return;
   objectUrl=URL_API.createObjectURL(blob);
   const image=el('img');image.alt='Foto enviada pelo cliente';image.decoding='async';
   await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('Não foi possível abrir a imagem.'));image.src=objectUrl});
   if(!stillCurrent()||!frame.isConnected)return;
   loaded=true;control.replaceChildren(image);control.classList.add('loaded');control.setAttribute('aria-label','Ampliar foto');control.setAttribute('aria-expanded','false');hint.textContent='Clique na foto para ampliar';
   control.onclick=()=>{const enlarged=frame.classList.toggle('expanded');control.setAttribute('aria-expanded',String(enlarged));control.setAttribute('aria-label',enlarged?'Reduzir foto':'Ampliar foto')};
  }catch(e){if(stillCurrent()&&frame.isConnected){control.textContent='Tentar carregar foto novamente';hint.textContent=e?.message||'Foto indisponível.'}}
  finally{if(objectUrl)URL_API.revokeObjectURL(objectUrl);busy=false;control.disabled=false}
 }
 if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){observer.disconnect();void load()}else if(!frame.isConnected)observer.disconnect()},{rootMargin:'120px'});observer.observe(frame)}
}
const URL_API=window.URL;

async function chat(p,history,revision){
 let threads=[],current=null,signature='',listSignature='',threadPages=1,messagePages=1,fetching=false,refreshing=false,routeBusy=false,epoch=0,filterMode=history?'closed':'all',activeSearch='',activeSector='all';
 p.classList.add('chat-workspace');
 const limit=75,messageLimit=100,staff=isStaff();
 const toolsBar=staff?add(p,'div',null,'workspace-tools'):null;
 const metrics=staff?add(p,'section',null,'chat-metrics'):null;
 let metricsVisible=false;
 if(metrics){
  try{metricsVisible=localStorage.getItem('luiza-chat-metrics')==='visible'}catch{}
  metrics.hidden=!metricsVisible;
  const metricsToggle=btn(toolsBar,metricsVisible?'Ocultar indicadores':'Mostrar indicadores',()=>{metricsVisible=!metricsVisible;metrics.hidden=!metricsVisible;metricsToggle.textContent=metricsVisible?'Ocultar indicadores':'Mostrar indicadores';metricsToggle.setAttribute('aria-expanded',String(metricsVisible));try{localStorage.setItem('luiza-chat-metrics',metricsVisible?'visible':'hidden')}catch{}if(metricsVisible)void refreshMetrics()},'ghost workspace-tool');
  metricsToggle.setAttribute('aria-expanded',String(metricsVisible));
 }
 const counters=[];
 if(metrics){metrics.setAttribute('aria-label','Indicadores de atendimento');for(const [label,name]of [['Atendimentos','chat'],['Em aberto','history'],['Com assistente','luiza'],['Fila de setor','queue'],['Encerrados','done']]){stat(metrics,label,'—',name);counters.push(metrics.lastElementChild.querySelector('.metric'))}}
 let metricAt=0,metricBusy=false;
 async function refreshMetrics(){if(!metrics||!metricsVisible||metricBusy||Date.now()-metricAt<30000)return;metricBusy=true;metricAt=Date.now();try{const values=await Promise.allSettled([count('luiza_threads',scope()),count('luiza_threads',{...scope(),status:'not.in.(RESOLVED,CLOSED)'}),count('luiza_threads',{...scope(),sector:'eq.ATENDIMENTO',ai_paused:'eq.false',assigned_to:'is.null',status:'not.in.(RESOLVED,CLOSED)'}),count('luiza_threads',{...scope(),status:'eq.TRANSFERRED',assigned_to:'is.null'}),count('luiza_threads',{...scope(),status:'in.(RESOLVED,CLOSED)'})]);if(rev===revision)values.forEach((v,i)=>{if(v.status==='fulfilled')counters[i].textContent=v.value.toLocaleString('pt-BR')})}finally{metricBusy=false}}
 const root=add(p,'div',null,'chat-layout'+(staff?'':' client'));
 let focusMode=false;
 if(toolsBar){const focusToggle=btn(toolsBar,'Ampliar conversa',()=>{if(!selected){note('Selecione uma conversa primeiro.');return}focusMode=!focusMode;root.classList.toggle('focus-chat',focusMode);focusToggle.textContent=focusMode?'Mostrar caixa de entrada':'Ampliar conversa';focusToggle.setAttribute('aria-pressed',String(focusMode))},'ghost workspace-tool focus-toggle');focusToggle.setAttribute('aria-pressed','false')}
 const left=add(root,'section',null,'chat-col inbox-col');const lh=add(left,'div',null,'inbox-head');lh.append(icon('chat'));add(lh,'h2',history?'Histórico':'Caixa de entrada');const countLabel=add(lh,'small','Carregando');
 if(!staff&&!history)btn(lh,'Novo atendimento',openNew,'primary');
 const search=add(left,'input',null,'inbox-search');search.placeholder='Buscar conversa';search.setAttribute('aria-label','Buscar conversa');if(initialSearch){search.value=initialSearch;activeSearch=initialSearch.toLowerCase();initialSearch=''}
 const tabs=add(left,'div',null,'inbox-tabs');const tabOptions=staff&&!history?[['all','Todos'],['ai','Assistente'],['queue','Fila'],['mine','Meus']]:[['all','Todos'],['open','Abertos'],['closed','Encerrados']];
 if(history)filterMode='closed';
 const tabButtons=new Map();for(const [id,label]of tabOptions){const b=btn(tabs,label,()=>{filterMode=id;drawList()},'filter-tab');tabButtons.set(id,b)}
 if(staff){const sectorFilter=select(left,'Setor',[['all','Todos os setores'],['ATENDIMENTO','Atendimento inicial'],...sectorsList],'all');sectorFilter.onchange=()=>{activeSector=sectorFilter.value;drawList()}}
 const inbox=add(left,'div',null,'inbox');const more=btn(left,'Carregar conversas anteriores',async e=>{const b=e.currentTarget;b.disabled=true;threadPages++;try{await fetchList()}catch(err){threadPages--;note(error(err))}finally{b.disabled=false}},'ghost load-more');
 const middle=add(root,'section',null,'chat-col conversation-col');const context=staff?add(root,'aside',null,'chat-col context'):null;
 let detailsButton=null,closeDetailsButton=null;
 if(context){context.id='conversation-details';context.setAttribute('aria-label','Informações do contato');context.hidden=true}
 function setDetails(open,restoreFocus=true){if(!context)return;context.hidden=!open;context.classList.toggle('context-open',open);root.classList.toggle('details-open',open);if(detailsButton){detailsButton.setAttribute('aria-expanded',String(open));detailsButton.textContent=open?'Ocultar detalhes':'Detalhes do contato'}if(open)closeDetailsButton?.focus();else if(restoreFocus)detailsButton?.focus()}
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&context&&!context.hidden){e.preventDefault();setDetails(false)}});
 const columns='id,customer_name,phone,subject,sector,status,channel,assigned_to,assigned_name,ai_paused,updated_at,created_at';
 const closed=t=>['RESOLVED','CLOSED'].includes(t.status);
 const eligible=t=>isAdmin()||me.sector===t.sector;
 const owns=t=>staff&&eligible(t)&&t.assigned_to===me.user_id&&(t.sector!=='ATENDIMENTO'||isAdmin())&&t.ai_paused&&!closed(t);
 const claimable=t=>staff&&eligible(t)&&t.sector!=='ATENDIMENTO'&&t.ai_paused&&t.status==='TRANSFERRED'&&!t.assigned_to;
 const waitingSector=t=>t.status==='TRANSFERRED'&&!t.assigned_to&&t.sector!=='ATENDIMENTO';
 const state=t=>closed(t)?stateNames[t.status]:t.assigned_name||(t.sector==='ATENDIMENTO'?assistantName:waitingSector(t)?assistantName+' · fila do setor':'Aguardando atendente');
 function drawList(){
  clear(inbox);for(const [id,b]of tabButtons){b.classList.toggle('active',id===filterMode);b.setAttribute('aria-pressed',String(id===filterMode))}
  const filtered=threads.filter(t=>{
   if(history&&filterMode!=='all'&&filterMode!=='open'&&!closed(t))return false;
   if(!history&&staff&&filterMode==='all'&&closed(t))return false;
   if(filterMode==='ai'&&(closed(t)||t.assigned_to||!((t.sector==='ATENDIMENTO'&&!t.ai_paused)||waitingSector(t))))return false;
   if(filterMode==='queue'&&!claimable(t))return false;
   if(filterMode==='mine'&&!owns(t))return false;
   if(filterMode==='open'&&closed(t)||filterMode==='closed'&&!closed(t))return false;
   if(activeSector!=='all'&&t.sector!==activeSector)return false;
   return [t.customer_name,t.subject,t.phone,t.assigned_name,labelSector(t.sector)].join(' ').toLowerCase().includes(activeSearch)
  });
  countLabel.textContent=filtered.length+' conversas exibidas';if(!filtered.length){empty(inbox,'Nenhuma conversa nesta fila.');return}
  for(const t of filtered){const b=btn(inbox,'',()=>openThread(t.id),'thread'+(selected===t.id?' active':''));const av=add(b,'span',null,'avatar contact-avatar');av.append(icon('profile'));av.setAttribute('aria-label','Contato sem foto disponível');const body=add(b,'div',null,'thread-body');const line=add(body,'div',null,'thread-line');add(line,'strong',staff?t.customer_name:t.subject);add(line,'small',dt(t.updated_at).split(',').at(-1)?.trim()||'');add(body,'small',staff?(t.phone||t.subject):labelSector(t.sector));const meta=add(body,'div',null,'thread-meta');badge(meta,state(t),t.sector==='ATENDIMENTO'?'neutral':claimable(t)?'warn':'');add(meta,'small',t.channel==='whatsapp'?'WhatsApp':'Web','channel-label '+(t.channel==='whatsapp'?'wa':'web'))}
 }
 search.oninput=()=>{activeSearch=search.value.toLowerCase().trim();drawList()};
 async function fetchList(){
  if(fetching)return;fetching=true;
  try{const all=[];let last=0;for(let i=0;i<threadPages;i++){const rows=await list('luiza_threads',{select:columns,...scope(),order:'updated_at.desc,id.desc',limit:String(limit),offset:String(i*limit)});all.push(...rows);last=rows.length;if(last<limit)break}
  if(rev!==revision)return;threads=[...new Map(all.map(t=>[t.id,t])).values()];more.hidden=last!==limit;
  const sig=JSON.stringify(threads);if(sig!==listSignature){listSignature=sig;drawList()}void refreshMetrics()
  }finally{fetching=false}
 }
 function placeholder(){epoch++;selected=null;current=null;clear(middle);setDetails(false,false);const hero=add(middle,'div',null,'conversation-empty');const em=add(hero,'div',null,'empty-mark');const im=add(em,'img');im.src='/brand.svg';im.alt='EXE AI';add(hero,'h2','Central de atendimento');add(hero,'p',staff?'Selecione uma conversa para acompanhar as mensagens.':'Selecione um atendimento ou inicie uma nova conversa.');if(context){clear(context);add(context,'h2','Informações');empty(context,'Nenhuma conversa selecionada.')}root.classList.remove('thread-open','focus-chat');focusMode=false;const f=toolsBar?.querySelector('.focus-toggle');if(f){f.textContent='Ampliar conversa';f.setAttribute('aria-pressed','false')}}
 async function openNew(){
  if(staff)return;selected=null;current=null;epoch++;clear(middle);root.classList.add('thread-open');const b=box(middle,'Novo atendimento','Descreva o que você precisa. O assistente ou a equipe dará continuidade.');const f=add(b,'form',null,'formgrid');const sub=field(f,'Assunto','text','',true),body=field(f,'Sua mensagem','textarea','',true);sub.required=body.required=true;sub.maxLength=200;body.maxLength=6000;const save=add(f,'button','Iniciar conversa','primary wide');save.type='submit';const out=add(f,'p','','statusline wide');f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const id=await rpc('luiza_open_thread',{p_subject:sub.value,p_body:body.value});if(!id)throw Error('Atendimento não criado.');filterMode='all';await fetchList();await openThread(id);triggerAi(id)}catch(e){out.textContent=error(e)}finally{save.disabled=false}}
 }
 let messagesPanel,headInfo,compose,sendStatus,ctx,noticeArea,loadMessages,input,internal,submit,suggest,aiProgress;
 async function openThread(id){
  const t=threads.find(x=>x.id===id);if(!t)return;epoch++;selected=id;current=t;messagePages=1;signature='';drawList();clear(middle);root.classList.add('thread-open');
  const head=add(middle,'div',null,'chat-head');btn(head,'Voltar',()=>{setDetails(false,false);root.classList.remove('thread-open','focus-chat');focusMode=false;const f=toolsBar?.querySelector('.focus-toggle');if(f){f.textContent='Ampliar conversa';f.setAttribute('aria-pressed','false')}},'mobile-back ghost');const avatar=add(head,'div',null,'avatar contact-avatar');avatar.append(icon('profile'));avatar.setAttribute('aria-label','Contato sem foto disponível');headInfo=add(head,'div',null,'chat-head-info');if(context){detailsButton=btn(head,'Detalhes do contato',()=>setDetails(context.hidden),'ghost context-toggle');detailsButton.setAttribute('aria-controls',context.id);detailsButton.setAttribute('aria-expanded','false')}
  loadMessages=btn(middle,'Carregar mensagens anteriores',async e=>{const b=e.currentTarget;b.disabled=true;messagePages++;try{await updateThread(true)}catch(e){note(error(e))}finally{b.disabled=false}},'ghost load-more');loadMessages.hidden=true;
  messagesPanel=add(middle,'div',null,'chat-messages');messagesPanel.setAttribute('aria-label','Histórico de mensagens');
  aiProgress=add(middle,'div',null,'ai-progress');aiProgress.hidden=true;aiProgress.setAttribute('role','status');
  noticeArea=add(middle,'div',null,'conversation-notice');
  compose=add(middle,'form',null,'composer');input=add(compose,'textarea');input.placeholder='Escreva uma mensagem';input.maxLength=6000;input.required=true;input.setAttribute('aria-label','Mensagem');internal=staff?check(compose,'Nota interna',false):null;
  if(staff){const quick=add(compose,'div',null,'quick-replies');for(const [label,message]of [['Saudação','Olá, tudo bem? Como posso ajudar?'],['Verificar','Vou verificar essa informação com a equipe.'],['Obrigado','Obrigado pelo contato!']])btn(quick,label,()=>{if(current&&owns(current)){input.value=message;input.focus()}},'ghost')}
  const actions=add(compose,'div',null,'actions');
  suggest=staff?btn(actions,'Sugerir resposta',async e=>{const b=e.currentTarget;b.disabled=true;try{sendStatus.textContent='Gerando resposta…';const x=await localApi('luiza',{mode:'draft',thread_id:id});if(selected!==id)return;input.value=x.reply;sendStatus.textContent=x.sector?'Sugestão de setor: '+labelSector(x.sector)+'. Revise a resposta.':'Sugestão pronta para revisão.'}catch(e){if(selected===id)sendStatus.textContent=error(e)}finally{b.disabled=false}},'secondary'):null;
  submit=add(actions,'button','Enviar mensagem','primary');submit.type='submit';sendStatus=add(compose,'p','','statusline');
  const thisInput=input,thisNote=internal,thisSubmit=submit,thisStatus=sendStatus;let pendingRequest=null,pendingBody='';
  compose.onsubmit=async e=>{e.preventDefault();if(busy||!thisInput.value.trim()||selected!==id||!current)return;if(staff&&!owns(current)){note('Assuma a conversa antes de responder.');return}if(current.channel==='whatsapp'&&!thisNote?.checked&&thisInput.value.trim().length>3500){note('Use até 3500 caracteres para WhatsApp.');return}busy=true;thisSubmit.disabled=true;try{const external=current.channel==='whatsapp'&&!thisNote?.checked;if(external){const text=thisInput.value.trim();if(pendingBody!==text||!pendingRequest){pendingRequest=crypto.randomUUID();pendingBody=text}await localApi('wa-send',{thread_id:id,body:text,request_id:pendingRequest});pendingRequest=null;pendingBody=''}else await rpc('luiza_send_message',{p_thread:id,p_body:thisInput.value,p_internal:Boolean(thisNote?.checked)});thisInput.value='';thisStatus.textContent=external?'Na fila. Aguarde a confirmação da API.':thisNote?.checked?'Nota registrada.':'Mensagem registrada.';if(selected===id)await updateThread();if(!staff)triggerAi(id)}catch(e){thisStatus.textContent=error(e)}finally{busy=false;thisSubmit.disabled=false}};
  if(context){setDetails(false,false);clear(context);const ch=add(context,'div',null,'context-head');add(ch,'h2','Informações do contato');closeDetailsButton=btn(ch,'Fechar',()=>setDetails(false),'ghost context-toggle');ctx=add(context,'div',null,'context-content')}
  showHeader(t);await updateThread();
 }
 async function triggerAi(id){try{const r=await localApi('luiza',{mode:'auto',thread_id:id});if(r.state==='replied'&&selected===id)await updateThread()}catch{if(selected===id&&sendStatus)sendStatus.textContent='Mensagem registrada. A equipe poderá continuar o atendimento.'}}
 function showHeader(t){
  clear(headInfo);add(headInfo,'h2',staff?t.customer_name:t.subject);add(headInfo,'small',labelSector(t.sector)+' · '+state(t));
  clear(noticeArea);
  const owner=owns(t),canClaim=claimable(t);
  compose.hidden=closed(t)||(staff&&!owner)||(!staff&&t.channel!=='web');
  if(staff&&owner&&t.channel==='whatsapp'){if(internal)internal.disabled=false;if(suggest)suggest.hidden=false;submit.textContent='Enviar mensagem';input.placeholder='Escreva sua resposta';add(noticeArea,'p','O texto será enviado pelo WhatsApp somente dentro da janela de 24 horas. Consulte as movimentações para confirmar o envio.','sub')}
  else if(staff&&owner){if(internal)internal.disabled=false;if(suggest)suggest.hidden=false;submit.textContent='Enviar mensagem'}
  if(staff&&isAdmin()&&!closed(t)&&t.sector==='ATENDIMENTO'&&!t.assigned_to){const line=add(noticeArea,'div',null,'claim-banner');add(line,'strong',assistantName+' está no controle da conversa');btn(line,'Pausar IA e assumir',()=>route('admin_takeover'),'primary')}
  else if(canClaim){const line=add(noticeArea,'div',null,'claim-banner');add(line,'strong','Aguardando seu setor · assistente disponível');btn(line,'Assumir conversa',()=>route('claim'),'primary')}
  else if(staff&&!owner){add(noticeArea,'p',closed(t)?'Atendimento encerrado.':t.sector==='ATENDIMENTO'?'O assistente está na fila inicial. Acompanhe a conversa; respostas humanas ficam bloqueadas.':t.assigned_to?'Responsável: '+(t.assigned_name||'Outro atendente')+'. Visualização somente.':'Encaminhado a '+labelSector(t.sector)+'. O assistente pode continuar até um atendente assumir.','read-only')}
  else if(closed(t))add(noticeArea,'p','Atendimento encerrado.','read-only');
  if(owner){const quick=add(noticeArea,'div',null,'owner-quick-actions');btn(quick,'Devolver à automação',()=>route('return_ai'),'secondary');btn(quick,'Transferir / encerrar',()=>setDetails(true),'ghost')}
 }
 function showContext(t,events){
  if(!ctx)return;clear(ctx);
  const owner=owns(t),canClaim=claimable(t),ended=closed(t);
  const contact=add(ctx,'div',null,'contact-card');const av=add(contact,'div',null,'avatar contact-avatar');av.append(icon('profile'));const cd=add(contact,'div');add(cd,'strong',t.customer_name);add(cd,'small',t.phone||'Portal web');
  for(const [k,v]of [['Assunto',t.subject],['Canal',t.channel==='whatsapp'?'WhatsApp':'Chat web'],['Setor',labelSector(t.sector)],['Situação',stateNames[t.status]],['Responsável',t.assigned_name||(t.sector==='ATENDIMENTO'?assistantName:waitingSector(t)?assistantName+' · aguardando setor':'Não atribuído')],['Criado em',dt(t.created_at)]]){const r=add(ctx,'div',null,'row');add(r,'small',k);add(r,'strong',v||'—')}
  const controls=add(ctx,'div',null,'context-actions');
  if(canCRM()){btn(controls,'Cadastro do cliente',()=>go('crm',t.id),'secondary');btn(controls,'Proposta comercial',()=>go('proposals',t.id),'secondary')}
  if(canClaim)add(controls,'p','O assistente continua disponível até um atendente assumir.','sub');
  if(!ended&&(owner||(isAdmin()&&!t.assigned_to))){const opts=sectorsList.filter(([code])=>code!==t.sector);const s=select(controls,'Transferir para',opts,opts[0]?.[0]);btn(controls,'Transferir',()=>route('transfer',s.value),'secondary');if(t.sector!=='ATENDIMENTO'||owner)btn(controls,'Devolver à automação',()=>route('return_ai'),'ghost')}
  if(!ended&&t.sector!=='ATENDIMENTO'&&t.assigned_to&&(owner||isAdmin()))btn(controls,'Liberar conversa',()=>route('release'),'ghost');
  if(owner)btn(controls,'Resolver atendimento',()=>route('resolve'),'secondary');
  if(ended&&(isAdmin()||(eligible(t)&&t.assigned_to===me.user_id)))btn(controls,'Reabrir atendimento',()=>route('reopen'),'secondary');
  add(ctx,'h3','Histórico de movimentações');if(!events.length)add(ctx,'p','Nenhuma movimentação.','sub');
  for(const x of events){const ev=add(ctx,'div',null,'event');add(ev,'strong',x.actor_name);add(ev,'div',x.detail);add(ev,'small',dt(x.created_at))}
 }
 async function route(action,sector=null){
  const id=selected;if(!id||routeBusy)return;routeBusy=true;
  try{await rpc('luiza_route_thread',{p_thread:id,p_action:action,p_sector:sector});await fetchList();if(selected===id){signature='';await updateThread()}note('Atendimento atualizado.')}catch(e){note(error(e));signature='';await updateThread()}finally{routeBusy=false}
 }
 function showAiProgress(t,s){if(!aiProgress)return;clear(aiProgress);aiProgress.hidden=true;if(!staff||!s||t.channel!=='whatsapp'||closed(t)||t.assigned_to||!((t.sector==='ATENDIMENTO'&&!t.ai_paused)||waitingSector(t))||!s.ai_enabled||!s.auto_whatsapp_enabled)return;const state=s.job_state;if(state!=='QUEUED'&&state!=='RUNNING'&&state!=='FAILED')return;aiProgress.hidden=false;const avatar=add(aiProgress,'img');avatar.src='/brand.svg';avatar.alt='';const missing=s.worker_state==='not_configured';add(aiProgress,'span',state==='FAILED'?'Resposta não enviada. Verifique as integrações.':missing?assistantName+' · aguardando credenciais':state==='RUNNING'?assistantName+' · processando resposta':assistantName+' · resposta na fila');aiProgress.classList.toggle('processing',state==='RUNNING'&&!missing)}
 async function updateThread(older=false){
  const id=selected,serial=epoch;if(!id||!messagesPanel||rev!==revision||refreshing)return;refreshing=true;
  try{
   const [ts,msg,events,progress]=await Promise.all([list('luiza_threads',{select:columns,id:'eq.'+id,limit:'1'}),(async()=>{const all=[];let last=0;for(let i=0;i<messagePages;i++){const m=await list('luiza_messages',{select:'id,author_name,author_sector,author_role,body,internal,created_at,wa_origin,wa_status,wa_image_id',thread_id:'eq.'+id,order:'created_at.desc,id.desc',limit:String(messageLimit),offset:String(i*messageLimit)});all.push(...m);last=m.length;if(last<messageLimit)break}return {rows:[...new Map(all.map(m=>[m.id,m])).values()],more:last===messageLimit}})(),staff?list('luiza_events',{select:'id,actor_name,event_type,detail,created_at',thread_id:'eq.'+id,order:'created_at.desc',limit:'50'}):Promise.resolve([]),staff?rpc('luiza_worker_status',{p_thread:id}).catch(()=>null):Promise.resolve(null)]);
   if(selected!==id||serial!==epoch||rev!==revision)return;if(!ts.length){placeholder();return}
   current=ts[0];loadMessages.hidden=!msg.more;showAiProgress(current,progress);const sig=JSON.stringify([ts,msg,events]);if(sig===signature)return;signature=sig;showHeader(current);
   const before=messagesPanel.scrollHeight,top=messagesPanel.scrollTop,near=before-top-messagesPanel.clientHeight<130||!messagesPanel.children.length;clear(messagesPanel);
   let day='';for(const m of msg.rows.reverse()){
    const d=dt(m.created_at).split(',')[0];if(d!==day){day=d;add(messagesPanel,'div',day,'chat-day')}
    const out=staff?m.author_role!=='client':m.author_role==='client';const item=add(messagesPanel,'article',null,'bubble'+(out?' out':'')+(m.internal?' note':'')+(m.author_role==='ai'?' ai-message':''));
    const heading=m.internal?'NOTA INTERNA — '+m.author_name:m.wa_origin==='history'&&m.author_role!=='client'?'Empresa - histórico':m.author_role==='ai'?(m.author_name==='Luiza'?'Luiza - Atendimento':m.author_name||'Assistente virtual'):m.author_role==='client'?m.author_name.toUpperCase():m.author_name==='Lucas - CEO'?m.author_name:(labelSector(m.author_sector)||'Equipe').toUpperCase()+' — '+m.author_name;
    add(item,'strong',heading);if(m.wa_image_id){renderWhatsAppPhoto(item,m,()=>rev===revision&&selected===id&&serial===epoch);const caption=m.body.replace(/^\[Imagem\]\s*/,'');if(caption)add(item,'div',caption,'body')}else add(item,'div',m.body,'body');const foot=add(item,'div',null,'bubble-footer');add(foot,'time',dt(m.created_at).split(',').at(-1)?.trim()||'');if(m.wa_status&&m.author_role!=='client'){const titles={accepted:'Aceita',sent:'Enviada',delivered:'Entregue',read:'Lida',failed:'Falhou'};const tick=add(foot,'span',m.wa_status==='read'||m.wa_status==='delivered'?'✓✓':m.wa_status==='sent'?'✓':m.wa_status==='failed'?'!':'○','message-state '+m.wa_status);tick.title=titles[m.wa_status]||m.wa_status;tick.setAttribute('aria-label',tick.title)}if(m.wa_origin==='history')add(foot,'small','Histórico importado')
   }
   if(!msg.rows.length)empty(messagesPanel,'Nenhuma mensagem registrada.');
   if(older)messagesPanel.scrollTop=Math.max(0,messagesPanel.scrollHeight-before+top);else if(near)messagesPanel.scrollTop=messagesPanel.scrollHeight;else messagesPanel.scrollTop=top;showContext(current,events)
  }catch(e){if(rev===revision)note(error(e))}finally{refreshing=false}
 }
 await fetchList();if(selected&&threads.some(t=>t.id===selected))await openThread(selected);else placeholder();
 if(rev===revision)chatRefresh=setInterval(async()=>{void refreshAiSidebar();if(!me||rev!==revision||document.hidden||busy||routeBusy)return;try{await fetchList();if(selected)await updateThread()}catch(e){note(error(e))}},5000);
}
const sectorsList=[['FINANCEIRO','Financeiro'],['TECNICO','Técnico'],['SUPORTE','Suporte']];

const customerColumns='id,display_name,full_name,person_type,company_name,trade_name,document,email,phone,postal_code,address,city,state,notes,reviewed,created_at,updated_at';
const customerLabel=c=>c.company_name||c.full_name||c.display_name||'Cliente';
const digitsOnly=v=>String(v||'').replace(/\D/g,'');
const statesBR=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const customerDetails=c=>c?[['Cliente / razão social',customerLabel(c)],['Nome fantasia',c.trade_name],['Responsável',c.full_name],['CPF/CNPJ',c.document],['E-mail',c.email],['WhatsApp',c.phone],['Endereço',c.address],['CEP',c.postal_code],['Cidade / UF',[c.city,c.state].filter(Boolean).join(' / ')]].filter(([,v])=>v).map(([k,v])=>k+': '+v):[];
function missingCustomer(c){if(!c)return ['cadastro vinculado'];return [...(!c.full_name?['nome do responsável']:[]),...(!c.person_type||c.person_type==='UNSPECIFIED'?['tipo de pessoa']:[]),...(c.person_type==='PJ'&&!c.company_name?['razão social']:[]),...(!c.phone?['telefone']:[]),...(!c.email?['e-mail']:[]),...(!c.city||!c.state?['cidade/UF']:[])];}
async function customersPage(p){
 if(!canCRM())throw Error('Acesso reservado à equipe comercial.');
 const rows=await list('exe_customers',{select:customerColumns,...scope(),order:'updated_at.desc',limit:'500'});
 const metrics=add(p,'div',null,'grid');stat(metrics,'Clientes / contatos',rows.length,'clients');stat(metrics,'Aguardando revisão',rows.filter(x=>!x.reviewed).length,'queue');stat(metrics,'Cadastros revisados',rows.filter(x=>x.reviewed).length,'done');
 const b=box(p,'Carteira de clientes','Contatos de WhatsApp são cadastrados automaticamente. Complete os dados antes de aprovar propostas. A ficha comercial não cria login.');
 const toolbar=add(b,'div',null,'toolbar');btn(toolbar,'+ Novo cliente',()=>edit(null),'primary');const search=add(toolbar,'input');search.placeholder='Buscar nome, empresa, CPF/CNPJ, telefone ou e-mail';search.setAttribute('aria-label','Buscar cliente');
 const editor=add(p,'div',null,'proposal-editor'),grid=add(b,'div');
 function draw(){clear(grid);const q=search.value.trim().toLowerCase();table(grid,['Cliente / empresa','Tipo','Contato','Cidade','Situação','Ações'],rows.filter(c=>[c.display_name,c.full_name,c.company_name,c.trade_name,c.phone,c.document,c.email].join(' ').toLowerCase().includes(q)),(r,c)=>{const n=cell(r,customerLabel(c));if(c.full_name&&c.full_name!==customerLabel(c))add(n,'small',c.full_name,'sub');cell(r,c.person_type==='PJ'?'Jurídica':c.person_type==='PF'?'Física':'A definir');const con=cell(r,c.phone||'—');add(con,'small',c.email||'','sub');cell(r,[c.city,c.state].filter(Boolean).join(' / ')||'—');badge(cell(r,''),c.reviewed&&!missingCustomer(c).length?'Revisado':'Pendente',c.reviewed&&!missingCustomer(c).length?'':'warn');btn(cell(r,''),'Abrir ficha',()=>edit(c),'secondary')});}
 search.oninput=draw;draw();
 if(selected){const direct=rows.find(x=>x.id===selected);if(direct)edit(direct);else{const t=(await list('luiza_threads',{select:'id,customer_name,phone,channel',...scope(),id:'eq.'+selected,limit:'1'}))[0];if(t){const phone=digitsOnly(t.phone);const linked=(await list('exe_proposals',{select:'customer_profile_id',...scope(),thread_id:'eq.'+t.id,limit:'1'}))[0]?.customer_profile_id;let c=rows.find(x=>x.id===linked||(phone&&x.phone===phone));if(!c&&(linked||phone))c=(await list('exe_customers',{select:customerColumns,...scope(),...(linked?{id:'eq.'+linked}:{phone:'eq.'+phone}),limit:'1'}))[0];if(c&&!rows.some(x=>x.id===c.id))rows.unshift(c);edit(c||null,t)}else{const profile=(await list('exe_customers',{select:customerColumns,...scope(),id:'eq.'+selected,limit:'1'}))[0];if(profile){if(!rows.some(x=>x.id===profile.id))rows.unshift(profile);edit(profile)}}}}
 function edit(c,context=null){
  clear(editor);const panel=box(editor,c?'Ficha de cliente':'Novo cadastro comercial','Informe dados fornecidos pelo cliente. CPF/CNPJ e endereço são opcionais para proposta; confira-os quando necessários.');
  const f=add(panel,'form',null,'formgrid');
  const type=select(f,'Tipo de pessoa',[['UNSPECIFIED','A definir'],['PF','Pessoa física'],['PJ','Pessoa jurídica']],c?.person_type||'UNSPECIFIED');
  const name=field(f,'Nome completo / responsável','text',c?.full_name);name.maxLength=160;
  const display=field(f,'Nome de exibição','text',c?.display_name||context?.customer_name||'');display.required=true;display.maxLength=160;
  const company=field(f,'Razão social','text',c?.company_name);company.maxLength=180;
  const trade=field(f,'Nome fantasia','text',c?.trade_name);trade.maxLength=180;
  const doc=field(f,'CPF / CNPJ','text',c?.document);doc.maxLength=24;
  const phone=field(f,'Telefone / WhatsApp (com DDI)','tel',c?.phone||context?.phone);phone.maxLength=28;
  const email=field(f,'E-mail','email',c?.email);email.maxLength=254;
  const cep=field(f,'CEP','text',c?.postal_code);cep.maxLength=9;
  const uf=select(f,'UF',[['','A definir'],...statesBR.map(x=>[x,x])],c?.state||'');
  const city=field(f,'Cidade','text',c?.city);city.maxLength=120;
  const addr=field(f,'Endereço (rua, número, complemento e bairro)','text',c?.address,true);addr.maxLength=300;
  const notes=field(f,'Observações comerciais internas','textarea',c?.notes,true);notes.maxLength=4000;
  const reviewed=check(f,'Conferi os dados com o cliente',c?.reviewed??false);
  const actions=add(f,'div',null,'actions wide');const save=add(actions,'button','Salvar cadastro','primary');save.type='submit';btn(actions,'Cancelar',()=>clear(editor),'ghost');
  if(context)btn(actions,'Voltar à conversa',()=>go('chat',context.id),'ghost');
  if(context&&c)btn(actions,'Ver proposta',()=>go('proposals',context.id),'secondary');
  if(c)btn(actions,'Nova proposta',()=>go('proposals',c.id),'secondary');
  const history=add(panel,'div');if(c){add(history,'p','Propostas vinculadas','sub');list('exe_proposals',{select:'id,title,status,thread_id,updated_at',...scope(),customer_profile_id:'eq.'+c.id,order:'updated_at.desc',limit:'100'}).then(items=>{if(!history.isConnected)return;table(history,['Proposta','Situação','Atualizada',''],items,(r,x)=>{cell(r,x.title);cell(r,{DRAFT:'Rascunho',PRICED:'Com valores',APPROVED:'Revisada'}[x.status]);cell(r,dt(x.updated_at));btn(cell(r,''),'Abrir',()=>go('proposals',x.id),'secondary')})}).catch(()=>add(history,'p','Não foi possível consultar propostas.','sub'))}
  f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{
   const d={display_name:display.value.trim(),full_name:name.value.trim(),person_type:type.value,company_name:company.value.trim(),trade_name:trade.value.trim(),document:doc.value.toUpperCase().replace(/[^A-Z0-9]/g,''),phone:digitsOnly(phone.value)||null,email:email.value.trim(),postal_code:digitsOnly(cep.value),state:uf.value,city:city.value.trim(),address:addr.value.trim(),notes:notes.value.trim(),reviewed:reviewed.checked};
   if(!d.display_name)throw Error('Informe o nome de exibição.');
   if(d.phone&&!/^\d{7,20}$/.test(d.phone))throw Error('Confira o telefone com DDI.');
   if(d.document&&!/^([0-9]{11}|[0-9]{14}|[A-Z0-9]{12}[0-9]{2})$/.test(d.document))throw Error('Confira o formato do CPF/CNPJ.');
   if(d.postal_code&&!/^\d{8}$/.test(d.postal_code))throw Error('Informe um CEP com oito dígitos.');
   if(d.reviewed&&missingCustomer(d).length)throw Error('Para marcar como revisado, preencha: '+missingCustomer(d).join(', ')+'.');
   const saved=await write('exe_customers',c?'PATCH':'POST',c?{...scope(),id:'eq.'+c.id,updated_at:'eq.'+c.updated_at}:null,c?{...d,updated_at:new Date().toISOString()}:{...d,tenant_id:me.tenant_id});
   const at=rows.findIndex(x=>x.id===saved.id);if(at>=0)rows[at]=saved;else rows.unshift(saved);
   if(context){const prop=(await list('exe_proposals',{select:'id,updated_at,customer_profile_id',...scope(),thread_id:'eq.'+context.id,limit:'1'}))[0];if(prop&&!prop.customer_profile_id)await write('exe_proposals','PATCH',{...scope(),id:'eq.'+prop.id,updated_at:'eq.'+prop.updated_at},{customer_profile_id:saved.id,updated_at:new Date().toISOString()})}
   draw();edit(saved,context);note('Cadastro salvo.');
  }catch(err){note(error(err))}finally{save.disabled=false}};
  if(editor.isConnected)editor.scrollIntoView({block:'start',behavior:'smooth'});
 }
}

async function proposalsPage(p){
 const [rows,customers,deliveryRows]=await Promise.all([list('exe_proposals',{select:'id,thread_id,customer_profile_id,customer_name,title,scope,price,recurring_price,payment_terms,delivery_terms,status,created_at,updated_at',...scope(),order:'updated_at.desc',limit:'500'}),list('exe_customers',{select:customerColumns,...scope(),order:'display_name.asc',limit:'500'}),rpc('exe_proposal_delivery_states',{}).catch(()=>null)]);
 const deliveryStates=new Map((Array.isArray(deliveryRows)?deliveryRows:[]).map(x=>[x.id,x.state]));
 const deliveryLabels={NOT_REQUESTED:'Não solicitado',MANUAL:'Envio manual necessário',WINDOW:'Aguardando janela WhatsApp',QUEUED:'Na fila de envio',RUNNING:'Processando envio',ACCEPTED:'Aceito pela API',DELIVERED:'Entregue',READ:'Lido',FAILED:'Envio não confirmado',CANCELLED:'Envio cancelado',OUTDATED:'Proposta alterada'};
 const deliveryLabel=x=>deliveryLabels[deliveryStates.get(x.id)]||'Estado não confirmado';
 const findCustomer=id=>customers.find(c=>c.id===id);
 const labels={DRAFT:'Aguardando valores',PRICED:'Valores definidos',APPROVED:'Revisada'};
 const metrics=add(p,'div',null,'grid proposal-metrics');
 stat(metrics,'Propostas',rows.length,'proposals');stat(metrics,'Aguardando valores',rows.filter(x=>x.status==='DRAFT').length,'queue');stat(metrics,'Valores definidos / revisadas',rows.filter(x=>x.status!=='DRAFT').length,'done');
 const b=box(p,'Central de propostas','Ao salvar Valores definidos, o assistente envia a proposta pelo WhatsApp se a conversa estiver livre e vinculada ao cliente. A negociação e o fechamento são responsabilidade do Financeiro.');
 const search=add(b,'input');search.placeholder='Buscar cliente ou projeto';search.setAttribute('aria-label','Buscar proposta');
 const filter=select(b,'Situação',[['all','Todas'],...Object.entries(labels)],'all');
 const editor=add(p,'div',null,'proposal-editor');
 const grid=add(b,'div');
 function draw(){clear(grid);const query=search.value.toLowerCase().trim();table(grid,['Projeto / cliente','Situação','Envio WhatsApp','Valor único','Mensalidade','Atualização','Ações'],rows.filter(x=>(filter.value==='all'||x.status===filter.value)&&[x.title,x.customer_name,findCustomer(x.customer_profile_id)?customerLabel(findCustomer(x.customer_profile_id)):''].join(' ').toLowerCase().includes(query)),(tr,x)=>{
  const c=cell(tr,x.title);add(c,'div',findCustomer(x.customer_profile_id)?customerLabel(findCustomer(x.customer_profile_id)):x.customer_name,'sub');badge(cell(tr,''),labels[x.status]||x.status,x.status==='DRAFT'?'warn':'neutral');const ds=deliveryStates.get(x.id);badge(cell(tr,''),deliveryLabel(x),['DELIVERED','READ'].includes(ds)?'':(['FAILED','CANCELLED','MANUAL','WINDOW','OUTDATED'].includes(ds)?'warn':'neutral'));cell(tr,x.price==null?'A definir':money(x.price));cell(tr,x.recurring_price==null?'—':money(x.recurring_price));cell(tr,dt(x.updated_at));const a=cell(tr,'');btn(a,'Revisar',()=>edit(x),'secondary');if(x.thread_id)btn(a,'Conversa',()=>go('chat',x.thread_id),'ghost');
 })}
 search.oninput=draw;filter.onchange=draw;draw();
 const revision=rev;let deliveryBusy=false;
 async function refreshDelivery(force=false){if(deliveryBusy||rev!==revision||view!=='proposals')return;deliveryBusy=true;try{const states=await rpc('exe_proposal_delivery_states',{});if(!Array.isArray(states)||rev!==revision)return;const previous=JSON.stringify([...deliveryStates]);deliveryStates.clear();for(const x of states)deliveryStates.set(x.id,x.state);if(force||previous!==JSON.stringify([...deliveryStates])){draw();const line=editor.querySelector('[data-proposal-delivery]');if(line){const x=rows.find(r=>r.id===line.dataset.proposalDelivery);if(x)line.textContent='Envio WhatsApp: '+deliveryLabel(x);}}}catch{}finally{deliveryBusy=false}}
 if(rev===revision)chatRefresh=setInterval(()=>{if(!document.hidden)void refreshDelivery()},5000);
 btn(b,'+ Nova proposta',()=>newDraft(),'primary');
  const linked=selected?rows.find(x=>x.thread_id===selected||x.id===selected):null;
  if(linked)edit(linked);
  else if(selected){
   let c=findCustomer(selected);
   if(c)newDraft(c);
   else{
    const t=(await list('luiza_threads',{select:'id,customer_name,phone',...scope(),id:'eq.'+selected,limit:'1'}))[0];
    if(t){
     c=customers.find(c=>c.phone&&c.phone===digitsOnly(t.phone));
     if(c)newDraft(c,t);else{const b=box(editor,'Atendimento sem proposta','Cadastre o cliente para iniciar uma proposta comercial.');btn(b,'Abrir cadastro',()=>go('crm',t.id),'primary')}
    }else{
     const p=(await list('exe_proposals',{select:'id,thread_id,customer_profile_id,customer_name,title,scope,price,recurring_price,payment_terms,delivery_terms,status,created_at,updated_at',...scope(),id:'eq.'+selected,limit:'1'}))[0];
     if(p){rows.unshift(p);if(p.customer_profile_id&&!findCustomer(p.customer_profile_id)){const c=(await list('exe_customers',{select:customerColumns,...scope(),id:'eq.'+p.customer_profile_id,limit:'1'}))[0];if(c)customers.unshift(c)}edit(p)}
    }
   }
  }
  function newDraft(c=null,thread=null){
   clear(editor);const panel=box(editor,'Nova proposta comercial','Crie um rascunho manual para um cliente cadastrado. Nenhuma mensagem será enviada automaticamente.');
   if(!customers.length){btn(panel,'Cadastrar cliente',()=>go('crm'),'primary');return;}
   const form=add(panel,'form',null,'formgrid');
   const client=select(form,'Cliente',[['','Selecione o cliente'],...customers.map(x=>[x.id,customerLabel(x)+' · '+(x.phone||x.email||'Sem contato')])],c?.id||'',true);client.required=true;if(thread)client.disabled=true;
   const title=field(form,'Título','text','',true);title.required=true;title.maxLength=160;
   const scopeField=field(form,'Escopo e requisitos','textarea','',true);scopeField.required=true;scopeField.maxLength=6000;
   const actions=add(form,'div',null,'actions wide');const save=add(actions,'button','Criar rascunho','primary');save.type='submit';btn(actions,'Cancelar',()=>clear(editor),'ghost');
   form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const c=findCustomer(client.value);if(!c||!title.value.trim()||!scopeField.value.trim())throw Error('Informe cliente, título e escopo.');const saved=await write('exe_proposals','POST',null,{tenant_id:me.tenant_id,thread_id:thread?.id||null,customer_profile_id:c.id,customer_name:customerLabel(c).slice(0,160),title:title.value.trim(),scope:scopeField.value.trim()});rows.unshift(saved);draw();edit(saved);note('Rascunho criado.')}catch(e){note(error(e))}finally{save.disabled=false}};
  }

 function edit(x){
  clear(editor);
  const panel=box(editor,'Revisar proposta','Cliente: '+(findCustomer(x.customer_profile_id)?customerLabel(findCustomer(x.customer_profile_id)):x.customer_name));
   const f=add(panel,'form',null,'formgrid');
   const client=select(f,'Cadastro comercial vinculado',[['','Selecionar cliente'],...customers.map(c=>[c.id,customerLabel(c)+' · '+(c.phone||c.email||'Sem contato')])],x.customer_profile_id||'',true);
   const summary=add(f,'div',null,'wide');function showCustomer(){clear(summary);const c=findCustomer(client.value);if(c){for(const line of customerDetails(c))add(summary,'p',line,'sub');const missing=missingCustomer(c);if(missing.length||!c.reviewed)add(summary,'p','Cadastro pendente de conferência'+(missing.length?': '+missing.join(', '):'.'),'notice')}else add(summary,'p','Vincule a ficha de cliente para incluir os dados na proposta.','notice')}
   client.onchange=showCustomer;showCustomer();if(x.thread_id||x.customer_profile_id)btn(f,'Abrir cadastro do cliente',()=>go('crm',x.customer_profile_id||x.thread_id),'secondary wide');
  const title=field(f,'Título da proposta','text',x.title,true);title.required=true;title.maxLength=160;
  const content=field(f,'Escopo e requisitos','textarea',x.scope,true);content.required=true;content.maxLength=6000;content.classList.add('proposal-scope');
  const price=field(f,'Valor do projeto (R$)','number',x.price??'');price.min='0';price.max='9999999999.99';price.step='0.01';
  const recurring=field(f,'Mensalidade, se aplicável (R$)','number',x.recurring_price??'');recurring.min='0';recurring.max='9999999999.99';recurring.step='0.01';
  const payment=field(f,'Condições de pagamento','textarea',x.payment_terms);payment.maxLength=2000;
  const delivery=field(f,'Prazo e condições de entrega','textarea',x.delivery_terms);delivery.maxLength=2000;
  const status=select(f,'Situação',Object.entries(labels),x.status);
  const deliveryState=add(f,'p','Envio WhatsApp: '+deliveryLabel(x),'notice wide');deliveryState.dataset.proposalDelivery=x.id;
  const autoHint=add(f,'p','','sub wide');function showAutoHint(){autoHint.textContent=status.value==='PRICED'&&x.status!=='PRICED'?'Ao salvar, a proposta será enviada ao cliente automaticamente se o atendimento estiver livre, com automação ativa e cadastro vinculado. Fora da janela de 24h, aguarda nova mensagem. Se alguém assumiu, o envio fica manual.':status.value==='PRICED'?'O envio automático é acionado pela mudança para Valores definidos. Para valores já enviados, confira o histórico antes de solicitar uma nova versão.':'';}status.onchange=showAutoHint;showAutoHint();
  const actions=add(f,'div',null,'actions wide');const save=add(actions,'button','Salvar proposta','primary');save.type='submit';
  btn(actions,'Fechar',()=>clear(editor),'ghost');
  if(x.price!==null&&x.status!=='DRAFT')btn(actions,'Copiar proposta salva',async()=>{try{await navigator.clipboard.writeText([x.title,...(findCustomer(x.customer_profile_id)?customerDetails(findCustomer(x.customer_profile_id)):['Cliente: '+x.customer_name]),'',x.scope,'','Valor do projeto: '+money(x.price),...(x.recurring_price!=null?['Mensalidade: '+money(x.recurring_price)]:[]),...(x.payment_terms?['Pagamento: '+x.payment_terms]:[]),...(x.delivery_terms?['Prazo e entrega: '+x.delivery_terms]:[])].join('\n'));note('Proposta copiada. Revise antes de enviar ao cliente.')}catch{note('Não foi possível copiar a proposta.')}},'secondary');
  f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{
   const data={customer_profile_id:client.value||null,title:title.value.trim(),scope:content.value.trim(),price:price.value===''?null:Number(price.value),recurring_price:recurring.value===''?null:Number(recurring.value),payment_terms:payment.value.trim(),delivery_terms:delivery.value.trim(),status:status.value,updated_at:new Date().toISOString()};
   if(data.status!=='DRAFT'&&data.price===null)throw Error('Preencha o valor do projeto antes de avançar.');
    if(data.status==='APPROVED'){const c=findCustomer(data.customer_profile_id);if(!c||!c.reviewed||missingCustomer(c).length)throw Error('Revise e complete a ficha comercial antes de aprovar a proposta.');}
   const saved=await write('exe_proposals','PATCH',{...scope(),id:'eq.'+x.id,updated_at:'eq.'+x.updated_at},data);Object.assign(x,saved);await refreshDelivery(true);draw();edit(x);note(data.status==='PRICED'?'Valores salvos. '+deliveryLabel(x)+'.':'Proposta salva com sucesso.');
  }catch(err){note(error(err))}finally{save.disabled=false}};
  editor.scrollIntoView({block:'start',behavior:'smooth'});
 }
}

async function catalog(p,kind){const rows=await list('luiza_catalog',{select:'*',...scope(),kind:'eq.'+kind,order:'name.asc',limit:'500'});const b=box(p,kind==='product'?'Catálogo de produtos':'Catálogo de serviços','O assistente consulta somente itens ativos e dados cadastrados.');const formArea=add(p,'div');if(isAdmin())btn(b,kind==='product'?'+ Novo produto':'+ Novo serviço',()=>editor(null),'primary');const search=add(b,'input');search.placeholder='Buscar nome, código ou categoria';const t=add(b,'div');function draw(){clear(t);const q=search.value.toLowerCase();table(t,['Nome / código','Categoria','Valor',kind==='product'?'Estoque':'Prazo','Situação',...(isAdmin()?['']:[])],rows.filter(x=>[x.name,x.sku,x.category].join(' ').toLowerCase().includes(q)),(r,x)=>{const c=cell(r,x.name);add(c,'div',x.sku||'Sem código','sub');cell(r,x.category||'—');cell(r,money(x.price));cell(r,kind==='product'?(x.stock===null?'Não informado':x.stock):(x.lead_time||'Sob consulta'));badge(cell(r,''),x.active?'Ativo':'Inativo',x.active?'':'neutral');if(isAdmin())btn(cell(r,''),'Editar',()=>editor(x))})}search.oninput=draw;draw();
function editor(x){clear(formArea);const b=box(formArea,x?'Editar cadastro':'Novo cadastro');const f=add(b,'form',null,'formgrid');const name=field(f,'Nome','text',x?.name),sku=field(f,'Código / SKU','text',x?.sku),category=field(f,'Categoria','text',x?.category),price=field(f,'Preço em R$ (vazio = sob consulta)','number',x?.price);price.min=0;price.step='0.01';name.required=true;name.maxLength=160;const desc=field(f,'Descrição comercial','textarea',x?.description,true),details=field(f,'Função, características e orientações','textarea',x?.details,true);const stock=kind==='product'?field(f,'Quantidade em estoque (vazio = não informado)','number',x?.stock):null;if(stock){stock.min=0;stock.step=1}const lead=field(f,'Prazo / disponibilidade','text',x?.lead_time),sector=select(f,'Setor responsável',sectorsList,x?.sector||'SUPORTE');const active=check(f,'Cadastro ativo',x?.active??true);const a=add(f,'div',null,'actions wide');const save=add(a,'button','Salvar cadastro','primary');save.type='submit';btn(a,'Cancelar',()=>clear(formArea));const out=add(f,'p','','statusline wide');f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const data={tenant_id:me.tenant_id,kind,name:name.value.trim(),sku:sku.value.trim(),category:category.value.trim(),price:price.value===''?null:Number(price.value),description:desc.value,details:details.value,stock:stock&&stock.value!==''?Number(stock.value):null,lead_time:lead.value,sector:sector.value,active:active.checked,updated_at:new Date().toISOString()};await write('luiza_catalog',x?'PATCH':'POST',x?{id:'eq.'+x.id,...scope()}:null,data);await render()}catch(e){out.textContent=error(e)}finally{save.disabled=false}};formArea.scrollIntoView({behavior:'smooth',block:'nearest'})}}
async function stock(p){const [products,moves]=await Promise.all([list('luiza_catalog',{select:'id,name,sku,stock,active',...scope(),kind:'eq.product',order:'name.asc',limit:'500'}),list('luiza_stock_history',{select:'id,product_id,actor_name,previous_stock,new_stock,created_at',...scope(),order:'created_at.desc',limit:'100'})]);const b=box(p,'Estoque atual','Atualize a quantidade real. Cada alteração é registrada no histórico.');table(b,['Produto','Código','Quantidade',''],products,(r,x)=>{cell(r,x.name);cell(r,x.sku||'—');const c=cell(r,'');const n=add(c,'input');n.type='number';n.min=0;n.step=1;n.value=x.stock??'';n.setAttribute('aria-label','Estoque de '+x.name);btn(cell(r,''),'Salvar',async e=>{const z=e.currentTarget;z.disabled=true;try{await write('luiza_catalog','PATCH',{id:'eq.'+x.id,...scope()},{stock:n.value===''?null:Number(n.value),updated_at:new Date().toISOString()});await render()}catch(e){note(error(e))}finally{z.disabled=false}})});const names=new Map(products.map(x=>[x.id,x.name]));const h=box(p,'Últimas movimentações','Histórico gravado automaticamente pelo banco.');table(h,['Produto','Anterior','Novo','Responsável','Data'],moves,(r,x)=>{cell(r,names.get(x.product_id)||x.product_id);cell(r,x.previous_stock??'—');cell(r,x.new_stock??'—');cell(r,x.actor_name);cell(r,dt(x.created_at))})}
async function knowledge(p){const rows=await list('luiza_knowledge',{select:'*',...scope(),order:'updated_at.desc',limit:'300'});const b=box(p,'Conhecimento da empresa','Políticas, perguntas frequentes, regras e instruções comerciais verificadas. Não cadastre senhas nem chaves.');const editor=add(p,'div');if(isAdmin())btn(b,'+ Nova informação',()=>edit(null),'primary');if(!rows.length)empty(b,'Ainda não existem informações cadastradas.');for(const x of rows){const c=add(b,'div',null,'row'),d=add(c,'div');add(d,'strong',x.title);add(d,'p',x.content,'text-wrap');badge(d,x.active?'Ativo':'Inativo',x.active?'':'neutral');if(isAdmin())btn(c,'Editar',()=>edit(x))}
function edit(x){clear(editor);const c=box(editor,x?'Editar informação':'Nova informação');const f=add(c,'form',null,'formgrid');const title=field(f,'Título','text',x?.title,true),body=field(f,'Conteúdo','textarea',x?.content,true),active=check(f,'Disponível para o assistente',x?.active??true);title.required=body.required=true;title.maxLength=180;body.maxLength=12000;const a=add(f,'div',null,'actions wide'),save=add(a,'button','Salvar informação','primary');save.type='submit';btn(a,'Cancelar',()=>clear(editor));f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await write('luiza_knowledge',x?'PATCH':'POST',x?{id:'eq.'+x.id,...scope()}:null,{tenant_id:me.tenant_id,title:title.value.trim(),content:body.value.trim(),active:active.checked,updated_at:new Date().toISOString()});await render()}catch(e){note(error(e))}finally{save.disabled=false}};editor.scrollIntoView({behavior:'smooth'})}}
async function sectors(p){const rows=await list('luiza_sectors',{select:'code,label,description',...scope(),order:'code.asc'});const g=add(p,'div',null,'grid');for(const x of rows){const n=await count('luiza_threads',{...scope(),sector:'eq.'+x.code,status:'in.(NEW,OPEN,WAITING,TRANSFERRED)'});const c=add(g,'div',null,'card');add(c,'span',null,'metric-icon').append(icon(x.code==='ATENDIMENTO'?'luiza':'sectors'));add(c,'h2',x.label);add(c,'p',x.description);add(c,'div',n,'metric');add(c,'small','Atendimentos não encerrados')}add(p,'p','Os setores são cadastrados no banco e as permissões são aplicadas no servidor.','notice')}
// Management permissions are validated by the server on every request, not by this UI flag.
async function managementApi(action,data={}){
 const session=token;if(!session)throw Error('Entre novamente.');
 const r=await fetch(URL+'/functions/v1/exe-management',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+session,'Content-Type':'application/json'},body:JSON.stringify({action,data}),cache:'no-store',signal:AbortSignal.timeout(40000)});
 const x=await r.json().catch(()=>({}));if(!r.ok)throw Error(x.message||'Não foi possível concluir ('+r.status+').');return x.data
}
function companySlug(name){return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,'')}

async function operationDirectory(p){
 const [companies,plans,bindings]=await Promise.all([managementApi('list_companies'),list('exe_plans',{select:'id,name',order:'display_order.asc'}),list('exe_company_plans',{select:'tenant_id,plan_id,is_test,status'})]);
 const hero=add(p,'section',null,'card management-hero');const copy=add(hero,'div');add(copy,'span','CENTRAL DE OPERAÇÕES','eyebrow');add(copy,'h2','Escolha a empresa');add(copy,'p','Cada empresa tem conversas, clientes, propostas, equipe e IA independentes. O login autorizado define o ambiente operacional.');btn(hero,'Gestão EXE AI',()=>go('companies'),'secondary');
 const cards=add(p,'div',null,'grid');for(const c of companies){const x=bindings.find(x=>x.tenant_id===c.id);const card=add(cards,'section',null,'card');add(card,'span',null,'metric-icon').append(icon('companies'));add(card,'h2',c.name);if(x?.is_test)badge(card,'Ambiente de teste','warn');add(card,'p',plans.find(y=>y.id===x?.plan_id)?.name||'Sem plano vinculado');info(card,'WhatsApp',Number(c.channels)>0?'Conectado':'Pendente',Number(c.channels)>0?'':'warn');info(card,'IA',c.ai_enabled?'Ativa':'Desativada');if(c.id===me.tenant_id)btn(card,'Abrir operação',()=>go('dashboard'),'primary');else{add(card,'p','A operação exige o login autorizado desta empresa.','sub');btn(card,'Gerenciar administrador',()=>{selectedCompany=c.id;go('companies')},'secondary');}}
}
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

async function companiesPage(p){
 const [companies,plans,bindings]=await Promise.all([managementApi('list_companies'),list('exe_plans',{select:'id,name,active',order:'display_order.asc'}),list('exe_company_plans',{select:'*'})]);
 const binding=c=>bindings.find(x=>x.tenant_id===c.id);
 if(!Array.isArray(companies))throw Error('Lista de empresas indisponível.');
 const hero=add(p,'section',null,'card management-hero');const copy=add(hero,'div');
 add(copy,'span','GESTÃO EXE AI','eyebrow');add(copy,'h2','Empresas e administradores');add(copy,'p','Área exclusiva do proprietário. Cadastre empresas, vincule planos e autorize administradores. Cada administrador gerencia até cinco atendentes na própria Central de Operações.');
 const actions=add(hero,'div',null,'actions');btn(actions,'Nova empresa',()=>companyEditor(),'primary');
 const grid=add(p,'div',null,'grid management-metrics');
 stat(grid,'Empresas cadastradas',companies.length,'companies');stat(grid,'Logins ativos',companies.reduce((n,c)=>n+Number(c.users||0),0),'team');stat(grid,'Sem administrador',companies.filter(c=>!Number(c.admins)).length,'access');stat(grid,'Com canal vinculado',companies.filter(c=>Number(c.channels)>0).length,'integrations');
 const editor=add(p,'div');const directory=box(p,'Empresas','Selecione uma empresa para configurar plano, situação e administradores.');
 const search=add(directory,'input');search.placeholder='Buscar empresa ou identificador';search.setAttribute('aria-label','Buscar empresa');
 const rows=add(directory,'div');const detail=add(p,'section',null,'company-detail');let generation=0;
 function draw(){clear(rows);const term=search.value.trim().toLowerCase();const filtered=companies.filter(c=>[c.name,c.slug].join(' ').toLowerCase().includes(term));
  table(rows,['Empresa','Plano','Logins ativos','Administrador','WhatsApp','Automação',''],filtered,(r,c)=>{const n=cell(r,c.name);add(n,'div',c.slug,'sub');if(binding(c)?.is_test)badge(n,'Ambiente de teste','warn');cell(r,plans.find(x=>x.id===binding(c)?.plan_id)?.name||'Sem plano');cell(r,String(c.users));badge(cell(r,''),Number(c.admins)>0?'Configurado':'Pendente',Number(c.admins)>0?'':'warn');badge(cell(r,''),Number(c.channels)>0?'Vinculado':'Pendente',Number(c.channels)>0?'':'neutral');badge(cell(r,''),c.ai_enabled?'Ativada':'Desativada',c.ai_enabled?'':'neutral');const action=btn(cell(r,''),selectedCompany===c.id?'Selecionada':'Gerenciar',()=>openCompany(c),'secondary');if(selectedCompany===c.id)action.setAttribute('aria-pressed','true')})
 }
 search.oninput=draw;draw();
 async function openCompany(c){selectedCompany=c.id;draw();const ticket=++generation;clear(detail);const slot=box(detail,c.name,'Acessos e permissões desta empresa. Nenhuma conversa de outra empresa é exibida aqui.');add(slot,'p','Carregando acessos…','sub');try{const list=await managementApi('list_users',{tenant_id:c.id});if(ticket!==generation)return;clear(detail);const current=binding(c);const config=box(detail,'Contrato e ambiente','Controle comercial interno; não efetua cobrança automática.');const form=add(config,'form',null,'formgrid');const plan=select(form,'Plano contratado',[['','Sem plano'],...plans.map(x=>[x.id,x.name+(x.active?'':' (oculto)')])],current?.plan_id||'');const state=select(form,'Situação',[['SETUP','Implantação'],['ACTIVE','Ativo'],['PAUSED','Pausado (controle comercial)']],current?.status||'SETUP');const test=check(form,'Empresa de teste',current?.is_test||false);const save=add(form,'button','Salvar configuração comercial','primary wide');save.type='submit';form.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const data={plan_id:plan.value||null,status:state.value,is_test:test.checked};const old=binding(c);const saved=await write('exe_company_plans',old?'PATCH':'POST',old?{tenant_id:'eq.'+c.id}:null,old?{...data,updated_at:new Date().toISOString()}:{...data,tenant_id:c.id});if(old)Object.assign(old,saved);else bindings.push(saved);draw();note('Configuração comercial salva.')}catch(err){note(error(err))}finally{save.disabled=false}};await renderAccessManager(detail,c.id,list,{company:c.name,owner:true,filter:'admin',onReload:()=>openCompany(c)})}catch(e){if(ticket===generation){clear(detail);const b=box(detail,c.name);add(b,'p',error(e),'error')}}}
 function companyEditor(){clear(editor);const b=box(editor,'Cadastrar empresa','O ambiente inicia vazio, com quatro setores e automação desativada até a configuração do cliente.');const f=add(b,'form',null,'formgrid');const name=field(f,'Nome da empresa','text','');name.required=true;name.maxLength=120;const slug=field(f,'Identificador da empresa','text','');slug.required=true;slug.maxLength=60;slug.pattern='[a-z0-9][a-z0-9-]{1,58}[a-z0-9]';let manual=false;slug.oninput=()=>manual=true;name.oninput=()=>{if(!manual)slug.value=companySlug(name.value)};add(f,'p','O identificador é interno. O login continua sendo feito pelo e-mail de cada usuário.','sub wide');const buttons=add(f,'div',null,'actions wide');const save=add(buttons,'button','Cadastrar empresa','primary');save.type='submit';btn(buttons,'Cancelar',()=>clear(editor),'ghost');f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const c=await managementApi('create_company',{name:name.value.trim(),slug:slug.value.trim()});selectedCompany=c.id;await render();note('Empresa cadastrada. Crie agora o primeiro administrador.')}catch(e){note(error(e))}finally{save.disabled=false}};editor.scrollIntoView({behavior:'smooth'})}
 const current=companies.find(c=>c.id===selectedCompany);if(current)await openCompany(current);
}
async function renderAccessManager(p,tenant,rows,{company='',owner=false,filter=null,onReload}={}){
 const b=box(p,company?'Administradores · '+company:filter==='team'?'Equipe por setor':'Clientes autorizados','Crie logins reais de e-mail e senha e gerencie o acesso. Não é necessário cadastrar UUIDs no Supabase.');
 const area=add(p,'div');const roles=owner?[['admin','Administrador da empresa'],['team','Atendente'],['client','Cliente do portal']]:[['team','Atendente'],['client','Cliente do portal']];
 const shown=filter?rows.filter(x=>x.role===filter):rows;
 const top=add(b,'div',null,'toolbar');const seats=rows.filter(x=>x.role==='team'&&x.active).length;if(filter==='team')add(b,'p',seats+' de 5 usuários de equipe ativos. Desative um acesso para liberar uma vaga.','notice');const newLogin=btn(top,filter==='admin'?'Novo administrador':filter==='team'?'Novo atendente':'Novo login',()=>edit(null),'primary');newLogin.disabled=filter==='team'&&seats>=5;
 const search=add(top,'input');search.placeholder='Buscar nome ou e-mail';search.setAttribute('aria-label','Buscar login');const listArea=add(b,'div');
 function draw(){clear(listArea);const q=search.value.trim().toLowerCase();table(listArea,['Nome / e-mail','Perfil','Setor','Acesso',''],shown.filter(x=>[x.display_name,x.email].join(' ').toLowerCase().includes(q)),(r,x)=>{const name=cell(r,x.display_name);add(name,'div',x.email||'—','sub');cell(r,x.platform_owner?'Proprietário da plataforma':labels[x.role]||x.role);cell(r,x.sector?labelSector(x.sector):'—');badge(cell(r,''),x.active?'Ativo':'Desativado',x.active?'':'warn');const action=cell(r,'');if(!x.platform_owner&&x.user_id!==me.user_id&&(owner||x.role!=='admin'))btn(action,'Editar acesso',()=>edit(x),'secondary');else add(action,'small','Protegido')})}
 search.oninput=draw;draw();
 function edit(x){clear(area);const formBox=box(area,x?'Editar acesso':'Criar login',x?'Altere nome, setor ou acesso sem mudar a identidade da conta.':'O usuário poderá entrar na plataforma com este e-mail e a senha inicial. Não enviamos senha por e-mail.');const f=add(formBox,'form',null,'formgrid');
  const name=field(f,'Nome completo ou exibido','text',x?.display_name||'');name.required=true;name.maxLength=100;
  const mail=field(f,'E-mail do login','email',x?.email||'');mail.required=true;mail.maxLength=254;mail.readOnly=Boolean(x);mail.autocomplete='off';
  const opts=x?[[x.role,labels[x.role]||x.role]]:filter?roles.filter(([r])=>r===filter):roles;
  const role=select(f,'Perfil de acesso',opts,x?.role||filter||(owner?'admin':'team'));role.disabled=Boolean(x);
  const sector=select(f,'Setor de atendimento',sectorsList,x?.sector||'SUPORTE');
  function roleChanged(){sector.parentElement.hidden=role.value!=='team';sector.disabled=role.value!=='team'}role.onchange=roleChanged;roleChanged();
  let password=null,active=null;
  if(x){active=check(f,'Permitir acesso à plataforma',x.active);add(f,'p','Desativar o acesso mantém o histórico e libera os atendimentos atribuídos.','sub wide')}
  else{password=field(f,'Senha inicial','password','',true);password.required=true;password.minLength=12;password.maxLength=72;password.autocomplete='new-password';add(f,'p','Use uma senha única com pelo menos 12 caracteres. Compartilhe a credencial por um canal seguro.','sub wide')}
  const a=add(f,'div',null,'actions wide');const save=add(a,'button',x?'Salvar acesso':'Criar login','primary');save.type='submit';btn(a,'Cancelar',()=>clear(area),'ghost');let provisionId=crypto.randomUUID(),lastIdentity='';
  f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{
   const profile={tenant_id:tenant,display_name:name.value.trim(),sector:role.value==='team'?sector.value:null};
   if(x)await managementApi('update_user',{...profile,user_id:x.user_id,active:active.checked});
   else{const email=mail.value.trim().toLowerCase(),identity=JSON.stringify([email,profile.display_name,role.value,profile.sector]);if(lastIdentity&&lastIdentity!==identity)provisionId=crypto.randomUUID();lastIdentity=identity;await managementApi('create_user',{...profile,email,role:role.value,password:password.value,provision_id:provisionId});password.value=''}
   clear(area);await onReload();note(x?'Acesso atualizado.':'Login criado e vinculado à empresa.');
  }catch(e){note(error(e))}finally{save.disabled=false}};
  area.scrollIntoView({behavior:'smooth'})
 }
}
async function accounts(p,role){if(!isAdmin())throw Error('Acesso restrito.');const rows=await managementApi('list_users',{tenant_id:me.tenant_id});await renderAccessManager(p,me.tenant_id,rows,{filter:role,onReload:()=>render()})}
async function prefs(p){
 const x=(await list('luiza_preferences',{select:'*',...scope(),limit:'1'}))[0];if(!x)throw Error('Preferências não encontradas.');
 assistantName=x.assistant_name||'Luiza';assistantTitle=x.assistant_title||'Atendimento';
 const f=add(p,'form',null,'settings-form');
 const identity=box(f,'Identidade do assistente','A marca da plataforma é EXE AI. Cada empresa define o nome e o cargo exibidos em suas conversas.');
 const identityGrid=add(identity,'div',null,'formgrid');
 const name=field(identityGrid,'Nome da empresa','text',x.company_name);name.required=true;name.maxLength=120;
 const agent=field(identityGrid,'Nome do assistente','text',assistantName);agent.required=true;agent.maxLength=48;
 const title=field(identityGrid,'Cargo exibido nas mensagens','text',assistantTitle);title.required=true;title.maxLength=48;
 for(const input of [agent,title])input.pattern='[^*_~]+';
 const sample=add(identity,'div',null,'identity-preview');const sampleIcon=add(sample,'img');sampleIcon.src='/brand.svg';sampleIcon.alt='';const sampleBody=add(sample,'div');const sampleName=add(sampleBody,'strong',assistantName+' - '+assistantTitle);add(sampleBody,'small','Prévia da assinatura · WhatsApp e histórico');
 function signaturePreview(){sampleName.textContent=(agent.value.trim()||'Nome')+' - '+(title.value.trim()||'Cargo')}
 agent.oninput=title.oninput=signaturePreview;
 const behavior=box(f,'Personalidade e comunicação','Defina como o assistente se apresenta, responde e utiliza o contexto.');
 const fields={};
 const groups=[['tone','Tom de voz',4000],['greeting_policy','Saudação e apresentação',4000],['response_style','Estilo de resposta',4000],['unknown_policy','Quando não souber responder',4000],['handoff_rules','Regras de encaminhamento por setor',5000],['business_hours','Horários e orientações de disponibilidade',2000],['instructions','Regras comerciais e instruções adicionais',12000]];
 const bg=add(behavior,'div',null,'formgrid');
 for(const [key,label,max] of groups){fields[key]=field(bg,label,'textarea',x[key],key==='instructions');fields[key].maxLength=max}
 const length=field(bg,'Limite de caracteres por resposta','number',x.max_reply_chars||1200);length.min=100;length.max=3000;length.step=1;length.required=true;
 const channels=box(f,'Automação por canal','Controle os canais sem alterar as permissões da equipe.');
 const enabled=check(channels,'Ativar inteligência e sugestões',x.ai_enabled),automatic=check(channels,'Resposta automática no portal do cliente',x.auto_web_enabled),siteAuto=check(channels,'Resposta automática no site institucional',x.auto_site_enabled),waAuto=check(channels,'Resposta automática no WhatsApp',x.auto_whatsapp_enabled);
 enabled.onchange=()=>{if(!enabled.checked){automatic.checked=false;siteAuto.checked=false;waAuto.checked=false}};for(const toggle of [automatic,siteAuto,waAuto])toggle.onchange=()=>{if(toggle.checked)enabled.checked=true};
 add(channels,'p','O assistente consulta os dados autorizados da empresa. O atendimento humano tem prioridade quando alguém assume a conversa.','sub');
 const bar=add(f,'div',null,'settings-actions');add(bar,'span','As alterações valem para novas respostas.','sub');const save=add(bar,'button','Salvar configurações','primary');save.type='submit';
 f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{
  const data={assistant_name:agent.value.trim(),assistant_title:title.value.trim(),company_name:name.value.trim(),max_reply_chars:Number(length.value),ai_enabled:enabled.checked,auto_web_enabled:automatic.checked,auto_site_enabled:siteAuto.checked,auto_whatsapp_enabled:waAuto.checked,updated_at:new Date().toISOString()};
  for(const [key]of groups)data[key]=fields[key].value.trim();
  if(!data.assistant_name||!data.assistant_title)throw Error('Informe o nome e o cargo do assistente.');
  const saved=await write('luiza_preferences','PATCH',scope(),data);assistantName=saved.assistant_name;assistantTitle=saved.assistant_title;void refreshAiSidebar(true);note('Configurações salvas.');
 }catch(e){note(error(e))}finally{save.disabled=false}};
 const preview=box(p,'Laboratório de atendimento','Teste as configurações salvas e o conhecimento da empresa. Utiliza a OpenAI, sem enviar mensagens.');
 const question=field(preview,'Mensagem de teste','textarea','');question.maxLength=1600;const result=add(preview,'div',null,'preview-result');
 btn(preview,'Testar resposta',async e=>{if(!question.value.trim()){note('Digite uma mensagem de teste.');return}const b=e.currentTarget;b.disabled=true;clear(result);add(result,'p','Gerando resposta…');try{const data=await localApi('luiza',{mode:'preview',prompt:question.value.trim()});clear(result);add(result,'strong',assistantName+' - '+assistantTitle);add(result,'p',data.reply,'text-wrap');info(result,'Encaminhamento',data.sector?labelSector(data.sector):'Não necessário','neutral')}catch(e){clear(result);add(result,'p',error(e),'error')}finally{b.disabled=false}},'primary');
}
async function integrations(p){const b=box(p,'Integrações','Chaves privadas permanecem exclusivamente no servidor.');info(b,'Supabase','Conectado');let config=null;try{const x=await localApi('status');config=x;info(b,'OpenAI',x.openaiConfigured?'Variável cadastrada':'Pendente',x.openaiConfigured?'':'warn');info(b,'Coexy',x.coexyConfigured?'Variável cadastrada':'Pendente',x.coexyConfigured?'':'warn');info(b,'Chave de servidor Supabase',x.serviceConfigured?'Variável cadastrada':'Pendente',x.serviceConfigured?'':'warn')}catch(e){add(b,'p',error(e),'error')}add(b,'p','Variável cadastrada não significa autenticação testada. Nenhuma chave é exibida.','sub');try{const s=await rpc('luiza_worker_status',{p_thread:null});const w=box(p,'Processador automático · Supabase','Estado real da fila de respostas.');info(w,'Automação WhatsApp',s.ai_enabled&&s.auto_whatsapp_enabled?'Ativada':'Desativada');info(w,'Último resultado',workerLabels[s.worker_state]||s.worker_state||'Sem execução',['not_configured','unavailable','unconfirmed','error'].includes(s.worker_state)?'warn':'neutral');info(w,'Aguardando',String(s.queued));info(w,'Em processamento',String(s.running));if(s.last_run_at)add(w,'p','Última execução: '+dt(s.last_run_at),'sub');if(s.last_reason)add(w,'p',workerReasons[s.last_reason]||('Código: '+s.last_reason),'notice');if(s.worker_state==='not_configured'){const link=add(w,'a','Configurar Secrets do Supabase');link.href='https://supabase.com/dashboard/project/zbqyqdabnsgptgnffoum/functions/secrets';link.target='_blank';link.rel='noopener noreferrer'}}catch(e){add(b,'p','Não foi possível consultar o estado do processador.','sub')}const report=box(p,'Diagnóstico de conexões','Teste somente leitura: acesso ao modelo OpenAI, leitura do banco com credencial de servidor e consulta de canais pela Management API. Não envia mensagens nem gera respostas de IA.');const results=add(report,'div');const test=btn(report,'Testar conexões agora',async e=>{const button=e.currentTarget;button.disabled=true;clear(results);add(results,'p','Verificando APIs…');try{const x=await localApi('status',{});clear(results);for(const [label,k]of [['OpenAI','openai'],['Supabase servidor','supabase'],['Coexy Management API','coexy']]){const r=x[k];info(results,label,r?.detail||'Sem retorno',r?.state==='ok'?'':'warn')}if(Array.isArray(x.coexy?.channels))for(const c of x.coexy.channels){info(results,'Canal '+c.phoneNumberId,c.matched?c.status+(c.tokenAvailable?' · token disponível':' · sem token'):'Não encontrado na Coexy',c.matched&&c.status==='active'&&c.tokenAvailable?'':'warn')}if(x.openai?.fingerprint)add(results,'p','Identificador seguro da chave OpenAI em uso: '+x.openai.fingerprint+' (SHA-256, 12 caracteres). Compare com o teste local; não é a chave.','sub');if(x.coexy?.tools?.length){const tools=add(results,'details');add(tools,'summary','Ferramentas Coexy disponíveis');add(tools,'p',x.coexy.tools.join(', '),'text-wrap');if(x.coexy.hasMore)add(tools,'p','Há mais ferramentas em outras páginas.','sub');if(Array.isArray(x.coexy.definitions)&&x.coexy.definitions.length){const spec=add(tools,'details');add(spec,'summary','Especificações das ferramentas de integração');const value=x.coexy.definitions.join('\n\n');add(spec,'pre',value,'text-wrap');btn(spec,'Copiar especificações',async()=>{try{await navigator.clipboard.writeText(value);note('Especificações copiadas.')}catch{note('Selecione e copie o texto da especificação.')}},'secondary')}}add(results,'p','Verificado em '+dt(x.checkedAt)+'. A geração de respostas, saldo da OpenAI, envio e webhook ainda exigem testes próprios.','sub')}catch(err){clear(results);add(results,'p',error(err),'error')}finally{button.disabled=false}},'primary');const a=box(p,'WhatsApp Coexy','Recebimento e envio de mensagens no formato Meta, com autenticação e fila persistente.');
 const hook=config?.webhook;
 info(a,'Envio pelo servidor',config?.sendEnabled?'Habilitado':'Desativado (COEXY_SEND_ENABLED)',config?.sendEnabled?'':'warn');
 info(a,'Endpoint de recebimento','Implementado');
 info(a,'Segredo de assinatura',hook?.secretConfigured?'Cadastrado':'Pendente',hook?.secretConfigured?'':'warn');
 info(a,'Cabeçalho de assinatura',hook?.headerConfigured?'Configurado':'Pendente',hook?.headerConfigured?'':'warn');
 info(a,'Formato da assinatura',hook?.formatConfigured?'Configurado':'Pendente',hook?.formatConfigured?'':'warn');
 info(a,'Configuração do servidor',hook?.ready?'Completa; teste real pendente':'Pendente',hook?.ready?'neutral':'warn');
 const link=field(a,'URL do webhook','text','https://pelissaria.netlify.app/.netlify/functions/webhook');link.readOnly=true;
 btn(a,'Copiar URL',async()=>{try{await navigator.clipboard.writeText(link.value);note('URL copiada.')}catch{link.select();note('Copie a URL selecionada.')}},'secondary');
 add(a,'p','No Netlify (Functions / Production): COEXY_WEBHOOK_SECRET = segredo HMAC da Coexy; COEXY_WEBHOOK_SIGNATURE_HEADER = x-coexy-signature; COEXY_WEBHOOK_SIGNATURE_FORMAT = hex-or-prefix. Confirme o cálculo HMAC-SHA256 do corpo bruto com uma entrega real controlada. Nunca cole chaves no painel.','notice');
 const channels=box(p,'Números autorizados','Vincule o identificador numérico phone_number_id da Meta ao canal. O identificador não é o número de telefone nem o ID interno da Coexy.');
 const rows=await list('luiza_coexy_channels',{select:'id,label,phone_number_id,enabled,last_received_at,waba_id,display_phone,verified_name,name_decision,history_progress,history_updated_at',...scope(),order:'created_at.asc'});const editArea=add(p,'div');
 if(platformOwner)btn(channels,'Adicionar número',()=>edit(null),'primary');else add(channels,'p','A vinculação de números é feita pela administração da EXE AI para preservar a separação entre empresas.','notice');
 table(channels,['Canal','Phone number ID','Recebimento','Última mensagem',''],rows,(r,x)=>{cell(r,x.label);cell(r,x.phone_number_id);badge(cell(r,''),x.enabled?'Habilitado':'Desativado',x.enabled?'':'neutral');cell(r,dt(x.last_received_at));if(platformOwner)btn(cell(r,''),'Editar',()=>edit(x));else cell(r,'—')});
 function edit(x){clear(editArea);const d=box(editArea,x?'Editar número':'Novo número');const form=add(d,'form',null,'formgrid');const label=field(form,'Nome do canal','text',x?.label,true),id=field(form,'Phone number ID (Meta)','text',x?.phone_number_id,true);label.required=id.required=true;label.maxLength=120;id.pattern='[0-9]{5,40}';const waba=field(form,'WABA ID (Meta)','text',x?.waba_id,true);waba.pattern='[0-9]{5,40}';const phone=field(form,'Número conectado (somente dígitos)','text',x?.display_phone,true);phone.pattern='[0-9]{7,20}';const active=check(form,'Habilitar recebimento (somente após configurar assinatura)',x?.enabled??false);const actions=add(form,'div',null,'actions wide');const save=add(actions,'button','Salvar canal','primary');save.type='submit';btn(actions,'Cancelar',()=>clear(editArea));form.onsubmit=async e=>{e.preventDefault();if(active.checked&&!hook?.ready){note('Configure as variáveis de assinatura primeiro.');return}save.disabled=true;try{const data={label:label.value.trim(),phone_number_id:id.value.trim(),waba_id:waba.value.trim()||null,display_phone:phone.value.trim()||null,enabled:active.checked};if(!x)data.tenant_id=me.tenant_id;await write('luiza_coexy_channels',x?'PATCH':'POST',x?{id:'eq.'+x.id,...scope()}:null,data);await render()}catch(e){note(error(e))}finally{save.disabled=false}};editArea.scrollIntoView({behavior:'smooth'})}
 const meta=box(p,'Eventos da Meta','Nome comercial, alertas da conta e progresso da sincronização de histórico.');
 for(const row of rows){const r=add(meta,'div',null,'integration-meta');add(r,'strong',row.label);add(r,'p','WABA: '+(row.waba_id||'Não configurado')+' · Número: '+(row.display_phone||'Não configurado'),'sub');info(r,'Nome aprovado',row.verified_name||'Aguardando evento','neutral');info(r,'Decisão sobre nome',row.name_decision||'Sem atualização','neutral');info(r,'Histórico',row.history_progress==null?'Aguardando compartilhamento':row.history_progress+'%',row.history_progress===100?'':'warn')}
 const recent=await list('luiza_coexy_events',{select:'id,event_type,summary,occurred_at',...scope(),order:'occurred_at.desc',limit:'50'});
 const eventNames={phone_number_name_update:'Nome comercial',account_update:'Conta',account_alerts:'Alerta',history:'Histórico'};
 table(meta,['Evento','Descrição','Data'],recent,(r,x)=>{cell(r,eventNames[x.event_type]||x.event_type);cell(r,x.summary);cell(r,dt(x.occurred_at))});
 if(!recent.length)add(meta,'p','Nenhum evento administrativo recebido ainda.','sub');
 const pending=box(p,'Envio e sincronização','O envio de texto é processado em fila com confirmação da API e janela de 24 horas. Habilite COEXY_SEND_ENABLED somente depois de confirmar recebimento e autenticação. A automação possui controles próprios no menu Assistente virtual. Status de entrega e histórico compartilhado são processados por eventos. Mensagens novas enviadas diretamente pelo celular e anexos completos ainda não estão sincronizados. Chamadas permanecem desativadas.');
}
async function legacy(p){const b=box(p,'Conversas do módulo anterior','Registros existentes do NEXUS/WhatsApp. Nenhum dado foi apagado. A conexão com o novo chat será implementada após validar a Coexy.');const rows=await list('WhatsAppConversation',{select:'id,customerName,phone,status,lastMessageAt',tenantId:'eq.'+me.tenant_id,order:'lastMessageAt.desc.nullslast',limit:'100'});const detail=add(p,'div');table(b,['Cliente','Telefone','Status','Data',''],rows,(r,x)=>{cell(r,x.customerName||'—');cell(r,x.phone);cell(r,x.status);cell(r,dt(x.lastMessageAt));btn(cell(r,''),'Ver mensagens',async()=>{clear(detail);const c=box(detail,x.customerName||x.phone);try{const msgs=await list('WhatsAppMessage',{select:'id,direction,body,createdAt',conversationId:'eq.'+x.id,order:'createdAt.desc',limit:'200'});if(!msgs.length)empty(c,'Nenhuma mensagem.');for(const m of msgs.reverse()){const z=add(c,'article',null,'bubble');add(z,'strong',m.direction==='INBOUND'?'CLIENTE':'ATENDIMENTO');add(z,'div',m.body,'body');add(z,'time',dt(m.createdAt))}}catch(e){add(c,'p',error(e),'error')}})})}
function profile(p){const b=box(p,'Dados da conta','Permissões individuais, determinadas pelo banco de dados.');info(b,'Nome',me.display_name,'neutral');info(b,'Acesso',labels[me.role],'neutral');if(me.sector)info(b,'Setor',labelSector(me.sector));const a=add(b,'p','ID da conta: '+me.user_id,'text-wrap');btn(b,'Sair da conta',logout,'ghost');const security=box(p,'Segurança da conta','Altere sua senha pessoal. Use uma senha exclusiva.');const f=add(security,'form',null,'formgrid');const pass=field(f,'Nova senha','password','',true),again=field(f,'Confirmar nova senha','password','',true);for(const input of [pass,again]){input.required=true;input.minLength=12;input.maxLength=72;input.autocomplete='new-password'}const save=add(f,'button','Alterar senha','primary wide');save.type='submit';f.onsubmit=async e=>{e.preventDefault();if(pass.value!==again.value||new TextEncoder().encode(pass.value).length>72){note('Confira as senhas informadas.');return}save.disabled=true;try{await request('/auth/v1/user',{method:'PUT',body:JSON.stringify({password:pass.value})});pass.value=again.value='';note('Senha alterada.')}catch(e){note(error(e))}finally{save.disabled=false}}}
