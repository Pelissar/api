(()=>{
const $=id=>document.getElementById(id);
const add=(p,tag,text,cls='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;p.append(e);return e};
const services={site:['Site da EXE AI','Carregamento da página inicial'],panel:['Painel do cliente','Acesso à tela de login'],ai:['Inteligência artificial','Acesso ao modelo pela API'],meta:['WhatsApp Business · Meta','Incidentes informados pela Meta'],data:['Dados da plataforma','Leitura do catálogo de planos']};
const labels={ok:'Disponível',clear:'Sem alerta no feed',unknown:'Sem confirmação',warn:'Atenção',down:'Indisponível',maintenance:'Em manutenção',resolved:'Resolvido',info:'Aviso'};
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
  if(key==='meta')add(info,'a','Consultar a Meta ↗').href='https://metastatus.com/whatsapp-business-api';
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
async function refresh(){
 const b=$('refresh');b.disabled=true;b.textContent='Consultando…';
 try{
  const r=await fetch('/.netlify/functions/health',{cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error();
  draw(await r.json())
 }catch{draw({items:[]})}
 finally{b.disabled=false;b.textContent='↻ Atualizar'}
}
$('refresh').onclick=refresh;refresh();
setInterval(()=>{if(!document.hidden)refresh()},300000);
})();
