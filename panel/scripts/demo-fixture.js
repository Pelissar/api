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
