-- Preserve verified ownership independently of user logins and recipient revisions.
create table luiza_private.pix_identity (
 tenant_id text primary key, number_digits text unique, doc text unique not null, legal_name text not null,
 verified_at timestamptz not null default now(), reviewer uuid
);
insert into luiza_private.pix_identity(tenant_id,doc,legal_name,reviewer)
 select tenant_id,doc,legal_name,approved_by from luiza_private.pix_recipient where state='approved';
create table luiza_private.pix_evidence (
 tenant_id text primary key references luiza_private.pix_recipient(tenant_id) on delete cascade,
 ticket uuid unique not null default gen_random_uuid(), actor uuid not null,
 submitted timestamptz not null default now(), change_request boolean not null,
 opened_by uuid, identity_photo bytea not null, bank_photo bytea not null,
 check(octet_length(identity_photo) between 1024 and 786432 and octet_length(bank_photo) between 1024 and 786432)
);
create table luiza_private.channel_ownership(
 number_digits text primary key, provider_id text not null unique, tenant_id text not null, channel_id uuid not null unique
);
alter table luiza_private.channel_ownership enable row level security;
alter table luiza_private.pix_identity enable row level security;
alter table luiza_private.pix_evidence enable row level security;
revoke all on luiza_private.pix_identity,luiza_private.pix_evidence,luiza_private.channel_ownership from public,anon,authenticated;
create function luiza_private.company_number(v text) returns text language sql immutable set search_path='' as $$
 with digits as (select regexp_replace(coalesce(v,''),'[^0-9]','','g') n)
 select case when length(n) in (10,11) and ltrim(v) not like '+%' then '55'||n else n end from digits
$$;
insert into luiza_private.channel_ownership
 select luiza_private.company_number(display_phone),phone_number_id,tenant_id,id from public.luiza_coexy_channels;
update luiza_private.pix_identity i set number_digits=c.number_digits from luiza_private.channel_ownership c where i.tenant_id=c.tenant_id;
create function luiza_private.bind_company_number() returns trigger language plpgsql security definer set search_path='' as $$
declare n text:=luiza_private.company_number(new.display_phone);
begin
 if n !~ '^55[1-9][0-9]{9,10}$' then raise exception 'EXE_INVALID';end if;
 if tg_op='UPDATE' and (old.tenant_id,old.phone_number_id,old.id,luiza_private.company_number(old.display_phone))
   is distinct from (new.tenant_id,new.phone_number_id,new.id,n) then raise exception 'EXE_CHANNEL_EXISTS'; end if;
 if tg_op='INSERT' then
  perform pg_advisory_xact_lock(hashtextextended('exe-business-phone:'||n,0));
  if not exists(select from luiza_private.pix_identity i where i.tenant_id=new.tenant_id and i.number_digits=n) then raise exception 'EXE_CHANNEL_EXISTS';end if;
  insert into luiza_private.channel_ownership values(n,new.phone_number_id,new.tenant_id,new.id);
 end if;
 return new;
exception when unique_violation then raise exception 'EXE_CHANNEL_EXISTS' using errcode='23505';
end $$;
revoke all on function luiza_private.bind_company_number(),luiza_private.company_number(text) from public,anon,authenticated;
create trigger exe_bind_company_number before insert or update of display_phone,phone_number_id,tenant_id,id on public.luiza_coexy_channels
 for each row execute function luiza_private.bind_company_number();
-- Delete pending evidence after 14 days, or immediately after review.
select cron.schedule('exe-expire-pix-evidence','5 7 * * *',$job$delete from luiza_private.pix_evidence where submitted<=now()-interval '14 days'$job$);
CREATE OR REPLACE FUNCTION luiza_private.exe_management_extra(p_actor uuid, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
      insert into public.luiza_coexy_channels(tenant_id,label,phone_number_id,enabled,display_phone)
      values(tid,v_name,phone_id,false,p_data->>'display_phone')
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
     and (select count(*) from public.luiza_accounts a where a.tenant_id=tid and a.role='team' and a.active and a.user_id<>uid)>=luiza_private.plan_seats(luiza_private.plan_level(tid))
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
$function$
;
CREATE OR REPLACE FUNCTION luiza_private.exe_pix_registry(p_tenant text, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 evidence luiza_private.pix_evidence%rowtype; photo1 bytea; photo2 bytea;
 actor uuid:=auth.uid(); management boolean:=coalesce(luiza_private.exe_owner(),false);
 r luiza_private.pix_recipient%rowtype; version_id uuid; tenant_admin boolean;
 d text:=regexp_replace(coalesce(p_data->>'doc',''),'[./ -]','','g');
 nm text:=regexp_replace(trim(p_data->>'legal'),'[[:space:]]+',' ','g');
 holder text:=regexp_replace(trim(p_data->>'holder'),'[[:space:]]+',' ','g');
 institution text:=trim(p_data->>'bank'); city_name text:=upper(trim(p_data->>'city'));
 mode_key text:=p_data->>'key_kind'; k text:=lower(trim(p_data->>'key'));
begin
 if (management is not true and luiza_private.plan_level(p_tenant)<case when p_action='request' then 3 else 1 end) or actor is null or not exists(select from public."Tenant" where id=p_tenant and "isActive") then raise exception 'EXE_DENIED';end if;
 tenant_admin:=not management and exists(select from public.luiza_accounts where user_id=actor and tenant_id=p_tenant and role='admin' and active);
 if not (management or tenant_admin) or p_action is null then raise exception 'EXE_DENIED';end if;
 if p_action='identify' and management then
  declare tel text:=luiza_private.company_number(p_data->>'business_phone');
  begin
   if not luiza_private.pix_doc_ok(d) or tel !~ '^55[1-9][0-9]{9,10}$' or nm is null or length(nm) not between 3 and 120 or nm !~ '^[[:alpha:][:digit:] .&/-]+$' then return jsonb_build_object('error','doc');end if;
   perform pg_advisory_xact_lock(hashtextextended('exe-business-phone:'||tel,0));
   if exists(select from luiza_private.channel_ownership x where x.number_digits=tel and x.tenant_id<>p_tenant) then return jsonb_build_object('error','in_use');end if;
   insert into luiza_private.pix_identity(tenant_id,doc,legal_name,reviewer,number_digits) values(p_tenant,d,nm,actor,tel);
   return luiza_private.exe_pix_registry(p_tenant,'read','{}'::jsonb);
  end;
 end if;
 if p_action<>'read' then
  if not ((p_action in ('request','change','reveal','resubmit') and tenant_admin) or (management and p_action in ('approve','block','remove','evidence','reject_change')))
    or jsonb_typeof(p_data) is distinct from 'object' then raise exception 'EXE_DENIED';end if;
  if management and (p_data - array['revision','verified','confirmed','ticket','checked_doc','checked_name','checked_bank_doc'])<>'{}'::jsonb then raise exception 'EXE_DENIED';end if;
  perform pg_advisory_xact_lock(hashtextextended('exe-pix:'||p_tenant,0));
 end if;
 select * into r from luiza_private.pix_recipient where tenant_id=p_tenant;
 version_id:=r.revision;
 if r.tenant_id is null then
  select revision into version_id from luiza_private.pix_audit where tenant_id=p_tenant and action='remove' order by id desc limit 1;
 end if;
 select * into evidence from luiza_private.pix_evidence where tenant_id=p_tenant and submitted>now()-interval '14 days';
 if p_action<>'read' then
  if p_data->>'revision' is distinct from version_id::text then return jsonb_build_object('error','stale');end if;
  if p_action='reveal' then
   if r.tenant_id is null then raise exception 'EXE_DENIED';end if;
   return jsonb_build_object('key',coalesce(r.random_key::text,r.doc));
  end if;
  if p_action='evidence' then
   if evidence.ticket is null or evidence.ticket::text is distinct from p_data->>'ticket' then return jsonb_build_object('error','stale');end if;
   update luiza_private.pix_evidence set opened_by=auth.uid() where ticket=evidence.ticket;
   return jsonb_build_object('identity',encode(evidence.identity_photo,'base64'),'bank',encode(evidence.bank_photo,'base64'));
  end if;
  if p_action in ('request','change','resubmit') then
   if evidence.ticket is not null or (p_action='change' and coalesce(r.state,'') not in ('approved','blocked'))
     or (p_action='resubmit' and r.state is distinct from 'pending') then return jsonb_build_object('error','stale');end if;
   if length(coalesce(p_data->>'identity_photo','')) not between 1368 and 1048576 or length(coalesce(p_data->>'bank_photo','')) not between 1368 and 1048576 then return jsonb_build_object('error','photos');end if;
   begin
    photo1:=decode(p_data->>'identity_photo','base64');photo2:=decode(p_data->>'bank_photo','base64');
   exception when others then return jsonb_build_object('error','photos');end;
   if photo1=photo2 or least(octet_length(photo1),octet_length(photo2))<1024 or
    substring(photo1 from 1 for 3)<>decode('ffd8ff','hex') or substring(photo2 from 1 for 3)<>decode('ffd8ff','hex') then return jsonb_build_object('error','photos');end if;
  end if;
  if p_action='approve' or (p_action='remove' and r.state in ('approved','blocked')) then
   if evidence.ticket is null or evidence.ticket::text is distinct from p_data->>'ticket' or evidence.actor=actor or evidence.opened_by is distinct from actor
    or evidence.change_request<>(p_action='remove') or p_data->'verified' is distinct from 'true'::jsonb
    or not exists(select from public.luiza_accounts where user_id=evidence.actor and active and tenant_id=p_tenant and role='admin')
    or regexp_replace(p_data->>'checked_doc','[./ -]','','g') is distinct from r.doc
    or regexp_replace(p_data->>'checked_bank_doc','[./ -]','','g') is distinct from r.doc
    or upper(regexp_replace(trim(p_data->>'checked_name'),'[[:space:]]+',' ','g')) is distinct from upper(r.legal_name)
    then return jsonb_build_object('error','ownership');end if;
  end if;
  if p_action='request' then
   if not exists(select from luiza_private.pix_identity where tenant_id=p_tenant) then return jsonb_build_object('error','unregistered');end if;
   if exists(select from luiza_private.pix_identity i where (i.tenant_id=p_tenant and (i.doc<>d or upper(i.legal_name)<>upper(nm))) or (i.doc=d and i.tenant_id<>p_tenant))
    then return jsonb_build_object('error','ownership');end if;
   if r.tenant_id is not null then raise exception 'EXE_DENIED';end if;
   if not luiza_private.pix_doc_ok(d) or coalesce(p_data->>'kind','')<>(case when length(d)=11 then 'CPF' else 'CNPJ' end) then return jsonb_build_object('error','doc');end if;
   if nm is null or length(nm) not between 3 and 120 or nm !~ '^[[:alpha:][:digit:] .&/-]+$' or upper(nm) is distinct from upper(holder)
    or institution is null or length(institution) not between 2 and 80 or institution !~ '^[[:alpha:][:digit:] .&/-]+$'
    or city_name is null or city_name !~ '^[A-Z][A-Z -]{1,14}$' then return jsonb_build_object('error','identity');end if;
   if p_data->'verified' is distinct from 'true'::jsonb or mode_key is null or mode_key not in ('evp','document') then return jsonb_build_object('error','verify');end if;
   if mode_key='evp' then
    if k is null or k !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
     or k is distinct from lower(trim(p_data->>'confirm_key')) or k='00000000-0000-0000-0000-000000000000'
     or position(d in regexp_replace(nm||institution,'[^0-9]','','g'))>0 then return jsonb_build_object('error','evp');end if;
   elsif coalesce(k,'')<>'' or p_data->'share_doc' is distinct from 'true'::jsonb then
    return jsonb_build_object('error','verify');
   end if;
   insert into luiza_private.pix_recipient(tenant_id,legal_name,doc,bank,city,state,requested_by,random_key)
    values(p_tenant,nm,d,institution,city_name,'pending',actor,case when mode_key='evp' then k::uuid end) returning * into r;
   version_id:=r.revision;
  elsif p_action='approve' then
   if r.state is distinct from 'pending' or r.requested_by is null or r.requested_by=actor or p_data->'verified' is distinct from 'true'::jsonb
     or not exists(select from public.luiza_accounts a where a.user_id=r.requested_by and a.tenant_id=p_tenant and a.role='admin' and a.active)
     then return jsonb_build_object('error','verify');end if;

   if not exists(select from luiza_private.pix_identity where tenant_id=p_tenant and doc=r.doc and upper(legal_name)=upper(r.legal_name)) then raise exception 'EXE_DENIED';end if;
   delete from luiza_private.pix_evidence where tenant_id=p_tenant;
   update luiza_private.pix_recipient set state='approved',approved_by=actor,approved_at=clock_timestamp(),revision=gen_random_uuid()
    where tenant_id=p_tenant returning * into r;
   version_id:=r.revision;
   -- No request value supplied by management is ever used as an address.
   update luiza_private.pix_store set evp=r.random_key,
    evp_recipient=case when r.random_key is not null then r.revision end,
    key_version=case when r.random_key is not null then gen_random_uuid() end where tenant_id=p_tenant;
  elsif p_action='block' then
   if r.state is distinct from 'approved' then raise exception 'EXE_DENIED';end if;
   update luiza_private.pix_recipient set state='blocked',approved_by=null,approved_at=null,owner_authorized_setup=false,revision=gen_random_uuid()
    where tenant_id=p_tenant returning * into r;
   version_id:=r.revision;
   update luiza_private.pix_store set evp=null,evp_recipient=null,key_version=gen_random_uuid() where tenant_id=p_tenant;
  elsif p_action='remove' then
   if r.tenant_id is null or p_data->'confirmed' is distinct from 'true'::jsonb then raise exception 'EXE_DENIED';end if;
   update luiza_private.pix_store set evp=null,evp_recipient=null,key_version=gen_random_uuid() where tenant_id=p_tenant;
   delete from luiza_private.pix_recipient where tenant_id=p_tenant;
   version_id:=gen_random_uuid();r:=null;
  end if;
  if p_action='reject_change' then
   delete from luiza_private.pix_evidence where tenant_id=p_tenant and change_request and ticket::text=p_data->>'ticket';
   if not found then return jsonb_build_object('error','stale');end if;
  elsif p_action in ('request','change','resubmit') then
   delete from luiza_private.pix_evidence where tenant_id=p_tenant;
   insert into luiza_private.pix_evidence(tenant_id,actor,change_request,identity_photo,bank_photo)
   values(p_tenant,actor,p_action='change',photo1,photo2);
  end if;
  select * into evidence from luiza_private.pix_evidence where tenant_id=p_tenant and submitted>now()-interval '14 days';
  if p_action in ('request','approve','block','remove') then
  insert into luiza_private.pix_audit(tenant_id,actor,action,revision) values(p_tenant,actor,p_action,version_id);end if;
 end if;
 if r.tenant_id is null then return jsonb_build_object('state','empty','registered',exists(select from luiza_private.pix_identity where tenant_id=p_tenant),'revision',version_id,'can_request',tenant_admin and luiza_private.plan_level(p_tenant)>=3);end if;
 return jsonb_build_object('state',r.state,'ticket',evidence.ticket,'changing',evidence.change_request,'legal',r.legal_name,'bank',r.bank,'city',r.city,'kind',case when length(r.doc)=11 then 'CPF' else 'CNPJ' end,
  'suffix',right(r.doc,4),'doc',case when management and (r.state='pending' or evidence.change_request) then r.doc end,'revision',r.revision,
  'key_kind',case when r.random_key is not null then 'evp' else 'document' end,
  'key_suffix',right(r.random_key::text,6),'review_key',case when management and (r.state='pending' or evidence.change_request) then r.random_key end);
exception when unique_violation then return jsonb_build_object('error','in_use');
end $function$
;

CREATE OR REPLACE FUNCTION luiza_private.exe_manage(p_actor uuid, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE tax text:=regexp_replace(p_data->>'tax_id','[./ -]','','g'); tel text:=luiza_private.company_number(p_data->>'business_phone'); official text:=regexp_replace(trim(p_data->>'legal_name'),'[[:space:]]+',' ','g'); a public.luiza_accounts%ROWTYPE; target public.luiza_accounts%ROWTYPE; own boolean; tid text; company text; v_slug text; display text; r text; sec text; uid uuid; provision uuid; v_email text; v_active boolean; result jsonb; setup luiza_private.exe_company_onboarding%ROWTYPE; chosen_plan uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM auth.users u WHERE u.id=p_actor AND u.email_confirmed_at IS NOT NULL AND (u.banned_until IS NULL OR u.banned_until<=now())) THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 own:=EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners WHERE user_id=p_actor);
 IF NOT own THEN
  SELECT * INTO a FROM public.luiza_accounts WHERE user_id=p_actor AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 END IF;
 IF p_action='access' THEN RETURN jsonb_build_object('owner',own,'admin',own OR a.role='admin','tenant_id',CASE WHEN own THEN NULL ELSE a.tenant_id END);END IF;
 IF NOT own AND a.role<>'admin' THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 IF p_action='list_companies' THEN
  IF NOT own THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  SELECT coalesce(jsonb_agg(x ORDER BY x.name),'[]'::jsonb) INTO result FROM
  (SELECT t.id,t.name,t.slug,t."isActive" AS active,t."createdAt" AS created_at,
    (SELECT count(*) FROM public.luiza_accounts u WHERE u.tenant_id=t.id AND u.active AND u.role IN ('admin','team')) AS users,
    (SELECT count(*) FROM public.luiza_accounts u WHERE u.tenant_id=t.id AND u.role='admin' AND u.active) AS admins
   FROM public."Tenant" t WHERE EXISTS(SELECT 1 FROM public.exe_company_plans p WHERE p.tenant_id=t.id) OR EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.id))x;
  RETURN result;

 ELSIF p_action IN ('prepare_company','finish_company') THEN
  IF NOT own THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  provision:=(p_data->>'provision_id')::uuid;
  company:=btrim(p_data->>'name');v_slug:=lower(btrim(p_data->>'slug'));display:=btrim(p_data->>'display_name');v_email:=lower(btrim(p_data->>'email'));chosen_plan:=nullif(p_data->>'plan_id','')::uuid;
  IF provision IS NULL OR company IS NULL OR char_length(company) NOT BETWEEN 2 AND 120 OR company~'[[:cntrl:]]' OR v_slug IS NULL OR v_slug!~'^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$' OR display IS NULL OR char_length(display) NOT BETWEEN 2 AND 100 OR display~'[[:cntrl:]]' OR v_email IS NULL OR char_length(v_email)>254 OR v_email!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  IF chosen_plan IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.exe_plans WHERE id=chosen_plan AND active) THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('exe-company:'||v_slug,0));
  PERFORM pg_advisory_xact_lock(hashtextextended('exe-onboarding-email:'||v_email,0));
  SELECT * INTO setup FROM luiza_private.exe_company_onboarding WHERE provision_id=provision FOR UPDATE;
  IF FOUND THEN
   IF setup.actor_id<>p_actor OR setup.company_name<>company OR setup.slug<>v_slug OR setup.admin_name<>display OR setup.admin_email<>v_email OR setup.plan_id IS DISTINCT FROM chosen_plan THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  ELSE
   IF p_action<>'prepare_company' THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
   IF EXISTS(SELECT 1 FROM public."Tenant" t WHERE lower(t.slug)=v_slug) OR EXISTS(SELECT 1 FROM luiza_private.exe_company_onboarding o WHERE o.slug=v_slug) THEN RAISE EXCEPTION 'EXE_SLUG_EXISTS';END IF;
   IF EXISTS(SELECT 1 FROM auth.users u WHERE lower(u.email)=v_email) OR EXISTS(SELECT 1 FROM luiza_private.exe_company_onboarding o WHERE o.admin_email=v_email) THEN RAISE EXCEPTION 'EXE_EMAIL_EXISTS';END IF;
   INSERT INTO luiza_private.exe_company_onboarding(provision_id,actor_id,tenant_id,company_name,slug,admin_name,admin_email,plan_id)
    VALUES(provision,p_actor,gen_random_uuid()::text,company,v_slug,display,v_email,chosen_plan) RETURNING * INTO setup;
  END IF;
  tid:=setup.tenant_id;
  IF NOT luiza_private.pix_doc_ok(tax) OR tel !~ '^55[1-9][0-9]{9,10}$' OR official IS NULL OR length(official) not between 3 and 120 OR official !~ '^[[:alpha:][:digit:] .&/-]+$' THEN RAISE EXCEPTION 'EXE_IDENTITY_INVALID';END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('exe-business-phone:'||tel,0));
  IF EXISTS(SELECT FROM luiza_private.channel_ownership x WHERE x.number_digits=tel and x.tenant_id<>tid) THEN RAISE EXCEPTION 'EXE_CHANNEL_EXISTS';END IF;
  BEGIN
   INSERT INTO luiza_private.pix_identity(tenant_id,doc,legal_name,reviewer,number_digits) values(tid,tax,official,p_actor,tel) on conflict(tenant_id) do nothing;
  EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'EXE_IDENTITY_EXISTS';END;
  IF NOT EXISTS(SELECT FROM luiza_private.pix_identity i WHERE i.tenant_id=tid and i.doc=tax and i.number_digits=tel and upper(i.legal_name)=upper(official)) THEN RAISE EXCEPTION 'EXE_IDENTITY_EXISTS'; END IF;
  IF setup.user_id IS NOT NULL THEN RETURN jsonb_build_object('id',tid,'name',company,'slug',v_slug,'user_id',setup.user_id,'completed',true);END IF;
  IF p_action='prepare_company' THEN
   SELECT u.id INTO uid FROM auth.users u WHERE lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_tenant_id'=tid AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text;
   IF uid IS NULL AND EXISTS(SELECT 1 FROM auth.users u WHERE lower(u.email)=v_email) THEN RAISE EXCEPTION 'EXE_EMAIL_EXISTS';END IF;
   RETURN jsonb_build_object('id',tid,'user_id',uid,'completed',false);
  END IF;
  uid:=(p_data->>'user_id')::uuid;
  IF uid IS NULL OR NOT EXISTS(SELECT 1 FROM auth.users u WHERE u.id=uid AND lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_tenant_id'=tid AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text) OR EXISTS(SELECT 1 FROM public.luiza_accounts WHERE user_id=uid) OR EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners WHERE user_id=uid) THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  INSERT INTO public."Tenant"(id,name,slug,"isActive","updatedAt") VALUES(tid,company,v_slug,true,now());
  INSERT INTO public.luiza_preferences(tenant_id,company_name,assistant_name,assistant_title,greeting_policy,ai_enabled,auto_web_enabled,auto_site_enabled,auto_whatsapp_enabled)
   VALUES(tid,company,'Assistente','Atendimento','Cumprimente naturalmente, use o nome configurado e responda ao assunto. Se perguntarem, informe que o atendimento é automatizado.',false,false,false,false);
  INSERT INTO public.luiza_sectors(tenant_id,code,label,description) VALUES
   (tid,'ATENDIMENTO','Atendimento inicial','Triagem e automação'),(tid,'FINANCEIRO','Financeiro','Pagamentos e cobranças'),(tid,'TECNICO','Técnico','Instalação e suporte técnico'),(tid,'SUPORTE','Suporte','Atendimento comercial e pós-venda');
  INSERT INTO public.exe_company_plans(tenant_id,plan_id,status) VALUES(tid,chosen_plan,'SETUP');
  INSERT INTO public.luiza_accounts(user_id,tenant_id,display_name,role,sector,active) VALUES(uid,tid,display,'admin',NULL,true);
  UPDATE luiza_private.exe_company_onboarding SET user_id=uid,completed_at=now() WHERE provision_id=provision;
  INSERT INTO luiza_private.exe_management_audit(actor_id,tenant_id,action,target_id) VALUES(p_actor,tid,'create_company_with_admin',uid);
  RETURN jsonb_build_object('id',tid,'name',company,'slug',v_slug,'user_id',uid,'completed',true);
 ELSIF p_action='create_company' THEN
  RAISE EXCEPTION 'EXE_ADMIN_REQUIRED';
 END IF;
 tid:=coalesce(nullif(p_data->>'tenant_id',''),a.tenant_id);
 IF tid IS NULL OR (NOT own AND tid<>a.tenant_id) THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM public."Tenant" t JOIN public.luiza_preferences p ON p.tenant_id=t.id WHERE t.id=tid AND t."isActive") THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 IF p_action='list_users' THEN
  SELECT coalesce(jsonb_agg(x ORDER BY x.display_name),'[]'::jsonb) INTO result FROM
   (SELECT u.user_id,u.display_name,u.role,u.sector,u.active,u.created_at,au.email,
     EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners po WHERE po.user_id=u.user_id) AS platform_owner
    FROM public.luiza_accounts u JOIN auth.users au ON au.id=u.user_id WHERE u.tenant_id=tid AND (NOT own OR u.role='admin') AND NOT EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners po WHERE po.user_id=u.user_id))x;
  RETURN result;
 ELSIF p_action IN ('check_create','attach_user') THEN
  display:=btrim(p_data->>'display_name');r:=p_data->>'role';sec:=nullif(p_data->>'sector','');v_email:=lower(btrim(p_data->>'email'));
  IF display IS NULL OR char_length(display) NOT BETWEEN 2 AND 100 OR display~'[[:cntrl:]]'
   OR r IS NULL OR r NOT IN ('admin','team','client') OR (own AND r<>'admin') OR (NOT own AND r='admin')
   OR (r='team' AND (sec IS NULL OR sec NOT IN ('FINANCEIRO','TECNICO','SUPORTE'))) OR (r<>'team' AND sec IS NOT NULL)
   OR v_email IS NULL OR char_length(v_email)>254 OR v_email!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
   THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  provision:=(p_data->>'provision_id')::uuid;
  IF provision IS NULL THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  IF r='admin' THEN
   PERFORM pg_advisory_xact_lock(hashtextextended('exe-first-admin:'||tid,0));
   IF EXISTS(SELECT 1 FROM public.luiza_accounts x JOIN auth.users u ON u.id=x.user_id WHERE x.tenant_id=tid AND x.role='admin' AND NOT EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners o WHERE o.user_id=x.user_id) AND NOT (lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text)) THEN RAISE EXCEPTION 'EXE_ADMIN_EXISTS';END IF;
  END IF;
  IF p_action='check_create' THEN
   IF r='team' AND (SELECT count(*) FROM public.luiza_accounts x WHERE x.tenant_id=tid AND x.role='team' AND x.active)>=luiza_private.plan_seats(luiza_private.plan_level(tid)) AND NOT EXISTS(SELECT 1 FROM public.luiza_accounts x JOIN auth.users u ON u.id=x.user_id WHERE x.tenant_id=tid AND x.role='team' AND x.active AND lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text) THEN RAISE EXCEPTION 'EXE_TEAM_LIMIT'; END IF;
   SELECT u.id INTO uid FROM auth.users u WHERE lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_tenant_id'=tid AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text;
   IF FOUND THEN RETURN jsonb_build_object('allowed',true,'user_id',uid);END IF;
   IF EXISTS(SELECT 1 FROM auth.users u WHERE lower(u.email)=v_email) THEN RAISE EXCEPTION 'EXE_EMAIL_EXISTS';END IF;
   RETURN jsonb_build_object('allowed',true);
  END IF;
  uid:=(p_data->>'user_id')::uuid;
  IF NOT EXISTS(SELECT 1 FROM auth.users u WHERE u.id=uid AND lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_tenant_id'=tid AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text) THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('exe-login:'||uid::text,0));
  SELECT * INTO target FROM public.luiza_accounts WHERE user_id=uid;
  IF FOUND THEN
   IF target.tenant_id<>tid OR target.role<>r OR target.sector IS DISTINCT FROM sec OR target.display_name<>display OR NOT target.active THEN RAISE EXCEPTION 'EXE_EMAIL_EXISTS';END IF;
   RETURN jsonb_build_object('user_id',uid,'email',v_email,'display_name',display,'role',r,'sector',sec,'active',true);
  END IF;
  INSERT INTO public.luiza_accounts(user_id,tenant_id,display_name,role,sector,active) VALUES(uid,tid,display,r,sec,true);
  INSERT INTO luiza_private.exe_management_audit(actor_id,tenant_id,action,target_id) VALUES(p_actor,tid,'create_user',uid);
  RETURN jsonb_build_object('user_id',uid,'email',v_email,'display_name',display,'role',r,'sector',sec,'active',true);
 ELSIF p_action='update_user' THEN
  uid:=(p_data->>'user_id')::uuid;
  SELECT * INTO target FROM public.luiza_accounts WHERE user_id=uid AND tenant_id=tid FOR UPDATE;
  IF NOT FOUND OR uid=p_actor OR EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners WHERE user_id=uid) OR (target.role='admin' AND NOT own) OR (own AND target.role<>'admin') THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  display:=btrim(p_data->>'display_name');sec:=nullif(p_data->>'sector','');
  IF jsonb_typeof(p_data->'active') IS DISTINCT FROM 'boolean' OR display IS NULL OR char_length(display) NOT BETWEEN 2 AND 100 OR display~'[[:cntrl:]]'
   OR (target.role='team' AND (sec IS NULL OR sec NOT IN ('FINANCEIRO','TECNICO','SUPORTE'))) OR (target.role<>'team' AND sec IS NOT NULL) THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  v_active:=(p_data->>'active')::boolean;
  UPDATE public.luiza_accounts SET display_name=display,sector=sec,active=v_active WHERE user_id=uid;
  IF NOT v_active OR sec IS DISTINCT FROM target.sector THEN
   UPDATE public.luiza_threads SET assigned_to=NULL,assigned_name=NULL,status=CASE WHEN sector='ATENDIMENTO' THEN 'OPEN' ELSE 'TRANSFERRED' END,ai_paused=(sector<>'ATENDIMENTO'),updated_at=now()
    WHERE tenant_id=tid AND assigned_to=uid AND status NOT IN ('RESOLVED','CLOSED');
   UPDATE luiza_private.wa_outbox o SET state='CANCELLED',last_error='access_changed',lease=NULL,lease_until=NULL,updated_at=now()
    FROM public.luiza_threads t WHERE o.thread_id=t.id AND t.tenant_id=tid AND o.author_id=uid AND o.kind='human' AND o.state='QUEUED';
  END IF;
  INSERT INTO luiza_private.exe_management_audit(actor_id,tenant_id,action,target_id) VALUES(p_actor,tid,'update_user',uid);
  RETURN jsonb_build_object('updated',true);
 END IF;
 RAISE EXCEPTION 'EXE_INVALID';
END $function$
;
