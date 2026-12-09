import {runQueue} from '../server/wa-worker.mjs';
export default async function handler(_req,context){if(typeof context?.waitUntil==='function'){context.waitUntil(runQueue().catch(()=>{}));return new Response(null,{status:204})}await runQueue();return new Response(null,{status:204})}
export const config={schedule:'*/5 * * * *'};
