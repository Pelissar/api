import {getStore} from '@netlify/blobs';
import {purgeClosedSupport} from '../server/site-help.mjs';
export const config={schedule:'25 6 * * *'};
export default async function cleanup(){
 const store=getStore({name:'exe-site-support',consistency:'strong'});
 const removed=await purgeClosedSupport(store);
 console.log(JSON.stringify({task:'closed-support-cleanup',removed}));
}
