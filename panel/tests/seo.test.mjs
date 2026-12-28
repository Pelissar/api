import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {handler} from '../functions/editorial.mjs';
import {segments} from '../seo/segments.mjs';
const file=path=>read('public/'+path,'utf8');
const site='https://exeai.com.br';
test('Public pages have self canonicals, unique metadata and structured data',()=>{
 const paths=['/',...segments.map(s=>'/'+s[0]+'/'),'/planos/'];
 const map=file('sitemap-pages.xml');
 const titles=new Set(),descriptions=new Set();
 for(const path of paths){
  const html=file(path.slice(1)+'index.html');
  assert.ok(map.includes('<loc>'+site+path+'</loc>'));
  assert.equal(html.match(/rel="canonical"/g)?.length,1);
  assert.ok(html.includes('rel="canonical" href="'+site+path+'"'));
  assert.equal(html.match(/<h1>/g)?.length,1);
  titles.add(html.match(/<title>([^<]+)/)[1]);
  descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
  const graph=JSON.parse(html.match(/application\/ld\+json">([^<]+)/)[1])['@graph'];
  assert.ok(graph.some(x=>x['@type']===(path==='/'?'SoftwareApplication':'BreadcrumbList')));
  assert.ok(!html.includes('noindex')&&!html.includes('<!--SEO-->'));
 }
 assert.equal(titles.size,paths.length);assert.equal(descriptions.size,paths.length);
 assert.match(file('404.html'),/noindex/);assert.match(file('robots.txt'),/Sitemap: https:\/\/exeai.com.br\/sitemap.xml/);
 assert.match(file('sitemap.xml'),/sitemap-blog.xml/);
 assert.ok(!file('_redirects').includes('exeai26.netlify.app/*'));
 assert.equal(read('public/exe-social.jpg')[0],255);
});
test('Editorial pages use anonymous public data, escape markup and exclude drafts',async t=>{
 const article={slug:'exemplo',title:'Título com <script>',summary:'Resumo de uma página de demonstração.',body:'## Primeiro passo\n<img onerror=alert(1)>',created_at:'2026-12-27T12:00:00Z',updated_at:'2026-12-27T12:00:00Z'};
 const get=path=>handler({path,httpMethod:'GET'});
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  const q=new URL(url).searchParams;
  assert.equal(q.get('published'),'eq.true');assert.match(opt.headers.apikey,/^sb_publishable_/);
  return Response.json(q.get('slug')==='eq.ausente'?[]:[article]);
 });
 const post=await get('/blog/exemplo/');
 assert.equal(post.statusCode,200);assert.ok(post.body.includes('BlogPosting'));assert.ok(!post.body.includes('<img onerror'));
 assert.match((await get('/sitemap-blog.xml')).body,/blog\/exemplo\//);
 assert.match((await get('/blog/')).body,/href="\/blog\/exemplo\//);
 assert.equal((await get('/blog/ausente/')).statusCode,404);
 assert.equal((await get('/blog/../')).statusCode,404);
 assert.equal((await handler({httpMethod:'POST',path:'/blog/'})).statusCode,405);
});

test('Generated EXE AI content uses product branding, with clear external processing disclosures',()=>{
 for(const path of ['index.html','404.html','planos/index.html','demo.html','status/index.html',...segments.map(s=>s[0]+'/index.html')]){
  const html=file(path);
  assert.match(html,/EXE AI/);
  assert.doesNotMatch(html,/openai|coexy|supabase|chatgpt/i,path);
 }
 assert.match(file('index.html'),/serviço externo de inteligência artificial/);
 assert.match(file('index.html'),/Preferências de métricas/);
});
