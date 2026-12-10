import {runQueue} from '../server/wa-worker.mjs';

// Log only fixed operational classifications; never log customer data or secrets.
const states=new Set(['disabled','not_configured','unavailable','empty','cancelled','accepted','unconfirmed']);
export async function runScheduledQueue(worker=runQueue,logger=console){
 try {
  const result=await worker();
  const state=states.has(result?.state)?result.state:'unknown';
  const level=['unavailable','unconfirmed','not_configured','unknown'].includes(state)?'warn':'info';
  logger[level](JSON.stringify({component:'exe-wa-scheduled',state}));
  return state;
 } catch {
  logger.error(JSON.stringify({component:'exe-wa-scheduled',state:'unexpected_error'}));
  return 'unexpected_error';
 }
}
export default async function handler(_req,context){
 if(typeof context?.waitUntil==='function'){
  context.waitUntil(runScheduledQueue());
  return new Response(null,{status:204});
 }
 await runScheduledQueue();
 return new Response(null,{status:204});
}
export const config={schedule:'*/5 * * * *'};
