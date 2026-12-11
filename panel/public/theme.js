'use strict';
(function(){
 const root=document.documentElement,key='luiza-ai-theme';
 let chosen='light';
 try{const saved=localStorage.getItem(key);if(saved==='light'||saved==='dark')chosen=saved}catch{}
 function apply(value){
  chosen=value;root.dataset.theme=value;
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=root.dataset.exeUi==='v5'?(value==='light'?'#f3f6fa':'#0b1322'):(value==='light'?'#f2f5f9':'#0b1522');
  document.querySelectorAll('[data-theme-toggle]').forEach(b=>{
   const light=value==='light';b.setAttribute('aria-pressed',String(light));b.setAttribute('aria-label',light?'Ativar tema escuro':'Ativar tema claro');
   const label=b.querySelector('[data-theme-label]');if(label)label.textContent=light?'Tema escuro':'Tema claro';
  });
 }
 apply(chosen);
 document.addEventListener('DOMContentLoaded',()=>{apply(chosen);document.querySelectorAll('[data-theme-toggle]').forEach(b=>b.addEventListener('click',()=>{apply(chosen==='light'?'dark':'light');try{localStorage.setItem(key,chosen)}catch{}}))});
})();
