'use strict';
const BASE='https://zbqyqdabnsgptgnffoum.supabase.co',KEY='sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY';
const $=id=>document.getElementById(id);
let token='';
const hash=new URLSearchParams(location.hash.slice(1));
const candidate=hash.get('access_token')||'',type=hash.get('type');
if(location.hash)history.replaceState(null,'',location.pathname);
function say(t){$('activation-status').textContent=t||'';}
async function auth(path,method,body,session){
 const r=await fetch(BASE+'/auth/v1/'+path,{method,headers:{apikey:KEY,...(session?{Authorization:'Bearer '+session}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!r.ok){await r.body?.cancel();throw Error('Não foi possível concluir. Confira os dados e solicite um novo link, se necessário.')}
 return r;
}
async function init(){
 if(!candidate||!['recovery','invite'].includes(type)||!/^[A-Za-z0-9._-]{20,8192}$/.test(candidate)){if(hash.has('error'))say('Link inválido ou expirado. Solicite um novo link.');return;}
 try{
  const u=await (await auth('user','GET',null,candidate)).json();if(!u?.id)throw Error();
  token=candidate;$('activation-title').textContent='Defina sua senha';$('activation-text').textContent='Crie uma senha exclusiva com pelo menos 12 caracteres. Ela pertence somente à sua conta.';$('request-form').hidden=true;$('password-form').hidden=false;$('new-password').focus();
 }catch{say('Não foi possível validar o link. Solicite outro.')}
}
$('request-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;say('');try{const email=$('reset-email').value.trim().toLowerCase();await auth('recover?redirect_to='+encodeURIComponent(location.origin+'/primeiro-acesso.html'),'POST',{email},null);say('Se o e-mail estiver cadastrado e o serviço de entrega estiver disponível, você receberá as instruções de acesso. Confira a caixa de entrada e o spam.')}catch(err){say(err.message)}finally{b.disabled=false}};
$('password-form').onsubmit=async e=>{e.preventDefault();const b=e.submitter,p=$('new-password').value;if(!token)return;if(p!==$('repeat-password').value){say('As senhas não coincidem.');return;}if(p.length<12||new TextEncoder().encode(p).length>72){say('Use pelo menos 12 caracteres e no máximo 72 bytes.');return;}b.disabled=true;say('');try{await auth('user','PUT',{password:p},token);const old=token;token='';$('new-password').value='';$('repeat-password').value='';$('password-form').hidden=true;$('activation-title').textContent='Senha definida';$('activation-text').textContent='Sua senha foi atualizada. Acesse o portal com seu e-mail e a nova senha.';say('Tudo pronto.');await auth('logout','POST',null,old).catch(()=>{})}catch(err){say(err.message)}finally{b.disabled=false}};
init();
