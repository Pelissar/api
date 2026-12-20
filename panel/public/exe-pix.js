'use strict';
// Only the server decides who may read, replace, approve or suspend a recipient.
async function pixPanel(parent,tenant,management){
 const card=box(parent,'Pix para vendas digitais','Use o CPF ou CNPJ cadastrado como chave Pix. O nome precisa coincidir com o titular do documento e da conta bancária.');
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
  const kind=select(f,'Tipo da chave',[['CPF','CPF'],['CNPJ','CNPJ']],current.kind||'CPF');
  const legal=input(f,'Nome civil completo ou razão social',current.legal);
  const doc=input(f,'Documento do cadastro e chave Pix',current.doc,18);doc.inputMode='numeric';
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
