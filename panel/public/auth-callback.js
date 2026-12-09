/* Route only recovery/invitation callbacks from the home page. Never retain credentials. */
(()=>{
 'use strict';
 if(!location.hash)return;
 const params=new URLSearchParams(location.hash.slice(1));
 const out=new URLSearchParams();
 if(params.has('error')||params.has('error_code')){
  const code=params.get('error_code');
  out.set('error','access_denied');
  out.set('error_code',code==='otp_expired'?'otp_expired':'invalid_link');
 }else{
  const type=params.get('type'),token=params.get('access_token')||'';
  if(!['recovery','invite'].includes(type)||!/^[A-Za-z0-9._-]{20,8192}$/.test(token))return;
  out.set('type',type);
  out.set('access_token',token);
 }
 // Same origin and fixed destination. Never forward a refresh token or arbitrary redirect.
 const target='/primeiro-acesso.html#'+out.toString();
 history.replaceState(null,'',location.pathname);
 location.replace(target);
})();
