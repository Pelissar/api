/* Internal, session-scoped staff photos. No network calls outside the injected RPC. */
'use strict';
(function(root){
 const MAX_ENCODED=64000,MAX_FILE=8*1024*1024,MAX_PIXELS=32*1024*1024,SIZE=160;
 const uidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 const validPhoto=s=>typeof s==='string'&&s.length>=136&&s.length<=MAX_ENCODED&&s.length%4===0&&s.startsWith('/9j/')&&/^[A-Za-z0-9+/]+={0,2}$/.test(s);
 const initials=name=>String(name||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(word=>Array.from(word)[0]?.toLocaleUpperCase('pt-BR')||'').join('')||'•';
 function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
 async function encode(file){
  if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<1||file.size>MAX_FILE)throw Error('Escolha uma imagem JPG, PNG ou WebP de até 8 MB.');
  const url=URL.createObjectURL(file),img=new Image();
  try{
   img.src=url;try{await img.decode()}catch{throw Error('Não foi possível abrir essa imagem. Escolha outro arquivo.')}
   const w=img.naturalWidth,h=img.naturalHeight;
   if(!w||!h||w>8192||h>8192||w*h>MAX_PIXELS)throw Error('Imagem muito grande. Reduza a resolução antes de enviar.');
   const canvas=node('canvas');canvas.width=canvas.height=SIZE;
   const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Seu navegador não conseguiu preparar a foto.');
   ctx.fillStyle='#eef2f7';ctx.fillRect(0,0,SIZE,SIZE);
   const side=Math.min(w,h);ctx.drawImage(img,(w-side)/2,(h-side)/2,side,side,0,0,SIZE,SIZE);
   for(const quality of [.84,.72,.60]){const data=canvas.toDataURL('image/jpeg',quality);if(data.startsWith('data:image/jpeg;base64,')){const raw=data.slice(23);if(validPhoto(raw))return raw}}
   throw Error('Não foi possível compactar a imagem. Escolha outra foto.');
  }finally{URL.revokeObjectURL(url)}
 }
 function create({identity,call,clock=()=>Date.now()}){
  let session=null,epoch=0,photos=new Map(),pending=null,nextAt=0;
  function paint(n){
   const id=n.dataset.staffAvatarId,name=n.dataset.staffAvatarName||'';
   const photo=session&&identity()===session?photos.get(id):null;
   const src=photo?'data:image/jpeg;base64,'+photo:null;
   if(src&&n.firstElementChild?.getAttribute('src')===src)return;
   if(!src&&n.firstElementChild?.classList.contains('exe-staff-initials')&&n.firstElementChild.textContent===initials(name))return;
   if(src){const img=node('img');img.alt='';img.width=160;img.height=160;img.src=src;img.decoding='async';img.addEventListener('error',()=>{if(img.parentNode===n)n.replaceChildren(node('span',initials(name),'exe-staff-initials'))},{once:true});n.replaceChildren(img)}
   else n.replaceChildren(node('span',initials(name),'exe-staff-initials'));
  }
  function paintAll(){document.querySelectorAll('[data-staff-avatar-id]').forEach(paint)}
  function reset(){epoch++;session=null;photos.clear();pending=null;nextAt=0;paintAll()}
  function sync(){const current=identity();if(current!==session){reset();session=current||null}return session}
  function avatar(parent,id,name,large=false){
   const n=node('span',undefined,'exe-staff-avatar'+(large?' exe-staff-avatar-large':''));n.dataset.staffAvatarId=String(id||'');n.dataset.staffAvatarName=String(name||'');n.setAttribute('aria-hidden','true');parent.append(n);paint(n);return n;
  }
  function person(parent,id,name){const n=node('span',undefined,'exe-staff-person');avatar(n,id,name);n.append(node('span',name||'Atendente','exe-staff-name'));parent.append(n);return n}
  async function refresh(force=false){
   const current=sync();if(!current)return false;if(pending)return pending;
   if(!force&&clock()<nextAt)return true;
   const serial=epoch;nextAt=clock()+60000;
   const task=Promise.resolve().then(()=>serial===epoch&&identity()===current?call('list',null):null).then(rows=>{
    if(serial!==epoch||identity()!==current)return false;
    if(!Array.isArray(rows))throw Error('Fotos indisponíveis.');
    photos=new Map(rows.slice(0,16).filter(x=>uidPattern.test(x?.user_id||'')&&validPhoto(x.photo)).map(x=>[x.user_id,x.photo]));paintAll();return true;
   }).catch(()=>{if(serial===epoch&&identity()===current){photos.clear();paintAll()}return false}).finally(()=>{if(pending===task)pending=null});
   pending=task;return task;
  }
  async function change(action,file){
   const current=sync();if(!current)throw Error('Sessão alterada. Entre novamente.');
   const photo=action==='set'?await encode(file):null;
   if(identity()!==current||session!==current)throw Error('Sessão alterada. Entre novamente.');
   const result=await call(action,photo);
   if(identity()!==current||session!==current)throw Error('Sessão alterada. Entre novamente.');
   if(result?.ok!==true)throw Error('Alteração não confirmada.');
   // Discard any older in-flight read; it cannot overwrite a just-saved image.
   epoch++;pending=null;nextAt=0;
   if(action==='set')photos.set(current.user_id,photo);else photos.delete(current.user_id);
   paintAll();void refresh(true);
  }
  function editor(parent,id,name){
   const current=sync();if(!current||current.user_id!==id)return;
   const b=node('section',undefined,'box exe-staff-photo-editor');b.append(node('h2','Foto de perfil'),node('p','Sua foto identifica você para a equipe interna. Ela não é enviada ao WhatsApp nem aparece para clientes.'));
   const line=node('div',undefined,'exe-staff-photo-line');const preview=avatar(line,id,name,true);const controls=node('div',undefined,'exe-staff-photo-controls');
   const label=node('label','Escolher foto (JPG, PNG ou WebP)');const file=node('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';label.append(file);controls.append(label);
   const actions=node('div',undefined,'actions');const save=node('button','Salvar foto','primary'),remove=node('button','Remover foto','secondary');save.type=remove.type='button';save.disabled=true;actions.append(save,remove);controls.append(actions);
   const status=node('p','A imagem será recortada e compactada para uso no painel.','statusline');status.setAttribute('role','status');controls.append(status);line.append(controls);b.append(line);parent.append(b);
   let busy=false;
   const state=()=>{save.disabled=busy||!file.files?.length;remove.disabled=busy||!photos.has(id);file.disabled=busy};state();
   file.addEventListener('change',()=>{state();status.textContent=file.files?.length?'Arquivo selecionado. Clique em Salvar foto.':'Nenhum arquivo selecionado.'});
   async function run(action){if(busy||identity()!==current)return;busy=true;state();status.textContent=action==='set'?'Preparando a foto…':'Removendo foto…';try{await change(action,file.files?.[0]);if(identity()!==current)return;file.value='';paint(preview);status.textContent=action==='set'?'Foto atualizada.':'Foto removida.'}catch(e){if(identity()===current)status.textContent=e.message||'Não foi possível alterar a foto.'}finally{busy=false;state()}}
   save.addEventListener('click',()=>void run('set'));remove.addEventListener('click',()=>void run('remove'));
   void refresh(true).then(ok=>{if(identity()!==current||busy)return;paint(preview);state();if(!ok)status.textContent='Fotos indisponíveis no momento. Tente atualizar a página.'});
  }
  return {avatar,person,editor,refresh,reset,repaint:paintAll};
 }
 root.ExeStaffAvatars=Object.freeze({create,encode,initials,validPhoto});
})(globalThis);
