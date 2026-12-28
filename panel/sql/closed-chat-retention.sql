-- WhatsApp and web portal. No request parameter can change the retention period.
create function luiza_private.exe_purge_closed_chats() returns integer
language plpgsql security invoker set search_path='' set lock_timeout='2s' as $$
declare
 cutoff constant timestamptz := statement_timestamp() - interval '720 hours';
 removed int := 0;
 candidate uuid;
begin
 if not pg_try_advisory_xact_lock(hashtextextended('exe:closed-chats:retention',0)) then return 0; end if;
 -- Lock the parent first. Recheck the children under a fresh snapshot before deletion.
 for candidate in
  select t.id from public.luiza_threads t
  where t.status in ('CLOSED','RESOLVED') and t.channel in ('web','whatsapp')
    and t.created_at<cutoff and t.updated_at<cutoff
    and not exists(select from public.exe_proposals p where p.thread_id=t.id)
    and not exists(select from luiza_private.pix_steps p where p.thread_id=t.id)
  order by t.updated_at limit 500 for update of t skip locked
 loop
  delete from public.luiza_threads t
   where t.id=candidate and t.status in ('CLOSED','RESOLVED') and t.updated_at<cutoff
   and not exists(select from public.luiza_events e where e.thread_id=t.id and e.created_at>=cutoff)
   and not exists(select from public.luiza_messages m where m.thread_id=t.id and (m.created_at>=cutoff or m.wa_status_at>=cutoff))
   and not exists(select from public.exe_inbox_changes c where c.thread_id=t.id and c.changed_at>=cutoff)
   and not exists(select from luiza_private.wa_outbox w where w.thread_id=t.id and
     (w.state not in ('ACCEPTED','CANCELLED','FAILED') or w.updated_at>=cutoff or w.created_at>=cutoff or w.proposal_id is not null))
   and not exists(select from luiza_private.site_jobs j where j.thread_id=t.id and j.created_at>=cutoff)
   and not exists(select from luiza_private.ai_requests r where r.thread_id=t.id and r.created_at>=cutoff)
   and not exists(select from public.exe_proposals p where p.thread_id=t.id)
   and not exists(select from luiza_private.pix_steps p where p.thread_id=t.id)
   and not exists(select from public.luiza_messages m where m.thread_id=t.id and
     (exists(select from public.exe_proposals p where p.source_id=m.id)
      or exists(select from luiza_private.ed_orders o where m.id in (o.receipt,o.machine_msg))));
  if found then removed:=removed+1; end if;
 end loop;
 return removed;
end $$;
revoke all on function luiza_private.exe_purge_closed_chats() from public,anon,authenticated;
select cron.schedule('exe-purge-closed-chats-30d','15 6 * * *','select luiza_private.exe_purge_closed_chats()');
