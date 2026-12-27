export const root='https://exeai.com.br';
export const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const json=data=>'<script type="application/ld+json">'+JSON.stringify(data).replaceAll('<','\\u003c')+'</script>';
const org={'@type':'Organization','@id':root+'/#empresa',name:'Pelissar Software',url:'https://pelissarsoftware.site/',brand:{'@type':'Brand',name:'EXE AI'}};
const website={'@type':'WebSite','@id':root+'/#site',url:root+'/',name:'EXE AI',inLanguage:'pt-BR',publisher:{'@id':org['@id']}};
const app={'@type':'SoftwareApplication','@id':root+'/#software',name:'EXE AI',applicationCategory:'BusinessApplication',operatingSystem:'Web',inLanguage:'pt-BR',url:root+'/',publisher:{'@id':org['@id']},description:'Atendimento pelo WhatsApp com IA, transferência para a equipe e CRM de propostas comerciais.'};
export const sitemap=paths=>'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+esc(root+p)+'</loc></url>').join('\n')+'</urlset>';
export function meta(path,title,description,post){
 const url=root+path, type=post?'article':'website', image=root+'/exe-social.jpg';
 const graph=[org,website];
 if(path==='/')graph.push(app);
 else{
  const crumbs=[['Início','/']];
  if(post)crumbs.push(['Blog','/blog/']);
  crumbs.push([title,path]);
  graph.push({'@type':'BreadcrumbList',itemListElement:crumbs.map(([name,p],i)=>({'@type':'ListItem',position:i+1,name,item:root+p}))});
  if(post)graph.push({'@type':'BlogPosting',headline:title,description,image,mainEntityOfPage:url,author:{'@id':org['@id']},publisher:{'@id':org['@id']},datePublished:post.created_at,dateModified:post.updated_at,inLanguage:'pt-BR'});
 }
 const t=esc(path==='/'?title:title+' | EXE AI'),d=esc(description);
 return `<title>${t}</title><meta name="description" content="${d}">
 <link rel="canonical" href="${esc(url)}"><meta name="robots" content="index,follow,max-image-preview:large">
 <meta property="og:type" content="${type}"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="EXE AI">
 <meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:url" content="${esc(url)}">
 <meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="EXE AI • Atendimento com IA no WhatsApp">
 <meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${image}"><meta name="twitter:title" content="${t}"><meta name="twitter:description" content="${d}">
 <link rel="stylesheet" href="/market.css"><link rel="stylesheet" href="/site-support.css"><script defer src="/site-support.js"></script><script defer src="/metrics.js"></script>
 ${json({'@context':'https://schema.org','@graph':graph})}`;
}
export function page(path,title,desc,content,post){
 const missing=path==='/404.html';
 return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta name="theme-color" content="#091423"><link rel="icon" href="/exe-favicon-v4.png"><link rel="stylesheet" href="/home.css">
 ${missing?'<title>Página não encontrada | EXE AI</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/market.css">':meta(path,title,desc,post)}</head>
 <body class="market"><a class="skip" href="#principal">Pular para conteúdo</a>
 <header class="marketNav"><div class="wrap"><a class="wordmark" href="/"><img src="/brand-v4.webp" width="42" height="33" alt="">EXE AI</a>
 <nav aria-label="Principal"><a href="/#solucoes">Soluções</a><a href="/blog/">Blog</a><a href="/planos/">Planos</a><a href="/painel.html">Entrar</a></nav></div></header>
 <main id="principal"><div class="intro"><div class="wrap"><nav aria-label="Caminho"><a href="/">Início</a> / ${post?'<a href="/blog/">Blog</a> / ':''}${esc(title)}</nav>
 <h1>${esc(title)}</h1><p>${esc(desc)}</p></div></div>
 <div class="wrap reading">${content}</div></main>
 <footer class="footer"><div class="wrap footer-inner"><a href="/">EXE AI · Pelissar Software</a><div><a href="/status/">Status e avisos</a><a href="/#dados">Privacidade</a><a href="/blog/">Blog</a><a href="/#contato">Fale conosco</a></div></div></footer></body></html>`;
}
export const actions=topic=>`<div class="sales"><a href="/#produto" class="button primary">Ver demonstração ↓</a><a class="button dark-button" rel="noopener noreferrer" href="https://wa.me/5518920087819?text=${encodeURIComponent('Olá! Quero conhecer a EXE AI. Meu interesse é '+topic+'.')}">Falar pelo WhatsApp ↗</a></div>`;
