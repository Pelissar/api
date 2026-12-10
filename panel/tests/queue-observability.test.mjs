import test from 'node:test';
import assert from 'node:assert/strict';
import {observeQueueDrain} from '../server/queue-observability.mjs';

test('successful queue drain preserves result without error logs',async()=>{
 const logs=[];
 assert.equal(await observeQueueDrain('manual',async()=>{}, {error:x=>logs.push(x)}),true);
 assert.deepEqual(logs,[]);
});
test('failed background drain logs only allowed classifications',async()=>{
 for(const [origin,source] of [['webhook','webhook'],['manual','manual'],['private-value','unknown']]){
  const logs=[];
  assert.equal(await observeQueueDrain(origin,async()=>{throw Error('sensitive-value')},{error:x=>logs.push(JSON.parse(x))}),false);
  assert.deepEqual(logs,[{component:'exe-wa-drain',source,state:'unexpected_error'}]);
 }
});
