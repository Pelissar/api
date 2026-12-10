
'use strict';
const url='https://zbqyqdabnsgptgnffoum.supabase.co';
const key='sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY';
const container=document.getElementById('plan-list');
const format=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const count=new Intl.NumberFormat('pt-BR');
function make(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=String(text);return node}
function contact(text){const a=make('a','button dark-button','Solicitar proposta ↗');a.href='https://wa.me/5518920087819?text='+encodeURIComponent(text);a.target='_blank';a.rel='noopener noreferrer';return a}
function message(title,description){const p=make('article','plan loading');p.append(make('h3','',title),make('p','',description),contact('Olá! Quero conhecer os planos da EXE AI.'));container.replaceChildren(p)}
function render(plans){
 if(!Array.isArray(plans)||!plans.length){message('Planos sob consulta','Nossa equipe pode preparar uma proposta de acordo com a sua necessidade.');return}
 const nodes=[];
 for(const x of plans){if(!x||typeof x.name!=='string'||!Number.isFinite(Number(x.monthly_price))||Number(x.monthly_price)<0||!Number.isInteger(x.monthly_replies)||x.monthly_replies<1)continue;
  const p=make('article','plan'+(x.featured?' featured':''));
  p.append(make('div','plan-top',x.featured?'PLANO EM DESTAQUE':'EXE AI'),make('h3','',x.name),make('p','summary',x.summary||'Atendimento inteligente para empresas.'));
  const price=make('div','price',format.format(Number(x.monthly_price)));price.append(make('small','','/ mês'));p.append(price,make('div','quota',count.format(x.monthly_replies)+' respostas IA/mês · referência comercial'));
  const benefits=make('ul');for(const benefit of Array.isArray(x.features)?x.features:[]){if(typeof benefit==='string')benefits.append(make('li','',benefit))}
  const link=contact('Olá! Tenho interesse no plano '+x.name+' da EXE AI. Quero confirmar condições e receber uma proposta.');if(x.featured)link.className='button primary';p.append(benefits,link);nodes.push(p);
 }
 if(nodes.length)container.replaceChildren(...nodes);else message('Planos sob consulta','Solicite uma proposta personalizada.');
}
async function load(){try{const query=new URLSearchParams({select:'name,summary,monthly_price,monthly_replies,features,featured',active:'eq.true',order:'display_order.asc,name.asc'});const res=await fetch(url+'/rest/v1/exe_plans?'+query,{headers:{apikey:key,Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(9000)});if(!res.ok)throw Error('catalog_unavailable');render(await res.json())}catch{message('Consulte os planos com nossa equipe','Não foi possível carregar o catálogo neste momento.');}}
load();

/* Real product exploration. No production customer data enters this frame. */
const demoFrame=document.getElementById('product-demo'),tabs=[...document.querySelectorAll('[data-demo-view]')];
const demoViews=new Set(['dashboard','chat','crm','proposals']);
if(demoFrame){let active='dashboard';for(const tab of tabs){tab.addEventListener('click',()=>{const view=tab.dataset.demoView;if(!demoViews.has(view)||view===active)return;active=view;for(const x of tabs){const yes=x===tab;x.classList.toggle('active',yes);x.setAttribute('aria-pressed',String(yes))}demoFrame.parentElement.classList.add('switching');demoFrame.src='/demo.html?view='+view;})}demoFrame.addEventListener('load',()=>demoFrame.parentElement.classList.remove('switching'));}
const motion=document.getElementById('motion-toggle'),motionMedia=matchMedia('(prefers-reduced-motion: reduce)');
let paused=motionMedia.matches;function syncMotion(){document.documentElement.classList.toggle('motion-paused',paused);if(motion){motion.setAttribute('aria-pressed',String(paused));motion.textContent=paused?'Ativar animações':'Pausar animações'}}
syncMotion();motion?.addEventListener('click',()=>{paused=!paused;syncMotion()});
if(!motionMedia.matches&&'IntersectionObserver' in window){const sections=document.querySelectorAll('.reveal-section');const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}},{threshold:.08});for(const section of sections)observer.observe(section);document.documentElement.classList.add('motion-ready');}
