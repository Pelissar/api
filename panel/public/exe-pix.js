'use strict';
// Only the server decides who may read, replace, approve or suspend a recipient.
async function pixPanel(parent,tenant,management){
 const card=box(parent,'Pix para vendas digitais','O CPF ou CNPJ identifica o titular da conta. A Gestão pode autorizar uma chave aleatória para as lojas com envio automático.');
 const area=add(card,'div'), notice=add(card,'p',null,'notice');
 notice.setAttribute('role','status');
 const message={stale:'O registro mudou. Abra o cadastro novamente.',doc:'Confira o tipo e os dígitos do CPF ou CNPJ.',identity:'Confira o nome completo, titular, banco e cidade sem acentos.',verify:'Confira o titular e o documento com o cadastro e o comprovante do banco.',in_use:'Chave indisponível para aprovação. Revise o cadastro.'};
 let current,busy=false;
 async function send(action,data={}){
  if(busy)return;
  busy=true;notice.textContent='Consultando cadastro…';
  try{
   const row=await rpc('exe_pix_registry',{p_tenant:tenant,p_action:action,p_data:{...data,revision:current?.revision??null}});
   if(!row||row.error)throw Error(message[row?.error]||'Não foi possível confirmar a operação.');
   current=row; draw();
   notice.textContent=action==='read'?'':action==='approve'?'Chave autorizada.':action==='block'?'Chave suspensa.':'Cadastro pendente de conferência.';
  }catch(e){notice.textContent=e.message||'Tente novamente.'}
  finally{busy=false}
 }
 function input(form,label,value='',max=120){
  const el=field(form,label,'text',value);el.required=true;el.maxLength=max;el.autocomplete='off';return el;
 }
 function submit(form,label,fn){
  const b=add(form,'button',label,'primary wide');b.type='submit';
  form.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await fn()}finally{b.disabled=false}};
 }
 function editor(){
  clear(area);
  const f=add(area,'form',null,'formgrid');
  const kind=select(f,'Documento do titular',[['CPF','CPF'],['CNPJ','CNPJ']],current.kind||'CPF');
  const legal=input(f,'Nome civil completo ou razão social',current.legal);
  const doc=input(f,'CPF ou CNPJ do titular',current.doc,18);doc.inputMode='numeric';
  const holder=input(f,'Nome do titular conforme o banco');
  const bank=input(f,'Banco',current.bank,80), city=input(f,'Cidade sem acentos',current.city,15);
  if(current.state!=='empty')add(f,'p','Ao substituir, a chave anterior será desativada. A nova chave exigirá outra aprovação.','notice wide');
  submit(f,management?'Salvar para conferência':'Solicitar aprovação',()=>send(management?'replace':'request',{
   kind:kind.value,legal:legal.value,doc:doc.value,holder:holder.value,bank:bank.value,city:city.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  }));
  if(current.state!=='empty')btn(f,'Cancelar',draw,'ghost');
 }
 function draw(){
  clear(area);
  const r=current;
  if(r.state==='empty'){editor();return}
  add(area,'p',({pending:'Aguardando conferência',approved:'Chave aprovada',blocked:'Chave suspensa'})[r.state],'notice');
  add(area,'p',[r.legal,r.bank,r.kind+' '+(management?r.doc:'•••• '+r.suffix),r.city].join(' · '));
  if(!management){add(area,'p','Para alterar a chave, entre em contato com a administração da EXE AI.');return}
  if(r.state==='approved')void pixRandomKey(area,tenant,r);
  if(r.state==='pending'){
   const f=add(area,'form',null,'formgrid');
   const nm=input(f,'Titular no comprovante bancário'),doc=input(f,'CPF ou CNPJ do titular conferido', '',18);
   const verified=check(f,'Conferi o nome e o documento com o cadastro oficial da empresa ou pessoa e com a chave no banco.',false);verified.required=true;
   submit(f,'Autorizar Pix',()=>send('approve',{doc:doc.value,holder:nm.value,verified:verified.checked}));
  }
  const controls=add(area,'div',null,'actions');
  btn(controls,'Substituir cadastro',editor,'secondary');
  if(r.state!=='blocked')btn(controls,'Suspender chave',()=>{if(confirm('Suspender os novos envios de Pix desta empresa?'))void send('block')},'ghost');
 }
 await send('read');
}

// Rendered only in the private management panel for stores with EpsonDesk.
async function edUpload(p,tenant){
 const root=add(p,'section');
 try{
  const asset=await rpc('exe_ed_asset',{p_tenant:tenant});
  if(!asset)return;
  const card=box(root,'Entrega do EpsonDesk','Envie o pacote do cliente com o instalador e Manual-EpsonDesk.pdf. O arquivo fica privado e cada download é liberado por 24 horas.');
  const state=add(card,'p',asset.file?'Ativo · '+asset.file+' · '+dt(asset.updated):'Nenhum pacote disponível. A liberação ficará bloqueada até o envio.','notice');
  const form=add(card,'form',null,'formgrid');
  const input=field(form,'ZIP ou RAR · até 50 MB','file','',true);input.accept='.zip,.rar';input.required=true;
  const checked=check(form,'Conferi o instalador e o manual. O pacote não contém o gerador de licenças, chaves internas nem dados de clientes.',false);checked.required=true;
  const save=add(form,'button','Enviar e ativar pacote','primary wide');save.type='submit';
  form.onsubmit=async e=>{
   e.preventDefault();const file=input.files[0];if(!file||!checked.checked)return;
   save.disabled=true;
   try{
    if(file.size<30||file.size>52428800||!/\.(zip|rar)$/i.test(file.name))throw Error('Escolha um ZIP ou RAR válido de até 50 MB.');
    const zip=/\.zip$/i.test(file.name);
    const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
    if(!(zip?[80,75,3,4]:[82,97,114,33,26,7]).every((v,i)=>bytes[i]===v))throw Error('O conteúdo do pacote não corresponde à extensão.');
    const path=tenant+'/'+crypto.randomUUID()+'/EpsonDesk.'+(zip?'zip':'rar');
    state.textContent='Enviando o arquivo para o armazenamento privado…';
    const r=await fetch(URL+'/storage/v1/object/exe-epsondesk/'+path,{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+token,'Content-Type':zip?'application/zip':'application/vnd.rar','x-upsert':'false'},body:file,redirect:'error',signal:AbortSignal.timeout(300000)});
    if(!r.ok)throw Error('Falha no envio. Confira a sessão e o limite de armazenamento.');
    const result=await rpc('exe_ed_asset',{p_tenant:tenant,p_object:path});
    if(!result?.file)throw Error('Ativação não confirmada. Reabra a empresa para conferir.');
    state.textContent='Ativo · '+result.file+' · '+dt(result.updated);form.reset();
   }catch(err){state.textContent=err.message}finally{save.disabled=false}
  };
 }catch{add(root,'p','O estado do instalador não pôde ser consultado.','notice')}
}

async function edOrderPanel(parent,t,refresh){
 const section=add(parent,'div',null,'ed-order');
 const showErr={file:'Anexe o pacote do cliente na Gestão antes de liberar.',busy:'Há um envio em andamento. Aguarde e tente novamente.',bank_id:'Informe o ID EndToEnd completo do extrato.',duplicate:'Este crédito já foi usado em outro pedido.',pending:'Solicite o comprovante do Pix efetivado.',mismatch:'Há uma divergência. Confira o extrato e peça um comprovante atualizado.'};
 try{
  const order=await rpc('exe_ed_order',{p_thread:t.id});
  if(!order||!section.isConnected){section.remove();return}
  const b=box(section,'EpsonDesk · '+order.model,(order.plan==='monthly'?'Mensal':'Vitalícia')+' · R$ '+(order.cents/100).toFixed(2).replace('.',','));
  const info=(k,v)=>add(b,'p',k+' · '+(v??'Não identificado'),'sub');
  info('Pedido',order.ref);
  if(order.paid){
   add(b,'strong','Pix conferido no extrato');
   info('Envio',({QUEUED:'Na fila',RUNNING:'Enviando',ACCEPTED:'Aceito pelo WhatsApp',FAILED:'Falha, confira o envio',CANCELLED:'Cancelado'})[order.delivery]);
   if(order.machine){
    const code=order.machine.trim().replace(/^(?:meu )?(?:id|c[oó]digo|hardware id|machine id)(?: (?:da m[aá]quina|do (?:computador|pc)))?(?:\s*[:=]\s*|\s+-?\s*)/i,'').trim();
    add(b,'strong','Pronto para ativação');
    const fieldID=field(b,'ID informado pelo cliente','textarea',code,true);fieldID.readOnly=true;
    btn(b,'Copiar ID da máquina',async e=>{const button=e.currentTarget;try{await navigator.clipboard.writeText(code);button.textContent='ID copiado'}catch{fieldID.focus();fieldID.select()}},'primary');
    add(b,'p','Confira o código, gere a licença do plano acima e envie o código de ativação ao cliente.','sub');
   }else info('Ativação','Aguardando ID da máquina');
   return;
  }
  if(!order.receipt){info('Pix','Aguardando comprovante');return}
  if(!order.report){info('Pix','Em análise pelo Financeiro');return}
  const a=order.report;
  add(b,'strong','Leitura automática do comprovante');
  for(const [k,v] of [['Situação',a.status],['Valor',a.amount],['Titular',a.recipient],['Banco',a.bank],['Data e hora',a.date],['Horário do pedido',a.timing],['Referência',a.reference],['Final do ID Pix',a.e2e?.slice(-6)]])info(k,v);
  if(['agendado','cancelado','falhou','pendente','devolvido'].includes(a.status)){add(b,'p',showErr.pending,'notice');return}
  if(Object.values(a).includes('divergente')){add(b,'p',showErr.mismatch,'notice');return}
  if(!order.file){add(b,'p',showErr.file,'notice');return}
  if(!isAdmin()&&me.sector!=='FINANCEIRO')return;
  if(t.assigned_to&&t.assigned_to!==me.user_id){info('Aprovação','Conversa com outro atendente');return}
  const form=add(b,'form',null,'settings-form');
  const amount=field(form,'Valor que entrou no banco (R$)','text','',true);amount.required=true;amount.inputMode='decimal';
  const bank=field(form,'ID EndToEnd do extrato (32 caracteres)','text','',true);bank.required=true;bank.autocomplete='off';bank.maxLength=32;
  const ok=check(form,'Conferi o crédito efetivado no extrato, com titular, pedido, data e valor corretos.',false);ok.required=true;
  const submit=add(form,'button','Confirmar crédito e enviar download','primary wide');submit.type='submit';
  const hint=add(form,'p',null,'notice');
  form.onsubmit=async e=>{
   e.preventDefault();if(!ok.checked||submit.disabled)return;
   const v=amount.value.trim().replace(',','.');
   if(!/^\d{1,5}(\.\d{1,2})?$/.test(v)||Math.round(Number(v)*100)!==order.cents){hint.textContent=showErr.mismatch;return}
   submit.disabled=true;
   try{
    const r=await rpc('exe_ed_order',{p_thread:t.id,p_sale:order.sale,p_proof:{receipt:order.receipt,checked:ok.checked,bank_id:bank.value.trim(),cents:order.cents}});
    if(!r?.queued)throw Error(showErr[r?.error]||'Não foi possível confirmar. Reabra o pedido.');
    hint.textContent='Entrega na fila. O Suporte receberá o ID da máquina.';await refresh();
   }catch(err){hint.textContent=err.message;submit.disabled=false}
  };
 }catch{if(section.isConnected)add(section,'p','Não foi possível consultar o pedido.','sub')}
}

// Only management may change a verified store's payment destination.
async function pixRandomKey(area,tenant,recipient){
 const root=add(area,'div',null,'wide');
 try{
  const data=await rpc('exe_pix_random_key',{p_tenant:tenant});
  if(!data)return;
  const state=add(root,'p',data.suffix?'Pix Copia e Cola e QR Code ativos com chave aleatória terminada em '+data.suffix+'.':data.version?'Envio suspenso até conferir a chave aleatória deste titular.':'Atenção! O documento é usado como chave e aparece no Pix desta loja.','notice');
  const form=add(root,'form',null,'formgrid');form.hidden=true;
  const open=btn(root,data.suffix?'Trocar chave aleatória':'Cadastrar chave aleatória',()=>{form.hidden=false;open.hidden=true},'secondary');
  add(form,'p','Use a chave aleatória da conta de '+recipient.legal+' no banco '+recipient.bank+'. O app do pagador pode mostrar o nome e parte do documento.','wide');
  const keyField=label=>{
   const k=field(form,label,'text','',true);
   k.required=true;k.autocomplete='off';k.spellcheck=false;k.minLength=36;k.maxLength=36;
   return k;
  };
  const key=keyField('Chave aleatória do banco (36 caracteres)'),again=keyField('Confirme a chave aleatória');
  const verified=check(form,'Conferi no banco que a chave pertence ao titular e à conta aprovados. Autorizo os novos envios por essa chave.',false);
  verified.required=true;
  const save=add(form,'button','Autorizar Pix Copia e Cola e QR Code','primary wide');save.type='submit';
  btn(form,'Cancelar',()=>{form.reset();form.hidden=true;open.hidden=false},'ghost');
  form.onsubmit=async e=>{
   e.preventDefault();if(save.disabled||!verified.checked)return;
   if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(key.value)||key.value.toLowerCase()!==again.value.toLowerCase()){
    state.textContent='Confira as duas chaves aleatórias, incluindo os hífens.';return;
   }
   save.disabled=true;
   try{
    const row=await rpc('exe_pix_random_key',{p_tenant:tenant,p_data:{recipient:data.recipient,version:data.version,key:key.value,confirm_key:again.value,verified:true}});
    if(!row?.suffix)throw Error('invalid');
    form.reset();root.remove();await pixRandomKey(area,tenant,recipient);
   }catch{state.textContent='Chave não autorizada. Reabra a empresa e confira a conta e a chave.'}
   finally{save.disabled=false}
  };
 }catch{add(root,'p','Não foi possível consultar a chave aleatória.','notice')}
}
