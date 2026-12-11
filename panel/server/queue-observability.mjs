// Background processing is best effort after a durable enqueue.
// Never expose raw exceptions, credentials or customer identifiers.
const origins=new Set(['webhook','manual']);
export async function observeQueueDrain(origin,worker,logger=console){
 const source=origins.has(origin)?origin:'unknown';
 try {
  await worker();
  return true;
 } catch {
  logger.error(JSON.stringify({component:'exe-wa-drain',source,state:'unexpected_error'}));
  return false;
 }
}
