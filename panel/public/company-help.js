'use strict';
async function companyHelp(parent,manager,ticket){
 const live=()=>Boolean(token)&&view==='helpdesk'&&ticket===rev;
 const states={open:'Aguardando suporte',answered:'Respondido',closed:'Encerrado'};
 const kinds={bug:'Erro',help:'Dúvida'};
 const root=add(parent,'div',null,'help-root');
 const header=add(root,'div',null,'help-toolbar');
 const actions=add(header,'div',null,'actions');
 const status=add(header,'a','Status dos serviços ↗','secondary');status.href='/status/';status.target='_blank';status.rel='noopener';
 const layout=add(root,'div',null,'help-layout');
 const left=box(layout,manager?'Chamados das empresas':'Meus chamados');
 const filter=select(left,'Situação',[['all','Todas'],...Object.entries(states)],'all');
 const listBox=add(left,'div',null,'help-list'),pager=add(left,'div',null,'actions');
 const detail=add(layout,'section',null,'box help-case');
 const notice=add(root,'div',null,'notice');notice.setAttribute('role','status');
 let current=null,offset=0,seq=0,version=0,busy=false,composing=false,refreshing=false,first=true;
 const call=async(op,payload={})=>{
  const data=await rpc('exe_company_help',{op,payload});
  if(!data||data.error)throw Error(({invalid:'Confira o assunto e a descrição.',limit:'Limite de chamados por hora atingido. Continue no chamado existente.',photo:'A imagem é grande demais. Recorte a captura e tente de novo.',stale:'O chamado mudou. Atualize antes de continuar.',full:'Abra um novo chamado para continuar.'})[data?.error]||'Não foi possível concluir a ação.');
  return data;
 };
 const flag=msg=>{if(live())notice.textContent=msg};
 const run=async fn=>{try{await fn()}catch(e){flag(error(e))}};
 const focus=()=>{if(parent.isConnected&&matchMedia('(max-width:800px)').matches)detail.scrollIntoView({block:'start'})};
 const discard=()=>!Array.from(detail.querySelectorAll('textarea,input')).some(el=>el.value.trim())||confirm('Descartar o rascunho e continuar?');
 const buttons=[];
 if(!manager)for(const [kind,label] of [['help','Pedir ajuda'],['bug','Reportar erro']])buttons.push(btn(actions,label,()=>{if(!busy&&discard())compose(kind)},kind==='help'?'primary':'secondary'));
 const lock=value=>{busy=value;for(const el of buttons)el.disabled=value};
 const highlight=()=>{for(const el of listBox.children)el.setAttribute('aria-pressed',String(el.dataset.case===String(current?.id)))};
 async function list(auto=false){
  const n=++seq;
  const rows=await call('list',{filter:filter.value,offset});
  if(!live()||seq!==n)return;
  if(!rows.length&&offset){offset=Math.max(0,offset-20);return list(auto)}
  clear(listBox);clear(pager);
  if(!rows.length)add(listBox,'p','Nenhum chamado nesta lista.','sub');
  for(const row of rows.slice(0,20)){
   const b=btn(listBox,'',()=>{if(!busy&&discard()){composing=false;void run(()=>open(row.id))}},'help-item');b.dataset.case=String(row.id);
   add(b,'small','#'+row.id+' · '+kinds[row.category]+' · '+(manager?row.company:row.area));
   add(b,'strong',row.subject);add(b,'span',states[row.state],'help-'+row.state);add(b,'small',dt(row.updated));
  }
  if(offset)btn(pager,'Anteriores',()=>{offset-=20;void run(list)},'secondary');
  if(rows.length>20)btn(pager,'Próximos',()=>{offset+=20;void run(list)},'secondary');
  highlight();
  const active=rows.find(r=>r.id===current?.id);
  if(first){first=false;if(rows[0]&&!composing&&!current)await open(rows[0].id,false)}
  else if(auto&&current&&!busy&&!composing&&(!active||active.version!==current.version))await open(current.id,false,true);
 }
 filter.onchange=()=>{offset=0;void run(list)};
 async function open(id,scroll=true,auto=false){
  const k=++version;
  const data=await call('read',{id});
  if(!live()||k!==version||busy||composing)return;
  const draft=detail.querySelector('textarea');
  if(auto&&draft?.value){flag('O chamado foi atualizado. Seu rascunho foi mantido.');return}
  if(auto&&data.version===current?.version)return;
  const text=current?.id===id?draft?.value:'';
  show(data,text);if(scroll)focus();
 }
 function show(data,draft=''){
  current=data;composing=false;version++;clear(detail);highlight();
  add(detail,'small','#'+data.id+' · '+kinds[data.category]+' · '+data.area,'sub');
  add(detail,'h2',data.subject);
  if(manager)add(detail,'p',data.company+' · '+data.contact,'sub');
  add(detail,'strong',states[data.state],'help-'+data.state);
  if(data.hasPhoto){
   const img=add(detail,'img',null,'help-photo');img.alt='Captura de tela do chamado';img.hidden=true;
   const toggle=btn(detail,'Ver captura de tela',()=>run(async()=>{
    if(!img.src){const proof=await call('photo',{id:data.id});if(!proof.photo)throw Error('Imagem indisponível.');img.src='data:image/jpeg;base64,'+proof.photo}
    img.hidden=!img.hidden;toggle.textContent=img.hidden?'Ver captura de tela':'Ocultar captura';
   }),'secondary')
  }
  const thread=add(detail,'div',null,'help-thread');
  for(const m of data.messages){
   const mine=(m.side==='support')===manager;
   const row=add(thread,'div',null,mine?'help-msg help-mine':'help-msg');
   add(row,'small',(m.side==='support'?'Suporte EXE AI':data.contact)+' · '+dt(m.at));add(row,'p',m.text);
  }
  requestAnimationFrame(()=>{thread.scrollTop=thread.scrollHeight});
  if(data.state!=='closed'){
   const f=add(detail,'form',null,'help-form');
   const text=field(f,'Responder','textarea',draft||'',true);text.maxLength=2500;text.minLength=2;text.required=true;
   const send=add(f,'button','Enviar resposta','primary');send.type='submit';
   f.onsubmit=e=>{e.preventDefault();void save('reply',{id:data.id,version:data.version,text:text.value.trim()},f)};
  }else if(draft){const held=field(detail,'Rascunho não enviado','textarea',draft,true);held.readOnly=true}
  const controls=add(detail,'div',null,'actions');
  btn(controls,'Atualizar chamado',()=>{if(!busy)void run(()=>open(data.id,false))},'ghost');
  const closed=data.state==='closed';
  btn(controls,closed?'Reabrir chamado':'Encerrar chamado',()=>{
   if(!busy&&(closed||confirm('Encerrar este chamado? Você poderá reabri-lo durante 30 dias.')))void save(closed?'reopen':'close',{id:data.id,version:data.version});
  },'secondary');
 }
 async function photo(file){
  if(!file)return '';
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8388608)throw Error('Escolha uma imagem JPG, PNG ou WebP de até 8 MB.');
  const img=await createImageBitmap(file).catch(()=>null);if(!img)throw Error('Não foi possível abrir a captura de tela.');
  try{
   const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   for(const q of [.9,.72,.52]){const data=canvas.toDataURL('image/jpeg',q).split(',')[1];if(data.length<=600000)return data}
   throw Error('Recorte a imagem para destacar a área com erro.');
  }finally{img.close()}
 }
 async function save(op,payload,form,file){
  if(busy||!live())return;
  lock(true);version++;flag('Enviando…');
  const inputs=Array.from(form?.elements||[]);inputs.forEach(i=>i.disabled=true);
  try{
   if(file)payload.photo=await photo(file);
   if(!live())return;
   const result=await call(op,payload);
   if(!live())return;
   show(result);filter.value='all';offset=0;
   flag(op==='create'?'Chamado #'+result.id+' enviado à equipe EXE AI.':'Chamado atualizado.');
   focus();await run(list);
  }catch(e){flag(error(e))}
  finally{lock(false);inputs.forEach(i=>i.disabled=false)}
 }
 function welcome(){
  clear(detail);add(detail,'h2',manager?'Fila de suporte':'Como podemos ajudar?');
  add(detail,'p',manager?'Escolha um chamado para consultar o histórico e responder à empresa.':'Use “Pedir ajuda” para tirar uma dúvida ou “Reportar erro” para descrever uma falha. A equipe da EXE AI responde aqui.','sub');
 }
 function compose(kind){
  composing=true;version++;flag('');clear(detail);
  add(detail,'h2',kind==='bug'?'Reportar erro':'Pedir ajuda');
  const f=add(detail,'form',null,'help-form');
  const area=select(f,'Área do sistema',['Atendimento','WhatsApp','Assistente','Cadastro de clientes','Propostas','Produtos e estoque','Pix','Meu plano','Acessos','Outra área'].map(v=>[v,v]),'Atendimento');
  const subject=field(f,'Assunto','text','',true);subject.required=true;subject.minLength=3;subject.maxLength=110;subject.placeholder=kind==='bug'?'Ex. A imagem não abre no histórico':'Ex. Como configurar o horário de atendimento?';
  const text=field(f,kind==='bug'?'O que aconteceu?':'Qual é sua dúvida?','textarea','',true);text.required=true;text.minLength=2;text.maxLength=2500;
  text.placeholder=kind==='bug'?'Conte o que você fez, o que esperava e o que apareceu. Informe se usava celular ou computador.':'Descreva o que você precisa fazer e onde surgiu a dúvida.';
  const file=field(f,'Captura de tela opcional · até 8 MB','file','',true);file.accept='image/jpeg,image/png,image/webp';
  add(f,'p','Oculte dados de clientes, senhas e informações bancárias. O chamado e a imagem serão removidos após 30 dias do encerramento.','sub');
  const row=add(f,'div',null,'actions');const send=add(row,'button','Enviar chamado','primary');send.type='submit';
  btn(row,'Cancelar',()=>{composing=false;flag('');if(current)show(current);else welcome()},'secondary');
  f.onsubmit=e=>{e.preventDefault();void save('create',{subject:subject.value.trim(),area:area.value,category:kind,text:text.value.trim()},f,file.files?.[0])};
  focus();
 }
 welcome();await list();
 if(!live())return;
 const timer=setInterval(async()=>{
  if(!live()||!root.isConnected){clearInterval(timer);return}
  if(document.hidden||busy||composing||refreshing)return;
  refreshing=true;try{await run(()=>list(true))}finally{refreshing=false}
 },25000);
}
