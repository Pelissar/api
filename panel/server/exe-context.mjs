// Select a bounded subset of already-authorized enterprise data; never queries another tenant.
// Relevance is lexical, not a guarantee of factual accuracy or a tokenizer.
const normal = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const stop = new Set('a o as os um uma uns umas de da do das dos e em no na nos nas por para com sem sobre que qual quais quanto quantos quantas como quando onde se ao aos eu voce voces me meu minha seu sua seus suas ele ela eles elas esse essa este esta isso isto aquele aquela aqui ali tambem mais menos muito muita favor gostaria queria quero preciso pode poderia consegue saber diga fale tem tenho ter ser sao foi era seja sim nao ok certo beleza obrigado obrigada oi ola bom boa dia tarde noite informar informacao informacoes detalhe detalhes agora hoje mesmo novamente outro outra quais porque'.split(' '));
const generic = new Set('preco precos valor valores custo custos custa custam custar prazo prazos entrega entregas pagamento pagamentos parcela parcelas estoque disponibilidade disponivel disponiveis tem produto produtos servico servicos catalogo lista opcoes modelos informacoes informacao detalhes detalhe funciona funcionamento garantia garantias orcamento orcamentos desconto descontos compra comprar venda vender tamanho tamanhos cor cores oferecem oferecer oferecido oferecidos vende vendem vender trabalha trabalham faz fazem feito feitos possui possuem'.split(' '));
const synonyms = [ ['preco','valor','custo','custa','custam','custar','precos','valores','custos'], ['frete','entrega','envio','entregas'], ['parcelamento','parcelar','parcelas','parcela'], ['disponibilidade','disponivel','disponiveis','estoque'], ['instalacao','instalar','instalacoes'], ['garantia','garantias'] ];
const aliases = new Map(synonyms.flatMap(group=>group.map(t=>[t,group[0]])));
function canon(t){const s=aliases.get(t)||t;return s.length>=5&&s.endsWith('s')?s.slice(0,-1):s;}
function terms(s){return [...new Set((normal(s).match(/[a-z0-9]+/g)||[]).filter(t=>!stop.has(t)&&(t.length>=2||/^\d$/.test(t))).map(canon))].slice(0,100)}
const common = new Set([...generic].map(canon));
const strong = ts => ts.filter(t=>!common.has(t));
const compact = s => String(s??'').trim().slice(0,2400);
const active = m => m && !m.internal && m.wa_origin!=='history' && ['client','admin','team','ai'].includes(m.author_role);
const browsing = /\b(?:quais|lista|catalogo|opcoes|modelos|todos|todas|voces oferecem|voces vendem|voc[eê]s tem|servicos oferecidos)\b/;
export function contextQuery({latest=[],history=[],words=''}={}){
 const current=latest.length?latest.map(m=>compact(typeof m==='string'?m:m?.body)).join(' '):compact(words);
 const primary=terms(current);
 // Only borrow a nearby topic for a short follow-up, never for a named new subject.
 const followup=strong(primary).length===0 && current.length<=180 && !browsing.test(normal(current));
 let secondary=[];
 if(followup){
  const currentBodies=new Set(latest.map(m=>compact(typeof m==='string'?m:m?.body)));
  if(current)currentBodies.add(compact(current));
  for(const m of history.filter(active).slice(0,8)){
   const body=compact(m.body);if(currentBodies.has(body))continue;
   const found=strong(terms(body));
   if(found.length){secondary=found.slice(0,16);break;}
  }
 }
 return {primary,secondary,browse:browsing.test(normal(current)),followup};
}
const fieldsCatalog={name:10,sku:16,category:5,description:3,details:2,lead_time:1};
const fieldsFacts={title:10,content:3};
function score(item,query,weights){
 const bag=new Map();
 for(const [field,weight] of Object.entries(weights))for(const t of terms(item[field]))bag.set(t,Math.max(weight,bag.get(t)||0));
 let specific=0, general=0, previous=0;
 for(const t of query.primary){const w=bag.get(t)||0;if(common.has(t))general+=w;else specific+=w;}
 for(const t of query.secondary)previous+=bag.get(t)||0;
 // A shared generic word cannot beat a matching product name or SKU.
 return {specific,previous,general,total:specific*5+previous*3+general};
}
function select(items,query,weights,project,max,bytes,fallback){
 const ranked=(Array.isArray(items)?items:[]).filter(x=>x&&typeof x==='object'&&!Array.isArray(x)&&x.active!==false).map((x,i)=>({x,i,...score(x,query,weights)})).sort((a,b)=>b.total-a.total||a.i-b.i);
 const specific=strong(query.primary).length>0;
 let chosen;
 if(query.browse&&!specific)chosen=ranked.slice(0,max);
 else if(specific)chosen=ranked.filter(r=>r.specific>0).slice(0,max);
 else if(query.secondary.length){chosen=ranked.filter(r=>r.previous>0).slice(0,max);if(!chosen.length)chosen=ranked.filter(r=>r.general>0).slice(0,fallback);}
 else chosen=ranked.filter(r=>r.general>0).slice(0,max);
 if(!chosen.length&&fallback>0)chosen=ranked.slice(0,fallback);
 const result=[];let used=2;
 for(const {x} of chosen){const projected=project(x),length=new TextEncoder().encode(JSON.stringify(projected)).length+1;if(used+length>bytes)continue;result.push(projected);used+=length;}
 return result;
}
const cut=(s,n)=>typeof s==='string'?s.slice(0,n):undefined;
const projectProduct=x=>({kind:cut(x.kind,32),name:cut(x.name,160),sku:cut(x.sku,120),category:cut(x.category,160),description:cut(x.description,1200),details:cut(x.details,1800),price:x.price===null||typeof x.price==='string'||typeof x.price==='number'?x.price:null,stock:x.stock===null||typeof x.stock==='number'||typeof x.stock==='string'?x.stock:null,lead_time:cut(x.lead_time,500),sector:cut(x.sector,40)});
const projectFact=x=>({title:cut(x.title,180),content:cut(x.content,4000)});
export function selectRelevantContext({catalog=[],knowledge=[],latest=[],history=[],words=''}={}){
 const query=contextQuery({latest,history,words});
 // Unmatched named questions should not receive random products. Include a few
 // approved knowledge entries as fallback because policies may use different wording.
 return {products:select(catalog,query,fieldsCatalog,projectProduct,query.browse?10:12,16000,0),facts:select(knowledge,query,fieldsFacts,projectFact,8,14000,2)};
}
