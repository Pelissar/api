'use strict';
const demoViews=["dashboard","chat","history","crm","proposals"];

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
const stateNames={NEW:'Novo',OPEN:'Em atendimento',WAITING:'Aguardando',TRANSFERRED:'Transferido',RESOLVED:'Concluído',CLOSED:'Encerrado'};
const labels={admin:'Administrador',team:'Equipe',client:'Cliente'};
const pages={proposals:['▣','Propostas comerciais','Revise os rascunhos gerados pelo assistente e defina valores antes de enviar.'],dashboard:['◫','Visão geral','Acompanhe os indicadores e a operação da sua empresa.'],chat:['◎','Caixa de entrada','Gerencie conversas, automação e encaminhamentos em um só lugar.'],history:['◷','Histórico','Consulte atendimentos e as transferências registradas.'],products:['▣','Produtos','Cadastre os produtos e o conhecimento comercial.'],services:['◇','Serviços','Descreva os serviços, valores, prazos e setores.'],stock:['▤','Estoque','Controle a disponibilidade real e consulte as movimentações.'],knowledge:['✧','Base de conhecimento','Ensine o assistente sobre sua empresa com informações verificadas.'],sectors:['▦','Setores','Organize filas e responsabilidades da sua equipe.'],team:['♙','Equipe','Autorize contas individuais para cada setor.'],crm:['♧','Cadastro de clientes','Gerencie contatos comerciais, dados cadastrais e propostas.'],clients:['♧','Acessos de clientes','Gerencie o acesso ao portal de atendimento.'],luiza:['✦','Assistente virtual','Identidade, comportamento e automação por canal.'],legacy:['↗','Histórico WhatsApp','Consulte as conversas armazenadas no módulo anterior.'],profile:['○','Meu perfil','Confira os dados e as permissões da sua conta.']};
let initialSearch='',currentCompanyName='';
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

// Offline preview uses initials only. Never initialize the live staff photo client.
const staffPhotos = null;
// Isolated demonstration data. Never imports an API client or real customer records.
const demoClock=new Date();
const stamp=(mins=0)=>new Date(demoClock.getTime()-mins*60000).toISOString();
const demoIdentity={user_id:'demo-admin',tenant_id:'demo-tenant',display_name:'Administrador Demo',role:'admin',active:true};
const t=(id,name,phone,sector,status,minutes,extra={})=>({id,tenant_id:'demo-tenant',customer_name:name,phone,subject:'Atendimento WhatsApp',sector,status,channel:'whatsapp',assigned_to:null,assigned_name:null,ai_paused:sector!=='ATENDIMENTO',created_at:stamp(minutes+30),updated_at:stamp(minutes),...extra});
const demoThreads=[
 t('demo-t1','Marina · Aurora Studio','55 00 90000-0101','ATENDIMENTO','OPEN',1),
 t('demo-t2','Gabriel · Horizonte Comércio','55 00 90000-0102','FINANCEIRO','TRANSFERRED',9),
 t('demo-t3','Isabela · Nexo Projetos','55 00 90000-0103','SUPORTE','TRANSFERRED',18),
 t('demo-t4','Rafael · Oficina Modelo','55 00 90000-0104','TECNICO','OPEN',29,{assigned_to:'demo-admin',assigned_name:'Administrador Demo'}),
 t('demo-t5','Clara · Loja Exemplo','55 00 90000-0105','SUPORTE','RESOLVED',95),
 t('demo-t6','Mateus · Vértice Serviços','55 00 90000-0106','ATENDIMENTO','WAITING',38)
];
const msg=(id,thread_id,author_role,author_name,body,minutes,extra={})=>({id,thread_id,author_role,author_name,body,created_at:stamp(minutes),internal:false,wa_origin:'api',wa_status:author_role==='client'?null:'read',author_sector:author_role==='client'?null:'ATENDIMENTO',...extra});
const demoMessages=[
 msg('m1','demo-t1','client','Marina','Olá! Gostaria de entender como funciona o atendimento automático.',11),
 msg('m2','demo-t1','ai','Assistente - Atendimento','Olá, Marina! A plataforma organiza suas conversas e responde com o conhecimento da sua empresa. Qual é o principal desafio do seu atendimento hoje?',10),
 msg('m3','demo-t1','client','Marina','Recebemos muitas dúvidas sobre serviços e orçamentos. Quero centralizar tudo.',8),
 msg('m4','demo-t1','ai','Assistente - Atendimento','Perfeito. Podemos organizar sua base de conhecimento e encaminhar solicitações comerciais à equipe. Qual é o nome da sua empresa?',6),
 msg('m5','demo-t1','client','Marina','Aurora Studio. Temos uma equipe de três pessoas.',2),
 msg('m6','demo-t2','ai','Assistente - Atendimento','Proposta comercial: implantação do atendimento inteligente. Investimento de R$ 1.500,00 e mensalidade de R$ 399,90. Confira os dados e me avise se deseja negociar.',24),
 msg('m7','demo-t2','client','Gabriel','Os dados estão corretos. Gostaria de negociar as condições de pagamento.',15),
 msg('m8','demo-t2','ai','Assistente - Atendimento','Vou encaminhar ao Financeiro para que a equipe confira as condições e dê continuidade.',10),
 msg('m9','demo-t3','client','Isabela','Preciso de um orçamento de implantação para a empresa.',25),
 msg('m10','demo-t3','ai','Assistente - Atendimento','Organizei a solicitação para a equipe definir os valores.',18),
 msg('m11','demo-t4','client','Rafael','Preciso de ajuda com a configuração.',33),
 msg('m12','demo-t4','admin','Administrador Demo','Vou conferir a configuração com você.',29,{author_sector:'TECNICO'}),
 msg('m13','demo-t5','client','Clara','Obrigada pela ajuda!',95),
 msg('m14','demo-t6','client','Mateus','Gostaria de conhecer os serviços.',38)
];
const customer=(id,thread,name,company,city,state,reviewed)=>({id,tenant_id:'demo-tenant',display_name:name,full_name:name,person_type:'PJ',company_name:company,trade_name:company,document:'',email:'contato@'+id+'.example.invalid',phone:thread.phone,postal_code:'',address:'',city,state,notes:'Ficha fictícia para demonstração.',reviewed,created_at:thread.created_at,updated_at:thread.updated_at});
const demoCustomers=[
 customer('demo-c1',demoThreads[0],'Marina Demo','Aurora Studio','São Paulo','SP',false),
 customer('demo-c2',demoThreads[1],'Gabriel Demo','Horizonte Comércio','Campinas','SP',true),
 customer('demo-c3',demoThreads[2],'Isabela Demo','Nexo Projetos','Curitiba','PR',false)
];
const demoProposals=[
 {id:'demo-p1',tenant_id:'demo-tenant',thread_id:'demo-t2',customer_profile_id:'demo-c2',customer_name:'Horizonte Comércio',title:'Implantação de atendimento inteligente',scope:'Configuração inicial do assistente, catálogo de serviços, organização das filas e treinamento da equipe.',price:1500,recurring_price:399.90,payment_terms:'A combinar com o Financeiro.',delivery_terms:'Após aprovação e validação da integração.',status:'PRICED',created_at:stamp(100),updated_at:stamp(24)},
 {id:'demo-p2',tenant_id:'demo-tenant',thread_id:'demo-t3',customer_profile_id:'demo-c3',customer_name:'Nexo Projetos',title:'Automação de atendimento comercial',scope:'Triagem de clientes, cadastro comercial, rascunhos de propostas e encaminhamento por setor.',price:null,recurring_price:null,payment_terms:'',delivery_terms:'',status:'DRAFT',created_at:stamp(30),updated_at:stamp(18)}
];
const demoTables={luiza_threads:demoThreads,luiza_messages:demoMessages,exe_customers:demoCustomers,exe_proposals:demoProposals,luiza_events:[{id:'e1',thread_id:'demo-t2',actor_name:'Assistente',event_type:'proposal_sent',detail:'Proposta enviada para conferência (exemplo).',created_at:stamp(24)},{id:'e2',thread_id:'demo-t2',actor_name:'Assistente',event_type:'transfer',detail:'Encaminhamento ao Financeiro (exemplo).',created_at:stamp(10)}]};
function demoFilter(x,key,condition){
 const v=x[key],s=String(condition);
 if(s.startsWith('eq.'))return String(v)===s.slice(3);
 if(s==='is.null')return v==null;
 if(s==='not.is.null')return v!=null;
 if(s.startsWith('in.(')||s.startsWith('not.in.(')){const negate=s.startsWith('not.');const set=s.slice(negate?8:4,-1).split(',');return negate?!set.includes(String(v)):set.includes(String(v))}
 return true;
}
function demoRows(table,params={},paginate=true){
 let rows=(demoTables[table]||[]).filter(x=>Object.entries(params).every(([k,v])=>['select','limit','offset','order'].includes(k)||demoFilter(x,k,v)));
 if(params.order){const fields=params.order.split(',');rows=rows.slice().sort((a,b)=>{for(const item of fields){const [k,d]=item.split('.');const c=String(a[k]??'').localeCompare(String(b[k]??''));if(c)return d==='desc'?-c:c;}return 0})}
 if(paginate)rows=rows.slice(Number(params.offset||0),params.limit===undefined?undefined:Number(params.offset||0)+Number(params.limit));
 return JSON.parse(JSON.stringify(rows));
}
async function list(t,params){return demoRows(t,params)}
async function count(t,params={}){return demoRows(t,params,false).length}
async function write(){throw Error('Demonstração de leitura: nenhuma alteração real é gravada.')}
async function request(){throw Error('Demonstração isolada: não há acesso à rede.')}
async function localApi(){throw Error('Demonstração isolada: mensagens reais e chamadas de IA estão desativadas.')}
async function rpc(name,args={}){
 if(name==='exe_proposal_delivery_states')return [{id:'demo-p1',state:'READ'},{id:'demo-p2',state:'NOT_REQUESTED'}];
 if(name==='luiza_worker_status')return {assistant_name:'Assistente',assistant_title:'Atendimento',ai_enabled:true,auto_whatsapp_enabled:true,worker_enabled:true,worker_state:'idle',queued:0,running:0,job_state:null};
 throw Error('Demonstração de leitura: nenhuma mensagem, transferência ou alteração real é executada.');
}
function logout(){window.location.href='/demo.html?view=dashboard'}
function renderWhatsAppPhoto(parent){add(parent,'small','Anexos reais não são disponibilizados na demonstração.','sub')}


if(window.parent && window.parent!==window){
 window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='exe-preview-size')return;
  const width=event.data.width;
  if(!Number.isInteger(width)||width<200||width>4096)return;
  document.body.style.setProperty('--preview-width',width+'px');
  document.body.classList.toggle('narrow-preview',width<=440);
 });
}

function clearReferenceReads(){}

let sidebarStatusAt=0,sidebarStatusBusy=false;
let currentHealth=null,notifiedKey='',monitorTimer=null;
function resetMonitor(){
 clearInterval(monitorTimer);monitorTimer=null;currentHealth=null;notifiedKey='';
}
function notificationKey(){return 'exe:ops:'+me.tenant_id+':'+me.user_id}
function canNotify(){try{return 'Notification' in window&&Notification.permission==='granted'&&localStorage.getItem(notificationKey())==='yes'}catch{return false}}
function monitorText(h){
 const problem={disabled:'Processador desativado.',worker:'Falha no processamento.',openai:'Falha na geração de respostas pela OpenAI.',coexy:'Falha na integração com a Coexy.',coexy_402:'A Coexy recusou o acesso (402). Confira o plano e os limites com o provedor.',offline:'Não foi possível atualizar o monitor.'}[h.problem];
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
const workerLabels={not_configured:'Serviço indisponível',unavailable:'Integração indisponível',disabled:'Processador desativado',accepted:'Envio confirmado',empty:'Fila sem pendências',cancelled:'Atendimento interrompido',unconfirmed:'Envio não confirmado',error:'Falha no processador',idle:'Aguardando processamento'};
async function refreshAiSidebar(force=false){
 const pane=$('ai-side-status');
 if(!isStaff()){pane.hidden=true;return}
 if(sidebarStatusBusy||(!force&&Date.now()-sidebarStatusAt<30000))return;
 const user=me.user_id;sidebarStatusBusy=true;sidebarStatusAt=Date.now();
 try{
  const s=await rpc('luiza_worker_status',{p_thread:null});if(!me||me.user_id!==user)return;
  if(isAdmin()&&s.health)updateMonitor(s.health);
  assistantName=s.assistant_name||'Luiza';assistantTitle=s.assistant_title||'Atendimento';
  clear(pane);pane.hidden=false;
  const head=add(pane,'div',null,'ai-side-head');const img=add(head,'img');img.src='/brand-v4.webp';img.alt='';
  const body=add(head,'div');add(body,'strong',assistantName+' · '+assistantTitle);add(body,'small',s.ai_enabled&&s.auto_whatsapp_enabled?'WhatsApp automático ativo':'Automação WhatsApp desativada');
  const status=add(pane,'div',workerLabels[s.worker_state]||'Processador: estado não confirmado','ai-worker-label');status.classList.toggle('problem',['not_configured','unavailable','error','unconfirmed','disabled'].includes(s.worker_state)||!s.worker_enabled);
  if(s.worker_state==='unavailable')add(pane,'small','WhatsApp temporariamente indisponível. A fila será retomada automaticamente.');
  if(Number(s.queued)>0)add(pane,'small',String(s.queued)+' resposta(s) aguardando processamento.');
  if(isAdmin()&&s.health&&monitorText(s.health))btn(pane,'Revisar alertas ('+(s.health.attention_count||1)+')',()=>go('dashboard'),'ghost');
  if(isAdmin()){const edit=btn(pane,'Configurar assistente',()=>go('luiza'),'ghost');edit.setAttribute('aria-label','Configurar automação')}
 }catch{if(me?.user_id===user){if(isAdmin())updateMonitor({problem:'offline'});clear(pane);pane.hidden=false;add(pane,'small','Estado da IA indisponível.')}}finally{sidebarStatusBusy=false}
}

function navigationGroups(){return isAdmin()?[['CENTRAL DE OPERAÇÕES',['dashboard','chat','history']],['GESTÃO COMERCIAL',['crm','proposals','products','services','stock']],['AUTOMAÇÃO',['luiza','knowledge']],['MINHA EMPRESA',['sectors','team','clients','profile']]]:me.role==='team'?[['CENTRAL DE OPERAÇÕES',['dashboard','chat','history']],['CONHECIMENTO',[...(canCRM()?['crm','proposals']:[]),'products','services','knowledge','profile']]]:[['MEU ATENDIMENTO',['chat','history','profile']]]}
function buildNav(){
 clearInterval(monitorTimer);
 if(isAdmin()&&!document.body.classList.contains('exe-demo'))monitorTimer=setInterval(()=>{if(isAdmin())void refreshAiSidebar(true)},30000);
 $('top-account-name').textContent=me.display_name;
 const p=$('profile');clear(p);if(staffPhotos&&['admin','team'].includes(me.role))staffPhotos.avatar(p,me.user_id,me.display_name);else add(p,'div',me.display_name[0]?.toUpperCase()||'E','avatar');const a=add(p,'div');add(a,'strong',me.display_name);add(a,'small',me.role==='team'?labelSector(me.sector):labels[me.role]);
 const label=$('sidebar').querySelector('.workspace-label span');if(label)label.textContent=currentCompanyName||'CENTRAL DE OPERAÇÕES';
 const n=$('nav');clear(n);const groups=navigationGroups();sidebarStatusAt=0;refreshAiSidebar();
 for(const [name,items]of groups){add(n,'div',name,'nav-group');for(const key of items){if(!demoViews.includes(key))continue;const b=btn(n,'',()=>go(key),'nav-button');b.dataset.page=key;b.title=pages[key][1];b.setAttribute('aria-label',pages[key][1]);b.append(icon(key));add(b,'span',me.role==='client'&&key==='chat'?'Meu chat':pages[key][1])}}
}
function setMenu(open){const sidebar=$('sidebar'),trigger=$('menu-open');sidebar.classList.toggle('open',open);$('menu-overlay').hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open&&matchMedia('(max-width:800px)').matches)$('menu-close').focus();else if(!open&&sidebar.contains(document.activeElement)&&matchMedia('(max-width:800px)').matches)trigger.focus()}
function go(v,thread=null,forceNav=false){if(!demoViews.includes(v)){note('Disponível no painel completo.');return;}if(!me||!navigationGroups().some(([,items])=>items.includes(v)))return;view=v;selected=thread;if(forceNav)buildNav();setMenu(false);render()}
$('refresh').onclick=()=>{clearReferenceReads();render()};
$('global-search').onsubmit=e=>{e.preventDefault();if(!me)return;initialSearch=$('global-query').value.trim();go('chat')};
document.addEventListener('keydown',e=>{if(me&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&$('global-query').getClientRects().length){e.preventDefault();$('global-query').focus()}});
function setCompact(value){$('shell').classList.toggle('compact-nav',value);$('nav-compact').setAttribute('aria-pressed',String(value));$('nav-compact').setAttribute('aria-label',value?'Expandir menu':'Recolher menu');$('nav-compact').title=value?'Expandir menu':'Recolher menu';try{localStorage.setItem('exe-nav-compact',value?'1':'0')}catch{}}
try{setCompact(localStorage.getItem('exe-nav-compact')==='1')}catch{}
$('nav-compact').onclick=()=>setCompact(!$('shell').classList.contains('compact-nav'));
$('menu-open').onclick=()=>setMenu(true);$('menu-close').onclick=()=>setMenu(false);$('menu-overlay').onclick=()=>setMenu(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});
for(const [id,name,label]of [['menu-open','menu',null],['nav-compact','menu',null],['menu-close','close',null],['refresh','refresh','Atualizar'],['logout','logout','Sair da conta']]){const b=$(id);b.replaceChildren(icon(name));if(label)add(b,'span',label);}
$('password-toggle').onclick=()=>{const p=$('password'),b=$('password-toggle'),show=p.type==='password';p.type=show?'text':'password';b.textContent=show?'Ocultar':'Mostrar';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha')};
async function render(){if(!me)return;void staffPhotos?.refresh();clearInterval(chatRefresh);chatRefresh=null;const ticket=++rev;const cur=view;$('shell').classList.toggle('chat-active',cur==='chat'||cur==='history');note('');$('title').textContent=me.role==='client'&&cur==='chat'?'Meu atendimento':pages[cur][1];$('subtitle').textContent=pages[cur][2];document.querySelectorAll('.nav-button').forEach(b=>{const active=b.dataset.page===cur;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});$('breadcrumb').textContent=me.role==='client'?'PORTAL DO CLIENTE':'CENTRAL DE OPERAÇÕES · '+(currentCompanyName||'MINHA EMPRESA');$('global-search').hidden=false;const root=el('div');empty(root,'Carregando informações…');$('content').replaceChildren(root);const fresh=el('div');try{if(cur==='dashboard'){$('content').replaceChildren(fresh);await dashboard(fresh,ticket)}else if(cur==='chat'||cur==='history')await chat(fresh,cur==='history',ticket);else if(cur==='products'||cur==='services')await catalog(fresh,cur==='products'?'product':'service');else if(cur==='proposals')await proposalsPage(fresh);else if(cur==='crm')await customersPage(fresh);else if(cur==='stock')await stock(fresh);else if(cur==='knowledge')await knowledge(fresh);else if(cur==='sectors')await sectors(fresh);else if(cur==='team'||cur==='clients')await accounts(fresh,cur==='team'?'team':'client');else if(cur==='luiza')await prefs(fresh);else if(cur==='legacy')await legacy(fresh);else profile(fresh);if(rev===ticket&&cur!=='dashboard'){$('content').replaceChildren(fresh);staffPhotos?.repaint()}}catch(e){if(rev===ticket){note(error(e));clear($('content'));empty($('content'),'Não foi possível carregar esta página.')}}}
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
 const jobs=metrics.map(([title,name,filters])=>{
  const c=add(g,'div',null,'card metric-card');const i=add(c,'div',null,'metric-icon');i.append(icon(name));add(c,'small',title);
  const value=add(c,'div','…','metric');value.setAttribute('aria-busy','true');
  return count('luiza_threads',filters).then(n=>{
   if(!current())return;
   value.textContent=String(n);value.setAttribute('aria-busy','false');
  },()=>{
   if(!current())return;
   value.textContent='—';value.title='Indicador indisponível. Use Atualizar para tentar novamente.';value.setAttribute('aria-label',title+': indisponível');value.setAttribute('aria-busy','false');
  });
 });
 if(typeof mountMonitor==='function')mountMonitor(p);
 const recent=box(p,'Atendimentos recentes','Histórico atualizado a partir do banco de dados da empresa.');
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
  clear(headInfo);add(headInfo,'h2',staff?t.customer_name:t.subject);const assigned=staff&&staffPhotos&&t.assigned_to;add(headInfo,'small',labelSector(t.sector)+' · '+(assigned?(stateNames[t.status]||t.status):state(t)));if(assigned){const responsible=staffPhotos.person(headInfo,t.assigned_to,t.assigned_name||'Atendente');responsible.title='Responsável pelo atendimento';}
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
  for(const [k,v]of [['Assunto',t.subject],['Canal',t.channel==='whatsapp'?'WhatsApp':'Chat web'],['Setor',labelSector(t.sector)],['Situação',stateNames[t.status]],['Responsável',t.assigned_name||(t.sector==='ATENDIMENTO'?assistantName:waitingSector(t)?assistantName+' · aguardando setor':'Não atribuído')],['Criado em',dt(t.created_at)]]){const r=add(ctx,'div',null,'row');add(r,'small',k);if(k==='Responsável'&&staff&&staffPhotos&&t.assigned_to)staffPhotos.person(r,t.assigned_to,t.assigned_name||'Atendente');else add(r,'strong',v||'—')}
  const controls=add(ctx,'div',null,'context-actions');
  if(canCRM()){btn(controls,'Cadastro do cliente',()=>go('crm',t.id),'secondary');btn(controls,'Proposta comercial',()=>go('proposals',t.id),'secondary')}
  if(canClaim)add(controls,'p','O assistente continua disponível até um atendente assumir.','sub');
  if(!ended&&(owner||(isAdmin()&&!t.assigned_to))){const opts=sectorsList.filter(([code])=>code!==t.sector);const s=select(controls,'Transferir para',opts,opts[0]?.[0]);btn(controls,'Transferir',()=>route('transfer',s.value),'secondary');if(t.sector!=='ATENDIMENTO'||owner)btn(controls,'Devolver à automação',()=>route('return_ai'),'ghost')}
  if(!ended&&t.sector!=='ATENDIMENTO'&&t.assigned_to&&(owner||isAdmin()))btn(controls,'Liberar conversa',()=>route('release'),'ghost');
  if(owner){
   btn(controls,'Concluir atendimento',()=>route('resolve'),'secondary');
   btn(controls,'Encerrar atendimento',()=>route('close'),'ghost');
   add(controls,'p','As duas opções avisam o cliente e movem o chat para o histórico.','sub');
  }
  if(staff&&t.status==='WAITING')add(controls,'p','Se o cliente não responder em 2 horas, o atendimento será encerrado automaticamente.','sub');
  if(ended&&(isAdmin()||(eligible(t)&&t.assigned_to===me.user_id)))btn(controls,'Reabrir atendimento',()=>route('reopen'),'secondary');
  if(!ended&&t.channel==='whatsapp'&&canCRM()&&typeof edOrderPanel==='function')void edOrderPanel(ctx,t,async()=>{if(selected===t.id){signature='';await updateThread()}},section=>{
   if(selected!==t.id||!section.isConnected)return;
   const line=add(noticeArea,'div',null,'claim-banner');
   add(line,'strong','Pix informado · download pendente');
   btn(line,'Revisar Pix',()=>{setDetails(true);section.scrollIntoView({block:'start'})},'primary');
  });
  add(ctx,'h3','Histórico de movimentações');if(!events.length)add(ctx,'p','Nenhuma movimentação.','sub');
  for(const x of events){const ev=add(ctx,'div',null,'event');add(ev,'strong',x.actor_name);add(ev,'div',x.detail);add(ev,'small',dt(x.created_at))}
 }
 async function route(action,sector=null){
  const id=selected;if(!id||routeBusy)return;routeBusy=true;
  try{await rpc('luiza_route_thread',{p_thread:id,p_action:action,p_sector:sector});await fetchList();if(selected===id){signature='';await updateThread()}note(action==='resolve'?'Atendimento concluído.':action==='close'?'Atendimento encerrado.':'Atendimento atualizado.')}catch(e){note(error(e));signature='';await updateThread()}finally{routeBusy=false}
 }
 function showAiProgress(t,s){if(!aiProgress)return;clear(aiProgress);aiProgress.hidden=true;if(!staff||!s||t.channel!=='whatsapp'||closed(t)||t.assigned_to||!((t.sector==='ATENDIMENTO'&&!t.ai_paused)||waitingSector(t))||!s.ai_enabled||!s.auto_whatsapp_enabled)return;const state=s.job_state;if(state!=='QUEUED'&&state!=='RUNNING'&&state!=='FAILED')return;aiProgress.hidden=false;const avatar=add(aiProgress,'img');avatar.src='/brand-v4.webp';avatar.alt='';const missing=['not_configured','unavailable','error','disabled'].includes(s.worker_state);add(aiProgress,'span',state==='FAILED'?(s.review_required?'Resposta retida após 15 min. Confira o histórico e assuma a conversa.':'Envio não confirmado. Revise o histórico antes de responder.'):missing?assistantName+' · serviço indisponível':state==='RUNNING'?assistantName+' · processando resposta':assistantName+' · resposta na fila');aiProgress.classList.toggle('processing',state==='RUNNING'&&!missing)}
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
    const heading=m.internal?'NOTA INTERNA — '+m.author_name:m.author_role==='system'?'Atendimento':m.wa_origin==='history'&&m.author_role!=='client'?'Empresa - histórico':m.author_role==='ai'?(m.author_name==='Luiza'?'Luiza - Atendimento':m.author_name||'Assistente virtual'):m.author_role==='client'?m.author_name.toUpperCase():m.author_name==='Lucas - CEO'?m.author_name:(labelSector(m.author_sector)||'Equipe').toUpperCase()+' — '+m.author_name;
    add(item,'strong',heading);if(m.wa_image_id){renderWhatsAppPhoto(item,m,()=>rev===revision&&selected===id&&serial===epoch);const caption=m.body.replace(/^\[Imagem\]\s*/,'');if(caption)add(item,'div',caption,'body')}else add(item,'div',m.body,'body');const foot=add(item,'div',null,'bubble-footer');add(foot,'time',dt(m.created_at).split(',').at(-1)?.trim()||'');if(m.wa_status&&m.author_role!=='client'){const titles={accepted:'Aceita',sent:'Enviada',delivered:'Entregue',read:'Lida',failed:'Falhou'};const tick=add(foot,'span',m.wa_status==='read'||m.wa_status==='delivered'?'✓✓':m.wa_status==='sent'?'✓':m.wa_status==='failed'?'!':'○','message-state '+m.wa_status);tick.title=titles[m.wa_status]||m.wa_status;tick.setAttribute('aria-label',tick.title)}if(m.wa_origin==='history')add(foot,'small','Histórico importado')
   }
   if(!msg.rows.length)empty(messagesPanel,'Nenhuma mensagem registrada.');
   if(older)messagesPanel.scrollTop=Math.max(0,messagesPanel.scrollHeight-before+top);else if(near)messagesPanel.scrollTop=messagesPanel.scrollHeight;else messagesPanel.scrollTop=top;showContext(current,events)
  }catch(e){if(rev===revision)note(error(e))}finally{refreshing=false}
 }
 await fetchList();
 if(staff&&selected&&rev===revision&&!threads.some(t=>t.id===selected)){
  const target=selected;
  const direct=await list('luiza_threads',{select:columns,...scope(),id:'eq.'+target,limit:'1'});
  if(rev===revision&&target===selected&&direct[0])threads.unshift(direct[0]);
 }
 if(rev!==revision)return;
 if(selected&&threads.some(t=>t.id===selected))await openThread(selected);else placeholder();
 if(rev===revision)chatRefresh=setInterval(async()=>{void refreshAiSidebar();if(!me||rev!==revision||document.hidden||busy||routeBusy)return;void staffPhotos?.refresh();try{await fetchList();if(selected)await updateThread()}catch(e){note(error(e))}},5000);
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



me=demoIdentity;currentCompanyName='Empresa demonstrativa';assistantName='Assistente';assistantTitle='Atendimento';$('login').remove();$('shell').hidden=false;const start=new URLSearchParams(location.search).get('view');const route=demoViews.includes(start)?start:'dashboard';go(route,route==='chat'?'demo-t1':null,true);
