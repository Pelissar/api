'use strict';
// Only the public commercial plan catalogue is fetched from Supabase.
const url='https://zbqyqdabnsgptgnffoum.supabase.co';
const key='sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY';
const container=document.getElementById('plan-list');
const format=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const count=new Intl.NumberFormat('pt-BR');
function make(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n}
function contactUrl(text){return 'https://wa.me/5518920087819?text='+encodeURIComponent(text)}
function contact(text){const a=make('a','button dark-button','Solicitar proposta ↗');a.href=contactUrl(text);a.target='_blank';a.rel='noopener noreferrer';return a}
function message(title,description){const p=make('article','plan loading');p.append(make('h3','',title),make('p','',description),contact('Olá! Quero conhecer os planos da EXE AI.'));container.replaceChildren(p)}
function render(plans){
 if(!Array.isArray(plans)||!plans.length){message('Planos sob consulta','Nossa equipe pode preparar uma proposta de acordo com sua necessidade.');return}
 const nodes=[],catalog=[];
 for(const x of plans.slice(0,100)){
  if(!x||typeof x.name!=='string'||!x.name.trim()||x.name.length>80||x.monthly_price===null||x.monthly_price===''||!Number.isFinite(Number(x.monthly_price))||Number(x.monthly_price)<0||!Number.isInteger(x.monthly_replies)||x.monthly_replies<1||x.monthly_replies>1000000)continue;
  const p=make('article','plan'+(x.featured===true?' featured':''));
  p.id='tier-'+catalog.length;
  p.append(make('div','plan-top',({Essencial:'ATENDIMENTO',Profissional:'VENDAS E CRM',Empresarial:'AUTOMAÇÃO E PÓS-VENDA'})[x.name]||'EXE AI'),make('h3','',x.name),make('p','summary',typeof x.summary==='string'?x.summary.slice(0,600):'Atendimento inteligente para empresas.'));
  const price=make('div','price',format.format(Number(x.monthly_price)));price.append(make('small','','/ mês'));p.append(price,make('div','quota',count.format(x.monthly_replies)+' respostas IA/mês · referência comercial'));
  const benefits=make('ul');for(const benefit of (Array.isArray(x.features)?x.features:[]).slice(0,16)){if(typeof benefit==='string')benefits.append(make('li','',benefit.slice(0,400)))}
  const link=contact('Olá! Tenho interesse no plano '+x.name+' da EXE AI. Quero confirmar condições e receber uma proposta.');link.textContent='Quero o '+x.name+' ↗';if(x.featured===true)link.className='button primary';p.append(benefits,link);nodes.push(p);catalog.push(x);
 }
 if(nodes.length){container.replaceChildren(...nodes);comparePlans(catalog);
 const notice=document.querySelector('#reference-date');
 if(notice)notice.textContent='Catálogo comercial atualizado. Confirme implantação, conexão, tarifas e excedentes na proposta.';}else message('Planos sob consulta','Solicite uma proposta personalizada.');
}
async function load(){try{const query=new URLSearchParams({select:'name,summary,monthly_price,monthly_replies,features,featured',active:'eq.true',order:'display_order.asc,name.asc',limit:'100'});const res=await fetch(url+'/rest/v1/exe_plans?'+query,{headers:{apikey:key,Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(9000),redirect:'error'});if(!res.ok)throw Error('catalog_unavailable');render(await res.json())}catch{message('Consulte os planos com nossa equipe','Não foi possível carregar o catálogo neste momento.')}finally{container.setAttribute('aria-busy','false')}}
if(container)void load();
const demoFrame=document.getElementById('product-demo'),tabs=[...document.querySelectorAll('[data-demo-view]')];
const demoViews=new Set(['dashboard','chat','crm','proposals']);
if(demoFrame && demoFrame.dataset.src){
 const mount=()=>{if(!demoFrame.hasAttribute('src'))demoFrame.src=demoFrame.dataset.src};
 if('IntersectionObserver' in window){
  const lazy=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){lazy.disconnect();mount()}},{rootMargin:'240px'});
  lazy.observe(demoFrame)
 }else mount();
}
if(demoFrame){let active='dashboard';for(const tab of tabs){tab.addEventListener('click',()=>{const view=tab.dataset.demoView;if(!demoViews.has(view)||(view===active&&demoFrame.hasAttribute("src")))return;active=view;for(const x of tabs){const yes=x===tab;x.classList.toggle('active',yes);x.setAttribute('aria-pressed',String(yes))}demoFrame.parentElement.classList.add('switching');demoFrame.src='/demo.html?view='+view;document.querySelector('.stage-open').href=demoFrame.src;})}demoFrame.addEventListener('load',()=>demoFrame.parentElement.classList.remove('switching'));}
const menu=document.getElementById('menu-toggle'),nav=document.getElementById('primary-nav');
function closeMenu(){nav?.classList.remove('open');menu?.setAttribute('aria-expanded','false')}
menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});nav?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('open')){closeMenu();menu.focus()}});
const motion=document.getElementById('motion-toggle'),motionMedia=matchMedia('(prefers-reduced-motion: reduce)');
let paused=motionMedia.matches;function syncMotion(){document.documentElement.classList.toggle('motion-paused',paused);if(motion){motion.setAttribute('aria-pressed',String(paused));motion.textContent=paused?'Ativar animações':'Pausar animações'}}
syncMotion();motion?.addEventListener('click',()=>{paused=!paused;syncMotion()});motionMedia.addEventListener?.('change',e=>{paused=e.matches;syncMotion()});
if(!motionMedia.matches&&'IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}},{threshold:.08});for(const section of document.querySelectorAll('.reveal-section'))observer.observe(section);document.documentElement.classList.add('motion-ready')}
const lead=document.getElementById('contact-form');
lead?.addEventListener('submit',e=>{e.preventDefault();const segment=document.getElementById('segment').value,interest=document.getElementById('interest').value;const text=['Olá! Quero conhecer a EXE AI.',segment?'Segmento: '+segment:null,'Interesse: '+interest,'Gostaria de conversar sobre implantação e planos.'].filter(Boolean).join('\n');window.location.assign(contactUrl(text))});


function staffLimit(plan){
 const label=plan.features?.find?.(f=>typeof f==='string'&&/^Até \d+ atendentes?$/.test(f));
 return label?Number(label.split(' ')[1]):0
}
function choosePlan(plans,included,people,replies,feature){
 return plans.filter(p=>staffLimit(p)>=people&&p.monthly_replies>=replies&&(!feature||included.get(p.name).has(feature))).sort((a,b)=>a.monthly_price-b.monthly_price)[0]
}
function planGuide(plans,included,features){
 const host=document.getElementById('plan-list');
 if(!plans.every(staffLimit))return;
 const form=make('form','tier-guide');
 form.append(make('h3','','Qual é o menor plano que atende sua empresa?'),make('p','','Informe a equipe sem contar o administrador. Para estimar o volume, multiplique as conversas mensais pelas respostas da IA em cada uma.'));
 const fields=make('div','tier-fields');
 function number(title,placeholder,min){
  const label=make('label','',title),input=make('input');
  input.type='number';input.inputMode='numeric';input.placeholder=placeholder;input.min=min;input.step=1;input.required=true;label.append(input);fields.append(label);return input
 }
 const people=number('Atendentes','Ex. 2',1),replies=number('Respostas de IA por mês','Ex. 1500',0);
 const label=make('label','','Recurso indispensável'),select=make('select');
 select.add(new Option('Atendimento básico',''));
 for(const item of features)if(!item.startsWith('Tudo do ')&&!plans.every(p=>included.get(p.name).has(item)))select.add(new Option(item,item));
 label.append(select);fields.append(label);
 const button=make('button','button dark-button','Ver indicação');button.type='submit';fields.append(button);
 const result=make('div','tier-result');result.setAttribute('role','status');
 form.append(fields,result);host.before(form);
 form.oninput=()=>result.replaceChildren();
 form.onsubmit=e=>{
  e.preventDefault();
  const p=choosePlan(plans,included,people.valueAsNumber,replies.valueAsNumber,select.value);
  const a=make('a','',p?'Ver '+p.name+' ↓':'Montar proposta ↓');
  a.href=p?'#tier-'+plans.indexOf(p):'#personalizado';
  result.replaceChildren(make('strong','',p?p.name+' · '+format.format(p.monthly_price)+'/mês':'Personalizado · sob consulta'),make('span','',p?'Até '+staffLimit(p)+' atendente'+(staffLimit(p)>1?'s':'')+' e '+count.format(p.monthly_replies)+' respostas de IA por mês.':'A combinação solicitada ultrapassa os limites dos planos disponíveis.'),a)
 }
}

function comparePlans(plans){
 if(plans.length<2)return;
 const table=make('table'), head=make('tr');
 for(const label of ['Plano',...plans.map(p=>p.name),'Personalizado']){
  const th=make('th','',label);th.scope='col';head.append(th)
 }
 table.append(head);
 function row(label,values){
  const tr=make('tr'),th=make('th','',label);th.scope='row';tr.append(th);
  for(const value of values)tr.append(make('td','',value));
  tr.append(make('td','',label==='Mensalidade'?'Sob consulta':'A definir na proposta'));table.append(tr)
 }
 row('Mensalidade',plans.map(p=>format.format(Number(p.monthly_price))));
 row('Respostas de IA por mês',plans.map(p=>count.format(p.monthly_replies)));
 if(plans.every(staffLimit))row('Atendentes além do administrador',plans.map(p=>'Até '+staffLimit(p)));
 row('Custo por 1.000 respostas¹',plans.map(p=>format.format(1000*p.monthly_price/p.monthly_replies)));
 function benefits(plan,seen=new Set()){
  const items=new Set();
  if(!plan||seen.has(plan))return items;
  seen.add(plan);
  for(const value of Array.isArray(plan.features)?plan.features.slice(0,16):[]){
   if(typeof value!=='string')continue;
   const label=value.trim().slice(0,400);
   if(label.startsWith('Tudo do ')){
    for(const inherited of benefits(plans.find(p=>p.name===label.slice(8)),seen))items.add(inherited)
   }else if(!/^Até \d+ atendentes?$/.test(label))items.add(label)
  }
  return items
 }
 const included=new Map(plans.map(p=>[p.name,benefits(p)]));
 const features=new Set([...included.values()].flatMap(set=>[...set]));
 for(const item of features)row(item,plans.map(p=>included.get(p.name).has(item)?'Incluído':'Não incluído'));
 planGuide(plans,included,features);
 table.createCaption().textContent='¹ Média com uso total da franquia mensal. Não representa o preço de respostas excedentes.';
 document.getElementById('matrix').replaceChildren(table);
 document.getElementById('compare').hidden=false;
}
if(document.getElementById("industry")){
const industry=document.getElementById('industry');
function example(){
 Array.from(document.getElementById('examples').children).forEach((article,i)=>article.hidden=i!==industry.selectedIndex)
}
industry.onchange=example;example();
document.getElementById('discuss').onclick=()=>{document.getElementById('segment').value=industry.value};
const inputs=Array.from(document.querySelectorAll('.fields input'));
const hours=document.getElementById('hours'),individual=document.getElementById('per-person');
const decimal=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2});
function estimate(){
 if(inputs.some(input=>!input.value||!input.validity.valid)){
  hours.textContent='—';individual.textContent='Confira os valores destacados.';return
 }
 const [volume,people,minutes,percent]=inputs.map(input=>input.valueAsNumber);
 const total=volume*minutes*percent/6000;
 hours.textContent=decimal.format(total)+' h';
 individual.textContent=decimal.format(total/people)+' h por atendente';
}
inputs.forEach(input=>{input.required=true;input.oninput=estimate});estimate();
function openTerms(){
 if(['#dados','#condicoes'].includes(location.hash))document.getElementById(location.hash.slice(1)).open=true
}
window.addEventListener('hashchange',openTerms);openTerms();
const floating=document.querySelector('.mobile-demo');
if('IntersectionObserver' in window){
 const visible=new Set();
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.isIntersecting?visible.add(entry.target):visible.delete(entry.target);
  floating.hidden=visible.size>0
 });
 document.querySelectorAll('.actions,#produto,#contato,.footer').forEach(el=>observer.observe(el))
}

}
// First-party event hook only. No personal fields, chat content or network calls.
function conversion(action){
 window.dispatchEvent(new CustomEvent('exe:conversion',{detail:{action}}));
}
document.addEventListener('click',event=>{
 const link=event.target.closest('a');
 if(!link)return;
 if(link.hostname==='wa.me')conversion(link.closest('#plan-list')?'plan_contact':'direct_contact');
 else if(link.hash==='#produto'||link.classList.contains('stage-open'))conversion('open_demo');
});
lead?.addEventListener('submit',()=>conversion('request_demo'));

// A sandboxed frame may inherit a different zoom level from the storefront.
// Send only the available layout width, never visitor or account information.
if(demoFrame){
 const fitPreview=()=>demoFrame.contentWindow?.postMessage({type:'exe-preview-size',width:demoFrame.clientWidth},'*');
 demoFrame.addEventListener('load',fitPreview);
 if('ResizeObserver' in window)new ResizeObserver(fitPreview).observe(demoFrame);
 fitPreview();
}

document.getElementById('custom-plan')?.addEventListener('submit',event=>{
 event.preventDefault();
 const values=new FormData(event.currentTarget);
 const lines=['Olá! Gostaria de uma proposta para o plano personalizado da EXE AI.'];
 for(const [field,label] of [['area','Segmento'],['people','Atendentes'],['volume','Respostas de IA por mês'],['goal','Necessidades']]){
  const value=String(values.get(field)||'').trim();if(value)lines.push(label+': '+value)
 }
 conversion('custom_plan');window.location.assign(contactUrl(lines.join('\n')));
});
