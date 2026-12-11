import test from 'node:test';
import assert from 'node:assert/strict';
import {runScheduledQueue} from '../functions/wa-retry.mjs';

function capture(){
 const logs=[];
 const logger=Object.fromEntries(['info','warn','error'].map(level=>[level,value=>logs.push({level,...JSON.parse(value)})]));
 return {logs,logger};
}
test('scheduled queue classifies all operational states',async()=>{
 for(const [state,level] of [['accepted','info'],['empty','info'],['cancelled','info'],['disabled','info'],['unavailable','warn'],['unconfirmed','warn'],['not_configured','warn']]){
  const {logs,logger}=capture();
  assert.equal(await runScheduledQueue(async()=>({state,reason:'private-value'}),logger),state);
  assert.deepEqual(logs,[{level,component:'exe-wa-scheduled',state}]);
 }
});
test('unexpected errors never disclose exception contents',async()=>{
 const {logs,logger}=capture();
 assert.equal(await runScheduledQueue(async()=>{throw Error('sensitive-value')},logger),'unexpected_error');
 assert.deepEqual(logs,[{level:'error',component:'exe-wa-scheduled',state:'unexpected_error'}]);
});
test('unrecognized worker outcomes are safely classified',async()=>{
 const {logs,logger}=capture();
 assert.equal(await runScheduledQueue(async()=>({state:'private-value'}),logger),'unknown');
 assert.deepEqual(logs,[{level:'warn',component:'exe-wa-scheduled',state:'unknown'}]);
});
