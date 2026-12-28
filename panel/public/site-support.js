(()=>{
 'use strict';
 const make=(tag,content,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(content)e.textContent=content;return e};
 const button=(text,action,cls)=>{const el=make('button',text,cls);el.type='button';el.onclick=action;return el};
 const key='exeai.chat.session',wrap=make('div','','exe-help');
 const launch=button('',()=>show(true),'help-open');launch.setAttribute('aria-label','Abrir suporte da EXE AI');launch.setAttribute('aria-expanded','false');
 launch.append(make('span','•••','help-symbol'),make('span','Suporte','help-label'));
 const panel=make('section','','help-box');panel.id='exe-help-box';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Suporte da EXE AI');launch.setAttribute('aria-controls',panel.id);
 const head=make('header'),mark=make('img');mark.src='/brand-v4.webp';mark.alt='';mark.width=38;mark.height=30;
 const title=make('div'),status=make('small','Assistente de IA');title.append(make('strong','Suporte EXE AI'),status);
 const close=button('×',()=>show(false));close.setAttribute('aria-label','Fechar conversa');head.append(mark,title,close);
 const log=make('div','','help-log');log.setAttribute('role','log');log.setAttribute('aria-live','polite');
 const quick=make('div','','help-quick');
 for(const label of ['Planos e preços','Plano personalizado','Quem criou a EXE AI?','Implantação'])quick.append(button(label,()=>send(label)));
 const info=make('div','','help-info');info.setAttribute('role','status');
 const actions=make('div','','help-actions');
 const person=button('Chamar equipe',()=>send('Quero falar com a equipe da EXE AI.','human'));
 const wa=make('a','WhatsApp ↗');wa.href='https://wa.me/5518920087819?text=Ol%C3%A1%21%20Preciso%20de%20suporte%20sobre%20a%20EXE%20AI.';wa.target='_blank';wa.rel='noopener noreferrer';
 const restart=button('Nova conversa',()=>{reset();field.focus()});restart.hidden=true;
 const statusLink=make('a','Status');statusLink.href='/status/';statusLink.target='_blank';statusLink.rel='noopener';
 actions.append(person,restart,wa,statusLink);
 const form=make('form'),field=make('input'),submit=make('button','Enviar');
 field.placeholder='Sua pergunta…';field.setAttribute('aria-label','Mensagem de suporte');field.maxLength=900;field.required=true;field.autocomplete='off';submit.type='submit';
 form.append(field,submit);
 const privacy=make('small','A equipe e um serviço externo de IA podem processar suas mensagens. Não envie senhas ou dados bancários. ','help-privacy');
 const policy=make('a','Privacidade');policy.href='/#dados';policy.onclick=()=>show(false);privacy.append(policy);
 panel.append(head,log,quick,info,actions,form,privacy);wrap.append(launch,panel);document.body.append(wrap);
 let session='',version=0,state='ia',timer,busy=false,attempt,seq=0,lastAction=Date.now();
 try{session=sessionStorage.getItem(key)||''}catch{}
 function bubble(label,text,kind){
  const item=make('div','','help-msg '+kind);item.append(make('strong',label));
  const pieces=text.split(/(?:https:\/\/)?(exeai\.com\.br\/[a-zA-Z0-9\/#-]*)/g);
  for(const [i,piece] of pieces.entries()){
   if(i%2){const a=make('a',piece);a.href='https://'+piece;a.onclick=()=>show(false);item.append(a)}
   else item.append(document.createTextNode(piece))
  }
  log.append(item)
 }
 function greet(){log.replaceChildren();bubble('EXE AI','Olá! Posso ajudar com planos, implantação ou acesso ao painel. Qual é a sua dúvida?','ia')}
 function update(){
  status.textContent=({ia:'Assistente de IA',fila:'Aguardando equipe',equipe:'Atendimento com a equipe',encerrado:'Atendimento encerrado'})[state];
  form.hidden=state==='encerrado'||version>=100;restart.hidden=!form.hidden;person.hidden=state!=='ia'||form.hidden;
  quick.hidden=version>0||busy;person.disabled=submit.disabled=busy;
 }
 function reset(){
  clearTimeout(timer);seq++;session='';state='ia';version=0;attempt=null;info.textContent='';field.value='';
  try{sessionStorage.removeItem(key)}catch{}greet();update()
 }
 function show(open){
  panel.hidden=!open;launch.hidden=open;launch.setAttribute('aria-expanded',String(open));document.body.classList.toggle('help-visible',open);
  clearTimeout(timer);
  if(open){lastAction=Date.now();close.focus();log.scrollTop=log.scrollHeight;if(session&&!busy)poll()}
  else launch.focus({preventScroll:true})
 }
 function draw(data){
  if(!data.messages||data.version<version)return;
  version=data.version;state=data.state;greet();
  for(const m of data.messages)bubble(({cliente:'Você',ia:'EXE AI',equipe:'Equipe EXE AI'})[m.role],m.text,m.role);
  log.scrollTop=log.scrollHeight;update();
 }
 async function api(body){
  const r=await fetch('/.netlify/functions/site-support',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,session,version}),signal:AbortSignal.timeout(23000)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(),{code:r.status,data});
  return data
 }
 function schedule(){
  clearTimeout(timer);
  if(!panel.hidden&&session&&state!=='encerrado'&&!document.hidden&&Date.now()-lastAction<1200000)timer=setTimeout(poll,state==='ia'?45000:10000)
 }
 async function poll(){
  if(busy||!session||panel.hidden)return;
  const current=++seq;
  try{const data=await api({op:'read'});if(current===seq){draw(data);if(!attempt)info.textContent=''}}
  catch(e){if(current!==seq)return;if((e.code===404||e.code===410)&&!attempt)reset();else if(!attempt)info.textContent='Sem conexão. Reconectando…'}
  finally{schedule()}
 }
 async function send(text,op='send'){
  text=text.trim();if(!text||busy||state==='encerrado')return;
  busy=true;seq++;clearTimeout(timer);lastAction=Date.now();update();
  if(!session){
   session=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
   try{sessionStorage.setItem(key,session)}catch{}
  }
  if(!attempt||attempt.text!==text)attempt={text,op,rid:crypto.randomUUID()};
  info.textContent=state==='ia'?'Consultando a EXE AI…':'Enviando…';
  try{
   const data=await api(attempt);draw(data);attempt=null;
   if(field.value.trim()===text)field.value='';info.textContent='';
  }catch(e){
   if(e.code===410)reset();
   if(e.code===409){if(e.data?.messages)draw(e.data);else{const latest=await api({op:'read'}).catch(()=>null);if(latest)draw(latest)}}
   if(!field.value)field.value=text;
   info.textContent=e.code===429?'Aguarde um minuto ou use o WhatsApp.':e.code===409?'A conversa mudou. Confira e envie novamente.':'Envio não confirmado. Tente de novo ou use o WhatsApp.';
  }finally{busy=false;update();schedule()}
 }
 form.onsubmit=e=>{e.preventDefault();send(field.value)};
 panel.onkeydown=e=>{if(e.key==='Escape')show(false)};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else if(!panel.hidden)poll()});
 panel.addEventListener('pointerdown',()=>{lastAction=Date.now();if(!busy)schedule()});
 greet();update();
})();
