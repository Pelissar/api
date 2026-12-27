import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {page,actions,meta,sitemap,root} from '../seo/layout.mjs';
import {segments} from '../seo/segments.mjs';
const urls=['/'];
const customPlan=read('seo/custom-plan.html','utf8');
const directory=segments.map(([slug,title])=>`<a href="/${slug}/">${title}</a>`).join('');
 
function create(slug,title,desc,body){
 const path='/'+slug+'/';
 urls.push(path);
 mkdirSync('public'+path,{recursive:true});
 write('public'+path+'index.html',page(path,title,desc,body));
}
for(const [i,[slug,title,desc,customer,answer,steps,question,reply,article]] of segments.entries()){
 const related=segments[(i+1)%segments.length];
 create(slug,title,desc,`<div class="split"><div><span class="eyebrow">FLUXO DE ATENDIMENTO</span><h2>Da primeira pergunta à sua equipe</h2><p>${steps}</p>${actions(title)}</div>
 <aside class="conversation"><div class="chat-heading"><img src="/brand-v4.webp" alt="" width="40" height="32"><strong>EXE AI</strong><small>Exemplo fictício</small></div><div class="messages"><p>${customer}</p><p>${answer}</p></div></aside></div>
 <h2>${question}</h2><p>${reply}</p>
 <div class="resources compact"><a href="/blog/${article}/">Guia prático de atendimento</a><a href="/planos/">Preços e franquias</a><a href="/${related[0]}/">${related[1]}</a></div>`);
}
create('planos','Planos e preços de IA para WhatsApp','Compare os planos Essencial, Profissional e Empresarial ou peça uma proposta personalizada para o seu atendimento no WhatsApp.',
`<h2>Quanto a sua equipe precisa responder?</h2><p>Multiplique as conversas do mês pela média de respostas que a IA vai enviar em cada uma. Com 500 conversas e quatro respostas automatizadas em cada uma, a estimativa é de 2.000 respostas mensais.</p>
<script defer src="/home.js"></script><div id="plan-list" class="plan-grid" aria-live="polite" aria-busy="true">${[['Essencial','399','1.000','1 atendente, dúvidas frequentes e atendimento humano.'],['Profissional','799','3.000','Até 3 atendentes, CRM, catálogo, propostas e setores.'],['Empresarial','1.399','6.000','Até 5 atendentes, análise de áudios e PDFs e revisão de comprovantes Pix.']].map(([name,price,n,info])=>`<a class="plan" href="/#planos"><strong>${name} · R$ ${price},00/mês</strong><span>${n} respostas de IA por mês</span><span>${info}</span></a>`).join('')}</div>
${customPlan}<details id="compare" hidden><summary>Comparar recursos e franquias</summary><div tabindex="0" id="matrix"></div></details><p id="reference-date">Esses valores são referências comerciais de dezembro de 2026. Confira o catálogo atualizado e confirme implantação, conexão, tarifas do canal e excedentes na proposta.</p><a class="button dark-button" href="/#planos">Consultar valores vigentes</a>
<h2>Como escolher o plano</h2><p>Todos incluem um número de WhatsApp e um administrador. O Essencial atende quem precisa responder dúvidas. Se você envia orçamentos e organiza clientes no CRM, escolha pelo menos o Profissional. Se a equipe também precisa analisar PDFs ou revisar comprovantes Pix, o Empresarial inclui essas etapas. Para outras combinações, solicite uma proposta personalizada.</p>${actions('planos e implantação')}<div class="resources compact"><a href="/blog/quanto-custa-ia-whatsapp/">Como estimar o custo por conversa</a><a href="/crm-whatsapp/">CRM para vendas</a></div>`);
const source=read('seo/home.template','utf8');
const directoryBlock=`<section id="solucoes" class="directory wrap"><span class="eyebrow">SOLUÇÕES</span><h2>Encontre seu tipo de atendimento</h2><div class="resources compact">${directory}<a href="/planos/">Planos e preços</a></div><h2>Guias da EXE AI</h2><div class="resources compact"><a href="/blog/">Ler os artigos do blog</a><a href="/blog/quanto-custa-ia-whatsapp/">Como calcular o custo da IA</a><a href="/blog/automatizar-atendimento/">Automatizar o primeiro atendimento</a></div></section>`;
const home=source.replace('<!--CUSTOM-->',customPlan).replace('<!--SEO-->',meta('/','EXE AI | Atendimento com IA no WhatsApp, CRM e propostas','Automatize o atendimento no WhatsApp com a EXE AI. Organize clientes e propostas no CRM, transfira conversas por setor e teste a demonstração.')).replace('<!--DIRECTORY-->',directoryBlock);
write('public/index.html',home);
write('public/404.html',page('/404.html','Página não encontrada','Confira o endereço ou continue por um destes caminhos.','<div class="resources compact"><a href="/">Página inicial</a><a href="/#produto">Demonstração</a><a href="/blog/">Blog</a><a href="/planos/">Planos</a></div>'));
write('public/sitemap-pages.xml',sitemap(urls));
write('public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['pages','blog'].map(id=>'<sitemap><loc>'+root+'/sitemap-'+id+'.xml</loc></sitemap>').join('')+'</sitemapindex>');
write('public/robots.txt','User-agent: *\nAllow: /\nDisallow: /.netlify/functions/\nSitemap: '+root+'/sitemap.xml\n');
const legacy='https://exeai26.netlify.app';
const rules=[...urls.map(p=>legacy+p+' '+root+p+' 301!'),legacy+'/blog/* '+root+'/blog/:splat 301!',legacy+'/index.html '+root+'/ 301!',legacy+'/sitemap.xml '+root+'/sitemap.xml 301!', 'https://www.exeai.com.br/* '+root+'/:splat 301!','/blog /.netlify/functions/editorial?article=index 200','/blog/* /.netlify/functions/editorial?article=:splat 200','/sitemap-blog.xml /.netlify/functions/editorial?article=sitemap.xml 200'];
// Netlify normalizes trailing slashes. Both /blog forms must resolve without a loop.
write('public/_redirects',rules.join('\n')+'\n');
