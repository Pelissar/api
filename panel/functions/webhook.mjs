import {handleWebhook} from '../server/coexy-webhook.mjs';
export default async function handler(req){return handleWebhook(req)}
