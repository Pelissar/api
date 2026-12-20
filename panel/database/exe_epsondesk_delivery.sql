-- Customer files are private, immutable and uploaded by platform management.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('exe-epsondesk','exe-epsondesk',false,52428800,array['application/zip','application/vnd.rar']);
create policy exe_epsondesk_upload on storage.objects for insert to authenticated with check (
 bucket_id='exe-epsondesk' and (select luiza_private.exe_owner())
 and name ~ '^[a-f0-9-]{36}/[a-f0-9-]{36}/EpsonDesk[.](zip|rar)$'
);
create table luiza_private.ed_files(
 tenant_id text primary key references luiza_private.pix_store(tenant_id) on delete cascade,
 object_name text not null, uploaded_by uuid not null, updated_at timestamptz not null default now()
);
create table luiza_private.ed_orders(
 sale uuid primary key references luiza_private.pix_steps(job_id) on delete cascade,
 receipt uuid references public.luiza_messages(id) on delete set null, report jsonb, inspected_at timestamptz,
 approved_by uuid, approved_at timestamptz, bank_id text unique, file_path text,
 delivery uuid unique references luiza_private.wa_outbox(id), machine_msg uuid references public.luiza_messages(id) on delete set null,
 check (bank_id is null or bank_id ~ '^E[A-Z0-9]{31}$')
);
alter table luiza_private.ed_files enable row level security;
alter table luiza_private.ed_orders enable row level security;
revoke all on luiza_private.ed_files,luiza_private.ed_orders from public,anon,authenticated,service_role;

create function luiza_private.ed_asset(p_tenant text,p_object text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare r luiza_private.ed_files%rowtype;
begin
 if luiza_private.exe_owner() is not true then raise exception 'EXE_DENIED';end if;
 if not exists(select from luiza_private.pix_store where tenant_id=p_tenant) then return null;end if;
 if p_object is not null then
  if split_part(p_object,'/',1)<>p_tenant or p_object !~ '^[a-f0-9-]{36}/[a-f0-9-]{36}/EpsonDesk[.](zip|rar)$'
   or not exists(select from storage.objects where bucket_id='exe-epsondesk' and name=p_object and owner_id=auth.uid()::text and (metadata->>'size')::bigint between 30 and 52428800)
   then raise exception 'INVALID_FILE';end if;
  insert into luiza_private.ed_files(tenant_id,object_name,uploaded_by) values(p_tenant,p_object,auth.uid())
   on conflict(tenant_id) do update set object_name=excluded.object_name,uploaded_by=excluded.uploaded_by,updated_at=clock_timestamp();
 end if;
 select * into r from luiza_private.ed_files where tenant_id=p_tenant;
 return jsonb_build_object('file',split_part(r.object_name,'/',3),'updated',r.updated_at);
end $$;
create function public.exe_ed_asset(p_tenant text,p_object text default null)
returns jsonb language sql security invoker set search_path='' as $$ select luiza_private.ed_asset(p_tenant,p_object) $$;
revoke all on function public.exe_ed_asset(text,text),luiza_private.ed_asset(text,text) from public,anon,authenticated,service_role;
grant execute on function public.exe_ed_asset(text,text),luiza_private.ed_asset(text,text) to authenticated;

-- Keep PDF metadata only for a recent sale, even when the general PDF feature is off.
do $patch$
declare src text:=pg_get_functiondef('luiza_private.exe_v5_ingest_media(jsonb)'::regprocedure);
 target text:=$frag$AND CASE WHEN i->>'exe_media_kind'='audio' THEN p.wa_audio_limit ELSE p.wa_pdf_limit END>0$frag$;
begin
 if strpos(src,target)=0 then raise exception 'media version';end if;
 execute replace(src,target,$code$AND (CASE WHEN i->>'exe_media_kind'='audio' THEN p.wa_audio_limit ELSE p.wa_pdf_limit END>0
 or (i->>'exe_media_kind'='pdf' and exists(select from luiza_private.pix_steps z join luiza_private.wa_outbox o on z.job_id=o.id and o.state='ACCEPTED'
  where z.thread_id=t.id and z.tenant_id=t.tenant_id and z.stage='issued' and z.created_at>now()-interval '2 days')))$code$);
end $patch$;

-- Recover the exact order for this chat, never by phone alone.
create function luiza_private.ed_sale(th uuid) returns uuid language sql stable security definer set search_path='' as $$
 select s.job_id from luiza_private.pix_steps s
 join public.luiza_threads t on t.id=s.thread_id and t.tenant_id=s.tenant_id
 join luiza_private.wa_outbox o on o.id=s.job_id and o.thread_id=t.id and o.state='ACCEPTED'
 join public.luiza_messages m on m.id=o.message_id and m.wa_status is distinct from 'failed'
 where s.thread_id=th and s.stage='issued' and s.created_at>now()-interval '2 days'
 order by s.created_at desc limit 1
$$;
revoke all on function luiza_private.ed_sale(uuid) from public,anon,authenticated,service_role;

create function luiza_private.ed_claim() returns jsonb language plpgsql security definer set search_path='' as $$
declare j jsonb:=luiza_private.wa_claim(); sale_id uuid; state_name text;
begin
 if j is null or j->>'kind'<>'ai' or j->>'body' is not null then return j;end if;
 sale_id:=luiza_private.ed_sale((j->>'thread_id')::uuid);
 if sale_id is null or exists(select from public.luiza_events e join luiza_private.pix_steps s on s.job_id=sale_id
   where e.thread_id=s.thread_id and e.created_at>s.created_at and e.event_type in ('closure_notice','idle_close'))
   and not exists(select from public.luiza_messages m where m.thread_id=(j->>'thread_id')::uuid and m.id=(j->>'source_id')::uuid
    and m.author_role='client' and (m.wa_image_id is not null or m.body ~* '(^\[Documento\]|paguei|comprovante|fiz o pix|enviei o pix|epsondesk|c[oó]digo da m[aá]quina|id da m[aá]quina)'
    or (m.body ~ '^[A-Za-z0-9_+=./-]{6,1150}$' and m.body ~ '[0-9]' and m.body ~ '[A-Za-z]' and exists(select from luiza_private.ed_orders a where a.sale=sale_id and a.approved_at is not null and a.machine_msg is null))))
  then return j;end if;
 select case when a.machine_msg is not null then 'collected'
  when a.approved_at is not null then case when o.state='ACCEPTED' then 'activate' else 'pending' end
  when a.receipt is not null then 'review' else 'receipt' end into state_name
 from luiza_private.ed_orders a left join luiza_private.wa_outbox o on o.id=a.delivery where a.sale=sale_id;
 return j||jsonb_build_object('ed_sale',sale_id,'ed_phase',coalesce(state_name,'receipt'));
end $$;
revoke all on function luiza_private.ed_claim() from public,anon,authenticated;
grant execute on function luiza_private.ed_claim() to service_role;
create or replace function public.luiza_wa_claim() returns jsonb language sql security invoker set search_path='' as $$ select luiza_private.ed_claim() $$;

-- Worker receives only the expected merchant and the matching file reference, never a customer's bank credentials.
create function public.exe_ed_inspect(p_id uuid,p_lease uuid,p_sale uuid,p_source uuid,p_report jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare j luiza_private.wa_outbox%rowtype; s luiza_private.pix_steps%rowtype; m public.luiza_messages%rowtype;
 r luiza_private.pix_recipient%rowtype; t public.luiza_threads%rowtype; pdf text; existing luiza_private.ed_orders%rowtype;
begin
 select * into j from luiza_private.wa_outbox where id=p_id and kind='ai' and state='RUNNING' and lease=p_lease and lease_until>now();
 if not found or luiza_private.ed_sale(j.thread_id) is distinct from p_sale then return null;end if;
 select * into t from public.luiza_threads where id=j.thread_id and assigned_to is null and status not in ('CLOSED','RESOLVED') for update;
 if not found then return null;end if;
 select * into strict s from luiza_private.pix_steps where job_id=p_sale and thread_id=t.id and tenant_id=t.tenant_id;
 select * into r from luiza_private.pix_recipient where tenant_id=t.tenant_id and revision=s.revision and state='approved';
 if not found then return null;end if;
 select * into m from public.luiza_messages where id=p_source and thread_id=t.id and author_role='client' and not internal
  and wa_origin is distinct from 'history' and created_at>=s.created_at and created_at>now()-interval '15 minutes'
  and (id=j.source_id or abs(extract(epoch from created_at-(select created_at from public.luiza_messages where id=j.source_id)))<90);
 if not found then return null;end if;
 select * into existing from luiza_private.ed_orders where sale=p_sale;
 if existing.approved_at is not null then return null;end if;
 if existing.receipt=p_source then return jsonb_build_object('recorded',true);end if;
 select media_id into pdf from luiza_private.exe_v5_media_refs where message_id=m.id and tenant_id=t.tenant_id and thread_id=t.id and phone_number_id=t.wa_phone_number_id and kind='pdf';
 if m.wa_image_id is null and m.body not like '[Documento]%' then return null;end if;
 if p_report is null then
  return jsonb_build_object('bank',r.bank,'holder',r.legal_name,'cents',s.cents,'issued',s.created_at,'time',now(),
    'txid','ED'||upper(left(replace(s.job_id::text,'-',''),20)),'pdf',pdf,'image',m.wa_image_id,'pn',t.wa_phone_number_id);
 end if;
 if jsonb_typeof(p_report)<>'object' or length(p_report::text)>1400 then raise exception 'invalid report';end if;
 insert into luiza_private.ed_orders(sale,receipt,report,inspected_at) values(p_sale,p_source,p_report,now())
 on conflict (sale) do update set receipt=p_source,report=p_report,inspected_at=now() where ed_orders.approved_at is null;
 update public.luiza_threads set sector='FINANCEIRO',updated_at=now()
  where id=t.id and status='TRANSFERRED' and assigned_to is null and sector in ('TECNICO','SUPORTE');
 insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,'Sistema','pix_check','Comprovante recebido. Conferência do extrato pendente.');
 return jsonb_build_object('recorded',true);
end $$;
revoke all on function public.exe_ed_inspect(uuid,uuid,uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.exe_ed_inspect(uuid,uuid,uuid,uuid,jsonb) to service_role;

-- A receipt is evidence for review, never payment authority.
alter table luiza_private.wa_outbox drop constraint wa_outbox_kind_check, drop constraint wa_outbox_check,
 add constraint wa_outbox_kind_check check(kind in ('ai','human','proposal','closure','delivery')),
 add constraint wa_outbox_check check(
 (kind='ai' and source_id is not null and proposal_id is null)
 or (kind='human' and body is not null and source_id is null and proposal_id is null)
 or (kind='proposal' and proposal_id is not null and source_id is null)
 or (kind in ('closure','delivery') and body is not null and author_id is null and source_id is null and proposal_id is null and handoff is null and omit_signature));
create function luiza_private.ed_order(p_thread uuid,p_sale uuid default null,p_proof jsonb default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare t public.luiza_threads%rowtype; a public.luiza_accounts%rowtype; s luiza_private.pix_steps%rowtype;
 rec luiza_private.ed_orders%rowtype; path text; id_bank text; delivery_id uuid; operator_name text; machine text; category text;
begin
 select * into a from public.luiza_accounts where user_id=auth.uid() and active and (role='admin' or (role='team' and sector in ('FINANCEIRO','SUPORTE')));
 if not found then raise exception 'EXE_DENIED';end if;
 select * into t from public.luiza_threads where id=p_thread and tenant_id=a.tenant_id and channel='whatsapp';
 if not found then return null;end if;
 if p_proof is not null then select * into strict t from public.luiza_threads where id=p_thread and tenant_id=a.tenant_id for update;end if;
 select * into s from luiza_private.pix_steps where job_id=luiza_private.ed_sale(t.id) and tenant_id=t.tenant_id;
 if not found then return null;end if;
 select * into rec from luiza_private.ed_orders where sale=s.job_id;
 select object_name into path from luiza_private.ed_files where tenant_id=a.tenant_id;
 if p_proof is null then
  if rec.machine_msg is not null and (a.role='admin' or a.sector='SUPORTE') then
   select body into machine from public.luiza_messages where id=rec.machine_msg and thread_id=t.id and author_role='client';
  end if;
  return jsonb_build_object('sale',s.job_id,'model',s.model,'plan',s.plan,'cents',s.cents,'issued',s.created_at,'file',path is not null,
   'report',case when a.role='admin' or a.sector='FINANCEIRO' then rec.report end,'receipt',rec.receipt,
   'paid',rec.approved_at is not null,'delivery',(select state from luiza_private.wa_outbox where id=rec.delivery),'machine',machine,
   'ref','ED'||upper(left(replace(s.job_id::text,'-',''),20)));
 end if;
 if not (a.role='admin' or a.sector='FINANCEIRO') or (t.assigned_to is not null and t.assigned_to<>a.user_id)
   or t.status in ('CLOSED','RESOLVED') or p_sale is distinct from s.job_id or rec.approved_at is not null
   or rec.receipt is null or p_proof->>'receipt' is distinct from rec.receipt::text
   or p_proof->>'checked' is distinct from 'true' or p_proof->>'cents' is distinct from s.cents::text
   or not luiza_private.wa_window(t.id) or not luiza_private.pix_shop(a.tenant_id)
   or not exists(select from luiza_private.pix_recipient where tenant_id=a.tenant_id and revision=s.revision and state='approved')
   or not exists(select from public.luiza_coexy_channels where tenant_id=t.tenant_id and phone_number_id=t.wa_phone_number_id and enabled)
   then raise exception 'EXE_DENIED'; end if;
 if path is null then return jsonb_build_object('error','file'); end if;
 if exists(select from luiza_private.wa_outbox where thread_id=t.id and state in ('QUEUED','RUNNING')) then return jsonb_build_object('error','busy');end if;
 id_bank:=upper(trim(p_proof->>'bank_id'));
 if id_bank is null or id_bank !~ '^E[A-Z0-9]{31}$' then return jsonb_build_object('error','bank_id');end if;
 if rec.report->>'status' in ('agendado','cancelado','falhou','pendente','devolvido') then return jsonb_build_object('error','pending'); end if;
 if rec.report->>'e2e' is not null and upper(rec.report->>'e2e')<>id_bank then return jsonb_build_object('error','mismatch'); end if;
 if rec.report->>'amount'='divergente' or rec.report->>'recipient'='divergente' or rec.report->>'bank'='divergente' or rec.report->>'reference'='divergente' or rec.report->>'timing'='divergente'
 then return jsonb_build_object('error','mismatch');end if;
 -- The unique EndToEnd ID makes each confirmed bank credit usable once.
 update luiza_private.ed_orders set bank_id=id_bank,approved_by=a.user_id,approved_at=clock_timestamp(),file_path=path
  where sale=s.job_id and approved_at is null;
 if not found then raise exception 'EXE_DENIED';end if;
 update public.luiza_threads set sector='SUPORTE',status='TRANSFERRED',ai_paused=true,assigned_to=null,assigned_name=null,updated_at=now() where id=t.id;
 category:=case s.plan when 'monthly' then 'mensal' else 'vitalícia' end;
 insert into luiza_private.wa_outbox(thread_id,kind,body,author_name,omit_signature)
 values(t.id,'delivery','Pagamento confirmado pela equipe. EpsonDesk · licença '||category||'. Link privado de download incluído na mensagem do WhatsApp. Atendimento encaminhado ao Suporte para ativação.',luiza_private.assistant_signature(a.tenant_id),true)
 returning id into delivery_id;
 update luiza_private.ed_orders set delivery=delivery_id where sale=s.job_id;
 insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,a.display_name,'ed_credit','Pix conferido no extrato. Download na fila e atendimento encaminhado ao Suporte.');
 return jsonb_build_object('queued',true);
exception when unique_violation then return jsonb_build_object('error','duplicate');
end $$;
create function public.exe_ed_order(p_thread uuid,p_sale uuid default null,p_proof jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$ select luiza_private.ed_order(p_thread,p_sale,p_proof) $$;
revoke all on function public.exe_ed_order(uuid,uuid,jsonb),luiza_private.ed_order(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.exe_ed_order(uuid,uuid,jsonb),luiza_private.ed_order(uuid,uuid,jsonb) to authenticated;

-- Preserve channel validation and normal queue idempotency. Signed URLs never enter the AI history.
do $patch$
declare src text:=pg_get_functiondef('luiza_private.wa_prepare(uuid,uuid,text,text)'::regprocedure);
 target text:=$frag$ELSIF j.kind='proposal' THEN$frag$;
begin
 if strpos(src,target)=0 then raise exception 'wa_prepare version';end if;
 execute replace(src,target,$code$ELSIF j.kind='delivery' THEN
  valid:=valid and exists(select from luiza_private.ed_orders d join luiza_private.pix_steps z on z.job_id=d.sale
    where d.delivery=j.id and z.tenant_id=t.tenant_id and z.thread_id=t.id and d.bank_id is not null and d.approved_at is not null and d.file_path is not null);
  content:=j.body;h:=null;name:=j.author_name;sec:='SUPORTE';
 ELSIF j.kind='proposal' THEN$code$);
end $patch$;
-- Mark automated delivery as AI, so unassigned support does not look like a human takeover.
do $patch$
declare src text:=pg_get_functiondef('luiza_private.wa_finish(uuid,uuid,text,text,boolean)'::regprocedure);
 target text:=$frag$WHEN j.kind IN ('ai','proposal') THEN 'ai'$frag$;
begin
 if strpos(src,target)=0 then raise exception 'wa_finish version';end if;
 execute replace(src,target,$code$WHEN j.kind IN ('ai','proposal','delivery') THEN 'ai'$code$);
end $patch$;
create function public.exe_ed_download(p_id uuid,p_lease uuid)
returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('path',d.file_path,'plan',s.plan,'model',s.model,'name',o.author_name)
 from luiza_private.ed_orders d join luiza_private.pix_steps s on d.sale=s.job_id
 join luiza_private.wa_outbox o on d.delivery=o.id and o.thread_id=s.thread_id
 join public.luiza_threads t on t.id=o.thread_id and t.tenant_id=s.tenant_id
 where o.id=p_id and o.kind='delivery' and o.lease=p_lease and o.state='RUNNING' and o.lease_until>now()
 and d.approved_at is not null and d.bank_id is not null and split_part(d.file_path,'/',1)=s.tenant_id
 and t.status not in ('RESOLVED','CLOSED') and luiza_private.wa_window(t.id)
$$;
revoke all on function public.exe_ed_download(uuid,uuid) from public,anon,authenticated;
grant execute on function public.exe_ed_download(uuid,uuid) to service_role;

create function public.exe_ed_machine(p_id uuid,p_lease uuid,p_sale uuid,p_source uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare th uuid;
begin
 select t.id into th from luiza_private.wa_outbox o join public.luiza_threads t on o.thread_id=t.id
 join public.luiza_messages m on m.thread_id=t.id and m.id=p_source and m.author_role='client' and not m.internal and m.wa_origin is distinct from 'history'
 join luiza_private.pix_steps s on s.thread_id=t.id and s.tenant_id=t.tenant_id and s.job_id=p_sale
 join luiza_private.ed_orders d on d.sale=s.job_id and d.approved_at is not null
 join luiza_private.wa_outbox sent on sent.id=d.delivery and sent.state='ACCEPTED'
 where o.id=p_id and o.source_id=p_source and o.kind='ai' and o.state='RUNNING' and o.lease=p_lease and o.lease_until>now()
 and t.assigned_to is null and ((t.sector='SUPORTE' and t.status='TRANSFERRED') or (t.sector='ATENDIMENTO' and not t.ai_paused and t.status not in ('CLOSED','RESOLVED'))) and m.created_at>=d.approved_at
 and luiza_private.ed_sale(t.id)=s.job_id and length(m.body) between 6 and 1200 for update of t;
 if not found then return false;end if;
 update public.luiza_threads set sector='SUPORTE',status='TRANSFERRED',ai_paused=true,updated_at=now() where id=th and sector='ATENDIMENTO';
 update luiza_private.ed_orders set machine_msg=p_source where sale=p_sale and machine_msg is distinct from p_source;
 if found then insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(th,'Sistema','ed_machine','Código da máquina recebido. Pronto para o Suporte conferir e emitir a licença.');end if;
 return true;
end $$;
revoke all on function public.exe_ed_machine(uuid,uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.exe_ed_machine(uuid,uuid,uuid,uuid) to service_role;
notify pgrst,'reload schema';

-- An unassigned support queue can answer a new product inquiry. A human owner always wins.
do $patch$
declare src text:=pg_get_functiondef('public.exe_pix_context(uuid,uuid)'::regprocedure);
 needle text:=$frag$'sales',th.sector='ATENDIMENTO' and not th.ai_paused$frag$;
begin
 if strpos(src,needle)=0 then raise exception 'pix_context version';end if;
 execute replace(src,needle,$code$'sales',((th.sector='ATENDIMENTO' and not th.ai_paused) or (th.status='TRANSFERRED' and th.sector in ('SUPORTE','TECNICO','FINANCEIRO')))$code$);
end $patch$;
