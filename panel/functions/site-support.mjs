import {getStore} from '@netlify/blobs';
import {handle} from '../server/site-help.mjs';
export const config={rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
export default async function support(req){
 try{return await handle(req,getStore({name:'exe-site-support',consistency:'strong'}))}
 catch{return Response.json({error:'indisponivel'},{status:503,headers:{'Cache-Control':'no-store'}})}
}
