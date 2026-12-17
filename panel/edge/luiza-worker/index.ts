import { runQueueBatch } from './wa-worker.mjs';

const URL = Deno.env.get('SUPABASE_URL') || '';
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const json = (status: number, data: Record<string, unknown>) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
async function rpc(name: string, args: Record<string, unknown>) {
  if (!URL || !SERVICE) throw new Error('missing_service');
  const response = await fetch(URL + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: { apikey: SERVICE, Authorization: 'Bearer ' + SERVICE, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    redirect: 'error',
    signal: AbortSignal.timeout(6000)
  });
  if (!response.ok) { await response.body?.cancel(); throw new Error('db_rpc_failed'); }
  return await response.json();
}
const knownStates = new Set(['disabled','not_configured','unavailable','empty','cancelled','accepted','unconfirmed','error']);
function cleanReason(value: unknown) {
  return typeof value === 'string' && /^[a-z][a-z0-9_]{0,99}$/.test(value) ? value : null;
}
async function report(state: string, reason: string | null = null) {
  const safe = knownStates.has(state) ? state : 'error';
  try { await rpc('luiza_edge_worker_report', { p_state: safe, p_reason: cleanReason(reason) }); }
  catch { console.warn(JSON.stringify({ component: 'luiza-edge-worker', state: 'report_unavailable' })); }
}
async function processQueue() {
  const env = {
    SUPABASE_SERVICE_ROLE_KEY: SERVICE,
    COEXY_API_KEY: Deno.env.get('COEXY_API_KEY')?.trim() || '',
    OPENAI_API_KEY: Deno.env.get('OPENAI_API_KEY')?.trim() || '',
    OPENAI_MODEL: Deno.env.get('OPENAI_MODEL')?.trim() || 'gpt-4o-mini',
    COEXY_SEND_ENABLED: 'true'
  };
  if (!env.COEXY_API_KEY || !env.OPENAI_API_KEY) {
    const reason = !env.COEXY_API_KEY && !env.OPENAI_API_KEY ? 'missing_openai_and_coexy' : !env.COEXY_API_KEY ? 'missing_coexy_key' : 'missing_openai_key';
    await report('not_configured', reason);
    return { state: 'not_configured', reason };
  }
  // The database lease and the provider idempotency key are shared with Netlify.
  // Resolve channel metadata during the existing inbound debounce, then claim up to three distinct conversations.
  const result = await runQueueBatch({ env, max: 3, readyDelayMs: 4400 });
  await report(result.state, cleanReason(result.reason));
  return result;
}
Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  const token = req.headers.get('x-luiza-dispatch') || '';
  if (!/^[a-f0-9]{64}$/.test(token)) return json(401, { error: 'unauthorized' });
  if (!URL || !SERVICE) return json(503, { error: 'server_not_configured' });
  try {
    if (await rpc('luiza_edge_worker_authorize', { p_token: token }) !== true) return json(401, { error: 'unauthorized' });
  } catch { return json(503, { error: 'authorization_unavailable' }); }
  const task = processQueue().catch(async () => { await report('error', 'worker_exception'); return {state:'error'}; });
  const runtime = (globalThis as unknown as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
  if (typeof runtime?.waitUntil === 'function') {
    runtime.waitUntil(task);
    return json(202, { state: 'dispatched' });
  }
  const result = await task;
  return json(200, { state: result.state });
});
