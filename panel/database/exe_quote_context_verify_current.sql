-- Current-versus-sent quote verification. Never disclose unsent pricing to the model.
begin;
create or replace function luiza_private.exe_quote_context(p_thread uuid,p_tenant text,p_source uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $fn$
declare quote_row public.exe_proposals%rowtype; snap jsonb; sent_at timestamptz; src_at timestamptz; current_match boolean;
begin
 select m.created_at into src_at
 from public.luiza_threads t join public.luiza_messages m on m.thread_id=t.id
 where t.id=p_thread and t.tenant_id=p_tenant and m.id=p_source
 and m.author_role='client' and not m.internal and m.wa_origin is distinct from 'history';
 if not found then raise exception 'EXE_DENIED' using errcode='42501';end if;
 select p.* into quote_row from public.exe_proposals p where p.thread_id=p_thread and p.tenant_id=p_tenant;
 if not found then return jsonb_build_object('sent',false,'matches_current',false);end if;
 select o.proposal_snapshot,m.created_at into snap,sent_at
 from luiza_private.wa_outbox o join public.luiza_messages m on m.id=o.message_id and m.thread_id=o.thread_id
 where o.thread_id=p_thread and o.proposal_id=quote_row.id and o.kind='proposal' and o.state='ACCEPTED'
 and m.created_at<=src_at order by m.created_at desc,o.id desc limit 1;
 if not found or snap is null then
  return jsonb_build_object('id',quote_row.id,'status',quote_row.status,'sent',false,'matches_current',false);
 end if;
 current_match:=quote_row.status in ('PRICED','APPROVED') and snap=luiza_private.exe_proposal_snapshot(quote_row);
 return jsonb_build_object('id',quote_row.id,'status',quote_row.status,
  'sent',true,'matches_current',current_match,'sent_at',sent_at,
  'price_changed',(snap->'price') is distinct from to_jsonb(quote_row.price),
  'price',case when current_match then quote_row.price else null end);
end
$fn$;
revoke all on function luiza_private.exe_quote_context(uuid,text,uuid) from public,anon,authenticated;
grant execute on function luiza_private.exe_quote_context(uuid,text,uuid) to service_role;
create or replace function public.exe_quote_context(p_thread uuid,p_tenant text,p_source uuid)
returns jsonb language sql stable security invoker set search_path='' as $fn$
 select luiza_private.exe_quote_context(p_thread,p_tenant,p_source)
$fn$;
revoke all on function public.exe_quote_context(uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.exe_quote_context(uuid,text,uuid) to service_role;
notify pgrst,'reload schema';
commit;