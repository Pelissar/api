import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('V16 grouping and dispatch lookahead stay aligned',()=>{
 const controls=fs.readFileSync(new URL('../database/exe_v16_conversation_controls.sql',import.meta.url),'utf8');
 const fix=fs.readFileSync(new URL('../database/exe_v16_queue_dispatch_latency.sql',import.meta.url),'utf8');
 const worker=fs.readFileSync(new URL('../edge/luiza-worker/index.ts',import.meta.url),'utf8');
 assert.match(controls,/now\(\)\+interval ''4 seconds''/);
 assert.match(fix,/o\.available_at<=clock_timestamp\(\)\+interval ''4 seconds''/);
 assert.match(fix,/schedule:='10 seconds'/);
 assert.match(worker,/setTimeout\(resolve, 4400\)/);
});
