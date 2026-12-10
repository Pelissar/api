-- Technical integrations and account management: owner / tenant-admin separation.
begin;
create or replace function luiza_private.exe_management_extra(p_actor uuid,p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
  v_access jsonb; tid text; uid uuid; channel_id uuid;
  target public.luiza_accounts%rowtype; current_channel public.luiza_coexy_channels%rowtype;
  v_name text; mail text; old_email text; sec text; v_enabled boolean; phone_id text;
begin
  v_access:=luiza_private.exe_manage(p_actor,'access','{}'::jsonb);
  tid:=nullif(btrim(p_data->>'tenant_id'),'');
  if p_action in ('list_integrations','update_integration','link_integration') then
    if (v_access->>'owner') is distinct from 'true' then raise exception 'EXE_DENIED' using errcode='42501';end if;
    if tid is null or not exists(
      select 1 from public."Tenant" t where t.id=tid and t."isActive"
      and (exists(select 1 from public.exe_company_plans b where b.tenant_id=t.id)
           or exists(select 1 from public.luiza_preferences pr where pr.tenant_id=t.id))
    ) then raise exception 'EXE_DENIED' using errcode='42501';end if;
    if p_action='list_integrations' then
      return jsonb_build_object(
        'channels',coalesce((select jsonb_agg(to_jsonb(x) order by x.label,x.id) from
          (select c.id,c.label,c.phone_number_id,c.enabled,c.last_received_at,c.waba_id,c.display_phone,c.verified_name,c.name_decision,c.history_progress,c.history_updated_at
           from public.luiza_coexy_channels c where c.tenant_id=tid)x),'[]'::jsonb),
        'events',coalesce((select jsonb_agg(to_jsonb(x) order by x.occurred_at desc) from
          (select e.id,e.event_type,e.summary,e.occurred_at from public.luiza_coexy_events e where e.tenant_id=tid order by e.occurred_at desc limit 50)x),'[]'::jsonb),
        'worker',(select jsonb_build_object('enabled',s.enabled,'last_state',s.last_state,'last_reason',s.last_reason,'last_run_at',s.last_run_at) from luiza_private.edge_worker_state s where s.singleton),
        'automation',(select jsonb_build_object('ai_enabled',pr.ai_enabled,'auto_whatsapp_enabled',pr.auto_whatsapp_enabled) from public.luiza_preferences pr where pr.tenant_id=tid),
        'queue',(select jsonb_build_object('queued',count(*) filter(where o.state='QUEUED'),'running',count(*) filter(where o.state='RUNNING'),'failed',count(*) filter(where o.state='FAILED')) from luiza_private.wa_outbox o join public.luiza_threads t on t.id=o.thread_id where t.tenant_id=tid)
      );
    end if;
    v_name:=btrim(p_data->>'label');
    if v_name is null or char_length(v_name) not between 1 and 120 or v_name~'[[:cntrl:]]' then raise exception 'EXE_INVALID';end if;
    if p_action='link_integration' then
      phone_id:=p_data->>'phone_number_id';
      if phone_id is null or phone_id!~'^[0-9]{5,40}$' or (p_data->>'confirmed') is distinct from 'true' then raise exception 'EXE_INVALID';end if;
      insert into public.luiza_coexy_channels(tenant_id,label,phone_number_id,enabled)
      values(tid,v_name,phone_id,false)
      on conflict(phone_number_id) do nothing returning id into channel_id;
      if channel_id is null then raise exception 'EXE_CHANNEL_EXISTS' using errcode='23505';end if;
    else
      channel_id:=(p_data->>'id')::uuid;
      if jsonb_typeof(p_data->'enabled') is distinct from 'boolean' then raise exception 'EXE_INVALID';end if;
      v_enabled:=(p_data->>'enabled')::boolean;
      select * into current_channel from public.luiza_coexy_channels c where c.id=channel_id and c.tenant_id=tid for update;
      if not found then raise exception 'EXE_DENIED' using errcode='42501';end if;
      update public.luiza_coexy_channels c set label=v_name,enabled=v_enabled where c.id=channel_id and c.tenant_id=tid;
    end if;
    insert into luiza_private.exe_management_audit(actor_id,tenant_id,action,target_id) values(p_actor,tid,p_action,channel_id);
    return jsonb_build_object('id',channel_id,'saved',true);
  end if;
  if (v_access->>'admin') is distinct from 'true' or (v_access->>'owner') is distinct from 'false' or tid is null or tid is distinct from v_access->>'tenant_id' then
    raise exception 'EXE_DENIED' using errcode='42501';
  end if;
  if not exists(select 1 from public."Tenant" t where t.id=tid and t."isActive") then raise exception 'EXE_DENIED' using errcode='42501';end if;
  if p_action='profile_name' then
    v_name:=btrim(p_data->>'display_name');
    if v_name is null or char_length(v_name) not between 2 and 100 or v_name~'[[:cntrl:]]' then raise exception 'EXE_INVALID';end if;
    update public.luiza_accounts a set display_name=v_name where a.user_id=p_actor and a.tenant_id=tid and a.role='admin' and a.active;
    if not found then raise exception 'EXE_DENIED' using errcode='42501';end if;
    insert into luiza_private.exe_management_audit(actor_id,tenant_id,action,target_id) values(p_actor,tid,'profile_name',p_actor);
    return jsonb_build_object('display_name',v_name,'updated',true);
  end if;
  if p_action not in ('check_user_edit','revoke_user_sessions') then raise exception 'EXE_INVALID';end if;
  uid:=(p_data->>'user_id')::uuid;
  select * into target from public.luiza_accounts a where a.user_id=uid and a.tenant_id=tid and a.role in ('team','client');
  if not found or uid=p_actor or exists(select 1 from luiza_private.exe_platform_owners o where o.user_id=uid) then raise exception 'EXE_DENIED' using errcode='42501';end if;
  if p_action='revoke_user_sessions' then
    delete from auth.sessions s where s.user_id=uid;
    insert into luiza_private.exe_management_audit(actor_id,tenant_id,action,target_id) values(p_actor,tid,'credentials_updated',uid);
    return jsonb_build_object('revoked',true);
  end if;
  v_name:=btrim(p_data->>'display_name');sec:=nullif(p_data->>'sector','');
  if jsonb_typeof(p_data->'active') is distinct from 'boolean' or v_name is null or char_length(v_name) not between 2 and 100 or v_name~'[[:cntrl:]]'
    or (target.role='team' and (sec is null or sec not in ('FINANCEIRO','TECNICO','SUPORTE'))) or (target.role<>'team' and sec is not null)
  then raise exception 'EXE_INVALID';end if;
  if target.role='team' and not target.active and (p_data->>'active')::boolean
     and (select count(*) from public.luiza_accounts a where a.tenant_id=tid and a.role='team' and a.active and a.user_id<>uid)>=5
  then raise exception 'EXE_TEAM_LIMIT' using errcode='23514';end if;
  select u.email into old_email from auth.users u where u.id=uid;
  if old_email is null then raise exception 'EXE_DENIED' using errcode='42501';end if;
  if p_data ? 'email' then
    mail:=lower(btrim(p_data->>'email'));
    if mail is null or char_length(mail)>254 or mail!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'EXE_INVALID';end if;
    if exists(select 1 from auth.users u where lower(u.email)=mail and u.id<>uid) then raise exception 'EXE_EMAIL_EXISTS' using errcode='23505';end if;
    if exists(select 1 from luiza_private.exe_company_onboarding o where lower(o.admin_email)=mail and o.user_id is distinct from uid) then raise exception 'EXE_EMAIL_EXISTS' using errcode='23505';end if;
  end if;
  return jsonb_build_object('user_id',uid,'email',old_email,'role',target.role);
end
$fn$;
revoke all on function luiza_private.exe_management_extra(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function luiza_private.exe_management_extra(uuid,text,jsonb) to service_role;
create or replace function public.exe_management_extra(p_actor uuid,p_action text,p_data jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $fn$
 select luiza_private.exe_management_extra(p_actor,p_action,p_data)
$fn$;
revoke all on function public.exe_management_extra(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.exe_management_extra(uuid,text,jsonb) to service_role;

drop policy if exists luiza_coexy_read on public.luiza_coexy_channels;
drop policy if exists luiza_coexy_update on public.luiza_coexy_channels;
drop policy if exists luiza_coexy_insert on public.luiza_coexy_channels;
drop policy if exists luiza_coexy_events_admin on public.luiza_coexy_events;
revoke all on table public.luiza_coexy_channels,public.luiza_coexy_events from anon,authenticated;
revoke update(label,enabled) on public.luiza_coexy_channels from authenticated;
revoke insert(tenant_id,label,phone_number_id,enabled,waba_id,display_phone) on public.luiza_coexy_channels from authenticated;

create or replace function public.luiza_worker_status(p_thread uuid default null::uuid)
returns jsonb language sql stable security invoker set search_path='' as $fn$
 select luiza_private.worker_status(p_thread)-'last_reason'
$fn$;
notify pgrst,'reload schema';
commit;
