import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const js=readFileSync('public/home.js','utf8');
const plans=[
 {name:'Essencial',monthly_price:399,monthly_replies:1000,features:['Até 1 atendente','Histórico']},
 {name:'Profissional',monthly_price:799,monthly_replies:3000,features:['Tudo do Essencial','Até 3 atendentes','CRM']},
 {name:'Empresarial',monthly_price:1399,monthly_replies:6000,features:['Tudo do Profissional','Até 5 atendentes','PDF']}
].reverse();
const pick=vm.runInNewContext(js.slice(js.indexOf('function staffLimit'),js.indexOf('function planGuide'))+js.slice(js.indexOf(' function benefits('),js.indexOf(' const features=new Set'))+'; (n,r,f)=>choosePlan(plans,included,n,r,f)?.name',{plans});
test('Menor mensalidade compatível, independentemente da ordem do catálogo',()=>{
 assert.equal(pick(1,1000),'Essencial');
 assert.equal(pick(2,100),'Profissional');
 assert.equal(pick(1,1001),'Profissional');
 assert.equal(pick(3,3000),'Profissional');
 assert.equal(pick(3,3001),'Empresarial');
 assert.equal(pick(6,100),undefined);
 assert.equal(pick(1,6001),undefined)
});
test('Recursos herdados e exclusivos mudam a indicação sem somar atendentes',()=>{
 assert.equal(pick(1,100,'CRM'),'Profissional');
 assert.equal(pick(1,100,'PDF'),'Empresarial');
 assert.equal(pick(5,6000,'CRM'),'Empresarial');
 assert.equal(pick(5,6000,'Histórico'),'Empresarial');
 assert.equal(pick(4,100,'CRM'),'Empresarial')
});
