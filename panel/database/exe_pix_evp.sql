-- Recipient identity stays private. Pin each order to a specific payment-key revision.
alter table luiza_private.pix_store
 add column evp uuid,
 add column evp_recipient uuid,
 add column key_version uuid,
 add constraint pix_evp_binding check ((evp is null and evp_recipient is null) or
   (evp is not null and evp_recipient is not null and key_version is not null and evp::text ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'));
create unique index pix_evp_unique on luiza_private.pix_store(evp) where evp is not null;
alter table luiza_private.pix_steps add column key_version uuid, add column copy_job uuid unique references luiza_private.wa_outbox(id) on delete set null;

create function luiza_private.pix_random_key(p_tenant text,p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r luiza_private.pix_recipient%rowtype; shop luiza_private.pix_store%rowtype;
 k text:=lower(trim(p_data->>'key')); actor uuid:=auth.uid();
begin
 if actor is null or luiza_private.exe_owner() is not true then raise exception 'EXE_DENIED';end if;
 if p_data is not null then perform pg_advisory_xact_lock(hashtextextended('exe-pix:'||p_tenant,0));end if;
 select * into r from luiza_private.pix_recipient where tenant_id=p_tenant and state='approved' for share;
 if not found then return null;end if;
 select * into shop from luiza_private.pix_store where tenant_id=p_tenant;
 if not found then return null;end if;
 if p_data is not null then
  if p_data->>'recipient' is distinct from r.revision::text or p_data->>'version' is distinct from shop.key_version::text then return jsonb_build_object('error','stale');end if;
  if k is null or k !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'
   or p_data->>'verified' is distinct from 'true' or lower(trim(p_data->>'confirm_key')) is distinct from k
   then return jsonb_build_object('error','evp');end if;
  update luiza_private.pix_store set evp=k::uuid,evp_recipient=r.revision,key_version=gen_random_uuid()
   where tenant_id=p_tenant returning * into shop;
  insert into luiza_private.pix_audit(tenant_id,actor,action,revision) values(p_tenant,actor,'approve_evp',shop.key_version);
 end if;
 return jsonb_build_object('recipient',r.revision,'version',shop.key_version,'suffix',case when shop.evp_recipient=r.revision then right(shop.evp::text,6) end);
exception when unique_violation then return jsonb_build_object('error','in_use');
end $$;
create function public.exe_pix_random_key(p_tenant text,p_data jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$ select luiza_private.pix_random_key(p_tenant,p_data) $$;
revoke all on function public.exe_pix_random_key(text,jsonb),luiza_private.pix_random_key(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.exe_pix_random_key(text,jsonb),luiza_private.pix_random_key(text,jsonb) to authenticated;

-- A changed recipient must be re-verified. Never switch an EVP store back to a document.
create function luiza_private.pix_pin_key() returns trigger language plpgsql security definer set search_path='' as $$
begin
 select key_version into new.key_version from luiza_private.pix_store where tenant_id=new.tenant_id for share;
 return new;
end $$;
revoke all on function luiza_private.pix_pin_key() from public,anon,authenticated,service_role;
create trigger pix_pin_key before insert on luiza_private.pix_steps for each row execute function luiza_private.pix_pin_key();

create or replace function public.exe_pix_qr(p_token uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('key',case when st.key_version is null then r.doc else st.evp::text end,
  'name',r.legal_name,'bank',r.bank,'city',r.city,'cents',s.cents,
  'txid','ED'||upper(left(replace(s.job_id::text,'-',''),20)))
 from luiza_private.pix_steps s join luiza_private.pix_recipient r on r.tenant_id=s.tenant_id and r.revision=s.revision and r.state='approved'
 join luiza_private.pix_store st on st.tenant_id=s.tenant_id and st.key_version is not distinct from s.key_version
  and (st.key_version is null or (st.evp is not null and st.evp_recipient=r.revision))
 join luiza_private.wa_outbox o on o.id=s.job_id and o.thread_id=s.thread_id and o.state in ('RUNNING','ACCEPTED')
 join public.luiza_threads t on t.id=s.thread_id and t.tenant_id=s.tenant_id and t.status not in ('RESOLVED','CLOSED')
 where s.token=p_token and s.stage='issued' and s.created_at>now()-interval '30 minutes' and luiza_private.pix_shop(s.tenant_id)
 and (st.key_version is null or position(r.doc in regexp_replace(r.legal_name||r.bank,'[^0-9]','','g'))=0)
$$;

do $patch$
declare src text:=pg_get_functiondef('public.exe_pix_context(uuid,uuid)'::regprocedure);
 target text:=$frag$'approved',rev is not null,'same_key',prev.revision=rev$frag$;
begin
 if strpos(src,target)=0 then raise exception 'pix context version';end if;
 execute replace(src,target,$code$'approved',rev is not null and exists(select from luiza_private.pix_store st
  where st.tenant_id=th.tenant_id and (st.key_version is null or (st.evp is not null and st.evp_recipient=rev))),
  'same_key',prev.revision=rev and prev.key_version is not distinct from (select key_version from luiza_private.pix_store where tenant_id=th.tenant_id)$code$);
end $patch$;

-- Only enqueue once the QR was accepted. Store neither the payment string nor a full key in chat history.
alter table luiza_private.wa_outbox drop constraint wa_outbox_kind_check, drop constraint wa_outbox_check,
 add constraint wa_outbox_kind_check check(kind in ('ai','human','proposal','closure','delivery','pix_copy')),
 add constraint wa_outbox_check check(
 (kind='ai' and source_id is not null and proposal_id is null)
 or (kind='human' and body is not null and source_id is null and proposal_id is null)
 or (kind='proposal' and proposal_id is not null and source_id is null)
 or (kind in ('closure','delivery','pix_copy') and body is not null and author_id is null and source_id is null and proposal_id is null and handoff is null and omit_signature));

create function luiza_private.pix_queue_copy() returns trigger language plpgsql security definer set search_path='' as $$
declare child uuid;
begin
 if not exists(select from luiza_private.pix_steps s where s.job_id=new.id and s.stage='issued' and s.key_version is not null
    and s.copy_job is null and public.exe_pix_qr(s.token) is not null) then return new;end if;
 insert into luiza_private.wa_outbox(thread_id,kind,body,author_name,omit_signature)
 values(new.thread_id,'pix_copy','EpsonDesk · Pix Copia e Cola do mesmo pedido.',new.author_name,true) returning id into child;
 update luiza_private.pix_steps set copy_job=child where job_id=new.id;
 return new;
end $$;
revoke all on function luiza_private.pix_queue_copy() from public,anon,authenticated,service_role;
create trigger pix_queue_copy after update of state on luiza_private.wa_outbox for each row
 when(new.kind='ai' and new.state='ACCEPTED' and old.state='RUNNING') execute function luiza_private.pix_queue_copy();

do $patch$
declare src text:=pg_get_functiondef('luiza_private.wa_prepare(uuid,uuid,text,text)'::regprocedure);
 target text:=$frag$ELSIF j.kind='delivery' THEN$frag$;
begin
 if strpos(src,target)=0 then raise exception 'wa_prepare version';end if;
 src:=replace(src,target,$code$ELSIF j.kind='pix_copy' THEN
  valid:=valid and t.assigned_to is null and exists(select from luiza_private.pix_steps z
    join luiza_private.wa_outbox parent on parent.id=z.job_id and parent.state='ACCEPTED'
    where z.copy_job=j.id and z.tenant_id=t.tenant_id and z.thread_id=t.id and z.key_version is not null
     and public.exe_pix_qr(z.token) is not null and luiza_private.ed_sale(t.id)=z.job_id
     and not exists(select from luiza_private.ed_orders d where d.sale=z.job_id)
     and not exists(select from public.luiza_messages m where m.thread_id=t.id and m.author_role='client'
       and not m.internal and m.created_at>z.created_at and m.wa_origin is distinct from 'history'));
  content:=j.body;h:=null;name:=j.author_name;sec:='ATENDIMENTO';
 ELSIF j.kind='delivery' THEN$code$);
 target:=$frag$RETURN jsonb_build_object('id',j.id,'phone_number_id'$frag$;
 if strpos(src,target)=0 then raise exception 'wa_prepare return';end if;
 execute replace(src,target,$code$RETURN (case when j.kind='pix_copy' then jsonb_build_object('pix_copy',
    (select public.exe_pix_qr(s.token) from luiza_private.pix_steps s where s.copy_job=j.id))
    else '{}'::jsonb end)||jsonb_build_object('id',j.id,'phone_number_id'$code$);
 src:=pg_get_functiondef('luiza_private.wa_finish(uuid,uuid,text,text,boolean)'::regprocedure);
 target:=$frag$WHEN j.kind IN ('ai','proposal','delivery') THEN 'ai'$frag$;
 if strpos(src,target)=0 then raise exception 'wa_finish version';end if;
 execute replace(src,target,$code$WHEN j.kind IN ('ai','proposal','delivery','pix_copy') THEN 'ai'$code$);
end $patch$;
notify pgrst,'reload schema';
