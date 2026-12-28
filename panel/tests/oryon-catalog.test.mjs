import test from "node:test";
import assert from "node:assert/strict";
import {readOryonCatalog,mergeOryonCatalog,resolveOryonCatalog} from "../server/oryon-catalog.mjs";
const tenantId="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",other="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",token="a".repeat(64);
const env={EXEAI_ORYON_CONNECTIONS:JSON.stringify([{tenantId,origin:"https://notafiscal26.netlify.app",token}])};
test("consulta tenant vinculado com credencial privada e somente campos comerciais",async()=>{
 const result=await readOryonCatalog({tenantId,env,query:"produto",fetcher:async(url,init)=>{
  assert.equal(url,"https://notafiscal26.netlify.app/api/integrations/exeai/catalog");
  assert.equal(init.headers["x-exe-tenant"],tenantId);assert.equal(init.redirect,"error");assert.equal(init.method,"POST");
  return Response.json({ok:true,version:"oryon-exeai-v1",readOnly:true,products:[{kind:"product",source:"oryon",sku:"ABC",name:"Produto",category:"Teste",price:15,stock:2,cost:1}]});
 }});
 assert.equal(result.state,"ready");assert.equal(result.products[0].price,15);assert.equal("cost" in result.products[0],false);
 assert.equal(mergeOryonCatalog([{sku:"ABC",price:1}],result)[0].price,15);
});
test("tenant externo, URL arbitrária e falha remota não expõem consulta",async()=>{
 const fail=()=>{throw Error("não deve consultar");};
 assert.equal((await readOryonCatalog({tenantId:other,env,fetcher:fail})).state,"disabled");
 assert.equal((await readOryonCatalog({tenantId,env:{EXEAI_ORYON_CONNECTIONS:env.EXEAI_ORYON_CONNECTIONS.replace("notafiscal26.netlify.app","evil.example")},fetcher:fail})).state,"unavailable");
 assert.equal((await readOryonCatalog({tenantId,env,fetcher:async()=>new Response("",{status:503})})).state,"unavailable");
});

test("worker usa somente a identidade da fila e nunca transmite a conversa ao ORYON",async()=>{
 const local=[{kind:"product",sku:"old",price:12},{kind:"service",sku:"svc",price:8}];
 const result=await resolveOryonCatalog({tenantId,local,env,fetcher:async(url,init)=>{
  assert.deepEqual(JSON.parse(init.body),{query:"",limit:30});
  assert.equal(init.headers["x-exe-tenant"],tenantId);
  return Response.json({ok:true,version:"oryon-exeai-v1",readOnly:true,products:[]});
 }});
 assert.equal(result.state,"ready");
 const down=await resolveOryonCatalog({tenantId,local,env,fetcher:async()=>new Response("",{status:503})});
 assert.deepEqual(down.catalog,[local[1]]);
 const disabled=await resolveOryonCatalog({tenantId:other,local,env,fetcher:()=>{throw Error("unexpected");}});
 assert.deepEqual(disabled.catalog,local);
});
