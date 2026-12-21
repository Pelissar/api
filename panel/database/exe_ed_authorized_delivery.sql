-- Opt-in per store. A verified admin acknowledgement is independent of OCR.
alter table luiza_private.pix_store add column admin_chat_delivery boolean not null default false;
alter table luiza_private.ed_orders add column admin_message uuid unique;
comment on column luiza_private.ed_orders.admin_message is 'Authorizing outbound admin message ID. Retained as an audit reference, never a substitute EndToEnd ID.';

do $patch$
declare src text; target text;
begin
 src:=pg_get_functiondef('luiza_private.ed_admin_notice(uuid)'::regprocedure);
 target:='(recebido|confirmado)';
 if strpos(src,target)=0 then raise exception 'notice version';end if;
 execute replace(src,target,'(recebido|confirmado|aprovado)');
 -- Both delivery checks require a recorded approval. No invented bank transaction IDs.
 foreach src in array array[
  pg_get_functiondef('luiza_private.wa_prepare(uuid,uuid,text,text)'::regprocedure),
  pg_get_functiondef('public.exe_ed_download(uuid,uuid)'::regprocedure)] loop
  target:='d.bank_id is not null';
  if strpos(src,target)=0 then raise exception 'delivery version';end if;
  execute replace(src,target,'(d.bank_id is not null or (d.admin_message is not null and d.approved_by is not null))');
 end loop;
 src:=pg_get_functiondef('luiza_private.ed_claim()'::regprocedure);
 target:='if sale_id is null or exists(select from public.luiza_events';
 if strpos(src,target)=0 then raise exception 'ed_claim version';end if;
 execute replace(src,target,$code$if sale_id is null or not exists(select from luiza_private.ed_orders e
   where e.sale=sale_id and e.receipt is not null and e.machine_msg is null) and exists(select from public.luiza_events$code$);
 -- Return the conversation to automation until the machine ID is received.
 src:=pg_get_functiondef('luiza_private.ed_order(uuid,uuid,jsonb)'::regprocedure);
 target:=$frag$set sector='SUPORTE',status='TRANSFERRED',ai_paused=true,assigned_to=null$frag$;
 if strpos(src,target)=0 then raise exception 'ed_order version';end if;
 src:=replace(src,target,$code$set sector='ATENDIMENTO',status='WAITING',ai_paused=false,assigned_to=null$code$);
 src:=replace(src,'Atendimento encaminhado ao Suporte para ativação.','Aguardando ID da máquina para encaminhar ao Suporte.');
 src:=replace(src,'Download na fila e atendimento encaminhado ao Suporte.','Download na fila. Ativação reservada ao Suporte.');
 execute replace(src,$frag$'reported',luiza_private.ed_admin_notice$frag$,$code$'admin_chat',(select admin_chat_delivery from luiza_private.pix_store where tenant_id=s.tenant_id),
   'admin_authorized',rec.admin_message is not null,'reported',luiza_private.ed_admin_notice$code$);
end $patch$;

-- Only server code may consume an existing signed-in admin message. No customer-supplied
-- text, bank data, AI decision or external URL can invoke a delivery.
create function luiza_private.ed_release_message(p_sale uuid,p_message uuid,p_reviewed boolean default false)
returns boolean language plpgsql security definer set search_path='' as $$
declare t public.luiza_threads%rowtype; s luiza_private.pix_steps%rowtype; d luiza_private.ed_orders%rowtype;
 actor_id uuid; label text; file text; job uuid; eid text;
begin
 if p_sale is null or p_message is null then return false;end if;
 select * into s from luiza_private.pix_steps where job_id=p_sale and stage='issued';
 if not found then return false;end if;
 select * into t from public.luiza_threads where id=s.thread_id and tenant_id=s.tenant_id and channel='whatsapp' for update;
 if not found or t.status in ('RESOLVED','CLOSED') or luiza_private.ed_sale(t.id) is distinct from s.job_id
   or luiza_private.wa_window(t.id) is not true or luiza_private.pix_shop(t.tenant_id) is not true then return false;end if;
 select * into d from luiza_private.ed_orders where sale=s.job_id for update;
 if not found or d.receipt is null or d.approved_at is not null or d.delivery is not null or d.admin_message is not null
   or luiza_private.ed_admin_notice(s.job_id) is distinct from p_message then return false;end if;
 select m.author_id,m.author_name into actor_id,label from public.luiza_messages m where m.id=p_message and m.thread_id=t.id;
 if actor_id is null or (t.assigned_to is not null and t.assigned_to<>actor_id) then return false;end if;
 if d.report->>'status' is distinct from 'efetivado' or d.report->>'amount' is distinct from 'confere'
   or d.report->>'recipient' is distinct from 'confere' or d.report->>'timing' is distinct from 'confere' then return false;end if;
 if p_reviewed is not true and (d.report->>'bank'='divergente' or d.report->>'reference'='divergente') then return false;end if;
 if not exists(select from public.luiza_coexy_channels where tenant_id=t.tenant_id and phone_number_id=t.wa_phone_number_id and enabled)
   or not exists(select from public.luiza_preferences where tenant_id=t.tenant_id and ai_enabled and auto_whatsapp_enabled)
   or exists(select from luiza_private.wa_outbox where thread_id=t.id and state in ('QUEUED','RUNNING')) then return false;end if;
 select f.object_name into file from luiza_private.ed_files f
 join storage.objects o on o.name=f.object_name and o.bucket_id='exe-epsondesk'
 join luiza_private.pix_store st on st.tenant_id=f.tenant_id and st.admin_chat_delivery
 join luiza_private.pix_recipient r on r.tenant_id=st.tenant_id and r.state='approved' and r.revision=s.revision
 where f.tenant_id=t.tenant_id and split_part(f.object_name,'/',1)=t.tenant_id and st.key_version is not distinct from s.key_version
 for share of st,r,f;
 if file is null then return false;end if;
 eid:=upper(d.report->>'e2e');
 if eid is not null and eid !~ '^E[A-Z0-9]{31}$' then return false;end if;
 update luiza_private.ed_orders set approved_by=actor_id,approved_at=clock_timestamp(),file_path=file,
  admin_message=p_message,bank_id=eid where sale=s.job_id and approved_at is null;
 if not found then return false;end if;
 update public.luiza_threads set sector='ATENDIMENTO',status='WAITING',ai_paused=false,assigned_to=null,assigned_name=null,updated_at=now() where id=t.id;
 insert into luiza_private.wa_outbox(thread_id,kind,body,author_name,omit_signature)
 values(t.id,'delivery','EpsonDesk · Download privado e instruções enviados pelo WhatsApp. Aguardando ID da máquina para o Suporte.',luiza_private.assistant_signature(t.tenant_id),true) returning id into job;
 update luiza_private.ed_orders set delivery=job where sale=s.job_id;
 insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,coalesce(label,'Administrador'),'ed_credit',
   case when p_reviewed then 'Liberação autorizada pela administração após revisão. ' else 'Recebimento confirmado pela administração no chat. ' end
   || 'Download na fila. A automação solicita o ID da máquina e o Suporte faz a ativação.');
 return true;
exception when unique_violation then return false;
end $$;
revoke all on function luiza_private.ed_release_message(uuid,uuid,boolean) from public,anon,authenticated,service_role;

-- Process only the newly accepted outbound human message. An error here must never
-- trigger duplicate WhatsApp sends or change a successfully sent message to failed.
do $patch$
declare src text:=pg_get_functiondef('luiza_private.wa_finish(uuid,uuid,text,text,boolean)'::regprocedure);
 needle text:=$frag$IF j.kind='proposal' THEN INSERT INTO public.luiza_events$frag$;
begin
 if strpos(src,needle)=0 then raise exception 'wa_finish version';end if;
 execute replace(src,needle,$code$IF j.kind='human' and exists(select from luiza_private.pix_store where tenant_id=t.tenant_id and admin_chat_delivery) THEN
   begin
    perform luiza_private.ed_release_message(luiza_private.ed_sale(t.id),m,false);
   exception when others then
    raise warning 'EpsonDesk approval requires review, SQLSTATE %',SQLSTATE;
   end;
  END IF;
  $code$||needle);
end $patch$;
notify pgrst,'reload schema';
