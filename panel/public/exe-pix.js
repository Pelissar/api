'use strict';
function pixCompanyFields(f){
 const legal=field(f,'Nome civil completo ou razão social','text','',true);
 const tax=field(f,'CPF ou CNPJ cadastrado','text','');
 const phone=field(f,'WhatsApp empresarial com DDD','tel','');
 legal.maxLength=120;tax.maxLength=18;phone.maxLength=22;
 for(const el of [legal,tax,phone]){el.required=true;el.autocomplete='off'}
 add(f,'p','Confira os documentos antes de continuar. O CPF ou CNPJ e o WhatsApp ficarão vinculados a uma única empresa, mesmo se o login mudar.','sub wide');
 return ()=>({legal_name:legal.value.trim(),tax_id:tax.value.trim(),business_phone:phone.value.trim()});
}
async function pixImage(input){
 const file=input.files?.[0];
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8388608)throw Error('Escolha uma imagem JPG, PNG ou WebP de até 8 MB.');
 const image=await createImageBitmap(file).catch(()=>null);
 if(!image)throw Error('Não foi possível ler a imagem. Escolha outra foto.');
 try{
  const scale=Math.min(1,1800/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  for(const quality of [.9,.78,.65]){
   const bytes=canvas.toDataURL('image/jpeg',quality).split(',')[1];
   if(bytes?.length>=1368&&bytes.length<=1048576)return bytes;
  }
  throw Error('Envie uma foto legível, com o documento centralizado e sem fundo desnecessário.');
 }finally{image.close()}
}
// Management only reviews a tenant-submitted, immutable payment destination.
async function pixPanel(parent,tenant,management){
 const card=box(parent,'Pix para vendas digitais',management?'Somente o administrador da empresa pode cadastrar a chave. Confira os dados antes de autorizar o recebimento.':'Cadastre uma chave vinculada ao titular do CPF ou CNPJ da empresa. A Gestão do EXE AI confere o cadastro antes de liberar os pagamentos.');
 const area=add(card,'div'), notice=add(card,'p',null,'notice');
 notice.setAttribute('role','status');
 const message={ownership:'O titular ou documento não corresponde ao cadastro da empresa. Contas de terceiros são proibidas.',photos:'Envie duas fotos diferentes e legíveis.',unregistered:'Solicite a validação do cadastro à Gestão.',stale:'O registro mudou. Abra o cadastro novamente.',doc:'Confira o tipo e os dígitos do CPF ou CNPJ.',identity:'Confira o nome completo, titular, banco e cidade sem acentos.',verify:'Confira a titularidade e as autorizações do cadastro.',evp:'Confira as duas chaves aleatórias, incluindo os hífens.',in_use:'Documento, número ou chave já vinculados. Confira a ficha da empresa.'};
 let current,busy=false;
 async function send(action,data={}){
  if(busy)return;
  busy=true;notice.textContent='Consultando cadastro…';
  try{
   const row=await rpc('exe_pix_registry',{p_tenant:tenant,p_action:action,p_data:{...data,revision:current?.revision??null}});
   if(!row||row.error)throw Error(message[row?.error]||'Não foi possível confirmar a operação.');
   current=row;draw();
   notice.textContent=({read:'',identify:'Titular vinculado.',change:'Pedido de troca enviado.',resubmit:'Documentos reenviados.',reject_change:'Troca recusada.',approve:'Chave autorizada.',block:'Chave suspensa. Para permitir outra chave, remova a atual.',remove:'Cadastro cancelado. A empresa já pode enviar uma nova chave.',request:'Cadastro pendente de conferência.'})[action];
  }catch(e){notice.textContent=e.message||'Tente novamente.'}
  finally{busy=false}
 }
 function input(form,label,max=120){
  const el=field(form,label,'text','');el.required=true;el.maxLength=max;el.autocomplete='off';return el;
 }
 function submit(form,label,fn){
  const b=add(form,'button',label,'primary wide');b.type='submit';
  form.onsubmit=async e=>{e.preventDefault();b.disabled=true;try{await fn()}catch(err){notice.textContent=err.message}finally{b.disabled=false}};
 }
 function editor(){
  const f=add(area,'form',null,'formgrid');
  const kind=select(f,'Documento do titular',[['CPF','CPF'],['CNPJ','CNPJ']],'CPF');
  const doc=input(f,'CPF ou CNPJ do titular',18);doc.inputMode='numeric';
  const legal=input(f,'Nome civil completo ou razão social');
  const holder=input(f,'Nome do titular conforme o banco');
  const bank=input(f,'Banco',80),city=input(f,'Cidade sem acentos',15);
  const mode=select(f,'Chave Pix',[['evp','Chave aleatória'],['document','Usar o próprio CPF ou CNPJ']],'evp');
  const keys=add(f,'div',null,'formgrid wide');
  const key=input(keys,'Chave aleatória do banco',36),again=input(keys,'Confirme a chave aleatória',36);
  for(const el of [key,again]){el.minLength=36;el.spellcheck=false}
  const share=check(f,'Autorizo exibir o CPF ou CNPJ como chave no WhatsApp e no QR Code.',false);
  mode.onchange=()=>{
   const evp=mode.value==='evp';
   keys.hidden=!evp;key.disabled=again.disabled=!evp;
   share.parentElement.hidden=evp;share.disabled=evp;share.required=!evp;share.checked=false;
  };
  mode.onchange();
  const verified=check(f,'Conferi no banco que a chave pertence ao titular informado. Depois do envio, somente a Gestão poderá cancelar este cadastro.',false);
  verified.required=true;
  const photos=documents(f);
  submit(f,'Solicitar aprovação',async()=>send('request',{...await photos(),
   kind:kind.value,legal:legal.value,doc:doc.value,holder:holder.value,bank:bank.value,city:city.value.normalize('NFD').replace(/[\u0300-\u036f]/g,''),
   key_kind:mode.value,verified:verified.checked,...(mode.value==='evp'?{key:key.value,confirm_key:again.value}:{share_doc:share.checked})
  }));
 }
 function documents(f){
  add(f,'h3','Comprovação de titularidade','wide');
  add(f,'p','Envie duas imagens legíveis, em JPG, PNG ou WebP de até 8 MB cada. O nome e o CPF ou CNPJ devem coincidir nos dois documentos. Oculte saldos e movimentações. Nunca envie senhas.','sub wide');
  const photo=label=>{const el=field(f,label,'file','',true);el.required=true;el.accept='image/jpeg,image/png,image/webp';return el};
  const identity=photo('Documento do titular ou comprovante de inscrição da empresa');
  const bank=photo('Comprovante bancário com titular, CPF ou CNPJ, banco e chave Pix');
  add(f,'p','A Gestão confere as imagens em área privada. Elas serão excluídas ao concluir a análise ou na limpeza diária após 14 dias.','sub wide');
  return async()=>({identity_photo:await pixImage(identity),bank_photo:await pixImage(bank)});
 }
 function client(r){
  const key=add(area,'div',null,'pix-value');
  const masked=r.key_kind==='evp'?'•••• '+r.key_suffix:r.kind+' •••• '+r.suffix;
  key.textContent=masked;
  const actions=add(area,'div',null,'actions');
  let timer;
  const hide=()=>{clearTimeout(timer);key.textContent=masked;toggle.textContent='Mostrar chave'};
  const toggle=btn(actions,'Mostrar chave',async()=>{
   if(key.textContent!==masked)return hide();
   toggle.disabled=true;
   try{
    const data=await rpc('exe_pix_registry',{p_tenant:tenant,p_action:'reveal',p_data:{revision:r.revision}});
    if(!data?.key)throw Error();
    if(!key.isConnected)return;
    key.textContent=data.key;toggle.textContent='Ocultar chave';timer=setTimeout(hide,30000);
   }catch{notice.textContent='Não foi possível consultar a chave. Atualize a página.'}
   finally{toggle.disabled=false}
  },'secondary');
  if(r.ticket){add(area,'p',r.changing?'Troca em análise. A chave permanece cadastrada até a Gestão autorizar a remoção.':'Documentos enviados para análise.','notice');return}
  if(r.state==='pending')add(area,'p','Envie novamente os documentos para concluir a análise.','notice');
  else add(area,'p','Somente a Gestão pode remover a chave atual. Para solicitar a troca, comprove a titularidade da conta atual. Depois da remoção, cadastre a nova chave do mesmo titular e aguarde a aprovação.','sub');
  const action=r.state==='pending'?'resubmit':'change';
  const open=btn(area,action==='change'?'Solicitar troca da chave':'Reenviar documentos',()=>{
   open.hidden=true;
   const f=add(area,'form',null,'formgrid'),photos=documents(f);
   submit(f,'Enviar para análise',async()=>send(action,await photos()));
   btn(f,'Cancelar',()=>{f.remove();open.hidden=false},'ghost');
  },'secondary');
 }
 function review(r){
  const pending=r.state==='pending';
  if(r.ticket){
   const open=btn(area,'Conferir documentos',async()=>{
    open.disabled=true;
    try{
     const proof=await rpc('exe_pix_registry',{p_tenant:tenant,p_action:'evidence',p_data:{revision:r.revision,ticket:r.ticket}});
     if(!proof?.identity||!proof.bank)throw Error();
     const f=add(area,'form',null,'formgrid');
     for(const [name,photo] of [['Documento do titular ou empresa',proof.identity],['Comprovante bancário',proof.bank]]){
      const image=add(f,'img',null,'pix-proof wide');image.alt=name;image.src='data:image/jpeg;base64,'+photo;
     }
     add(f,'p','Compare os documentos com a ficha da empresa e confira no banco o titular da chave. Em caso de divergência, recuse o pedido.','wide');
     const legal=input(f,'Nome ou razão social do documento'),doc=input(f,'CPF ou CNPJ do documento',18),bank=input(f,'CPF ou CNPJ do comprovante bancário',18);
     const verified=check(f,'Conferi a autenticidade dos documentos e confirmei que o titular, o banco e a chave correspondem ao cadastro.',false);verified.required=true;
     submit(f,pending?'Autorizar Pix':'Autorizar troca e remover chave atual',()=>{
      if(!pending&&!confirm('Remover a chave atual da EXE AI e interromper cobranças até a nova aprovação?'))return;
      return send(pending?'approve':'remove',{ticket:r.ticket,verified:verified.checked,checked_name:legal.value,checked_doc:doc.value,checked_bank_doc:bank.value,confirmed:!pending});
     });
     btn(f,'Fechar documentos',()=>{f.remove();open.disabled=false},'ghost');
    }catch{notice.textContent='Documentos indisponíveis. Atualize a ficha.';open.disabled=false}
   },'primary');
  }else add(area,'p',pending?'Autorizar Pix exige o reenvio dos documentos pelo administrador.':'Para remover a chave, aguarde o pedido de troca com os documentos do administrador.','sub');
  const controls=add(area,'div',null,'actions');
  if(r.state==='approved')btn(controls,'Suspender chave',()=>{if(confirm('Suspender os recebimentos desta empresa?'))void send('block')},'ghost');
  if(pending)btn(controls,'Cancelar solicitação',()=>{if(confirm('Recusar o cadastro pendente e apagar os documentos?'))void send('remove',{confirmed:true})},'secondary');
  if(r.changing)btn(controls,'Recusar troca',()=>{if(confirm('Recusar a troca e manter a chave atual?'))void send('reject_change',{ticket:r.ticket})},'secondary');
 }
 function draw(){
  clear(area);
  const r=current;
  if(r.state==='empty'){
   if(r.registered===false){
    if(management){
     const f=add(area,'form',null,'formgrid'),read=pixCompanyFields(f);
     submit(f,'Vincular titular à empresa',()=>{const x=read();return send('identify',{doc:x.tax_id,legal:x.legal_name,business_phone:x.business_phone})});
    }else add(area,'p','Solicite à Gestão a validação dos dados da empresa antes de cadastrar o Pix.','notice');
   }else if(management)add(area,'p','Aguardando o cadastro da chave pelo administrador da empresa.','notice');
   else if(r.can_request===false)add(area,'p','Seu plano atual não inclui o cadastro para cobranças Pix. Consulte Meu plano.','notice');
   else editor();
   return;
  }
  add(area,'p',r.changing?'Troca solicitada · '+(r.state==='blocked'?'Chave suspensa':'Chave ativa'):({pending:'Aguardando conferência',approved:'Chave aprovada',blocked:'Chave suspensa'})[r.state],'notice');
  const grid=add(area,'div',null,'pix-grid');
  for(const [label,value] of [['Banco',r.bank],['Titular',r.legal],[r.kind,r.doc||'•••• '+r.suffix],['Tipo de chave',r.key_kind==='evp'?'Aleatória':r.kind]]){
   const cell=add(grid,'div');add(cell,'small',label);add(cell,'strong',value);
  }
  if(!management)return client(r);
  if(r.review_key)add(area,'div',r.review_key,'pix-value');
  review(r);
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

async function edOrderPanel(parent,t,refresh,onReported){
 const section=add(parent,'div',null,'ed-order');
 const showErr={file:'Anexe o pacote do cliente na Gestão antes de liberar.',busy:'Há um envio em andamento. Aguarde e tente novamente.',bank_id:'Informe o ID EndToEnd completo do extrato.',duplicate:'Este crédito já foi usado em outro pedido.',pending:'Solicite o comprovante do Pix efetivado.',mismatch:'Há uma divergência. Confira o extrato e peça um comprovante atualizado.'};
 try{
  const order=await rpc('exe_ed_order',{p_thread:t.id});
  if(!order||!section.isConnected){section.remove();return}
  const b=box(section,'EpsonDesk · '+order.model,(order.plan==='monthly'?'Mensal':'Vitalícia')+' · R$ '+(order.cents/100).toFixed(2).replace('.',','));
  const info=(k,v)=>add(b,'p',k+' · '+(v??'Não identificado'),'sub');
  info('Pedido',order.ref);
  if(order.paid){
   add(b,'strong',order.admin_authorized?'Recebimento aprovado pelo administrador':'Pix conferido no extrato');
   info('Envio',({QUEUED:'Na fila',RUNNING:'Enviando',ACCEPTED:'Aceito pelo WhatsApp',FAILED:'Falha, confira o envio',CANCELLED:'Cancelado'})[order.delivery]);
   if(order.machine){
    const code=order.machine.trim().replace(/^(?:meu )?(?:id|c[oó]digo|hardware id|machine id)(?: (?:da m[aá]quina|do (?:computador|pc)))?(?:\s*[:=]\s*|\s+-?\s*)/i,'').trim();
    add(b,'strong','Pronto para ativação');
    const fieldID=field(b,'ID informado pelo cliente','textarea',code,true);fieldID.readOnly=true;
    btn(b,'Copiar ID da máquina',async e=>{const button=e.currentTarget;try{await navigator.clipboard.writeText(code);button.textContent='ID copiado'}catch{fieldID.focus();fieldID.select()}},'primary');
    add(b,'p','Confira o código, gere a licença do plano acima e envie o código de ativação ao cliente.','sub');
   }else if(order.delivery==='ACCEPTED')info('Ativação','Aguardando ID da máquina para o Suporte');
   return;
  }
  if(order.reported){
   add(b,'strong','Recebimento informado pela administração');
   add(b,'p','O download continua pendente. Confira a leitura do comprovante e o extrato antes de liberar o arquivo.','notice');
   if(isAdmin())onReported?.(section);
  }
  if(!order.receipt){info('Pix','Aguardando comprovante');return}
  if(!order.report){info('Pix','Em análise pelo Financeiro');return}
  const a=order.report;
  add(b,'strong','Leitura automática do comprovante');
  for(const [k,v] of [['Situação',a.status],['Valor',a.amount],['Titular',a.recipient],['Banco',a.bank],['Data e hora',a.date],['Horário do pedido',a.timing],['Referência',a.reference],['Final do ID Pix',a.e2e?.slice(-6)]])info(k,v);
  if(['agendado','cancelado','falhou','pendente','devolvido'].includes(a.status)){add(b,'p',showErr.pending,'notice');return}
  const review=order.bank_review===true&&isAdmin();
  if(!review&&Object.values(a).includes('divergente')){add(b,'p',showErr.mismatch,'notice');return}
  if(!order.file){add(b,'p',showErr.file,'notice');return}
  if(!isAdmin()&&me.sector!=='FINANCEIRO')return;
  if(t.assigned_to&&t.assigned_to!==me.user_id){info('Aprovação','Conversa com outro atendente');return}
  if(order.admin_chat&&isAdmin()&&!order.reported&&!review&&a.status==='efetivado'&&[a.recipient,a.amount,a.timing].every(v=>v==='confere'))
   add(b,'p','Após conferir o crédito no extrato, envie “Pagamento recebido!” nesta conversa para autorizar o download. A IA vai pedir o ID da máquina e o Suporte fará a ativação.','notice');
  const form=add(b,'form',null,'settings-form');
  if(review)add(form,'p','Revisão do administrador. Compare o comprovante original com o lançamento no extrato. Se houver dúvida sobre o destino ou o pedido, mantenha a entrega bloqueada.','notice');
  const amount=field(form,'Valor que entrou no banco (R$)','text','',true);amount.required=true;amount.inputMode='decimal';
  const bank=field(form,'ID EndToEnd do extrato (32 caracteres)','text','',true);bank.required=true;bank.autocomplete='off';bank.maxLength=32;
  const ok=check(form,'Conferi o crédito efetivado no extrato, com titular, pedido, data e valor corretos.',false);ok.required=true;
  const reviewed=review?check(form,'Verifiquei o banco de destino e a referência. O crédito é deste pedido e a divergência foi um erro de leitura.',false):null;
  if(reviewed)reviewed.required=true;
  const submit=add(form,'button','Confirmar crédito e enviar download','primary wide');submit.type='submit';
  const hint=add(form,'p',null,'notice');
  form.onsubmit=async e=>{
   e.preventDefault();if(!ok.checked||submit.disabled||(review&&!reviewed.checked))return;
   if(review&&!/^E[0-9]{16}[a-z0-9]{15}$/i.test(bank.value.trim())){hint.textContent=showErr.bank_id;return}
   const v=amount.value.trim().replace(',','.');
   if(!/^\d{1,5}(\.\d{1,2})?$/.test(v)||Math.round(Number(v)*100)!==order.cents){hint.textContent=showErr.mismatch;return}
   submit.disabled=true;
   try{
    const r=await rpc('exe_ed_order',{p_thread:t.id,p_sale:order.sale,p_proof:{receipt:order.receipt,checked:ok.checked,reviewed:reviewed?.checked===true,bank_id:bank.value.trim(),cents:order.cents}});
    if(!r?.queued)throw Error(showErr[r?.error]||'Não foi possível confirmar. Reabra o pedido.');
    hint.textContent='Entrega na fila. O Suporte receberá o ID da máquina.';await refresh();
   }catch(err){hint.textContent=err.message;submit.disabled=false}
  };
 }catch{if(section.isConnected)add(section,'p','Não foi possível consultar o pedido.','sub')}
}

