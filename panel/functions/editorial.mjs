import {page,actions,sitemap,esc} from '../seo/layout.mjs';
const endpoint='https://zbqyqdabnsgptgnffoum.supabase.co/rest/v1/exe_blog_articles';
const apikey='sb_publishable_evCHEPWx7BJe5v4wY2dc7w_Q2iUOkKY';
const valid=/^[a-z0-9]+(-[a-z0-9]+)*$/;
function result(statusCode,body,type='text/html'){
 return {statusCode,body,headers:{
  'Content-Type':type+'; charset=utf-8',
  'X-Content-Type-Options':'nosniff',
  'Cache-Control':statusCode===200?'public, max-age=60':'no-store',
  'Netlify-CDN-Cache-Control':statusCode===200?'public, durable, s-maxage=300, stale-while-revalidate=60':'no-store'
 }};
}
function missing(){return result(404,page('/404.html','Artigo não encontrado','O endereço pode ter mudado.','<a href="/blog/" class="button dark-button">Ver artigos</a>'))}
export async function handler(event){
 if(!['GET','HEAD'].includes(event.httpMethod))return result(405,'Método indisponível','text/plain');
 const path=event.path||'';
 const article=(path==='/sitemap-blog.xml'?'sitemap.xml':/^\/blog(?:\/|$)/.test(path)?path.slice(6):event.queryStringParameters?.article||'').replace(/\/$/,'');
 const index=!article||article==='index',xml=article==='sitemap.xml';
 if(!(index||xml||valid.test(article)&&article.length<=88))return missing();
 const query=new URLSearchParams({published:'eq.true',order:'created_at.desc,slug.asc',select:xml?'slug':index?'slug,title,summary':'slug,title,summary,body,created_at,updated_at'});
 if(!index&&!xml)query.set('slug','eq.'+article);
 try{
  const r=await fetch(endpoint+'?'+query,{headers:{apikey},signal:AbortSignal.timeout(6500),redirect:'error'});
  if(!r.ok)throw Error('unavailable');
  const rows=await r.json();
  if(xml)return result(200,sitemap(['/blog/',...rows.map(p=>'/blog/'+p.slug+'/')]),'application/xml');
  if(index)return result(200,page('/blog/','Blog da EXE AI','Guias práticos para organizar conversas, qualificar pedidos e planejar o uso de inteligência artificial no WhatsApp.',
   '<div class="resources">'+rows.map(p=>`<a href="/blog/${esc(p.slug)}/"><strong>${esc(p.title)}</strong><span>${esc(p.summary)}</span></a>`).join('')+'</div>'+actions('atendimento no WhatsApp')));
  const p=rows[0];if(!p)return missing();
  const html=p.body.split(/\n+/).filter(s=>s.trim()).map(s=>s.startsWith('## ')?'<h2>'+esc(s.slice(3))+'</h2>':'<p>'+esc(s)+'</p>').join('');
  const date=new Date(p.updated_at).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'});
  return result(200,page('/blog/'+p.slug+'/',p.title,p.summary,`<article><small>Pelissar Software · Atualizado em ${date}</small>${html}
  <div class="resources compact"><a href="/planos/">Comparar planos de IA</a><a href="/ia-para-whatsapp/">IA para WhatsApp</a><a href="/blog/">Todos os artigos</a></div>${actions('a EXE AI')}</article>`,p));
 }catch{return result(503,'Página temporariamente indisponível. Tente novamente em alguns instantes.','text/plain')}
}
