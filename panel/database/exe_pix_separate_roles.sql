-- The tenant supplies its own destination. Platform owners may only review or revoke it.
-- Retain the current approved recipient, key version, and already-issued orders.
alter table luiza_private.pix_recipient add column random_key uuid;
update luiza_private.pix_recipient r set random_key=s.evp
 from luiza_private.pix_store s where s.tenant_id=r.tenant_id and s.evp_recipient=r.revision and s.evp is not null;
create unique index pix_approved_evp on luiza_private.pix_recipient(random_key)
 where state='approved' and random_key is not null;

-- Retire both legacy direct setters, including access from old dashboard bundles.
create or replace function luiza_private.pix_random_key(p_tenant text,p_data jsonb default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
 raise exception 'EXE_DENIED';
end $$;
revoke all on function public.exe_pix_random_key(text,jsonb),luiza_private.pix_random_key(text,jsonb)
 from public,anon,authenticated,service_role;

create or replace function luiza_private.exe_pix_registry(p_tenant text,p_action text,p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); management boolean:=coalesce(luiza_private.exe_owner(),false);
 r luiza_private.pix_recipient%rowtype; version_id uuid; tenant_admin boolean;
 d text:=regexp_replace(coalesce(p_data->>'doc',''),'[./ -]','','g');
 nm text:=regexp_replace(trim(p_data->>'legal'),'[[:space:]]+',' ','g');
 holder text:=regexp_replace(trim(p_data->>'holder'),'[[:space:]]+',' ','g');
 institution text:=trim(p_data->>'bank'); city_name text:=upper(trim(p_data->>'city'));
 mode_key text:=p_data->>'key_kind'; k text:=lower(trim(p_data->>'key'));
begin
 if actor is null or not exists(select from public."Tenant" where id=p_tenant and "isActive") then raise exception 'EXE_DENIED';end if;
 tenant_admin:=not management and exists(select from public.luiza_accounts where user_id=actor and tenant_id=p_tenant and role='admin' and active);
 if not (management or tenant_admin) or p_action is null then raise exception 'EXE_DENIED';end if;
 if p_action<>'read' then
  if not ((p_action='request' and tenant_admin) or (management and p_action in ('approve','block','remove')))
    or jsonb_typeof(p_data) is distinct from 'object' then raise exception 'EXE_DENIED';end if;
  if management and (p_data - array['revision','verified','confirmed'])<>'{}'::jsonb then raise exception 'EXE_DENIED';end if;
  perform pg_advisory_xact_lock(hashtextextended('exe-pix:'||p_tenant,0));
 end if;
 select * into r from luiza_private.pix_recipient where tenant_id=p_tenant;
 version_id:=r.revision;
 if r.tenant_id is null then
  select revision into version_id from luiza_private.pix_audit where tenant_id=p_tenant and action='remove' order by id desc limit 1;
 end if;
 if p_action<>'read' then
  if p_data->>'revision' is distinct from version_id::text then return jsonb_build_object('error','stale');end if;
  if p_action='request' then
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
   update luiza_private.pix_recipient set state='approved',approved_by=actor,approved_at=clock_timestamp(),revision=gen_random_uuid()
    where tenant_id=p_tenant returning * into r;
   version_id:=r.revision;
   -- No request value supplied by management is ever used as an address.
   update luiza_private.pix_store set evp=r.random_key,
    evp_recipient=case when r.random_key is not null then r.revision end,
    key_version=case when r.random_key is not null then gen_random_uuid() end where tenant_id=p_tenant;
  elsif p_action='block' then
   if r.tenant_id is null or r.state='blocked' then raise exception 'EXE_DENIED';end if;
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
  insert into luiza_private.pix_audit(tenant_id,actor,action,revision) values(p_tenant,actor,p_action,version_id);
 end if;
 if r.tenant_id is null then return jsonb_build_object('state','empty','revision',version_id,'can_request',tenant_admin);end if;
 return jsonb_build_object('state',r.state,'legal',r.legal_name,'bank',r.bank,'city',r.city,'kind',case when length(r.doc)=11 then 'CPF' else 'CNPJ' end,
  'suffix',right(r.doc,4),'doc',case when management and r.state='pending' then r.doc end,'revision',r.revision,
  'key_kind',case when r.random_key is not null then 'evp' else 'document' end,
  'key_suffix',right(r.random_key::text,6),'review_key',case when management and r.state='pending' then r.random_key end);
exception when unique_violation then return jsonb_build_object('error','in_use');
end $$;
revoke all on function luiza_private.exe_pix_registry(text,text,jsonb),public.exe_pix_registry(text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function luiza_private.exe_pix_registry(text,text,jsonb),public.exe_pix_registry(text,text,jsonb) to authenticated;
notify pgrst,'reload schema';
