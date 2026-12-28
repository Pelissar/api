(()=>{
 'use strict';
 const id='G-2YY1R2ZK4Q',key='exeai.analytics.v1';
 if(location.hostname!=='exeai.com.br'||location.hash.includes('access_token')||/[?&](code|token|token_hash)=/.test(location.search))return;
 const footer=document.querySelector('footer');if(!footer)return;
 let preference='',started=false;
 try{preference=localStorage.getItem(key)||''}catch{}
 function gtag(){(window.dataLayer=window.dataLayer||[]).push(arguments)}
 function enable(){
  if(started||preference!=='allow'||navigator.globalPrivacyControl)return;
  started=true;
  gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  gtag('js',new Date());
  gtag('config',id,{page_location:location.origin+location.pathname,page_referrer:'',allow_google_signals:false,allow_ad_personalization_signals:false});
  const script=document.createElement('script');script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+id;document.head.append(script);
 }
 function track(name){
  if(started&&preference==='allow')gtag('event',name,{send_to:id,transport_type:'beacon'});
 }
 const panel=document.createElement('section');panel.className='prefs';panel.setAttribute('aria-label','Métricas opcionais');
 const info=document.createElement('p');info.textContent='A EXE AI pode medir visitas e cliques para melhorar o site? Você pode mudar sua escolha a qualquer momento. ';
 const more=document.createElement('a');more.href='/#dados';more.textContent='Privacidade';info.append(more);panel.append(info);
 function button(parent,label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;parent.append(b);return b}
 function choose(value){
  preference=value;panel.hidden=true;
  try{localStorage.setItem(key,value)}catch{}
  window['ga-disable-'+id]=value!=='allow';
  if(value==='allow'){enable();return}
  if(started)gtag('consent','update',{analytics_storage:'denied'});
  for(const part of document.cookie.split(';')){
   const name=part.split('=')[0].trim();
   if(/^_ga($|_)/.test(name))for(const domain of ['','; Domain=exeai.com.br'])document.cookie=name+'=; Max-Age=0; Path=/'+domain;
  }
 }
 const reject=button(panel,'Recusar',()=>choose('deny'));button(panel,'Aceitar métricas',()=>choose('allow'));
 panel.hidden=!!preference||!!navigator.globalPrivacyControl;
 if(!navigator.globalPrivacyControl){
  const host=footer.querySelector('.footer-inner')||footer;
  const settings=button(host,'Preferências de métricas',()=>{panel.hidden=false;reject.focus()});settings.className='choice';
  footer.before(panel);
 }
 enable();
 document.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(link?.hostname==='wa.me')track(link.closest('#plan-list')?'plan_contact':'whatsapp_click');
  if(link?.hash==='#produto'||link?.classList.contains('stage-open'))track('open_demo');
  if(link?.hash==='#planos'||link?.pathname==='/planos/')track('view_plans');
  if(e.target.closest('[data-demo-view]'))track('demo_tab');
 },true);
 document.querySelector('#custom-plan')?.addEventListener('submit',()=>track('custom_plan'),true);
 document.querySelector('#contact-form')?.addEventListener('submit',()=>track('request_demo'),true);
})();
