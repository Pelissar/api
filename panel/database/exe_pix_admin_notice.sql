-- An authenticated operator's acknowledgement changes the conversation only.
-- Never infer a bank credit from a customer message, quoted text or a model reply.
create function luiza_private.ed_admin_notice(p_sale uuid)
returns uuid language sql stable security definer set search_path='' as $$
 select msg.id from luiza_private.ed_orders d
 join luiza_private.pix_steps s on s.job_id=d.sale and s.stage='issued'
 join public.luiza_threads t on t.id=s.thread_id and t.tenant_id=s.tenant_id
 join lateral (
   select m.id,m.author_role,m.author_id,m.wa_origin,m.wa_status,m.body
   from public.luiza_messages m
   where m.thread_id=t.id and not m.internal and m.author_role in ('admin','team')
    and m.wa_origin is distinct from 'history' and m.created_at>=greatest(s.created_at,d.inspected_at)
   order by m.created_at desc,m.id desc limit 1
 ) msg on msg.author_role='admin' and msg.wa_origin='api' and msg.wa_status is distinct from 'failed'
 join luiza_private.wa_outbox o on o.thread_id=t.id and o.message_id=msg.id and o.author_id=msg.author_id
  and o.kind='human' and o.state='ACCEPTED' and o.body=msg.body and o.created_at>=d.inspected_at
 join public.luiza_accounts a on a.tenant_id=t.tenant_id and a.user_id=msg.author_id and a.active and a.role='admin'
 where d.sale=p_sale and d.receipt is not null and d.approved_at is null
 and lower(trim(regexp_replace(msg.body,'[[:space:]]+',' ','g'))) ~ '^((pagamento|pix) (recebido|confirmado)|(eu )?(recebi|recebemos) (o )?(pagamento|pix)|confirmo (o )?recebimento (do )?(pagamento|pix))[!. ]*$'
 limit 1
$$;
revoke all on function luiza_private.ed_admin_notice(uuid) from public,anon,authenticated,service_role;

-- A manual review is possible only for bank name or order-reference discrepancies.
-- All other approval gates, unique bank ID, receipt version and role checks remain in ed_order.
create function luiza_private.ed_bank_review(report jsonb)
returns boolean language sql immutable security invoker set search_path='' as $$
 select coalesce(report->>'status'='efetivado' and report->>'recipient'='confere'
  and report->>'amount'='confere' and report->>'timing'='confere'
  and (report->>'bank'='divergente' or report->>'reference'='divergente'),false)
$$;
revoke all on function luiza_private.ed_bank_review(jsonb) from public,anon,authenticated,service_role;

do $patch$
declare src text:=pg_get_functiondef('luiza_private.ed_claim()'::regprocedure);
 target text:=$frag$when a.receipt is not null then 'review'$frag$;
begin
 if strpos(src,target)=0 then raise exception 'ed_claim version';end if;
 execute replace(src,target,$code$when a.receipt is not null and luiza_private.ed_admin_notice(a.sale) is not null then 'reported'
  when a.receipt is not null then 'review'$code$);

 src:=pg_get_functiondef('luiza_private.ed_order(uuid,uuid,jsonb)'::regprocedure);
 target:=$frag$'paid',rec.approved_at is not null$frag$;
 if strpos(src,target)=0 then raise exception 'ed_order view version';end if;
 src:=replace(src,target,$code$'reported',luiza_private.ed_admin_notice(s.job_id) is not null,
   'bank_review',a.role='admin' and rec.approved_at is null and luiza_private.ed_bank_review(rec.report),
   'paid',rec.approved_at is not null$code$);
 target:=$frag$or rec.report->>'bank'='divergente' or rec.report->>'reference'='divergente'$frag$;
 if strpos(src,target)=0 then raise exception 'ed_order check version';end if;
 src:=replace(src,target,$code$or ((rec.report->>'bank'='divergente' or rec.report->>'reference'='divergente')
    and not (a.role='admin' and luiza_private.ed_bank_review(rec.report)
     and p_proof->'reviewed' is not distinct from 'true'::jsonb and id_bank ~ '^E[0-9]{16}[A-Z0-9]{15}$'))$code$);
 target:=$frag$'ed_credit','Pix conferido no extrato. Download na fila e atendimento encaminhado ao Suporte.'$frag$;
 if strpos(src,target)=0 then raise exception 'ed_order audit version';end if;
 execute replace(src,target,$code$'ed_credit',case when luiza_private.ed_bank_review(rec.report)
   then 'Administrador conferiu o crédito no extrato e revisou a divergência de banco ou referência. Download na fila e atendimento encaminhado ao Suporte.'
   else 'Pix conferido no extrato. Download na fila e atendimento encaminhado ao Suporte.' end$code$);
end $patch$;
notify pgrst,'reload schema';
