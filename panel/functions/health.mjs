import {getStore} from '@netlify/blobs';
import {serve} from '../server/health.mjs';
export const config={rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
export default async function health(req){
 try{return await serve(req,getStore({name:'exe-public-health',consistency:'strong'}))}
 catch{return Response.json({error:'indisponivel'},{status:503,headers:{'Cache-Control':'no-store'}})}
}
