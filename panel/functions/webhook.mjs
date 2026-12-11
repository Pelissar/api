import {observeQueueDrain} from '../server/queue-observability.mjs';
import {handleWebhook} from '../server/coexy-webhook.mjs';
import {drainQueue} from '../server/wa-worker.mjs';
import {sendingEnabled} from '../server/coexy-api.mjs';

const reasons = new Set(['method_not_allowed','webhook_not_configured','unsupported_media_type','invalid_body','invalid_signature','invalid_meta_payload','database_unavailable','database_confirmation_missing','channel_not_enabled_or_stale_message','history_batch_too_large']);
const count = (value) => Number.isSafeInteger(value) && value >= 0 ? value : null;

export default async function handler(req,context) {
  try {
    const response = await handleWebhook(req);
    // Diagnostic metadata only; never log headers, secrets, phone IDs or message bodies.
    try {
      const result = await response.clone().json();
      const record = {
        component: 'coexy-webhook',
        method: req.method === 'POST' ? 'POST' : 'other',
        status: response.status,
        reason: reasons.has(result.error) ? result.error : result.error ? 'other_error' : 'processed',
        received: count(result.received),
        accepted: count(result.accepted),
        duplicates: count(result.duplicates),
        ignored: count(result.ignored),
        history: count(result.history),
        events: count(result.events),
        statuses: count(result.statuses),
        aux_ignored: count(result.aux_ignored)
      };
      console.info(JSON.stringify(record));
      if(response.ok&&record.received>0&&sendingEnabled()&&typeof context?.waitUntil==='function')context.waitUntil(observeQueueDrain('webhook',async()=>{await new Promise(resolve=>setTimeout(resolve,2300));await drainQueue()}));
    } catch {
      console.info(JSON.stringify({component:'coexy-webhook',status:response.status,reason:'response_summary_unavailable'}));
    }
    return response;
  } catch {
    console.error(JSON.stringify({component:'coexy-webhook',status:500,reason:'unexpected_error'}));
    return new Response(JSON.stringify({error:'unexpected_error'}),{status:500,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
  }
}
