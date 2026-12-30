'use strict';
const API_BASE="https://zbqyqdabnsgptgnffoum.supabase.co", KEY="sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY";
const $=id=>document.getElementById(id);
const paths={
 helpdesk:['M3 14v-2a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-5M3 11h4v7H5a2 2 0 0 1-2-2zM21 11h-4v7h3'],
 pix:['M3 10h18L12 3zM5 13v5m5-5v5m4-5v5m5-5v5M3 21h18'],
 subscription:['M3 5h18v14H3zM3 10h18M6 15h5'],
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

let assistantName='EXE AI',assistantTitle='Atendimento';
const sectorNames={ATENDIMENTO:'Atendimento inicial',FINANCEIRO:'Financeiro',TECNICO:'Técnico',SUPORTE:'Suporte',ADMINISTRACAO:'Administração'};
const stateNames={NEW:'Novo',OPEN:'Em atendimento',WAITING:'Aguardando',TRANSFERRED:'Transferido',RESOLVED:'Concluído',CLOSED:'Encerrado'};
const labels={admin:'Administrador',team:'Equipe',client:'Cliente'};
const pages={helpdesk:['?','Ajuda e suporte','Fale com a equipe da EXE AI e acompanhe suas solicitações.'],pix:['◇','Pix e dados bancários','Consulte a conta de recebimento e acompanhe a aprovação da chave.'],subscription:['◇','Meu plano','Consumo, limites e upgrade da empresa.'],proposals:['▣','Propostas comerciais','Revise os rascunhos gerados pelo assistente e defina valores antes de enviar.'],dashboard:['◫','Visão geral','Acompanhe os indicadores e a operação da sua empresa.'],chat:['◎','Caixa de entrada','Gerencie conversas, automação e encaminhamentos em um só lugar.'],history:['◷','Histórico','Consulte atendimentos e as transferências registradas.'],products:['▣','Produtos','Cadastre os produtos e o conhecimento comercial.'],services:['◇','Serviços','Descreva os serviços, valores, prazos e setores.'],stock:['▤','Estoque','Controle a disponibilidade real e consulte as movimentações.'],knowledge:['✧','Base de conhecimento','Ensine o assistente sobre sua empresa com informações verificadas.'],sectors:['▦','Setores','Organize filas e responsabilidades da sua equipe.'],team:['♙','Equipe','Gerencie os atendentes, os setores e as permissões da equipe.'],crm:['♧','Cadastro de clientes','Gerencie contatos comerciais, dados cadastrais e propostas.'],luiza:['✦','Assistente virtual','Identidade, comportamento e automação por canal.'],legacy:['↗','Histórico WhatsApp','Consulte as conversas armazenadas no módulo anterior.'],profile:['○','Meu perfil','Confira os dados e as permissões da sua conta.']};
let initialSearch='',currentCompanyName='';
let token='',refreshToken='',me=null,view='dashboard',rev=0,selected=null,chatRefresh=null,sessionTimer=null,busy=false;
const isAdmin=()=>me?.role==='admin',isStaff=()=>me&&me.role!=='client';
let contract={level:0,seats:0};
const tierAccess=n=>contract.level>=n;
const canCRM=()=>tierAccess(2)&&(isAdmin()||(me?.role==='team'&&['SUPORTE','FINANCEIRO'].includes(me.sector)));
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
function panelText(value,fallback){
 const text=String(value||'').trim();
 if(!text||/supabase|open[ _-]?ai|chatgpt|\bgpt[-_ ]?\d|netlify|nexus|coexy|uuids?|[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}|postgres|postgrest/i.test(text))return fallback;
 return text;
}
function error(e){
 if(e?.name==='TimeoutError')return 'A resposta demorou mais que o esperado. Tente novamente.';
 if(/failed to fetch|networkerror|load failed/i.test(e?.message||''))return 'Verifique sua conexão e tente novamente.';
 return panelText(e?.message,'Não foi possível concluir a ação. Tente novamente. Se o problema continuar, fale com o suporte.');
}
function note(t){$('notice').textContent=t||''}
async function request(path,opts={}){if(!token)throw Error('Entre novamente.');const access=token,mutating=Boolean(opts.method&&opts.method.toUpperCase()!=='GET'&&opts.method.toUpperCase()!=='HEAD');if(mutating){referenceWrites++;clearReferenceReads()}try{const h={apikey:KEY,Authorization:'Bearer '+access,Accept:'application/json',...(opts.headers||{})};if(opts.body)h['Content-Type']='application/json';const r=await fetch(API_BASE+path,{...opts,headers:h,signal:AbortSignal.timeout(15000)});if(r.status===401){if(token===access)logout();throw Error('Sessão expirada. Entre novamente.')}if(!r.ok){let body;try{body=await r.json()}catch{};const msg=body?.code==='23505'?'Já existe um registro com estes dados.':body?.code==='23503'?'Conta ou cadastro relacionado não encontrado.':body?.code==='42501'?'Ação não permitida para sua conta ou para o responsável atual da conversa.':'Não foi possível concluir a ação. Tente novamente em instantes.';throw Error(msg)}return r}finally{if(mutating){referenceWrites--;clearReferenceReads()}}}
// Read coalescing is session-local. Only low-volatility sector labels receive a TTL.
// Stock, messages, clients, accounts and preferences are always fetched live.
const referenceReads=new Map();
let referenceSession=null,referenceEpoch=0,referenceWrites=0;
const referenceIdentity=()=>me?.active&&isStaff()&&token?JSON.stringify([token,me.user_id,me.tenant_id,me.role,me.sector]):null;
function clearReferenceReads(){referenceReads.clear();referenceEpoch++;referenceSession=null}
function currentReferenceSession(){const identity=referenceIdentity();if(identity!==referenceSession){clearReferenceReads();referenceSession=identity}return identity}
async function list(t,params){
 const path='/rest/v1/'+t+'?'+qp(params);
 const load=async()=> (await request(path)).json();
 const identity=currentReferenceSession();
 const eligible=identity&&!referenceWrites&&params?.tenant_id==='eq.'+me.tenant_id&&['luiza_sectors','luiza_knowledge','luiza_catalog'].includes(t);
 // Inventory reads are deliberately excluded, even if they use the catalog table.
 if(!eligible||(t==='luiza_catalog'&&(!params.select||params.select==='*'||String(params.select).includes('stock'))))return load();
 const query=new URLSearchParams(params);query.sort();const key=t+'?'+query;
 const now=Date.now(),existing=referenceReads.get(key);
 if(existing&&(existing.pending||existing.expires>now)){
  const rows=await existing.promise;
  if(referenceIdentity()!==identity)throw Error('Sessão alterada. Entre novamente.');
  return structuredClone(rows);
 }
 referenceReads.delete(key);
 const epoch=referenceEpoch,ttl=t==='luiza_sectors'?10000:0;
 // Do not retain a large number of requests or evict a running request unnecessarily.
 if(referenceReads.size>=24)return load();
 const entry={pending:true,expires:0,promise:null};
 entry.promise=load().then(rows=>{
  entry.pending=false;
  if(referenceEpoch!==epoch||referenceIdentity()!==identity||referenceReads.get(key)!==entry||!ttl){if(referenceReads.get(key)===entry)referenceReads.delete(key)}
  else entry.expires=Date.now()+ttl;
  return rows;
 },err=>{if(referenceReads.get(key)===entry)referenceReads.delete(key);throw err});
 referenceReads.set(key,entry);
 const rows=await entry.promise;
 if(referenceIdentity()!==identity)throw Error('Sessão alterada. Entre novamente.');
 return structuredClone(rows);
}
async function count(t,params={}){const r=await request('/rest/v1/'+t+'?'+qp({select:'id',limit:'1',...params}),{headers:{Prefer:'count=exact'}});const n=r.headers.get('content-range')?.split('/').pop();if(n===undefined||n==='*')throw Error('Contagem não disponível.');return Number(n)}
async function rpc(name,body){return (await request('/rest/v1/rpc/'+name,{method:'POST',body:JSON.stringify(body)})).json().catch(()=>null)}
async function write(t,method,filters,body){const res=await request('/rest/v1/'+t+(filters?'?'+qp(filters):''),{method,headers:{Prefer:'return=representation'},body:JSON.stringify(body)});const rows=await res.json();if(!Array.isArray(rows)||rows.length!==1)throw Error('Alteração não confirmada.');return rows[0]}
async function localApi(path,body){const r=await fetch('/.netlify/functions/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(48000)});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.message||'Serviço indisponível no momento. Tente novamente em instantes.');return data}
function logout(){supportAlerts?.stop();closeInbox?.();closeInbox=null;contract={level:0,seats:0};resetMonitor();staffPhotos?.reset();clearReferenceReads();currentCompanyName='';assistantName='EXE AI';assistantTitle='Atendimento';$('shell').classList.remove('chat-active');sidebarStatusAt=0;$('ai-side-status').hidden=true;setMenu(false);rev++;clearInterval(chatRefresh);clearTimeout(sessionTimer);chatRefresh=null;sessionTimer=null;const access=token;token='';refreshToken='';me=null;selected=null;view='dashboard';clear($('content'));$('shell').hidden=true;$('login').hidden=false;$('password').value='';$('login-error').textContent='';if(access)fetch(API_BASE+'/auth/v1/logout',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+access}}).catch(()=>{})}
$('logout').onclick=logout;
function scheduleRefresh(expires){clearTimeout(sessionTimer);sessionTimer=setTimeout(async()=>{if(!refreshToken)return;const old=refreshToken;try{const r=await fetch(API_BASE+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:old}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();const d=await r.json();if(refreshToken!==old)return;clearReferenceReads();token=d.access_token;closeInbox?.renew();refreshToken=d.refresh_token;supportAlerts?.renew();scheduleRefresh(d.expires_in)}catch{if(refreshToken===old)logout()}},Math.max(15,(Number(expires)||3600)-60)*1000)}
$('login-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;$('login-error').textContent='';try{const r=await fetch(API_BASE+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify({email:$('email').value.trim(),password:$('password').value}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Confira seu e-mail, senha e confirmação da conta.');const d=await r.json();if(!d.access_token)throw Error('Sessão inválida.');token=d.access_token;refreshToken=d.refresh_token||'';$('password').value='';
 const init=await rpc('exe_panel_start',{}).catch(()=>null);
 if(token!==d.access_token)throw Error('Sessão expirada. Entre novamente.');
 const profile=init?.profile??(await list('luiza_accounts',{select:'user_id,tenant_id,display_name,role,sector,active',user_id:'eq.'+d.user.id,limit:'1'}))[0];
 if(!profile?.active||profile.user_id!==d.user.id){logout();throw Error('Seu acesso ainda não está ativo. Peça ao administrador da empresa para verificar seu cadastro.')}
 me=profile;currentCompanyName='';contract={level:0,seats:0};
 if(init?.profile){
  if(isStaff()&&init.contract)contract=init.contract;
  currentCompanyName=init.company_name||'';
 }else{
  const [plan,prefs]=await Promise.all([
   isStaff()?rpc('exe_subscription',{action:'read'}).catch(()=>null):null,
   list('luiza_preferences',{select:'company_name',...scope(),limit:'1'}).catch(()=>[])
  ]);
  if(!me||me.user_id!==d.user.id||token!==d.access_token)return;
  if(plan)contract=plan;
  currentCompanyName=prefs[0]?.company_name||'';
 }
 scheduleRefresh(d.expires_in);$('login').hidden=true;$('shell').hidden=false;go(me.role==='client'?'chat':'dashboard',null,true);if(isStaff())startSupportAlerts(API_BASE,me.user_id)}catch(e){$('login-error').textContent=error(e)}finally{b.disabled=false}};
// Staff photos are available only inside an active corporate session.
const staffPhotos=globalThis.ExeStaffAvatars?.create({
 identity:()=>token&&me?.active&&['admin','team'].includes(me.role)&&!document.body.classList.contains('exe-demo')?me:null,
 call:(action,photo)=>rpc('exe_staff_avatar',{p_action:action,p_photo:photo})
});
// Private state lives only for the current screen. No tokens or payloads in diagnostics.
let closeInbox=null;
function watchInbox(reload){
 const tenant=me.tenant_id;
 let ws,heartbeat,retry,check,debounce,ready=false,closed=false,seq=0,missed=false,delay=1500;
 const topic='realtime:inbox',opened=Date.now();
 function queue(){
  if(closed||document.hidden)return;
  if(!debounce)debounce=setTimeout(()=>{debounce=null;if(!closed&&!document.hidden)reload()},190);
 }
 function poll(){
  clearTimeout(check);
  if(!closed)check=setTimeout(()=>{queue();poll()},ready?30000:5000);
 }
 function connect(){
  if(closed||document.hidden||ws)return;
  let socket;
  try{socket=new WebSocket(API_BASE.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(KEY)+'&vsn=1.0.0')}
  catch{retry=setTimeout(connect,30000);return}
  ws=socket;
  function send(channel,event,payload){
   const ref=String(++seq);
   if(socket.readyState===1)socket.send(JSON.stringify({topic:channel,event,payload,ref}));
   return ref;
  }
  let join,ping;
  const deadline=setTimeout(()=>socket.close(),12000);
  socket.onopen=()=>{
   if(closed)return socket.close();
   const changes={event:'*',schema:'public',table:'exe_inbox_changes'};
   if(/^[a-zA-Z0-9_-]+$/.test(tenant))changes.filter='tenant_id=eq.'+tenant;
   join=send(topic,'phx_join',{access_token:token,config:{postgres_changes:[changes],broadcast:{ack:false,self:false},presence:{enabled:false,key:''}}});
   heartbeat=setInterval(()=>{
    if(ping)return socket.close();
    ping=send('phoenix','heartbeat',{});
   },20000);
  };
  socket.onmessage=e=>{
   if(closed||ws!==socket)return;
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.event==='phx_reply'&&m.ref===ping)ping=null;
   if(m.topic!==topic)return;
   if(m.event==='phx_error'||m.event==='phx_close'||(m.event==='phx_reply'&&m.ref===join&&m.payload.status!=='ok'))return socket.close();
   if(m.event==='system'&&m.payload?.extension==='postgres_changes'){
    if(m.payload.status!=='ok')return socket.close();
    clearTimeout(deadline);ready=true;delay=1500;poll();
    if(missed||Date.now()-opened>1500)queue();
   }
   if(m.event==='postgres_changes'&&m.payload?.data?.record?.tenant_id===tenant)queue();
  };
  socket.onclose=()=>{
   clearTimeout(deadline);clearInterval(heartbeat);ws=null;ready=false;missed=true;
   if(closed)return;
   poll();retry=setTimeout(connect,delay);delay=Math.min(30000,delay*2);
  };
 }
 function resume(){if(!document.hidden){queue();connect()}}
 document.addEventListener('visibilitychange',resume);
 window.addEventListener('online',resume);
 connect();poll();
 const stop=()=>{closed=true;document.removeEventListener('visibilitychange',resume);window.removeEventListener('online',resume);clearTimeout(debounce);clearTimeout(retry);clearTimeout(check);clearInterval(heartbeat);ws?.close()};
 stop.renew=()=>ws?.close();
 return stop;
}
async function dashboardCounts(){
 const totals=await rpc('exe_dashboard_counts',{});
 if(!Array.isArray(totals)||totals.length!==7||!totals.every(Number.isSafeInteger))throw Error('Indicadores indisponíveis');
 return totals;
}
let sidebarStatusAt=0,sidebarStatusBusy=false;
let currentHealth=null,notifiedKey='',monitorTimer=null;
function resetMonitor(){
 clearInterval(monitorTimer);monitorTimer=null;currentHealth=null;notifiedKey='';
}
function notificationKey(){return 'exe:ops:'+me.tenant_id+':'+me.user_id}
function canNotify(){try{return 'Notification' in window&&Notification.permission==='granted'&&localStorage.getItem(notificationKey())==='yes'}catch{return false}}
function monitorText(h){
 const problem={disabled:'Atendimento automático desativado.',worker:'O atendimento automático está indisponível.',openai:'O assistente não conseguiu gerar uma resposta.',coexy:'Falha na conexão com o WhatsApp.',coexy_402:'O envio pelo WhatsApp está indisponível. Informe o código 402 ao suporte.',offline:'Não foi possível atualizar os indicadores.'}[h.problem];
 const count=Number(h.attention_count)||0;
 return [problem,count?(count===1?'1 conversa precisa de atenção.':count+' conversas precisam de atenção.'):''].filter(Boolean).join(' ');
}
function updateMonitor(h){
 if(!isAdmin()||!h)return;
 currentHealth=h;
 const message=monitorText(h);
 const key=message?[me.user_id,h.problem,h.attention?.[0]?.thread_id,h.attention_count].join('|'):'';
 if(key&&key!==notifiedKey&&canNotify()){
  try{const notification=new Notification('EXE AI · WhatsApp',{body:message,tag:'exe-ai-operations'});const uid=me.user_id;
   notification.onclick=()=>{if(me?.user_id===uid&&isAdmin()){window.focus();go('dashboard')}notification.close()}}catch{}
 }
 notifiedKey=key;
 const host=$('exe-monitor');if(!host)return;
 clear(host);
 const top=add(host,'div',null,'ops-heading');add(top,'h3','WhatsApp · últimas 24 horas');
 if('Notification' in window){
  const toggle=btn(top,canNotify()?'Desativar alertas do navegador':'Ativar alertas do navegador',async()=>{
   const uid=me.user_id;
   try{
    if(canNotify())localStorage.removeItem(notificationKey());
    else{
     const permission=await Notification.requestPermission();
     if(me?.user_id!==uid)return;
     if(permission!=='granted'){note('Para receber avisos, permita as notificações deste site no navegador.');return}
     localStorage.setItem(notificationKey(),'yes');notifiedKey='';
    }
    updateMonitor(currentHealth);
   }catch{note('As notificações não estão disponíveis neste navegador.')}
  },'ghost');toggle.title='Receba avisos enquanto o painel estiver aberto.';
 }
 if(message){const warn=add(host,'p',message,'ops-warning');warn.setAttribute('role','alert')}
 if(h.problem==='offline')return;
 const metrics=add(host,'div',null,'ops-values');
 const sec=v=>v==null?'—':Number(v).toLocaleString('pt-BR',{maximumFractionDigits:1})+' s';
 const total=Number(h.sent)+Number(h.failed);
 const rate=total?((100*h.failed/total).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%'):'—';
 for(const [name,value] of [['Respostas aceitas',h.sent],['Tempo médio',sec(h.avg_seconds)],['90% em até',sec(h.p90_seconds)],['Falhas e retenções',h.failed+' · '+rate]]){
  const m=add(metrics,'div');add(m,'small',name);add(m,'strong',String(value));
 }
 add(host,'small','Tempo até a aceitação do envio. A equipe deve revisar respostas retidas por mais de 15 minutos.','sub');
 if(h.attention?.length){
  const section=add(host,'div',null,'ops-pending');
  for(const item of h.attention){
   const row=add(section,'div',null,'ops-heading');
   const label={review:'Revisão necessária',late:'Espera acima de 1 min',missing:'Sem resposta na fila',failed:'Falha de envio'}[item.issue]||'Verificar';
   add(row,'span',label+' · '+dt(item.created_at));
   btn(row,'Abrir conversa',()=>go('chat',item.thread_id),'secondary');
  }
 }
}
function mountMonitor(parent){
 if(!isAdmin()||document.body.classList.contains('exe-demo'))return;
 const host=add(parent,'section',null,'card ops-monitor');host.id='exe-monitor';
 if(currentHealth)updateMonitor(currentHealth);else add(host,'small','Consultando os atendimentos…');
 void refreshAiSidebar(true);
}
const workerLabels={not_configured:'Serviço indisponível',unavailable:'Integração indisponível',disabled:'Automação desativada',accepted:'Envio confirmado',empty:'Fila sem pendências',cancelled:'Atendimento interrompido',unconfirmed:'Envio não confirmado',error:'Falha na automação',idle:'Aguardando processamento'};
async function refreshAiSidebar(force=false){
 const pane=$('ai-side-status');
 if(!isStaff()){pane.hidden=true;return}
 if(sidebarStatusBusy||(!force&&Date.now()-sidebarStatusAt<30000))return;
 const user=me.user_id;sidebarStatusBusy=true;sidebarStatusAt=Date.now();
 try{
  const s=await rpc('luiza_worker_status',{p_thread:null});if(!me||me.user_id!==user)return;
  if(isAdmin()&&s.health)updateMonitor(s.health);
  assistantName=s.assistant_name||'EXE AI';assistantTitle=s.assistant_title||'Atendimento';
  clear(pane);pane.hidden=false;
  const head=add(pane,'div',null,'ai-side-head');const img=add(head,'img');img.src='/brand-v4.webp';img.alt='';
  const body=add(head,'div');add(body,'strong',assistantName+' · '+assistantTitle);add(body,'small',s.ai_enabled&&s.auto_whatsapp_enabled?'WhatsApp automático ativo':'Automação WhatsApp desativada');
  const status=add(pane,'div',workerLabels[s.worker_state]||'Status da automação indisponível','ai-worker-label');status.classList.toggle('problem',['not_configured','unavailable','error','unconfirmed','disabled'].includes(s.worker_state)||!s.worker_enabled);
  if(s.worker_state==='unavailable')add(pane,'small','WhatsApp temporariamente indisponível. A fila será retomada automaticamente.');
  if(Number(s.queued)>0)add(pane,'small',Number(s.queued)===1?'1 resposta na fila.':String(s.queued)+' respostas na fila.');
  if(isAdmin()&&s.health&&monitorText(s.health))btn(pane,'Revisar alertas ('+(s.health.attention_count||1)+')',()=>go('dashboard'),'ghost');
  if(isAdmin()){const edit=btn(pane,'Configurar assistente',()=>go('luiza'),'ghost');edit.setAttribute('aria-label','Configurar automação')}
 }catch{if(me?.user_id===user){if(isAdmin())updateMonitor({problem:'offline'});clear(pane);pane.hidden=false;add(pane,'small','Estado da IA indisponível.')}}finally{sidebarStatusBusy=false}
}

function navigationGroups(){
 const groups=isAdmin()?[['CENTRAL DE OPERAÇÕES',['dashboard','chat','history']],['GESTÃO COMERCIAL',['crm','proposals','products','services','stock']],['AUTOMAÇÃO',['luiza','knowledge']],['MINHA EMPRESA',['sectors','team','profile']]]:me.role==='team'?[['CENTRAL DE OPERAÇÕES',['dashboard','chat','history']],['CONHECIMENTO',[...(canCRM()?['crm','proposals']:[]),'products','services','knowledge','profile']]]:[['MEU ATENDIMENTO',['chat','history','profile']]];
 if(isStaff())groups[0][1].push('helpdesk');
 if(isAdmin())groups.at(-1)[1].unshift('subscription','pix');
 const premium=['crm','proposals','products','services','stock','sectors'];
 return groups.map(([title,items])=>[title,items.filter(k=>!premium.includes(k)||tierAccess(2))]).filter(([,items])=>items.length)
}
function buildNav(){
 clearInterval(monitorTimer);
 if(isAdmin()&&!document.body.classList.contains('exe-demo'))monitorTimer=setInterval(()=>{if(isAdmin()&&!document.hidden)void refreshAiSidebar(true)},30000);
 $('top-account-name').textContent=me.display_name;
 const p=$('profile');clear(p);if(staffPhotos&&['admin','team'].includes(me.role))staffPhotos.avatar(p,me.user_id,me.display_name);else add(p,'div',me.display_name[0]?.toUpperCase()||'E','avatar');const a=add(p,'div');add(a,'strong',me.display_name);add(a,'small',me.role==='team'?labelSector(me.sector):labels[me.role]);
 const label=$('sidebar').querySelector('.workspace-label span');if(label)label.textContent=currentCompanyName||'CENTRAL DE OPERAÇÕES';
 const n=$('nav');clear(n);const groups=navigationGroups();sidebarStatusAt=0;refreshAiSidebar();
 for(const [name,items]of groups){add(n,'div',name,'nav-group');for(const key of items){const b=btn(n,'',()=>go(key),'nav-button');b.dataset.page=key;b.title=pages[key][1];b.setAttribute('aria-label',pages[key][1]);b.append(icon(key));add(b,'span',me.role==='client'&&key==='chat'?'Meu chat':pages[key][1])}}
}
function setMenu(open){const sidebar=$('sidebar'),trigger=$('menu-open');sidebar.classList.toggle('open',open);$('menu-overlay').hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open&&matchMedia('(max-width:800px)').matches)$('menu-close').focus();else if(!open&&sidebar.contains(document.activeElement)&&matchMedia('(max-width:800px)').matches)trigger.focus()}
function go(v,thread=null,forceNav=false){if(!me||!navigationGroups().some(([,items])=>items.includes(v)))return;view=v;selected=thread;if(forceNav)buildNav();setMenu(false);render()}
$('refresh').onclick=()=>{clearReferenceReads();render()};
$('global-search').onsubmit=e=>{e.preventDefault();if(!me)return;initialSearch=$('global-query').value.trim();go('chat')};
document.addEventListener('keydown',e=>{if(me&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&$('global-query').getClientRects().length){e.preventDefault();$('global-query').focus()}});
function setCompact(value){$('shell').classList.toggle('compact-nav',value);$('nav-compact').setAttribute('aria-pressed',String(value));$('nav-compact').setAttribute('aria-label',value?'Expandir menu':'Recolher menu');$('nav-compact').title=value?'Expandir menu':'Recolher menu';try{localStorage.setItem('exe-nav-compact',value?'1':'0')}catch{}}
try{setCompact(localStorage.getItem('exe-nav-compact')==='1')}catch{}
$('nav-compact').onclick=()=>setCompact(!$('shell').classList.contains('compact-nav'));
$('menu-open').onclick=()=>setMenu(true);$('menu-close').onclick=()=>setMenu(false);$('menu-overlay').onclick=()=>setMenu(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
for(const [id,name,label]of [['menu-open','menu',null],['nav-compact','menu',null],['menu-close','close',null],['refresh','refresh','Atualizar'],['logout','logout','Sair da conta']]){const b=$(id);b.replaceChildren(icon(name));if(label)add(b,'span',label);}
$('password-toggle').onclick=()=>{const p=$('password'),b=$('password-toggle'),show=p.type==='password';p.type=show?'text':'password';b.textContent=show?'Ocultar':'Mostrar';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha')};
function recordView(page,start){
 if(!globalThis.performance)return;
 const name='EXE AI / '+page;
 $('refresh').title='Atualizar · última carga em '+Math.round(performance.now()-start)+' ms';
 try{performance.clearMeasures(name);performance.measure(name,{start})}catch{}
}
async function render(){if(!me)return;
 const started=globalThis.performance?.now()??0;
 if(typeof closeInbox==='function'){closeInbox();closeInbox=null}
 void staffPhotos?.refresh();clearInterval(chatRefresh);chatRefresh=null;const ticket=++rev;const cur=view;$('shell').classList.toggle('chat-active',cur==='chat'||cur==='history');note('');$('title').textContent=me.role==='client'&&cur==='chat'?'Meu atendimento':pages[cur][1];$('subtitle').textContent=pages[cur][2];document.querySelectorAll('.nav-button').forEach(b=>{const active=b.dataset.page===cur;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});$('breadcrumb').textContent=me.role==='client'?'PORTAL DO CLIENTE':'CENTRAL DE OPERAÇÕES · '+(currentCompanyName||'MINHA EMPRESA');$('global-search').hidden=false;const root=el('div');root.setAttribute('role','status');add(root,'progress').setAttribute('aria-label','Carregando');empty(root,'Carregando '+pages[cur][1]+'…');$('content').replaceChildren(root);const fresh=el('div');try{if(cur==='dashboard'){$('content').replaceChildren(fresh);await dashboard(fresh,ticket)}else if(cur==='chat'||cur==='history'){$('content').replaceChildren(fresh);await chat(fresh,cur==='history',ticket)}else if(cur==='products'||cur==='services')await catalog(fresh,cur==='products'?'product':'service');else if(cur==='proposals')await proposalsPage(fresh);else if(cur==='crm')await customersPage(fresh);else if(cur==='stock')await stock(fresh);else if(cur==='knowledge')await knowledge(fresh);else if(cur==='sectors')await sectors(fresh);else if(cur==='team')await accounts(fresh);else if(cur==='helpdesk'&&isStaff())await companyHelp(fresh,false,ticket);else if(cur==='pix'&&isAdmin())await pixPanel(fresh,me.tenant_id,false);else if(cur==='subscription'&&isAdmin())await subscriptionPage(fresh,ticket);else if(cur==='luiza')await prefs(fresh);else if(cur==='legacy')await legacy(fresh);else profile(fresh);if(rev===ticket){if(!fresh.isConnected)$('content').replaceChildren(fresh);staffPhotos?.repaint();recordView(cur,started)}}catch(e){if(rev===ticket){note(error(e));clear($('content'));empty($('content'),'Não foi possível carregar esta página.')}}}
async function dashboard(p,revision=rev){
 const current=()=>rev===revision&&Boolean(me);
 const hero=add(p,'section',null,'card hero');const a=add(hero,'div');add(a,'span','VISÃO OPERACIONAL','eyebrow');add(a,'h2','Bem-vindo, '+me.display_name.split(' ')[0]+'.');add(a,'p','Gerencie sua operação, acompanhe as filas e mantenha o contexto de cada cliente em uma central unificada.');btn(a,'Abrir caixa de entrada',()=>go('chat'),'primary');add(hero,'div',null,'hero-art').append(icon('luiza'));
 const metrics=[
  ['Conversas registradas','chat',scope()],
  ['Atendimento automatizado','luiza',{...scope(),sector:'eq.ATENDIMENTO',ai_paused:'eq.false',assigned_to:'is.null',status:'not.in.(RESOLVED,CLOSED)'}],
  ['Aguardando setor','queue',{...scope(),...(isAdmin()?{}:{sector:'eq.'+me.sector}),status:'eq.TRANSFERRED',assigned_to:'is.null'}],
  ['Sob minha responsabilidade','profile',{...scope(),assigned_to:'eq.'+me.user_id,status:'not.in.(RESOLVED,CLOSED)'}],
  ['Encerradas','done',{...scope(),status:'in.(RESOLVED,CLOSED)'}]
 ];
 const g=add(p,'div',null,'grid');
 const totals=typeof dashboardCounts==='function'?dashboardCounts():null;
 const jobs=metrics.map(([title,name,filters],index)=>{
  const c=add(g,'div',null,'card metric-card');const i=add(c,'div',null,'metric-icon');i.append(icon(name));add(c,'small',title);
  const value=add(c,'div','…','metric');value.setAttribute('aria-busy','true');
  const read=()=>count('luiza_threads',filters);
  return (totals?totals.then(values=>values[index],read):read()).then(n=>{
   if(!current())return;
   value.textContent=String(n);value.setAttribute('aria-busy','false');
  },()=>{
   if(!current())return;
   value.textContent='—';value.title='Indicador indisponível. Use Atualizar para tentar novamente.';value.setAttribute('aria-label',title+': indisponível');value.setAttribute('aria-busy','false');
  });
 });
 if(typeof mountMonitor==='function')mountMonitor(p);
 const recent=box(p,'Atendimentos recentes','Acompanhe as conversas mais recentes da sua empresa.');
 const b=add(recent,'div');b.setAttribute('aria-busy','true');empty(b,'Carregando atendimentos…');
 jobs.push(list('luiza_threads',{select:'id,customer_name,subject,sector,status,assigned_name,channel,updated_at',...scope(),order:'updated_at.desc',limit:'12'}).then(rows=>{
  if(!current())return;
  clear(b);b.setAttribute('aria-busy','false');
 table(b,['Cliente / assunto','Canal','Setor','Responsável','Situação',''],rows,(r,x)=>{const c=cell(r,x.customer_name);add(c,'div',x.subject,'sub');cell(r,x.channel==='whatsapp'?'WhatsApp':'Web');cell(r,labelSector(x.sector));cell(r,x.assigned_name||(x.sector==='ATENDIMENTO'?assistantName:'Não atribuído'));badge(cell(r,''),stateNames[x.status]||x.status,'neutral');btn(cell(r,''),'Abrir',()=>go(['RESOLVED','CLOSED'].includes(x.status)?'history':'chat',x.id))});
 },()=>{
  if(!current())return;
  clear(b);b.setAttribute('aria-busy','false');empty(b,'Atendimentos indisponíveis. Use Atualizar para tentar novamente.');
 }));
 if(isAdmin()){const c=box(p,'Configuração da operação','Gerencie os dados comerciais e o comportamento do assistente. As conexões técnicas são administradas pela EXE AI.');const a=add(c,'div',null,'actions');btn(a,'Configurar assistente',()=>go('luiza'),'secondary');btn(a,'Base de conhecimento',()=>go('knowledge'),'ghost')}
 await Promise.all(jobs);
}

// Image data is fetched under the active user session and is never embedded as a public URL.
function openWhatsAppPhoto(blob,control,stillCurrent){
 if(!stillCurrent()||!control.isConnected)return;
 const dialog=add(document.body,'dialog',null,'wa-viewer');
 dialog.setAttribute('aria-label','Foto do WhatsApp');
 const bar=add(dialog,'div',null,'wa-viewer-tools');
 const viewport=add(dialog,'div',null,'wa-viewer-stage');
 const img=add(viewport,'img');img.alt='Foto enviada pelo cliente';img.draggable=false;
 const url=URL_API.createObjectURL(blob),touches=new Map();
 let scale=1,angle=0,x=0,y=0;
 const clamp=(n,max)=>Math.min(max,Math.max(-max,n));
 function paint(){
  if(!img.naturalWidth)return;
  const w=viewport.clientWidth,h=viewport.clientHeight,swapped=angle%180!==0;
  const iw=swapped?img.naturalHeight:img.naturalWidth,ih=swapped?img.naturalWidth:img.naturalHeight;
  const size=Math.min(w/iw,h/ih)*scale;
  x=clamp(x,Math.max(0,(iw*size-w)/2));y=clamp(y,Math.max(0,(ih*size-h)/2));
  img.style.width=img.naturalWidth*size+'px';
  img.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) rotate('+angle+'deg)';
  label.textContent=Math.round(scale*100)+'%';minus.disabled=scale<=1;plus.disabled=scale>=8;
 }
 function zoom(next,px=0,py=0){
  const val=Math.max(1,Math.min(8,next));
  x=px+(x-px)*val/scale;y=py+(y-py)*val/scale;scale=val;paint();
 }
 function fit(){scale=1;x=y=0;paint()}
 const minus=btn(bar,'−',()=>zoom(scale/1.5));minus.setAttribute('aria-label','Diminuir zoom');
 const label=add(bar,'output','100%');
 const plus=btn(bar,'+',()=>zoom(scale*1.5));plus.setAttribute('aria-label','Aumentar zoom');
 btn(bar,'Ajustar',fit);
 btn(bar,'Girar',()=>{angle=(angle+90)%360;fit()});
 const close=btn(bar,'Fechar',()=>dialog.close());close.autofocus=true;
 dialog.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')zoom(scale*1.5);
  else if(e.key==='-')zoom(scale/1.5);
  else if(e.key==='0')fit();
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   x+=e.key==='ArrowLeft'?60:e.key==='ArrowRight'?-60:0;y+=e.key==='ArrowUp'?60:e.key==='ArrowDown'?-60:0;paint();
  }else return;
  e.preventDefault();
 };
 function point(e){
  const r=viewport.getBoundingClientRect();
  return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2];
 }
 viewport.addEventListener('wheel',e=>{e.preventDefault();zoom(scale*(e.deltaY>0?0.8:1.25),...point(e))},{passive:false});
 viewport.ondblclick=e=>zoom(scale>1?1:2.5,...point(e));
 viewport.onpointerdown=e=>{
  if(e.button!==0||touches.size>=2)return;
  viewport.setPointerCapture(e.pointerId);touches.set(e.pointerId,point(e));
 };
 function gesture(){
  const [a,b=a]=touches.values();
  return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])];
 }
 viewport.onpointermove=e=>{
  if(!touches.has(e.pointerId))return;
  const [a,b,d]=gesture();touches.set(e.pointerId,point(e));const [u,v,r]=gesture();
  x+=u-a;y+=v-b;zoom(d>1?scale*r/d:scale,u,v);
 };
 viewport.onlostpointercapture=viewport.onpointercancel=viewport.onpointerup=e=>touches.delete(e.pointerId);
 const resize=new ResizeObserver(paint),watch=new MutationObserver(()=>{if(!stillCurrent()||!dialog.isConnected)dialog.close()});
 dialog.onclose=()=>{
  resize.disconnect();watch.disconnect();URL_API.revokeObjectURL(url);
  control.setAttribute('aria-expanded','false');dialog.remove();
 };
 img.onload=paint;img.onerror=()=>dialog.close();img.src=url;
 control.setAttribute('aria-expanded','true');dialog.showModal();resize.observe(viewport);
 watch.observe(document.body,{childList:true,subtree:true});
}
function renderWhatsAppPhoto(parent,m,stillCurrent){
 const frame=add(parent,'div',null,'wa-photo');const control=btn(frame,'Carregar foto',load,'ghost wa-photo-control');const hint=add(frame,'small','Imagem recebida pelo WhatsApp','wa-photo-hint');let busy=false,loaded=false,observer;
 async function load(){
  if(busy||loaded||!stillCurrent()||!frame.isConnected)return;busy=true;observer?.disconnect();control.disabled=true;control.textContent='Carregando foto…';
  let objectUrl;
  try{
   const res=await fetch(API_BASE+'/functions/v1/exe-media?message_id='+encodeURIComponent(m.id),{headers:{apikey:KEY,Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(28000)});
   if(!res.ok){const err=await res.json().catch(()=>({}));throw Error(res.status===410?'A foto expirou no WhatsApp. Solicite o reenvio.':res.status===413?'Foto acima do limite de 5 MB.':err.error==='not_configured'?'O acesso às fotos ainda não está disponível. Entre em contato com o suporte.':'Não foi possível carregar a foto.')}
   const blob=await res.blob();if(!['image/jpeg','image/png','image/webp'].includes(blob.type)||blob.size>5*1024*1024)throw Error('Formato de imagem não suportado.');
   if(!stillCurrent()||!frame.isConnected)return;
   objectUrl=URL_API.createObjectURL(blob);
   const image=el('img');image.alt='Foto enviada pelo cliente';image.decoding='async';
   await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('Não foi possível abrir a imagem.'));image.src=objectUrl});
   if(!stillCurrent()||!frame.isConnected)return;
   loaded=true;control.replaceChildren(image);control.classList.add('loaded');control.setAttribute('aria-label','Ampliar foto');control.setAttribute('aria-expanded','false');hint.textContent='Clique na foto para ampliar';
   control.setAttribute('aria-haspopup','dialog');
   control.onclick=()=>openWhatsAppPhoto(blob,control,stillCurrent);
  }catch(e){if(stillCurrent()&&frame.isConnected){control.textContent='Tentar carregar foto novamente';hint.textContent=e?.message||'Foto indisponível.'}}
  finally{if(objectUrl)URL_API.revokeObjectURL(objectUrl);busy=false;control.disabled=false}
 }
 if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){observer.disconnect();void load()}else if(!frame.isConnected)observer.disconnect()},{rootMargin:'120px'});observer.observe(frame)}
}
const URL_API=window.URL;

async function chat(p,history,revision){
 let threads=[],current=null,signature='',listSignature='',threadPages=1,fetching=false,refreshing=false,routeBusy=false,epoch=0,filterMode=history?'closed':'all',activeSearch='',activeSector='all';
 p.classList.add('chat-workspace');
 const limit=75,messageLimit=40,staff=isStaff();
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
 async function refreshMetrics(){if(!metrics||!metricsVisible||metricBusy||Date.now()-metricAt<30000)return;metricBusy=true;metricAt=Date.now();try{
 if(typeof dashboardCounts==='function'){
  try{const totals=await dashboardCounts();if(rev===revision)[0,6,1,5,4].forEach((k,i)=>counters[i].textContent=totals[k].toLocaleString('pt-BR'));return}catch{}
 }
 const values=await Promise.allSettled([count('luiza_threads',scope()),count('luiza_threads',{...scope(),status:'not.in.(RESOLVED,CLOSED)'}),count('luiza_threads',{...scope(),sector:'eq.ATENDIMENTO',ai_paused:'eq.false',assigned_to:'is.null',status:'not.in.(RESOLVED,CLOSED)'}),count('luiza_threads',{...scope(),status:'eq.TRANSFERRED',assigned_to:'is.null'}),count('luiza_threads',{...scope(),status:'in.(RESOLVED,CLOSED)'})]);if(rev===revision)values.forEach((v,i)=>{if(v.status==='fulfilled')counters[i].textContent=v.value.toLocaleString('pt-BR')})}finally{metricBusy=false}}
 const root=add(p,'div',null,'chat-layout'+(staff?'':' client'));
 let focusMode=false;
 if(toolsBar){const focusToggle=btn(toolsBar,'Ampliar conversa',()=>{if(!selected){note('Selecione uma conversa primeiro.');return}focusMode=!focusMode;root.classList.toggle('focus-chat',focusMode);focusToggle.textContent=focusMode?'Mostrar caixa de entrada':'Ampliar conversa';focusToggle.setAttribute('aria-pressed',String(focusMode))},'ghost workspace-tool focus-toggle');focusToggle.setAttribute('aria-pressed','false')}
 const left=add(root,'section',null,'chat-col inbox-col');const lh=add(left,'div',null,'inbox-head');lh.append(icon('chat'));add(lh,'h2',history?'Histórico':'Caixa de entrada');const countLabel=add(lh,'small','Carregando');
 if(!staff&&!history)btn(lh,'Novo atendimento',openNew,'primary');
 const search=add(left,'input',null,'inbox-search');search.placeholder='Buscar conversa';search.setAttribute('aria-label','Buscar conversa');if(initialSearch){search.value=initialSearch;activeSearch=initialSearch.toLowerCase();initialSearch=''}
 const tabs=add(left,'div',null,'inbox-tabs');const tabOptions=staff&&!history?[['all','Todos'],['ai','Assistente'],['queue','Fila'],['mine','Meus']]:[['all','Todos'],['open','Abertos'],['closed','Encerrados']];
 if(history)filterMode='closed';
 const tabButtons=new Map();for(const [id,label]of tabOptions){const b=btn(tabs,label,()=>{filterMode=id;drawList()},'filter-tab');tabButtons.set(id,b)}
 if(staff&&tierAccess(2)){const sectorFilter=select(left,'Setor',[['all','Todos os setores'],['ATENDIMENTO','Atendimento inicial'],...sectorsList],'all');sectorFilter.onchange=()=>{activeSector=sectorFilter.value;drawList()}}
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
  countLabel.textContent=filtered.length===1?'1 conversa exibida':filtered.length+' conversas exibidas';if(!filtered.length){empty(inbox,'Nenhuma conversa nesta fila.');return}
  for(const t of filtered){const b=btn(inbox,'',()=>openThread(t.id),'thread'+(selected===t.id?' active':''));const av=add(b,'span',null,'avatar contact-avatar');av.append(icon('profile'));av.setAttribute('aria-label','Contato sem foto disponível');const body=add(b,'div',null,'thread-body');const line=add(body,'div',null,'thread-line');add(line,'strong',staff?t.customer_name:t.subject);add(line,'small',dt(t.updated_at).split(',').at(-1)?.trim()||'');add(body,'small',staff?(t.phone||t.subject):labelSector(t.sector));const meta=add(body,'div',null,'thread-meta');if(staff&&staffPhotos&&t.assigned_to&&!closed(t)){const responsible=staffPhotos.person(meta,t.assigned_to,t.assigned_name||'Atendente');responsible.title='Responsável: '+(t.assigned_name||'Atendente')}else badge(meta,state(t),t.sector==='ATENDIMENTO'?'neutral':claimable(t)?'warn':'');add(meta,'small',t.channel==='whatsapp'?'WhatsApp':'Web','channel-label '+(t.channel==='whatsapp'?'wa':'web'))}
 }
 search.oninput=()=>{activeSearch=search.value.toLowerCase().trim();drawList()};
 async function fetchList(){
  if(fetching)return;fetching=true;
  try{const all=[];let last=0;for(let i=0;i<threadPages;i++){const rows=await list('luiza_threads',{select:columns,...scope(),...(staff&&!history?{status:'not.in.(RESOLVED,CLOSED)'}:{}),order:'updated_at.desc,id.desc',limit:String(limit),offset:String(i*limit)});all.push(...rows);last=rows.length;if(last<limit)break}
  if(rev!==revision)return;threads=[...new Map(all.map(t=>[t.id,t])).values()];more.hidden=last!==limit;
  const sig=JSON.stringify(threads);if(sig!==listSignature){listSignature=sig;drawList()}void refreshMetrics()
  }finally{fetching=false}
 }
 function placeholder(){epoch++;selected=null;current=null;clear(middle);setDetails(false,false);const hero=add(middle,'div',null,'conversation-empty');const em=add(hero,'div',null,'empty-mark');const im=add(em,'img');im.src='/brand-v4.webp';im.alt='EXE AI';add(hero,'h2','Central de atendimento');add(hero,'p',staff?'Selecione uma conversa para acompanhar as mensagens.':'Selecione um atendimento ou inicie uma nova conversa.');if(context){clear(context);add(context,'h2','Informações');empty(context,'Nenhuma conversa selecionada.')}root.classList.remove('thread-open','focus-chat');focusMode=false;const f=toolsBar?.querySelector('.focus-toggle');if(f){f.textContent='Ampliar conversa';f.setAttribute('aria-pressed','false')}}
 async function openNew(){
  if(staff)return;selected=null;current=null;epoch++;clear(middle);root.classList.add('thread-open');const b=box(middle,'Novo atendimento','Descreva o que você precisa. O assistente ou a equipe dará continuidade.');const f=add(b,'form',null,'formgrid');const sub=field(f,'Assunto','text','',true),body=field(f,'Sua mensagem','textarea','',true);sub.required=body.required=true;sub.maxLength=200;body.maxLength=6000;const save=add(f,'button','Iniciar conversa','primary wide');save.type='submit';const out=add(f,'p','','statusline wide');f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const id=await rpc('luiza_open_thread',{p_subject:sub.value,p_body:body.value});if(!id)throw Error('Atendimento não criado.');filterMode='all';await fetchList();await openThread(id);triggerAi(id)}catch(e){out.textContent=error(e)}finally{save.disabled=false}}
 }
 // Follow the latest message as the composer or viewport changes size.
 // Keep the reading position when the operator scrolls back through history.
 let followLatest=true,lastWidth=0,lastHeight=0;
 const timelineSize=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
  if(rev!==revision)return;
  for(const {target} of entries)if(target===messagesPanel){
   lastWidth=target.clientWidth;lastHeight=target.clientHeight;
   if(followLatest)target.scrollTop=target.scrollHeight;
  }
 }):null;
 let windowRows=[],moreHistory=true,bubbles=new Map();
 let messagesPanel,headInfo,compose,sendStatus,ctx,noticeArea,loadMessages,input,internal,submit,suggest,aiProgress;
 async function openThread(id){
  const t=threads.find(x=>x.id===id);if(!t)return;epoch++;refreshing=false;selected=id;current=t;windowRows=[];moreHistory=true;bubbles.clear();signature='';drawList();clear(middle);root.classList.add('thread-open');
  const head=add(middle,'div',null,'chat-head');btn(head,'Voltar',()=>{setDetails(false,false);root.classList.remove('thread-open','focus-chat');focusMode=false;const f=toolsBar?.querySelector('.focus-toggle');if(f){f.textContent='Ampliar conversa';f.setAttribute('aria-pressed','false')}},'mobile-back ghost');const avatar=add(head,'div',null,'avatar contact-avatar');avatar.append(icon('profile'));avatar.setAttribute('aria-label','Contato sem foto disponível');headInfo=add(head,'div',null,'chat-head-info');if(context){detailsButton=btn(head,'Detalhes do contato',()=>setDetails(context.hidden),'ghost context-toggle');detailsButton.setAttribute('aria-controls',context.id);detailsButton.setAttribute('aria-expanded','false')}
  loadMessages=btn(middle,'Carregar mensagens anteriores',async e=>{const b=e.currentTarget;b.disabled=true;try{await updateThread(true)}catch(e){note(error(e))}finally{b.disabled=false}},'ghost load-more');loadMessages.hidden=true;
  timelineSize?.disconnect();followLatest=true;
  messagesPanel=add(middle,'div',null,'chat-messages');messagesPanel.setAttribute('aria-label','Histórico de mensagens');
  messagesPanel.addEventListener('scroll',({target})=>{
   if(target===messagesPanel&&target.clientHeight===lastHeight&&target.clientWidth===lastWidth&&lastHeight)followLatest=target.scrollHeight-target.scrollTop-target.clientHeight<24;
  },{passive:true});
  timelineSize?.observe(messagesPanel);
  aiProgress=add(middle,'div',null,'ai-progress');aiProgress.hidden=true;aiProgress.setAttribute('role','status');
  noticeArea=add(middle,'div',null,'conversation-notice');
  compose=add(middle,'form',null,'composer');input=add(compose,'textarea');input.placeholder='Escreva uma mensagem';input.maxLength=6000;input.required=true;input.setAttribute('aria-label','Mensagem');internal=staff?check(compose,'Nota interna',false):null;
  if(staff){const quick=add(compose,'div',null,'quick-replies');for(const [label,message]of [['Saudação','Olá, tudo bem? Como posso ajudar?'],['Verificar','Vou verificar essa informação com a equipe.'],['Obrigado','Obrigado pelo contato!']])btn(quick,label,()=>{if(current&&owns(current)){input.value=message;input.focus()}},'ghost')}
  const actions=add(compose,'div',null,'actions');
  suggest=staff?btn(actions,'Sugerir resposta',async e=>{const b=e.currentTarget;b.disabled=true;try{sendStatus.textContent='Gerando resposta…';const x=await localApi('luiza',{mode:'draft',thread_id:id});if(selected!==id)return;input.value=x.reply;sendStatus.textContent=x.sector?'Sugestão de setor: '+labelSector(x.sector)+'. Revise a resposta.':'Sugestão pronta para revisão.'}catch(e){if(selected===id)sendStatus.textContent=error(e)}finally{b.disabled=false}},'secondary'):null;
  submit=add(actions,'button','Enviar mensagem','primary');submit.type='submit';sendStatus=add(compose,'p','','statusline');
  const thisInput=input,thisNote=internal,thisSubmit=submit,thisStatus=sendStatus;let pendingRequest=null,pendingBody='';
  compose.onsubmit=async e=>{e.preventDefault();if(busy||!thisInput.value.trim()||selected!==id||!current)return;if(staff&&!owns(current)){note('Assuma a conversa antes de responder.');return}if(current.channel==='whatsapp'&&!thisNote?.checked&&thisInput.value.trim().length>3500){note('Use até 3500 caracteres para WhatsApp.');return}busy=true;thisSubmit.disabled=true;try{const external=current.channel==='whatsapp'&&!thisNote?.checked;if(external){const text=thisInput.value.trim();if(pendingBody!==text||!pendingRequest){pendingRequest=crypto.randomUUID();pendingBody=text}await localApi('wa-send',{thread_id:id,body:text,request_id:pendingRequest});pendingRequest=null;pendingBody=''}else await rpc('luiza_send_message',{p_thread:id,p_body:thisInput.value,p_internal:Boolean(thisNote?.checked)});thisInput.value='';thisStatus.textContent=external?'Mensagem na fila. Aguarde a confirmação de envio.':thisNote?.checked?'Nota registrada.':'Mensagem registrada.';if(selected===id)await updateThread();if(!staff)triggerAi(id)}catch(e){thisStatus.textContent=error(e)}finally{busy=false;thisSubmit.disabled=false}};
  if(context){setDetails(false,false);clear(context);const ch=add(context,'div',null,'context-head');add(ch,'h2','Informações do contato');closeDetailsButton=btn(ch,'Fechar',()=>setDetails(false),'ghost context-toggle');ctx=add(context,'div',null,'context-content')}
  showHeader(t);await updateThread();
 }
 async function triggerAi(id){try{const r=await localApi('luiza',{mode:'auto',thread_id:id});if(r.state==='replied'&&selected===id)await updateThread()}catch{if(selected===id&&sendStatus)sendStatus.textContent='Mensagem registrada. A equipe poderá continuar o atendimento.'}}
 function showHeader(t){
  clear(headInfo);add(headInfo,'h2',staff?t.customer_name:t.subject);const assigned=staff&&staffPhotos&&t.assigned_to;add(headInfo,'small',labelSector(t.sector)+' · '+(assigned?(stateNames[t.status]||t.status):state(t)));if(assigned){const responsible=staffPhotos.person(headInfo,t.assigned_to,t.assigned_name||'Atendente');responsible.title='Responsável pelo atendimento';}
  clear(noticeArea);
  const owner=owns(t),canClaim=claimable(t);
  compose.hidden=closed(t)||(staff&&!owner)||(!staff&&t.channel!=='web');
  if(staff&&owner&&t.channel==='whatsapp'){if(internal)internal.disabled=false;if(suggest)suggest.hidden=false;submit.textContent='Enviar mensagem';input.placeholder='Escreva sua resposta';add(noticeArea,'p','WhatsApp · Envio apenas na janela de 24 h. Confira o envio nas movimentações.','sub')}
  else if(staff&&owner){if(internal)internal.disabled=false;if(suggest)suggest.hidden=false;submit.textContent='Enviar mensagem'}
  if(staff&&isAdmin()&&!closed(t)&&t.sector==='ATENDIMENTO'&&!t.assigned_to){const line=add(noticeArea,'div',null,'claim-banner');add(line,'strong',assistantName+' está no controle da conversa');btn(line,'Pausar IA e assumir',()=>route('admin_takeover'),'primary')}
  else if(canClaim){const line=add(noticeArea,'div',null,'claim-banner');add(line,'strong','Aguardando seu setor · assistente disponível');btn(line,'Assumir conversa',()=>route('claim'),'primary')}
  else if(staff&&!owner){add(noticeArea,'p',closed(t)?'Atendimento encerrado.':t.sector==='ATENDIMENTO'?'O assistente está na fila inicial. Acompanhe a conversa; respostas humanas ficam bloqueadas.':t.assigned_to?'Responsável: '+(t.assigned_name||'Outro atendente')+'. Visualização somente.':'Encaminhado a '+labelSector(t.sector)+'. O assistente pode continuar até um atendente assumir.','read-only')}
  else if(closed(t))add(noticeArea,'p','Atendimento encerrado.','read-only');
  if(owner){const quick=add(noticeArea,'div',null,'owner-quick-actions');btn(quick,'Devolver à automação',()=>route('return_ai'),'secondary');btn(quick,tierAccess(2)?'Transferir / encerrar':'Encerrar',()=>setDetails(true),'ghost')}
 }
 function showContext(t,events){
  if(!ctx)return;clear(ctx);
  const owner=owns(t),canClaim=claimable(t),ended=closed(t);
  const contact=add(ctx,'div',null,'contact-card');const av=add(contact,'div',null,'avatar contact-avatar');av.append(icon('profile'));const cd=add(contact,'div');add(cd,'strong',t.customer_name);add(cd,'small',t.phone||'Portal web');
  for(const [k,v]of [['Assunto',t.subject],['Canal',t.channel==='whatsapp'?'WhatsApp':'Chat web'],['Setor',labelSector(t.sector)],['Situação',stateNames[t.status]],['Responsável',t.assigned_name||(t.sector==='ATENDIMENTO'?assistantName:waitingSector(t)?assistantName+' · aguardando setor':'Não atribuído')],['Criado em',dt(t.created_at)]]){const r=add(ctx,'div',null,'row');add(r,'small',k);if(k==='Responsável'&&staff&&staffPhotos&&t.assigned_to)staffPhotos.person(r,t.assigned_to,t.assigned_name||'Atendente');else add(r,'strong',v||'—')}
  const controls=add(ctx,'div',null,'context-actions');
  if(canCRM()){btn(controls,'Cadastro do cliente',()=>go('crm',t.id),'secondary');btn(controls,'Proposta comercial',()=>go('proposals',t.id),'secondary')}
  if(canClaim)add(controls,'p','O assistente continua disponível até um atendente assumir.','sub');
  if(tierAccess(2)&&!ended&&(owner||(isAdmin()&&!t.assigned_to))){const opts=sectorsList.filter(([code])=>code!==t.sector);const s=select(controls,'Transferir para',opts,opts[0]?.[0]);btn(controls,'Transferir',()=>route('transfer',s.value),'secondary');if(t.sector!=='ATENDIMENTO'||owner)btn(controls,'Devolver à automação',()=>route('return_ai'),'ghost')}
  if(!ended&&t.sector!=='ATENDIMENTO'&&t.assigned_to&&(owner||isAdmin()))btn(controls,'Liberar conversa',()=>route('release'),'ghost');
  if(owner){
   btn(controls,'Concluir atendimento',()=>route('resolve'),'secondary');
   btn(controls,'Encerrar atendimento',()=>route('close'),'ghost');
   add(controls,'p','As duas opções avisam o cliente e movem o chat para o histórico.','sub');
  }
  if(staff&&t.status==='WAITING')add(controls,'p','Se o cliente não responder em 2 horas, o atendimento será encerrado automaticamente.','sub');
  if(ended&&(isAdmin()||(eligible(t)&&t.assigned_to===me.user_id)))btn(controls,'Reabrir atendimento',()=>route('reopen'),'secondary');
  if(!ended&&t.channel==='whatsapp'&&tierAccess(3)&&canCRM()&&typeof edOrderPanel==='function')void edOrderPanel(ctx,t,async()=>{if(selected===t.id){signature='';await updateThread()}},section=>{
   if(selected!==t.id||!section.isConnected)return;
   const line=add(noticeArea,'div',null,'claim-banner');
   add(line,'strong','Pix informado · download pendente');
   btn(line,'Revisar Pix',()=>{setDetails(true);section.scrollIntoView({block:'start'})},'primary');
  });
  add(ctx,'h3','Histórico de movimentações');if(!events.length)add(ctx,'p','Nenhuma movimentação.','sub');
  for(const x of events){const ev=add(ctx,'div',null,'event');add(ev,'strong',panelText(x.actor_name,'EXE AI'));add(ev,'div',panelText(x.detail,'Atendimento atualizado.'));add(ev,'small',dt(x.created_at))}
 }
 async function route(action,sector=null){
  const id=selected;if(!id||routeBusy)return;routeBusy=true;
  try{await rpc('luiza_route_thread',{p_thread:id,p_action:action,p_sector:sector});await fetchList();if(selected===id){signature='';await updateThread()}note(action==='resolve'?'Atendimento concluído.':action==='close'?'Atendimento encerrado.':'Atendimento atualizado.')}catch(e){note(error(e));signature='';await updateThread()}finally{routeBusy=false}
 }
 function showAiProgress(t,s){if(!aiProgress)return;clear(aiProgress);aiProgress.hidden=true;if(!staff||!s||t.channel!=='whatsapp'||closed(t)||t.assigned_to||!((t.sector==='ATENDIMENTO'&&!t.ai_paused)||waitingSector(t))||!s.ai_enabled||!s.auto_whatsapp_enabled)return;const state=s.job_state;if(state!=='QUEUED'&&state!=='RUNNING'&&state!=='FAILED')return;aiProgress.hidden=false;const avatar=add(aiProgress,'img');avatar.src='/brand-v4.webp';avatar.alt='';const missing=['not_configured','unavailable','error','disabled'].includes(s.worker_state);add(aiProgress,'span',state==='FAILED'?(s.review_required?'Resposta retida após 15 min. Confira o histórico e assuma a conversa.':'Envio não confirmado. Revise o histórico antes de responder.'):missing?assistantName+' · serviço indisponível':state==='RUNNING'?assistantName+' · processando resposta':assistantName+' · resposta na fila');aiProgress.classList.toggle('processing',state==='RUNNING'&&!missing)}
 async function readWindow(id,older){
  const previous=windowRows,tail=previous.at(-1);
  const cursor=older&&tail?{or:'(created_at.lt.'+tail.created_at+',and(created_at.eq.'+tail.created_at+',id.lt.'+tail.id+'))'}:{};
  const rows=await list('luiza_messages',{select:'id,author_name,author_sector,author_role,body,internal,created_at,wa_origin,wa_status,wa_image_id',thread_id:'eq.'+id,order:'created_at.desc,id.desc',limit:String(messageLimit),...cursor});
  if(older)return {rows:[...new Map([...previous,...rows].map(m=>[m.id,m])).values()],more:rows.length===messageLimit};
  // Preserve only explicitly expanded history below the newest page when it overlaps.
  const boundary=rows.length===messageLimit?previous.findIndex(m=>m.id===rows.at(-1).id):-1;
  if(boundary>=0&&previous.length>messageLimit)return {rows:rows.concat(previous.slice(boundary+1)),more:moreHistory};
  return {rows,more:rows.length===messageLimit};
 }
 async function updateThread(older=false){
  const id=selected,serial=epoch;if(!id||!messagesPanel||rev!==revision||refreshing)return;refreshing=true;
  try{
   const [ts,msg,events,progress]=await Promise.all([list('luiza_threads',{select:columns,id:'eq.'+id,limit:'1'}),readWindow(id,older),staff?list('luiza_events',{select:'id,actor_name,event_type,detail,created_at',thread_id:'eq.'+id,order:'created_at.desc',limit:'50'}):Promise.resolve([]),staff?rpc('luiza_worker_status',{p_thread:id}).catch(()=>null):Promise.resolve(null)]);
   if(selected!==id||serial!==epoch||rev!==revision)return;if(!ts.length){placeholder();return}
   if(current?.sector!==ts[0].sector&&windowRows.length){
    windowRows=[];bubbles.clear();clear(messagesPanel);
    Object.assign(msg,await readWindow(id,false));
    if(selected!==id||serial!==epoch||rev!==revision)return;
   }
   windowRows=msg.rows;moreHistory=msg.more;
   current=ts[0];loadMessages.hidden=!msg.more;showAiProgress(current,progress);const sig=JSON.stringify([ts,msg,events]);if(sig===signature)return;signature=sig;showHeader(current);
   const before=messagesPanel.scrollHeight,top=messagesPanel.scrollTop,near=before-top-messagesPanel.clientHeight<130||!messagesPanel.children.length;clear(messagesPanel);
   const previousBubbles=bubbles;bubbles=new Map();
   let day='';for(const m of [...msg.rows].reverse()){
    const d=dt(m.created_at).split(',')[0];if(d!==day){day=d;add(messagesPanel,'div',day,'chat-day')}
    const old=previousBubbles.get(m.id),key=JSON.stringify(m);
    if(old?.key===key){messagesPanel.append(old.node);bubbles.set(m.id,old);continue}
    const out=staff?m.author_role!=='client':m.author_role==='client';const item=add(messagesPanel,'article',null,'bubble'+(out?' out':'')+(m.internal?' note':'')+(m.author_role==='ai'?' ai-message':''));
    bubbles.set(m.id,{key,node:item});
    const heading=m.internal?'NOTA INTERNA — '+m.author_name:m.author_role==='system'?'Atendimento':m.wa_origin==='history'&&m.author_role!=='client'?'Empresa - histórico':m.author_role==='ai'?(m.author_name==='Luiza'?'EXE AI - Atendimento':m.author_name||assistantName+' - '+assistantTitle):m.author_role==='client'?m.author_name.toUpperCase():m.author_name==='Lucas - CEO'?m.author_name:(labelSector(m.author_sector)||'Equipe').toUpperCase()+' — '+m.author_name;
    add(item,'strong',heading);if(m.wa_image_id){renderWhatsAppPhoto(item,m,()=>rev===revision&&selected===id&&serial===epoch);const caption=m.body.replace(/^\[Imagem\]\s*/,'');if(caption)add(item,'div',caption,'body')}else add(item,'div',m.body,'body');const foot=add(item,'div',null,'bubble-footer');add(foot,'time',dt(m.created_at).split(',').at(-1)?.trim()||'');if(m.wa_status&&m.author_role!=='client'){const titles={accepted:'Aceita',sent:'Enviada',delivered:'Entregue',read:'Lida',failed:'Falhou'};const tick=add(foot,'span',m.wa_status==='read'||m.wa_status==='delivered'?'✓✓':m.wa_status==='sent'?'✓':m.wa_status==='failed'?'!':'○','message-state '+m.wa_status);tick.title=titles[m.wa_status]||m.wa_status;tick.setAttribute('aria-label',tick.title)}if(m.wa_origin==='history')add(foot,'small','Histórico importado')
   }
   if(!msg.rows.length)empty(messagesPanel,'Nenhuma mensagem registrada.');
   if(older)messagesPanel.scrollTop=Math.max(0,messagesPanel.scrollHeight-before+top);else if(near)messagesPanel.scrollTop=messagesPanel.scrollHeight;else messagesPanel.scrollTop=top;showContext(current,events)
  }catch(e){if(rev===revision)note(error(e))}finally{if(serial===epoch)refreshing=false}
 }
 empty(inbox,'Carregando conversas…');
 await fetchList();
 if(staff&&selected&&rev===revision&&!threads.some(t=>t.id===selected)){
  const target=selected;
  const direct=await list('luiza_threads',{select:columns,...scope(),id:'eq.'+target,limit:'1'});
  if(rev===revision&&target===selected&&direct[0])threads.unshift(direct[0]);
 }
 if(rev!==revision)return;
 if(selected&&threads.some(t=>t.id===selected))await openThread(selected);else placeholder();
 if(rev===revision&&typeof watchInbox==='function'){
  let running=false,again=false;
  const sync=async()=>{
   if(!me||rev!==revision||document.hidden)return;
   if(running){again=true;return}
   if(busy||routeBusy||fetching||refreshing){clearTimeout(chatRefresh);chatRefresh=setTimeout(sync,500);return}
   running=true;
   void refreshAiSidebar();void staffPhotos?.refresh();
   try{await Promise.all([fetchList(),selected?updateThread():null])}
   catch(e){if(rev===revision)note(error(e))}
   finally{running=false;if(again&&rev===revision){again=false;clearTimeout(chatRefresh);chatRefresh=setTimeout(sync,300)}}
  };
  const stopInbox=watchInbox(sync);
  closeInbox=()=>{timelineSize?.disconnect();stopInbox()};
 }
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
 if(selected){const direct=rows.find(x=>x.id===selected);if(direct)edit(direct);else{const t=(await list('luiza_threads',{select:'id,customer_name,phone,channel',...scope(),id:'eq.'+selected,limit:'1'}))[0];if(t){const phone=digitsOnly(t.phone);const linked=(await list('exe_proposals',{select:'customer_profile_id',...scope(),thread_id:'eq.'+t.id,order:'created_at.desc,id.desc',limit:'1'}))[0]?.customer_profile_id;let c=rows.find(x=>x.id===linked||(phone&&x.phone===phone));if(!c&&(linked||phone))c=(await list('exe_customers',{select:customerColumns,...scope(),...(linked?{id:'eq.'+linked}:{phone:'eq.'+phone}),limit:'1'}))[0];if(c&&!rows.some(x=>x.id===c.id))rows.unshift(c);edit(c||null,t)}else{const profile=(await list('exe_customers',{select:customerColumns,...scope(),id:'eq.'+selected,limit:'1'}))[0];if(profile){if(!rows.some(x=>x.id===profile.id))rows.unshift(profile);edit(profile)}}}}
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
   if(context){const prop=(await list('exe_proposals',{select:'id,updated_at,customer_profile_id',...scope(),thread_id:'eq.'+context.id,order:'created_at.desc,id.desc',limit:'1'}))[0];if(prop&&!prop.customer_profile_id)await write('exe_proposals','PATCH',{...scope(),id:'eq.'+prop.id,updated_at:'eq.'+prop.updated_at},{customer_profile_id:saved.id,updated_at:new Date().toISOString()})}
   draw();edit(saved,context);note('Cadastro salvo.');
  }catch(err){note(error(err))}finally{save.disabled=false}};
  if(editor.isConnected)editor.scrollIntoView({block:'start',behavior:'smooth'});
 }
}

async function proposalsPage(p){
 const [rows,customers,deliveryRows]=await Promise.all([list('exe_proposals',{select:'id,thread_id,customer_profile_id,customer_name,title,scope,price,recurring_price,payment_terms,delivery_terms,status,created_at,updated_at',...scope(),order:'updated_at.desc',limit:'500'}),list('exe_customers',{select:customerColumns,...scope(),order:'display_name.asc',limit:'500'}),rpc('exe_proposal_delivery_states',{}).catch(()=>null)]);
 const deliveryStates=new Map((Array.isArray(deliveryRows)?deliveryRows:[]).map(x=>[x.id,x.state]));
 const deliveryLabels={NOT_REQUESTED:'Não solicitado',MANUAL:'Envio manual necessário',WINDOW:'Aguardando janela WhatsApp',QUEUED:'Na fila de envio',RUNNING:'Processando envio',ACCEPTED:'Envio aceito',DELIVERED:'Entregue',READ:'Lido',FAILED:'Envio não confirmado',CANCELLED:'Envio cancelado',OUTDATED:'Proposta alterada'};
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
  const linked=selected?rows.find(x=>x.id===selected)||rows.filter(x=>x.thread_id===selected).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at))[0]:null;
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
   if(x.thread_id){
    const group=rows.filter(r=>r.thread_id===x.thread_id).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
    if(group.length>1){const picker=select(panel,'Propostas desta conversa',group.map(r=>[r.id,r.title+' · '+dt(r.created_at)]),x.id);picker.onchange=()=>edit(group.find(r=>r.id===picker.value))}
    if(findCustomer(x.customer_profile_id))btn(panel,'Novo orçamento nesta conversa',()=>newDraft(findCustomer(x.customer_profile_id),{id:x.thread_id}),'secondary');
   }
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

async function subscriptionPage(parent,ticket){
 const user=me.user_id;
 const active=()=>me?.user_id===user&&ticket===rev&&view==='subscription';
 const plan=await rpc('exe_subscription',{action:'read'});
 if(!active()||!plan)return;
 if(contract.level!==plan.level){clearReferenceReads();contract=plan;buildNav();supportAlerts?.paint()}else contract=plan;
 const qty=n=>Number(n||0).toLocaleString('pt-BR');
 const heading=box(parent,plan.name||'Sem plano contratado',[{ACTIVE:'Ativo',SETUP:'Em implantação',PAUSED:'Pausado'}[plan.status]||'Consulte a gestão',plan.name?money(plan.price)+'/mês':''].filter(Boolean).join(' · '));
 btn(heading,'Atualizar plano e consumo',()=>go('subscription'),'secondary');
 if(plan.quota){
  add(heading,'h3',qty(plan.used)+' de '+qty(plan.quota)+' respostas de IA');
  const meter=add(heading,'progress');meter.max=plan.quota;meter.value=Math.min(plan.used,plan.quota);meter.setAttribute('aria-label','Uso da franquia mensal');
  add(heading,'p',qty(Math.max(0,plan.quota-plan.used))+' restantes · '+plan.seats+(plan.seats===1?' vaga de atendente':' vagas de atendente')+' além do administrador.');
  add(heading,'p','Inclui respostas automáticas em processamento. A franquia renova no dia 1º, no horário de Brasília. O upgrade mantém o consumo do mês.','sub');
  if(plan.used>=plan.quota)add(heading,'p','Franquia esgotada. Continue o atendimento manual ou solicite um upgrade.','notice')
 }
 async function send(button,action,ref,option){
  if(!active())return;
  const prompt=option?'Solicitar o plano '+option.name+' por '+money(option.price)+'/mês? O pedido será analisado pela gestão, sem cobrança automática.':'Cancelar o pedido de upgrade?';
  if(!confirm(prompt))return;
  button.disabled=true;
  try{await rpc('exe_subscription',{action,ref,expected_price:option?.price,expected_quota:option?.quota});if(active())go('subscription')}
  catch{if(active()){button.disabled=false;note('Não foi possível concluir. Atualize o plano e confira se já existe um pedido.')}} 
 }
 const pending=plan.request?.state==='pending';
 if(pending){
  const b=box(parent,'Upgrade solicitado · '+plan.request.name,'Aguardando confirmação da gestão. Seu plano atual continua em vigor.');
  btn(b,'Cancelar solicitação',e=>send(e.currentTarget,'cancel',plan.request.id),'secondary')
 }else{
  if(plan.request?.state==='declined')add(heading,'p','O último pedido não foi aprovado. Entre em contato com a equipe.','notice');
  if(plan.options?.length){
   add(parent,'h2','Fazer upgrade');
   add(parent,'p','A mudança entra em vigor após a aprovação da gestão. Solicitar não gera cobrança automática.','sub');
   for(const option of plan.options){
    const panel=box(parent,option.name+' · '+money(option.price)+'/mês',qty(option.quota)+' respostas de IA por mês');
    const ul=add(panel,'ul');for(const benefit of option.features||[])add(ul,'li',benefit);
    btn(panel,'Solicitar '+option.name,e=>send(e.currentTarget,'request',option.id,option),'primary')
   }
  }
 }
 const more=box(parent,'Plano personalizado','Precisa de outra combinação de volume, atendentes ou integrações?');
 const link=add(more,'a','Solicitar proposta personalizada ↗');link.href='https://exeai.com.br/planos/#personalizado';link.target='_blank';link.rel='noopener noreferrer'
}

async function catalog(p,kind){const rows=await list('luiza_catalog',{select:'*',...scope(),kind:'eq.'+kind,order:'name.asc',limit:'500'});const b=box(p,kind==='product'?'Catálogo de produtos':'Catálogo de serviços','O assistente consulta somente itens ativos e dados cadastrados.');const formArea=add(p,'div');if(isAdmin())btn(b,kind==='product'?'+ Novo produto':'+ Novo serviço',()=>editor(null),'primary');const search=add(b,'input');search.placeholder='Buscar nome, código ou categoria';const t=add(b,'div');function draw(){clear(t);const q=search.value.toLowerCase();table(t,['Nome / código','Categoria','Valor',kind==='product'?'Estoque':'Prazo','Situação',...(isAdmin()?['']:[])],rows.filter(x=>[x.name,x.sku,x.category].join(' ').toLowerCase().includes(q)),(r,x)=>{const c=cell(r,x.name);add(c,'div',x.sku||'Sem código','sub');cell(r,x.category||'—');cell(r,money(x.price));cell(r,kind==='product'?(x.stock===null?'Não informado':x.stock):(x.lead_time||'Sob consulta'));badge(cell(r,''),x.active?'Ativo':'Inativo',x.active?'':'neutral');if(isAdmin())btn(cell(r,''),'Editar',()=>editor(x))})}search.oninput=draw;draw();
function editor(x){clear(formArea);const b=box(formArea,x?'Editar cadastro':'Novo cadastro');const f=add(b,'form',null,'formgrid');const name=field(f,'Nome','text',x?.name),sku=field(f,'Código / SKU','text',x?.sku),category=field(f,'Categoria','text',x?.category),price=field(f,'Preço em R$ (vazio = sob consulta)','number',x?.price);price.min=0;price.step='0.01';name.required=true;name.maxLength=160;const desc=field(f,'Descrição comercial','textarea',x?.description,true),details=field(f,'Função, características e orientações','textarea',x?.details,true);const stock=kind==='product'?field(f,'Quantidade em estoque (vazio = não informado)','number',x?.stock):null;if(stock){stock.min=0;stock.step=1}const lead=field(f,'Prazo / disponibilidade','text',x?.lead_time),sector=select(f,'Setor responsável',sectorsList,x?.sector||'SUPORTE');const active=check(f,'Cadastro ativo',x?.active??true);const a=add(f,'div',null,'actions wide');const save=add(a,'button','Salvar cadastro','primary');save.type='submit';btn(a,'Cancelar',()=>clear(formArea));const out=add(f,'p','','statusline wide');f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{const data={tenant_id:me.tenant_id,kind,name:name.value.trim(),sku:sku.value.trim(),category:category.value.trim(),price:price.value===''?null:Number(price.value),description:desc.value,details:details.value,stock:stock&&stock.value!==''?Number(stock.value):null,lead_time:lead.value,sector:sector.value,active:active.checked,updated_at:new Date().toISOString()};await write('luiza_catalog',x?'PATCH':'POST',x?{id:'eq.'+x.id,...scope()}:null,data);await render()}catch(e){out.textContent=error(e)}finally{save.disabled=false}};formArea.scrollIntoView({behavior:'smooth',block:'nearest'})}}
async function stock(p){const [products,moves]=await Promise.all([list('luiza_catalog',{select:'id,name,sku,stock,active',...scope(),kind:'eq.product',order:'name.asc',limit:'500'}),list('luiza_stock_history',{select:'id,product_id,actor_name,previous_stock,new_stock,created_at',...scope(),order:'created_at.desc',limit:'100'})]);const b=box(p,'Estoque atual','Atualize a quantidade real. Cada alteração é registrada no histórico.');table(b,['Produto','Código','Quantidade',''],products,(r,x)=>{cell(r,x.name);cell(r,x.sku||'—');const c=cell(r,'');const n=add(c,'input');n.type='number';n.min=0;n.step=1;n.value=x.stock??'';n.setAttribute('aria-label','Estoque de '+x.name);btn(cell(r,''),'Salvar',async e=>{const z=e.currentTarget;z.disabled=true;try{await write('luiza_catalog','PATCH',{id:'eq.'+x.id,...scope()},{stock:n.value===''?null:Number(n.value),updated_at:new Date().toISOString()});await render()}catch(e){note(error(e))}finally{z.disabled=false}})});const names=new Map(products.map(x=>[x.id,x.name]));const h=box(p,'Últimas movimentações','Histórico gravado automaticamente pelo banco.');table(h,['Produto','Anterior','Novo','Responsável','Data'],moves,(r,x)=>{cell(r,names.get(x.product_id)||'Produto indisponível');cell(r,x.previous_stock??'—');cell(r,x.new_stock??'—');cell(r,x.actor_name);cell(r,dt(x.created_at))})}
async function knowledge(p){const rows=await list('luiza_knowledge',{select:'*',...scope(),order:'updated_at.desc',limit:'300'});const b=box(p,'Conhecimento da empresa','Políticas, perguntas frequentes, regras e instruções comerciais verificadas. Não cadastre senhas nem chaves.');const editor=add(p,'div');if(isAdmin())btn(b,'+ Nova informação',()=>edit(null),'primary');if(!rows.length)empty(b,'Ainda não existem informações cadastradas.');for(const x of rows){const c=add(b,'div',null,'row'),d=add(c,'div');add(d,'strong',x.title);add(d,'p',x.content,'text-wrap');badge(d,x.active?'Ativo':'Inativo',x.active?'':'neutral');if(isAdmin())btn(c,'Editar',()=>edit(x))}
if(tierAccess(3)){if(isAdmin())await learningReview(p);}
function edit(x){clear(editor);const c=box(editor,x?'Editar informação':'Nova informação');const f=add(c,'form',null,'formgrid');const title=field(f,'Título','text',x?.title,true),body=field(f,'Conteúdo','textarea',x?.content,true),active=check(f,'Disponível para o assistente',x?.active??true);title.required=body.required=true;title.maxLength=180;body.maxLength=12000;const a=add(f,'div',null,'actions wide'),save=add(a,'button','Salvar informação','primary');save.type='submit';btn(a,'Cancelar',()=>clear(editor));f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{await write('luiza_knowledge',x?'PATCH':'POST',x?{id:'eq.'+x.id,...scope()}:null,{tenant_id:me.tenant_id,title:title.value.trim(),content:body.value.trim(),active:active.checked,updated_at:new Date().toISOString()});await render()}catch(e){note(error(e))}finally{save.disabled=false}};editor.scrollIntoView({behavior:'smooth'})}}
async function learningReview(p){
 const b=box(p,'Aprendizado contínuo','A memória da conversa é recuperada automaticamente. Respostas humanas podem virar conhecimento da empresa somente após revisão do administrador. Não inclua informações pessoais, senhas, dados de pagamento ou preços desatualizados.');
 const results=add(b,'div'),editor=add(p,'div');
 const button=btn(b,'Atualizar aprendizados',load,'secondary');
 async function load(){
  button.disabled=true;clear(results);
  try{
   const data=await rpc('exe_learning_review',{p_action:'list'});
   if(!data||!Array.isArray(data.items))throw Error('Não foi possível consultar os aprendizados.');
   const stats=add(results,'div',null,'grid');
   const pending=add(stats,'div',null,'card');add(pending,'small','Aguardando revisão');add(pending,'div',String(data.pending_count||0),'metric');
   const approved=add(stats,'div',null,'card');add(approved,'small','Aprendizados aprovados');add(approved,'div',String(data.approved_count||0),'metric');
   if(!data.items.length){empty(results,'Nenhuma sugestão pendente. Respostas de funcionários serão registradas automaticamente.');return;}
   for(const item of data.items){
    const c=box(results,'Sugestão de conhecimento','Exemplo de uma conversa desta empresa. Os textos abaixo são evidências privadas e não entram automaticamente na base compartilhada.');
    add(c,'strong','Pergunta do cliente');add(c,'p',item.question,'text-wrap');
    add(c,'strong','Resposta do atendente');add(c,'p',item.answer,'text-wrap');
    add(c,'small',dt(item.created_at),'sub');const actions=add(c,'div',null,'actions');
    btn(actions,'Revisar e aprovar',()=>edit(item),'primary');
    btn(actions,'Descartar sugestão',async e=>{if(!confirm('Descartar este aprendizado? A conversa original será preservada.'))return;const x=e.currentTarget;x.disabled=true;try{const result=await rpc('exe_learning_review',{p_action:'reject',p_id:item.id});if(!result?.saved)throw Error('Alteração não confirmada.');clear(editor);await load();note('Sugestão descartada.')}catch(err){note(error(err))}finally{x.disabled=false}},'ghost');
   }
  }catch(err){add(results,'p',error(err),'error')}finally{button.disabled=false}
 }
 function edit(item){
  clear(editor);const c=box(editor,'Transformar atendimento em conhecimento','Escreva uma resposta geral, válida para futuros atendimentos. Não copie dados de identificação, segredos, informações privadas ou acordos individuais do cliente.');
  const f=add(c,'form',null,'formgrid');
  const title=field(f,'Título da informação','text','',true),content=field(f,'Conhecimento revisado','textarea','',true);
  title.required=content.required=true;title.minLength=2;title.maxLength=180;content.maxLength=4000;
  const reviewed=check(f,'Confirmei que a informação está correta, atualizada e pode ser usada em outras conversas da minha empresa.',false);
  const actions=add(f,'div',null,'actions wide'),save=add(actions,'button','Aprovar aprendizado','primary');save.type='submit';btn(actions,'Cancelar',()=>clear(editor),'ghost');
  f.onsubmit=async e=>{e.preventDefault();if(!reviewed.checked){note('Confirme a revisão do conhecimento.');return;}save.disabled=true;try{
   const result=await rpc('exe_learning_review',{p_action:'approve',p_id:item.id,p_title:title.value.trim(),p_content:content.value.trim()});
   if(!result?.saved)throw Error('Aprendizado não confirmado.');clear(editor);await render();note('Aprendizado aprovado e disponível na base de conhecimento.');
  }catch(err){note(error(err))}finally{save.disabled=false}};
  editor.scrollIntoView({behavior:'smooth',block:'start'});
 }
 await load();
}

async function sectors(p){
 const revision=rev,identity=referenceIdentity(),filters=scope();
 const current=()=>rev===revision&&referenceIdentity()===identity;
 const rows=await list('luiza_sectors',{select:'code,label,description',...filters,order:'code.asc'});
 if(!current())return;
 const g=add(p,'div',null,'grid');
 await Promise.all(rows.map(async x=>{
  const c=add(g,'div',null,'card');add(c,'span',null,'metric-icon').append(icon(x.code==='ATENDIMENTO'?'luiza':'sectors'));add(c,'h2',x.label);add(c,'p',x.description);const value=add(c,'div','…','metric');add(c,'small','Atendimentos não encerrados');
  try{const n=await count('luiza_threads',{...filters,sector:'eq.'+x.code,status:'in.(NEW,OPEN,WAITING,TRANSFERRED)'});if(current())value.textContent=String(n)}catch{if(current()){value.textContent='—';value.title='Contagem indisponível. Use Atualizar para tentar novamente.'}}
 }));
 if(current())add(p,'p','Para alterar o setor de um atendente, acesse Equipe e selecione Editar acesso.','notice');
}
// Management permissions are validated by the server on every request, not by this UI flag.
async function accountApi(action,data={}){
 const session=token;if(!session)throw Error('Entre novamente.');
 const r=await fetch(API_BASE+'/functions/v1/exe-management',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+session,'Content-Type':'application/json'},body:JSON.stringify({action,data}),cache:'no-store',signal:AbortSignal.timeout(40000)});
 const x=await r.json().catch(()=>({}));if(!r.ok)throw Error(/cinco usuários|EXE_TEAM_LIMIT/.test(x.message||'')?'Limite de atendentes atingido. Desative um acesso ou solicite um upgrade em Meu plano.':x.message||'Não foi possível concluir a ação. Tente novamente em instantes.');return x.data
}
async function renderAccessManager(p,tenant,rows,{onReload}){
 const b=box(p,'Equipe por setor','Adicione atendentes, defina o setor de cada pessoa e gerencie os acessos da equipe.');
 const area=add(p,'div');
 const shown=rows.filter(x=>x.role==='team');
 const top=add(b,'div',null,'toolbar');
 const seats=shown.filter(x=>x.active).length;
 const capacity=Math.min(5,contract.seats||0);
 const full=seats>=5||seats>=capacity;
 add(b,'p','Vagas em uso: '+seats+' de '+capacity+'.'+(full?' Desative um acesso ou consulte as opções em Meu plano.':''),'notice');
 const newLogin=btn(top,'Novo atendente',()=>edit(null),'primary');newLogin.disabled=full;
 const search=add(top,'input');search.placeholder='Buscar nome ou e-mail';search.setAttribute('aria-label','Buscar atendente por nome ou e-mail');const listArea=add(b,'div');
 function draw(){clear(listArea);const q=search.value.trim().toLowerCase();table(listArea,['Nome / e-mail','Perfil','Setor','Acesso',''],shown.filter(x=>[x.display_name,x.email].join(' ').toLowerCase().includes(q)),(r,x)=>{const name=cell(r,'');if(staffPhotos&&x.role==='team')staffPhotos.person(name,x.user_id,x.display_name);else add(name,'span',x.display_name);add(name,'div',x.email||'—','sub');cell(r,labels[x.role]||x.role);cell(r,x.sector?labelSector(x.sector):'—');badge(cell(r,''),x.active?'Ativo':'Desativado',x.active?'':'warn');const action=cell(r,'');if(x.user_id!==me.user_id&&x.role!=='admin')btn(action,'Editar acesso',()=>edit(x),'secondary');else add(action,'small','Protegido')})}
 search.oninput=draw;draw();
 function edit(x){clear(area);const formBox=box(area,x?'Editar acesso':'Cadastrar atendente',x?'Para manter a senha atual, deixe o campo de nova senha em branco.':'O atendente usará o e-mail e a senha inicial para acessar o painel.');const f=add(formBox,'form',null,'formgrid');
  const name=field(f,'Nome do atendente','text',x?.display_name||'');name.required=true;name.maxLength=100;
  const mail=field(f,'E-mail de acesso','email',x?.email||'');mail.required=true;mail.maxLength=254;mail.autocomplete='off';
  const sector=select(f,'Setor de atendimento',tierAccess(2)?sectorsList:[['SUPORTE','Suporte']],x?.sector||'SUPORTE');
  let password=null,active=null;
  password=field(f,x?'Nova senha (opcional)':'Senha inicial','password','',true);password.required=!x;password.minLength=12;password.maxLength=72;password.autocomplete='new-password';
  if(x){active=check(f,'Permitir acesso à plataforma',x.active);if(x.role==='team'&&!x.active&&seats>=contract.seats){active.disabled=true;add(f,'p','Para reativar, libere uma vaga ou solicite um upgrade em Meu plano.','notice wide')}add(f,'p','O histórico é preservado ao desativar o acesso. Se você alterar o e-mail ou a senha, o atendente precisará entrar novamente.','sub wide')}
  else add(f,'p','Use pelo menos 12 caracteres. Compartilhe a senha com o atendente por um canal seguro. A EXE AI não envia senhas por e-mail.','sub wide')
  const a=add(f,'div',null,'actions wide');const save=add(a,'button',x?'Salvar alterações':'Cadastrar atendente','primary');save.type='submit';btn(a,'Cancelar',()=>clear(area),'ghost');let provisionId=crypto.randomUUID(),lastIdentity='';
  f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{
   const profile={tenant_id:tenant,display_name:name.value.trim(),sector:sector.value};
   if(x){await accountApi('update_user',{...profile,user_id:x.user_id,active:active.checked,email:mail.value.trim().toLowerCase(),...(password.value?{password:password.value}:{})});password.value=''}
   else{const email=mail.value.trim().toLowerCase(),identity=JSON.stringify([email,profile.display_name,'team',profile.sector]);if(lastIdentity&&lastIdentity!==identity)provisionId=crypto.randomUUID();lastIdentity=identity;await accountApi('create_user',{...profile,email,role:'team',password:password.value,provision_id:provisionId});password.value=''}
   clear(area);await onReload();note(x?'Acesso atualizado.':'Atendente cadastrado com sucesso.');
  }catch(e){note(error(e))}finally{save.disabled=false}};
  area.scrollIntoView({behavior:'smooth'})
 }
}
async function accounts(p){if(!isAdmin())throw Error('Acesso restrito.');const rows=await accountApi('list_users',{tenant_id:me.tenant_id});await renderAccessManager(p,me.tenant_id,rows,{onReload:()=>render()})}
async function prefs(p){
 const x=(await list('luiza_preferences',{select:'*',...scope(),limit:'1'}))[0];if(!x)throw Error('Preferências não encontradas.');
 assistantName=x.assistant_name||'EXE AI';assistantTitle=x.assistant_title||'Atendimento';
 const f=add(p,'form',null,'settings-form');
 const identity=box(f,'Identidade do assistente','Escolha como o assistente da EXE AI se apresenta aos seus clientes.');
 const identityGrid=add(identity,'div',null,'formgrid');
 const name=field(identityGrid,'Nome da empresa','text',x.company_name);name.required=true;name.maxLength=120;
 const agent=field(identityGrid,'Nome do assistente','text',assistantName);agent.required=true;agent.maxLength=48;
 const title=field(identityGrid,'Cargo exibido nas mensagens','text',assistantTitle);title.required=true;title.maxLength=48;
 for(const input of [agent,title])input.pattern='[^*_~]+';
 const sample=add(identity,'div',null,'identity-preview');const sampleIcon=add(sample,'img');sampleIcon.src='/brand-v4.webp';sampleIcon.alt='';const sampleBody=add(sample,'div');const sampleName=add(sampleBody,'strong',assistantName+' - '+assistantTitle);add(sampleBody,'small','Prévia da assinatura · WhatsApp e histórico');
 function signaturePreview(){sampleName.textContent=(agent.value.trim()||'Nome')+' - '+(title.value.trim()||'Cargo')}
 agent.oninput=title.oninput=signaturePreview;
 const behavior=box(f,'Personalidade e inteligência','Escolha a forma de conversar e personalize o atendimento digital da empresa. O assistente se identifica com transparência quando perguntado.');
 const fields={};
 const groups=[['tone','Tom de voz',4000],['greeting_policy','Saudação e apresentação',4000],['response_style','Estilo de resposta',4000],['unknown_policy','Quando não souber responder',4000],['handoff_rules','Regras de encaminhamento por setor',5000],['business_hours','Horários e orientações de disponibilidade',2000],['instructions','Regras comerciais e instruções adicionais',12000]];
 const bg=add(behavior,'div',null,'formgrid');
 for(const [key,label,max] of groups){fields[key]=field(bg,label,'textarea',x[key],key==='instructions');fields[key].maxLength=max}
 const preset=select(bg,'Estilo de conversa',[['natural','Natural e cordial'],['direct','Direto e objetivo'],['formal','Formal e profissional']],x.conversation_style||'natural');
 const emojis=check(bg,'Permitir emojis ocasionais',x.reply_emoji===true);
 const signature=check(bg,'Exibir assinatura em todas as respostas automáticas do WhatsApp',x.signature_each_reply!==false);
 const visual=check(bg,'Permitir análise de imagens recebidas (WhatsApp)',x.media_analysis_enabled===true);
 add(bg,'p','A EXE AI envia apenas imagens recentes da conversa autorizada para análise por um serviço externo de IA. Esse recurso pode aumentar o consumo do seu plano.','sub wide');
 const extras=box(f,'Áudio, PDF e pesquisa no WhatsApp','Defina quantas tentativas a empresa permite por mês. Use zero para desligar cada recurso.');
 extras.hidden=!tierAccess(3);const limits=add(extras,'div',null,'formgrid');
 const caps={};
 for(const [key,label] of [['wa_audio_limit','Áudios de até 2 MB'],['wa_pdf_limit','PDFs de até 1 MB'],['wa_search_limit','Pesquisas na internet']]){
  const el=field(limits,label,'number',String(x[key]??0));
  el.min=0;el.max=1000;el.step=1;el.required=true;caps[key]=el;
 }
 add(extras,'p','Ao ativar um recurso, você autoriza a EXE AI a enviar o último anexo ou a pergunta pública a um serviço externo de IA. Pode haver custo adicional. Cada tentativa conta, mesmo se falhar. Os limites são renovados no dia 1º de cada mês, pelo horário de Brasília.','sub');
 add(extras,'p','Para pesquisar, o cliente deve digitar /pesquisar seguido de uma pergunta pública, sem dados pessoais. A resposta inclui os links das fontes.','sub');
 const length=field(bg,'Limite de caracteres por resposta','number',x.max_reply_chars||1200);length.min=100;length.max=3000;length.step=1;length.required=true;
 const channels=box(f,'Automação por canal','Controle os canais sem alterar as permissões da equipe.');
 const enabled=check(channels,'Ativar inteligência e sugestões',x.ai_enabled),automatic=check(channels,'Resposta automática no portal do cliente',x.auto_web_enabled),siteAuto=check(channels,'Resposta automática no site institucional',x.auto_site_enabled),waAuto=check(channels,'Resposta automática no WhatsApp',x.auto_whatsapp_enabled);
 enabled.onchange=()=>{if(!enabled.checked){automatic.checked=false;siteAuto.checked=false;waAuto.checked=false}};for(const toggle of [automatic,siteAuto,waAuto])toggle.onchange=()=>{if(toggle.checked)enabled.checked=true};
 add(channels,'p','O assistente consulta os dados autorizados da empresa. O atendimento humano tem prioridade quando alguém assume a conversa.','sub');
 const bar=add(f,'div',null,'settings-actions');add(bar,'span','As alterações valem para novas respostas.','sub');const save=add(bar,'button','Salvar configurações','primary');save.type='submit';
 f.onsubmit=async e=>{e.preventDefault();save.disabled=true;try{
  const data={assistant_name:agent.value.trim(),assistant_title:title.value.trim(),company_name:name.value.trim(),max_reply_chars:Number(length.value),conversation_style:preset.value,reply_emoji:emojis.checked,signature_each_reply:signature.checked,media_analysis_enabled:visual.checked,ai_enabled:enabled.checked,auto_web_enabled:automatic.checked,auto_site_enabled:siteAuto.checked,auto_whatsapp_enabled:waAuto.checked,updated_at:new Date().toISOString()};
  if(tierAccess(3))for(const [key,el] of Object.entries(caps))data[key]=Number(el.value);
  for(const [key]of groups)data[key]=fields[key].value.trim();
  if(!data.assistant_name||!data.assistant_title)throw Error('Informe o nome e o cargo do assistente.');
  const saved=await write('luiza_preferences','PATCH',scope(),data);assistantName=saved.assistant_name;assistantTitle=saved.assistant_title;void refreshAiSidebar(true);note('Configurações salvas.');
 }catch(e){note(error(e))}finally{save.disabled=false}};
 if(isAdmin())btn(p,'Pix e dados bancários',()=>go('pix'),'secondary');
 const preview=box(p,'Teste do assistente','Veja como a EXE AI responderia com as configurações salvas e a base de conhecimento da empresa. O teste usa processamento externo de IA e não envia mensagens aos clientes.');
 const question=field(preview,'Mensagem de teste','textarea','');question.maxLength=1600;const result=add(preview,'div',null,'preview-result');
 btn(preview,'Testar resposta',async e=>{if(!question.value.trim()){note('Digite uma mensagem de teste.');return}const b=e.currentTarget;b.disabled=true;clear(result);add(result,'p','Gerando resposta…');try{const data=await localApi('luiza',{mode:'preview',prompt:question.value.trim()});clear(result);add(result,'strong',assistantName+' - '+assistantTitle);add(result,'p',data.reply,'text-wrap');info(result,'Encaminhamento',data.sector?labelSector(data.sector):'Não necessário','neutral')}catch(e){clear(result);add(result,'p',error(e),'error')}finally{b.disabled=false}},'primary');
}
async function legacy(p){const b=box(p,'Conversas do módulo anterior','Consulte as mensagens de atendimentos anteriores pelo WhatsApp.');const rows=await list('WhatsAppConversation',{select:'id,customerName,phone,status,lastMessageAt',tenantId:'eq.'+me.tenant_id,order:'lastMessageAt.desc.nullslast',limit:'100'});const detail=add(p,'div');table(b,['Cliente','Telefone','Status','Data',''],rows,(r,x)=>{cell(r,x.customerName||'—');cell(r,x.phone);cell(r,x.status);cell(r,dt(x.lastMessageAt));btn(cell(r,''),'Ver mensagens',async()=>{clear(detail);const c=box(detail,x.customerName||x.phone);try{const msgs=await list('WhatsAppMessage',{select:'id,direction,body,createdAt',conversationId:'eq.'+x.id,order:'createdAt.desc',limit:'200'});if(!msgs.length)empty(c,'Nenhuma mensagem.');for(const m of msgs.reverse()){const z=add(c,'article',null,'bubble');add(z,'strong',m.direction==='INBOUND'?'CLIENTE':'ATENDIMENTO');add(z,'div',m.body,'body');add(z,'time',dt(m.createdAt))}}catch(e){add(c,'p',error(e),'error')}})})}
function profile(p){if(['admin','team'].includes(me.role))staffPhotos?.editor(p,me.user_id,me.display_name);const b=box(p,'Dados da conta','Confira seu perfil de acesso e as informações da sua conta.');info(b,'Nome',me.display_name,'neutral');if(isAdmin()){const form=add(b,'form',null,'formgrid');const name=field(form,'Nome exibido do administrador','text',me.display_name,true);name.required=true;name.minLength=2;name.maxLength=100;const saveName=add(form,'button','Salvar nome do perfil','primary wide');saveName.type='submit';form.onsubmit=async e=>{e.preventDefault();saveName.disabled=true;try{const result=await accountApi('profile_name',{tenant_id:me.tenant_id,display_name:name.value.trim()});if(!result?.updated)throw Error('Alteração não confirmada.');me.display_name=result.display_name;buildNav();await render();note('Nome do perfil atualizado.')}catch(err){note(error(err))}finally{saveName.disabled=false}}}info(b,'Acesso',labels[me.role],'neutral');if(me.sector)info(b,'Setor',labelSector(me.sector));btn(b,'Sair da conta',logout,'ghost');const security=box(p,'Segurança da conta','Altere sua senha pessoal. Use uma senha exclusiva.');const f=add(security,'form',null,'formgrid');const pass=field(f,'Nova senha','password','',true),again=field(f,'Confirmar nova senha','password','',true);for(const input of [pass,again]){input.required=true;input.minLength=12;input.maxLength=72;input.autocomplete='new-password'}const save=add(f,'button','Alterar senha','primary wide');save.type='submit';f.onsubmit=async e=>{e.preventDefault();if(pass.value!==again.value||new TextEncoder().encode(pass.value).length>72){note('Confira as senhas informadas.');return}save.disabled=true;try{await request('/auth/v1/user',{method:'PUT',body:JSON.stringify({password:pass.value})});pass.value=again.value='';note('Senha alterada.')}catch(e){note(error(e))}finally{save.disabled=false}}}

