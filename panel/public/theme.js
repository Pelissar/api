'use strict';
(function(){
 const root=document.documentElement,key='luiza-ai-theme';
 let chosen='dark';
 try{const saved=localStorage.getItem(key);if(saved==='light'||saved==='dark')chosen=saved}catch{}
 function apply(value){
  chosen=value;root.dataset.theme=value;
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=value==='light'?'#edf2fb':'#070b19';
  document.querySelectorAll('[data-theme-toggle]').forEach(b=>{
   const light=value==='light';b.setAttribute('aria-pressed',String(light));b.setAttribute('aria-label',light?'Ativar tema escuro':'Ativar tema claro');
   const label=b.querySelector('[data-theme-label]');if(label)label.textContent=light?'Escuro':'Claro';
  });
 }
 apply(chosen);
 document.addEventListener('DOMContentLoaded',()=>{apply(chosen);document.querySelectorAll('[data-theme-toggle]').forEach(b=>b.addEventListener('click',()=>{apply(chosen==='light'?'dark':'light');try{localStorage.setItem(key,chosen)}catch{}}))});
})();
