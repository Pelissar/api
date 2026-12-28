(()=>{
const $=id=>document.getElementById(id);
const add=(p,tag,text,cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;p.append(e);return e};
const services={site:['Site da EXE AI','Página inicial neste navegador'],panel:['Painel do cliente','Tela de login neste navegador'],ai:['Assistente EXE AI','Conexão com o serviço de inteligência artificial'],meta:['WhatsApp Business','Incidentes comunicados pelo canal oficial'],data:['Dados da plataforma','Leitura do catálogo de planos']};
const labels={ok:'Disponível',clear:'Sem alertas publicados',unknown:'Sem confirmação',warn:'Atenção',down:'Indisponível',maintenance:'Em manutenção',resolved:'Resolvido',info:'Aviso'};
const when=t=>new Date(t).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'})+' (Brasília)';
const rank=['ok','clear','unknown','maintenance','warn','down'];
function draw({checks,items}){
 const states=[];
 $('rows').replaceChildren();
 for(const [key,[name,desc]] of Object.entries(services)){
  const active=items.filter(i=>i.kind==='incident'&&i.state!=='resolved'&&[key,'all'].includes(i.service));
  const state=rank[Math.max(rank.indexOf(checks?.[key]||'unknown'),...active.map(i=>rank.indexOf(i.state)))];
  states.push(state);
  const row=add($('rows'),'div','','row'),info=add(row,'div','');
  add(info,'h3',name);add(info,'p',desc);
  if(key==='meta')add(info,'a','Consultar fonte oficial ↗').href='https://metastatus.com/whatsapp-business-api';
  if(active.length)add(info,'a',' Ver comunicado ↓').href='#avisos';
  add(row,'span',labels[state],'badge '+state)
 }
 $('summary').textContent=!checks?'Não foi possível consultar o status':states.some(s=>rank.indexOf(s)>2)?'Há serviços que exigem atenção':states.includes('unknown')?'Verificação parcial':'Nenhum problema detectado';
 $('time').textContent=checks?'Última consulta em '+when(checks.at):'Tente novamente em instantes.';
 for(const id of ['news','releases']){
  const list=$(id);list.replaceChildren();
  for(const i of items.filter(i=>(i.kind==='release')===(id==='releases'))){
   const block=add(list,'article','');
   add(block,'small',(i.kind==='release'?'Atualização':labels[i.state])+' · '+(services[i.service]?.[0]||'Geral')+' · '+(i.date.length===10?i.date.split('-').reverse().join('/'):when(i.date)));
   add(block,'h3',i.title);add(block,'p',i.body)
  }
  if(!list.children.length)add(list,'p',checks?'Nenhuma publicação nesta seção.':'Publicações indisponíveis no momento.','empty')
 }
}
async function page(path,selector){
 try{
  const r=await fetch(path,{credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(6500)});
  if(r.status>=500||r.status===429)return 'warn';
  if(!r.ok)return 'unknown';
  const html=await r.text();
  return html.includes(selector)?'ok':'unknown'
 }catch{return 'unknown'}
}
async function refresh(){
 const b=$('refresh');b.disabled=true;b.textContent='Consultando…';
 try{
  const [r,site,panel]=await Promise.all([
   fetch('/.netlify/functions/health',{cache:'no-store',signal:AbortSignal.timeout(15000)}),
   page('/','primary-nav'),page('/painel','login-form')
  ]);
  if(!r.ok)throw Error();
  const data=await r.json();Object.assign(data.checks,{site,panel});draw(data)
 }catch{draw({items:[]})}
 finally{b.disabled=false;b.textContent='↻ Atualizar'}
}
$('refresh').onclick=refresh;refresh();
setInterval(()=>{if(!document.hidden)refresh()},300000);
})();
