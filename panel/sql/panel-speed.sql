-- The browser receives invalidations only. The original tables remain outside the publication.
create table public.exe_inbox_changes (
 id uuid primary key default gen_random_uuid(),
 thread_id uuid unique not null references public.luiza_threads(id) on delete cascade,
 tenant_id text not null,
 changed_at timestamptz not null default clock_timestamp()
);
alter table public.exe_inbox_changes enable row level security;
revoke all on public.exe_inbox_changes from public, anon, authenticated;
grant select on public.exe_inbox_changes to authenticated;
create policy visible_thread on public.exe_inbox_changes for select to authenticated
 using (exists (select 1 from public.luiza_threads t where t.id=thread_id and t.tenant_id=exe_inbox_changes.tenant_id));
create function luiza_private.exe_inbox_notify() returns trigger
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if tg_table_name='luiza_threads' then target:=new.id;
 elsif tg_op='DELETE' then target:=old.thread_id;
 else target:=new.thread_id;
 end if;
 insert into public.exe_inbox_changes(thread_id,tenant_id)
 select id,tenant_id from public.luiza_threads where id=target
 on conflict(thread_id) do update set tenant_id=excluded.tenant_id,changed_at=clock_timestamp();
 return null;
exception when others then
 -- Notification failure must never block a message. Polling reconciles missed changes.
 raise warning 'Inbox notification failed: %',sqlstate;
 return null;
end $$;
revoke all on function luiza_private.exe_inbox_notify() from public,anon,authenticated;
create trigger exe_thread_changed after insert or update on public.luiza_threads
 for each row execute function luiza_private.exe_inbox_notify();
create trigger exe_message_changed after insert or update or delete on public.luiza_messages
 for each row execute function luiza_private.exe_inbox_notify();
alter publication supabase_realtime add table public.exe_inbox_changes;

create index if not exists exe_inbox_order on public.luiza_threads(tenant_id,updated_at desc,id desc);
create index if not exists exe_open_queue_order on public.luiza_threads(tenant_id,updated_at desc,id desc)
 where status not in ('RESOLVED','CLOSED');

-- One scan for dashboard totals. Invoker RLS and the active account bound all counts.
create function public.exe_dashboard_counts() returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_array(
 count(*),
 count(*) filter(where t.sector='ATENDIMENTO' and not t.ai_paused and t.assigned_to is null and t.status not in ('RESOLVED','CLOSED')),
 count(*) filter(where t.status='TRANSFERRED' and t.assigned_to is null and (a.role='admin' or t.sector=a.sector)),
 count(*) filter(where t.assigned_to=a.user_id and t.status not in ('RESOLVED','CLOSED')),
 count(*) filter(where t.status in ('RESOLVED','CLOSED')),
 count(*) filter(where t.status='TRANSFERRED' and t.assigned_to is null),
 count(*) filter(where t.status not in ('RESOLVED','CLOSED')))
 from public.luiza_accounts a join public.luiza_threads t on t.tenant_id=a.tenant_id
 where a.user_id=(select auth.uid()) and a.active and a.role in ('admin','team')
$$;
revoke all on function public.exe_dashboard_counts() from public,anon;
grant execute on function public.exe_dashboard_counts() to authenticated;

-- No actor or tenant parameters. Session, RLS and the existing contract RPC decide access.
create function public.exe_panel_start() returns jsonb
language sql security invoker set search_path='' as $$
 select jsonb_build_object(
   'profile',jsonb_build_object('user_id',a.user_id,'tenant_id',a.tenant_id,'display_name',a.display_name,'role',a.role,'sector',a.sector,'active',a.active),
   'contract',case when a.role in ('admin','team') then public.exe_subscription('read') end,
   'company_name',(select p.company_name from public.luiza_preferences p where p.tenant_id=a.tenant_id limit 1))
 from public.luiza_accounts a where a.user_id=(select auth.uid()) and a.active limit 1
$$;
revoke all on function public.exe_panel_start() from public,anon;
grant execute on function public.exe_panel_start() to authenticated;
