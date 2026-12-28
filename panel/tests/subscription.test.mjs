import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const app=readFileSync('public/app.js','utf8'),management=readFileSync('public/gestao.js','utf8');
const section=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
test('Acesso por plano e por perfil',()=>{
 for(const level of [0,1,2,3]){
  for(const role of ['admin','team','client']){
   const pages=vm.runInNewContext(section(app,'const isAdmin=', 'const el=')+section(app,'function navigationGroups()', 'function buildNav()')+';contract.level=level;navigationGroups().flatMap(x=>x[1])',{me:{role,sector:'SUPORTE'},level});
   assert.equal(pages.includes('helpdesk'),role!=='client');
   assert.equal(pages.includes('subscription'),role==='admin');
   for(const view of ['products','services','proposals','crm'])assert.equal(pages.includes(view),role!=='client'&&level>=2);
   assert.equal(pages.includes('sectors'),role==='admin'&&level>=2)
  }
 }
});
async function simulate(manager,state){
 const calls=[],buttons={},page=manager?'upgrades':'subscription';
 const ctx={me:{user_id:'a'},token:'token',rev:1,view:page,active:true,contract:{level:1},confirm:()=>true,dt:String,money:String,box:()=>({}),add:()=>({}),empty:()=>{},note:()=>{},go:()=>{},buildNav:()=>{},clearReferenceReads:()=>{},rpc:async(_,body)=>{calls.push(body);return state},btn:(_,label,fn)=>{buttons[label]=()=>fn({currentTarget:{}});return {}}};
 const code=manager?section(management,'async function upgradesPage','async function newsPage'):section(app,'async function subscriptionPage','async function catalog');
 await vm.runInNewContext(code+';'+page+'Page({},1)',ctx);
 return {buttons,calls}
}
test('Solicitar e cancelar sem liberar por conta própria',async()=>{
 const option={id:'p',name:'Profissional',price:799,quota:3000};
 const a=await simulate(false,{level:1,options:[option]});
 await a.buttons['Solicitar Profissional']();
 assert.equal(a.calls[1].action,'request');assert.equal(a.calls[1].expected_price,799);assert.equal(a.calls[1].ref,'p');
 const b=await simulate(false,{level:1,options:[option],request:{id:'r',state:'pending'}});
 assert.ok(!b.buttons['Solicitar Profissional']);await b.buttons['Cancelar solicitação']();assert.equal(b.calls[1].action,'cancel')
});
test('Gestão decide pelo identificador do pedido',async()=>{
 for(const [label,action] of [['Aprovar upgrade','approve'],['Recusar','decline']]){
  const a=await simulate(true,[{id:'req',target:'Empresarial'}]);await a.buttons[label]();
  assert.equal(a.calls[1].ref,'req');assert.equal(a.calls[1].action,action)
 }
});
