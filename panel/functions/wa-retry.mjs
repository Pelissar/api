import {runQueue} from '../server/wa-worker.mjs';
export default async function handler(){await runQueue();return new Response(null,{status:204})}
export const config={schedule:'*/5 * * * *'};
