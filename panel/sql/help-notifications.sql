-- Only a recipient and opaque revision travel through Realtime.
create table public.exe_help_signals(
 recipient uuid primary key, revision uuid not null default gen_random_uuid()
);
alter table public.exe_help_signals enable row level security;
revoke all on public.exe_help_signals from public,anon,authenticated;
grant select on public.exe_help_signals to authenticated;
create policy own_help_signal on public.exe_help_signals for select to authenticated using(recipient=(select auth.uid()));
create table luiza_private.help_unread(
 recipient uuid not null, case_id bigint references luiza_private.company_cases(id) on delete cascade,
 version int not null, primary key(recipient,case_id)
);
alter table luiza_private.help_unread enable row level security;
revoke all on luiza_private.help_unread from public,anon,authenticated;
create function luiza_private.notify_company_help() returns trigger
language plpgsql security definer set search_path='' as $$
declare target uuid; sender uuid:=auth.uid(); is_message boolean;
begin
 is_message:=tg_op='INSERT' or new.messages is distinct from old.messages or (old.state='closed' and new.state='open');
 for target in select new.requester union select user_id from luiza_private.exe_platform_owners order by 1 loop
  if target=sender then
   delete from luiza_private.help_unread where recipient=target and case_id=new.id;
  elsif is_message then
   insert into luiza_private.help_unread(recipient,case_id,version) values(target,new.id,new.version)
   on conflict(recipient,case_id) do update set version=excluded.version;
  end if;
  insert into public.exe_help_signals(recipient) values(target)
   on conflict(recipient) do update set revision=excluded.revision;
 end loop;
 return new;
end $$;
revoke all on function luiza_private.notify_company_help() from public,anon,authenticated;
create trigger help_notify after insert or update of version on luiza_private.company_cases
 for each row execute function luiza_private.notify_company_help();
create function luiza_private.help_alerts(p_case bigint,p_version int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); manager boolean:=coalesce(luiza_private.exe_owner(),false); tid text;
begin
 if actor is null then raise exception 'denied' using errcode='42501';end if;
 if not manager then
  select a.tenant_id into tid from public.luiza_accounts a join public."Tenant" t on t.id=a.tenant_id
   where a.user_id=actor and a.role in ('admin','team') and a.active and t."isActive";
  if tid is null then raise exception 'denied' using errcode='42501';end if;
 end if;
 if p_case is not null then
  delete from luiza_private.help_unread u using luiza_private.company_cases c
   where u.recipient=actor and c.id=u.case_id and u.case_id=p_case
    and (manager or (c.tenant=tid and c.requester=actor)) and c.version=p_version and u.version<=p_version;
  if found then update public.exe_help_signals set revision=gen_random_uuid() where recipient=actor;end if;
 end if;
 return (select coalesce(jsonb_agg(u.case_id order by c.updated desc),'[]'::jsonb)
   from luiza_private.help_unread u join luiza_private.company_cases c on u.case_id=c.id
   where u.recipient=actor and (manager or (c.tenant=tid and c.requester=actor)));
end $$;
create function public.exe_help_alerts(p_case bigint default null,p_version int default null)
returns jsonb language sql security invoker set search_path='' as $$
 select luiza_private.help_alerts(p_case,p_version)
$$;
revoke all on function public.exe_help_alerts(bigint,int),luiza_private.help_alerts(bigint,int) from public,anon;
grant execute on function public.exe_help_alerts(bigint,int),luiza_private.help_alerts(bigint,int) to authenticated;
alter publication supabase_realtime add table public.exe_help_signals;
