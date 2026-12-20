-- Recipient registry. No bank identifiers are shipped with the application.
create table luiza_private.pix_recipient (
 tenant_id text primary key references public."Tenant"(id) on delete cascade,
 legal_name text not null, doc text not null check(doc ~ '^([0-9]{11}|[0-9]{14})$'),
 bank text not null, city text not null, revision uuid not null default gen_random_uuid(),
 state text not null check(state in ('pending','approved','blocked')),
 requested_by uuid, approved_by uuid, approved_at timestamptz, owner_authorized_setup boolean not null default false,
 check((state='approved')=(approved_at is not null and (approved_by is not null or owner_authorized_setup)))
);
create unique index pix_one_active_document on luiza_private.pix_recipient(doc) where state='approved';
create table luiza_private.pix_audit(
 id bigint generated always as identity primary key, tenant_id text not null,
 actor uuid, action text not null check(actor is not null or action='authorized_initial_setup'), revision uuid not null, at_time timestamptz default now()
);
-- Products must be explicitly assigned by the platform. An editable SKU alone never enables payments.
create table luiza_private.pix_store(
 tenant_id text primary key references public."Tenant"(id) on delete cascade,
 monthly uuid not null references public.luiza_catalog(id) on delete cascade,
 lifetime uuid not null references public.luiza_catalog(id) on delete cascade,
 check(monthly<>lifetime)
);
create table luiza_private.pix_steps(
 job_id uuid primary key references luiza_private.wa_outbox(id) on delete cascade,
 tenant_id text not null references public."Tenant"(id) on delete cascade,
 thread_id uuid not null references public.luiza_threads(id) on delete cascade,
 stage text not null check(stage in ('model','plan','confirm','issued','done')),
 plan text check(plan in ('monthly','lifetime')), model text, revision uuid,
 token uuid unique, cents integer, created_at timestamptz not null default now(),
 check(stage<>'issued' or (token is not null and cents in (2590,5590) and revision is not null))
);
create index pix_latest_step on luiza_private.pix_steps(thread_id,created_at desc);
alter table luiza_private.pix_recipient enable row level security;
alter table luiza_private.pix_audit enable row level security;
alter table luiza_private.pix_store enable row level security;
alter table luiza_private.pix_steps enable row level security;
revoke all on luiza_private.pix_recipient,luiza_private.pix_audit,luiza_private.pix_store,luiza_private.pix_steps from public,anon,authenticated,service_role;

create function luiza_private.pix_doc_ok(d text) returns boolean language plpgsql immutable set search_path='' as $$
declare n int:=length(d); s int; i int; k int; w int;
begin
 if d is null or n not in (11,14) or d !~ '^[0-9]+$' or d=repeat(left(d,1),n) then return false; end if;
 for k in n-1..n loop
  s:=0;
  for i in 1..k-1 loop
   w:=case when n=11 then k+1-i else 2+((k-1-i)%8) end;
   s:=s+substr(d,i,1)::int*w;
  end loop;
  if substr(d,k,1)::int<>((11-s%11)%11)%10 then return false; end if;
 end loop;
 return true;
end $$;
revoke all on function luiza_private.pix_doc_ok(text) from public,anon,authenticated,service_role;

create function public.exe_pix_registry(p_tenant text,p_action text,p_data jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); management boolean:=coalesce(luiza_private.exe_owner(),false);
 r luiza_private.pix_recipient%rowtype;
 d text:=regexp_replace(coalesce(p_data->>'doc',''),'[./ -]','','g');
 nm text:=regexp_replace(trim(p_data->>'legal'),'[[:space:]]+',' ','g');
 holder text:=regexp_replace(trim(p_data->>'holder'),'[[:space:]]+',' ','g');
 institution text:=trim(p_data->>'bank'); city_name text:=upper(trim(p_data->>'city'));
begin
 if actor is null or not (management or exists(select 1 from public.luiza_accounts a where a.user_id=actor and a.active and a.role='admin' and a.tenant_id=p_tenant)) then raise exception 'EXE_DENIED'; end if;
 if not exists(select 1 from public."Tenant" t where t.id=p_tenant and t."isActive") then raise exception 'EXE_DENIED'; end if;
 if p_action is distinct from 'read' then
  if p_action is null or p_action not in ('request','replace','approve','block') or (p_action<>'request' and not management) then raise exception 'EXE_DENIED'; end if;
  perform pg_advisory_xact_lock(hashtextextended('exe-pix:'||p_tenant,0));
 end if;
 select * into r from luiza_private.pix_recipient where tenant_id=p_tenant;
 if p_action<>'read' then
  if (p_data->>'revision') is distinct from r.revision::text then return jsonb_build_object('error','stale'); end if;
  if p_action in ('request','replace') then
   if p_action='request' and r.tenant_id is not null then raise exception 'EXE_DENIED'; end if;
   if not luiza_private.pix_doc_ok(d) or coalesce(p_data->>'kind','')<>(case when length(d)=11 then 'CPF' else 'CNPJ' end) then return jsonb_build_object('error','doc'); end if;
   if nm is null or length(nm) not between 3 and 120 or nm !~ '^[[:alpha:][:digit:] .&/-]+$' or upper(nm) is distinct from upper(holder)
    or institution is null or length(institution) not between 2 and 80 or institution !~ '^[[:alpha:][:digit:] .&/-]+$'
    or city_name is null or city_name !~ '^[A-Z][A-Z -]{1,14}$' then return jsonb_build_object('error','identity'); end if;
   insert into luiza_private.pix_recipient(tenant_id,legal_name,doc,bank,city,state,requested_by)
    values(p_tenant,nm,d,institution,city_name,'pending',actor)
    on conflict(tenant_id) do update set legal_name=excluded.legal_name,doc=excluded.doc,bank=excluded.bank,city=excluded.city,
     revision=gen_random_uuid(),state='pending',requested_by=actor,approved_by=null,approved_at=null,owner_authorized_setup=false returning * into r;
  elsif p_action='approve' then
   if r.state is distinct from 'pending' or r.doc is distinct from d or upper(holder) is distinct from upper(r.legal_name)
    or p_data->>'verified' is distinct from 'true' then return jsonb_build_object('error','verify'); end if;
   update luiza_private.pix_recipient set state='approved',approved_by=actor,approved_at=clock_timestamp(),revision=gen_random_uuid()
    where tenant_id=p_tenant returning * into r;
  elsif p_action='block' then
   if r.tenant_id is null then raise exception 'EXE_DENIED'; end if;
   update luiza_private.pix_recipient set state='blocked',approved_by=null,approved_at=null,owner_authorized_setup=false,revision=gen_random_uuid() where tenant_id=p_tenant returning * into r;
  end if;
  insert into luiza_private.pix_audit(tenant_id,actor,action,revision) values(p_tenant,actor,p_action,r.revision);
 end if;
 if r.tenant_id is null then return jsonb_build_object('state','empty'); end if;
 return jsonb_build_object('state',r.state,'legal',r.legal_name,'bank',r.bank,'city',r.city,'kind',case when length(r.doc)=11 then 'CPF' else 'CNPJ' end,
  'suffix',right(r.doc,4),'doc',case when management then r.doc end,'revision',r.revision);
exception when unique_violation then return jsonb_build_object('error','in_use');
end $$;
revoke all on function public.exe_pix_registry(text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.exe_pix_registry(text,text,jsonb) to authenticated;

-- Offer and payment routing never rely on the company's editable display name.
create function luiza_private.pix_shop(tid text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from luiza_private.pix_store s
 join public."Tenant" t on t.id=s.tenant_id and t."isActive"
 join public.exe_company_plans b on b.tenant_id=t.id and b.status='ACTIVE'
 join public.luiza_catalog m on m.tenant_id=t.id and m.id=s.monthly and m.active and m.price=25.90 and m.sku='EPSONDESK-M'
 join public.luiza_catalog l on l.tenant_id=t.id and l.id=s.lifetime and l.active and l.price=55.90 and l.sku='EPSONDESK-V'
 where s.tenant_id=tid)
$$;
revoke all on function luiza_private.pix_shop(text) from public,anon,authenticated,service_role;

create function public.exe_pix_context(p_id uuid,p_lease uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare th public.luiza_threads%rowtype; prev luiza_private.pix_steps%rowtype; rev uuid;
begin
 select t.* into th from luiza_private.wa_outbox j join public.luiza_threads t on j.thread_id=t.id
 where j.id=p_id and j.state='RUNNING' and j.kind='ai' and j.lease=p_lease and j.lease_until>now() and t.channel='whatsapp'
 and t.assigned_to is null and t.status not in ('CLOSED','RESOLVED');
 if not found or not exists(select 1 from luiza_private.pix_store where tenant_id=th.tenant_id) then return null; end if;
 select revision into rev from luiza_private.pix_recipient where tenant_id=th.tenant_id and state='approved';
 select x.* into prev from luiza_private.pix_steps x join luiza_private.wa_outbox o on o.id=x.job_id
 where x.tenant_id=th.tenant_id and x.thread_id=th.id and o.state='ACCEPTED' and x.created_at>now()-interval '2 hours'
 and o.message_id=(select m.id from public.luiza_messages m where m.thread_id=th.id and not m.internal and m.author_role<>'client'
   and coalesce(m.wa_origin,'live')<>'history' and m.wa_status is distinct from 'failed' order by m.created_at desc,m.id desc limit 1)
 and not exists(select 1 from public.luiza_events e where e.thread_id=th.id and e.created_at>x.created_at and e.event_type in ('closure_notice','idle_close'))
 limit 1;
 return jsonb_build_object('stage',prev.stage,'plan',prev.plan,'model',prev.model,'enabled',luiza_private.pix_shop(th.tenant_id),
  'approved',rev is not null,'same_key',prev.revision=rev,'sales',th.sector='ATENDIMENTO' and not th.ai_paused);
end $$;

-- The opaque, expiring image token grants access only to this QR. The bank key never enters conversation history.
create function public.exe_pix_qr(p_token uuid) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('key',r.doc,'name',r.legal_name,'bank',r.bank,'city',r.city,'cents',s.cents,
  'txid','ED'||upper(left(replace(s.job_id::text,'-',''),20)))
 from luiza_private.pix_steps s join luiza_private.pix_recipient r on r.tenant_id=s.tenant_id and r.revision=s.revision and r.state='approved'
 join luiza_private.wa_outbox o on o.id=s.job_id and o.thread_id=s.thread_id and o.state in ('RUNNING','ACCEPTED')
 join public.luiza_threads t on t.id=s.thread_id and t.tenant_id=s.tenant_id and t.status not in ('RESOLVED','CLOSED')
 where s.token=p_token and s.stage='issued' and s.created_at>now()-interval '30 minutes' and luiza_private.pix_shop(s.tenant_id)
$$;

create function public.exe_pix_prepare(p_id uuid,p_lease uuid,p_body text,p_handoff text,p_step jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 j luiza_private.wa_outbox%rowtype; t public.luiza_threads%rowtype; s luiza_private.pix_steps%rowtype;
 ctx jsonb; prepared jsonb; payment jsonb; rev uuid; amount int; model_text text:=p_step->>'model';
 choice text:=p_step->>'plan'; phase text:=p_step->>'stage'; ok boolean;
begin
 select * into j from luiza_private.wa_outbox where id=p_id and kind='ai' and state='RUNNING' and lease=p_lease and lease_until>now();
 if not found then return null; end if;
 select * into t from public.luiza_threads where id=j.thread_id for update;
 select * into s from luiza_private.pix_steps where job_id=p_id;
 if j.body is not null and s.job_id is null then return luiza_private.wa_prepare(p_id,p_lease,p_body,p_handoff); end if;
 ctx:=public.exe_pix_context(p_id,p_lease);
 select revision into rev from luiza_private.pix_recipient where tenant_id=t.tenant_id and state='approved' for share;
 if s.job_id is not null then phase:=s.stage;choice:=s.plan;model_text:=s.model; end if;
 ok:=ctx is not null and phase in ('model','plan','confirm','issued','done') and (phase='done' or (ctx->>'enabled')::boolean);
 if phase='issued' then
  ok:=ok and exists(select 1 from public.luiza_messages m where m.id=j.source_id and m.thread_id=t.id
   and m.author_role='client' and not m.internal and m.wa_image_id is null and
   lower(trim(m.body)) ~ '^(sim|confirmo|confirmado|pode (mandar|enviar|gerar)( (o |a )?(pix|qr ?code|chave))?|(manda|envia|quero|me manda|me envia) (o |a )?(pix|qr ?code|chave)( pix)?|pix)( por favor)?[.!, ]*$');
  ok:=ok and (ctx->>'sales')::boolean and rev is not null and (ctx->>'same_key')::boolean and ctx->>'stage'='confirm'
   and choice in ('monthly','lifetime') and ctx->>'plan'=choice and ctx->>'model'=model_text and model_text ~ '^[A-Z0-9-]{2,20}$'
   and (s.job_id is null or s.revision=rev) and p_handoff is null;
  amount:=case choice when 'monthly' then 2590 when 'lifetime' then 5590 end;
 end if;
 if ok is not true then
  update luiza_private.wa_outbox set state='CANCELLED',lease=null,lease_until=null,last_error='pix_review_required',updated_at=now()
  where id=p_id and lease=p_lease and state='RUNNING';
  return null;
 end if;
 prepared:=luiza_private.wa_prepare(p_id,p_lease,p_body,p_handoff);
 if prepared is null then return null; end if;
 if s.job_id is null then
  insert into luiza_private.pix_steps(job_id,tenant_id,thread_id,stage,plan,model,revision,token,cents)
  values(p_id,t.tenant_id,t.id,phase,choice,model_text,rev,case when phase='issued' then gen_random_uuid() end,amount)
  returning * into s;
 end if;
 if phase='issued' then
  payment:=public.exe_pix_qr(s.token);
  if payment is null then raise exception 'PIX_NOT_AVAILABLE'; end if;
  prepared:=prepared||jsonb_build_object('pix',payment||jsonb_build_object('token',s.token));
 end if;
 return prepared;
end $$;
revoke all on function public.exe_pix_context(uuid,uuid),public.exe_pix_prepare(uuid,uuid,text,text,jsonb),public.exe_pix_qr(uuid) from public,anon,authenticated;
grant execute on function public.exe_pix_context(uuid,uuid),public.exe_pix_prepare(uuid,uuid,text,text,jsonb),public.exe_pix_qr(uuid) to service_role;
