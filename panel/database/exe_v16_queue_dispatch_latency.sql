-- Align dispatch lookahead with the V16 inbound debounce (4 seconds).
-- Worker waits 4.4 seconds before claiming. Preserve the eight-second
-- dispatch throttle, ticket authorization, lease and idempotency checks.
begin;
do $fix$
declare definition text; next_definition text; recovery_job bigint;
begin
 select pg_get_functiondef('luiza_private.edge_worker_dispatch(boolean)'::regprocedure) into strict definition;
 if position('o.available_at<=clock_timestamp()+interval ''4 seconds''' in definition)=0 then
  next_definition:=replace(definition,'o.available_at<=clock_timestamp()+interval ''3 seconds''','o.available_at<=clock_timestamp()+interval ''4 seconds''');
  if next_definition=definition then raise exception 'Unexpected dispatch lookahead';end if;
  execute next_definition;
 end if;
 select jobid into strict recovery_job from cron.job where jobname='luiza-edge-worker-recovery';
 -- The cron callback already refuses dispatch when no eligible jobs exist.
 -- A short recovery interval covers bursts suppressed by the throttle.
 perform cron.alter_job(recovery_job,schedule:='10 seconds');
 if not exists(select 1 from cron.job where jobid=recovery_job and schedule='10 seconds' and active) then
  raise exception 'Recovery schedule not active';
 end if;
end
$fix$;
commit;
