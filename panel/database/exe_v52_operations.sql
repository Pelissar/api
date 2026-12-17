-- EXE AI: retain proposal history and deduplicate drafts by originating inbound message.
SET LOCAL lock_timeout='4s';
CREATE UNIQUE INDEX IF NOT EXISTS exe_proposals_thread_source_v52 ON public.exe_proposals(thread_id,source_id);
CREATE INDEX IF NOT EXISTS exe_proposals_thread_recent_v52 ON public.exe_proposals(thread_id,created_at DESC,id DESC);
ALTER TABLE public.exe_proposals DROP CONSTRAINT IF EXISTS exe_proposals_thread_id_key;
CREATE OR REPLACE FUNCTION luiza_private.exe_quote_context(p_thread uuid, p_tenant text, p_source uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare quote_row public.exe_proposals%rowtype; snap jsonb; sent_at timestamptz; src_at timestamptz; current_match boolean;
begin
 select m.created_at into src_at
 from public.luiza_threads t join public.luiza_messages m on m.thread_id=t.id
 where t.id=p_thread and t.tenant_id=p_tenant and m.id=p_source
 and m.author_role='client' and not m.internal and m.wa_origin is distinct from 'history';
 if not found then raise exception 'EXE_DENIED' using errcode='42501';end if;
 select p.* into quote_row from public.exe_proposals p where p.thread_id=p_thread and p.tenant_id=p_tenant order by p.created_at desc,p.id desc limit 1;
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
end;
$function$;

CREATE OR REPLACE FUNCTION luiza_private.exe_proposal_can_handoff(p_thread uuid, p_source uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 SELECT EXISTS(
  SELECT 1 FROM luiza_private.wa_outbox o JOIN public.exe_proposals p ON p.id=o.proposal_id
  JOIN public.luiza_messages sent ON sent.id=o.message_id AND sent.thread_id=o.thread_id
  JOIN public.luiza_messages src ON src.id=p_source AND src.thread_id=o.thread_id AND src.author_role='client' AND NOT src.internal AND src.wa_origin IS DISTINCT FROM 'history'
  WHERE o.thread_id=p_thread AND p.id=(SELECT latest.id FROM public.exe_proposals latest
   WHERE latest.thread_id=p_thread AND latest.tenant_id=p.tenant_id ORDER BY latest.created_at DESC,latest.id DESC LIMIT 1) AND o.kind='proposal' AND o.state='ACCEPTED' AND p.status IN ('PRICED','APPROVED') AND o.proposal_snapshot=luiza_private.exe_proposal_snapshot(p) AND src.created_at>=sent.created_at
 )
$function$;

CREATE OR REPLACE FUNCTION luiza_private.wa_prepare_proposal(p_id uuid, p_lease uuid, p_proposal jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE;prepared jsonb;created uuid;title_text text;scope_text text;c jsonb;profile uuid;digits text;n text;co text;tr text;em text;ci text;uf text;doc text;cep text;addr text;pt text;
BEGIN
 IF jsonb_typeof(p_proposal) IS DISTINCT FROM 'object' OR jsonb_typeof(p_proposal->'title') IS DISTINCT FROM 'string' OR jsonb_typeof(p_proposal->'scope') IS DISTINCT FROM 'string' THEN RAISE EXCEPTION 'invalid_proposal';END IF;
 title_text:=trim(p_proposal->>'title');scope_text:=trim(p_proposal->>'scope');
 IF char_length(title_text) NOT BETWEEN 1 AND 160 OR char_length(scope_text) NOT BETWEEN 1 AND 6000 THEN RAISE EXCEPTION 'invalid_proposal';END IF;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND kind='ai' AND state='RUNNING' AND lease=p_lease AND lease_until>now() AND body IS NULL;
 IF NOT FOUND THEN RETURN NULL;END IF;
 prepared:=luiza_private.wa_prepare(p_id,p_lease,'Perfeito! Já organizei as informações para a proposta. Nossa equipe vai conferir os valores e condições. Se faltar algum dado, entraremos em contato.','SUPORTE');
 IF prepared IS NULL THEN RETURN NULL;END IF;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND state='RUNNING' AND lease=p_lease AND kind='ai';
 IF NOT FOUND THEN RAISE EXCEPTION 'proposal_job_changed';END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'proposal_thread_missing';END IF;
 -- Optimistic guard against a new draft being saved while the model was answering.
 IF (SELECT x.id::text FROM public.exe_proposals x WHERE x.thread_id=t.id AND x.tenant_id=t.tenant_id
      ORDER BY x.created_at DESC,x.id DESC LIMIT 1) IS DISTINCT FROM (p_proposal->>'after_proposal_id') THEN
   RAISE EXCEPTION 'proposal_context_changed';
 END IF;
 digits:=regexp_replace(coalesce(t.phone,''),'[^0-9]','','g');
 IF digits ~ '^[0-9]{7,20}$' THEN
  INSERT INTO public.exe_customers(tenant_id,phone,display_name) VALUES(t.tenant_id,digits,left(coalesce(nullif(btrim(t.customer_name),''),digits),160)) ON CONFLICT(tenant_id,phone) DO NOTHING;
  SELECT id INTO profile FROM public.exe_customers WHERE tenant_id=t.tenant_id AND phone=digits FOR UPDATE;
 END IF;
 c:=p_proposal->'customer';
 IF profile IS NOT NULL AND jsonb_typeof(c)='object' THEN
  n:=luiza_private.exe_customer_evidence(t.id,c->>'full_name',160);
  pt:=lower(luiza_private.exe_customer_evidence(t.id,c->>'person_type',32));
  IF pt IN ('pessoa física','pessoa fisica','pf') THEN pt:='PF'; ELSIF pt IN ('pessoa jurídica','pessoa juridica','pj') THEN pt:='PJ'; ELSE pt:='UNSPECIFIED'; END IF;
  co:=luiza_private.exe_customer_evidence(t.id,c->>'company_name',180);
  tr:=luiza_private.exe_customer_evidence(t.id,c->>'trade_name',180);
  em:=luiza_private.exe_customer_evidence(t.id,c->>'email',254);
  IF em !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' THEN em:='';END IF;
  ci:=luiza_private.exe_customer_evidence(t.id,c->>'city',120);
  uf:=upper(luiza_private.exe_customer_evidence(t.id,c->>'state',2));
  IF uf NOT IN ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO') THEN uf:='';END IF;
  doc:=regexp_replace(upper(luiza_private.exe_customer_evidence(t.id,c->>'document',24)),'[^A-Z0-9]','','g');
  IF doc !~ '^([0-9]{11}|[0-9]{14}|[A-Z0-9]{12}[0-9]{2})$' THEN doc:='';END IF;
  cep:=regexp_replace(luiza_private.exe_customer_evidence(t.id,c->>'postal_code',12,true),'[^0-9]','','g');
  IF cep !~ '^[0-9]{8}$' THEN cep:='';END IF;
  addr:=luiza_private.exe_customer_evidence(t.id,c->>'address',300);
  UPDATE public.exe_customers SET full_name=coalesce(nullif(full_name,''),n),company_name=coalesce(nullif(company_name,''),co),trade_name=coalesce(nullif(trade_name,''),tr),email=coalesce(nullif(email,''),em),city=coalesce(nullif(city,''),ci),state=coalesce(nullif(state,''),uf),document=coalesce(nullif(document,''),doc),postal_code=coalesce(nullif(postal_code,''),cep),address=coalesce(nullif(address,''),addr),person_type=CASE WHEN person_type='UNSPECIFIED' AND pt IN ('PF','PJ') THEN pt WHEN person_type='UNSPECIFIED' AND (co<>'' OR tr<>'' OR length(doc)=14) THEN 'PJ' WHEN person_type='UNSPECIFIED' AND length(doc)=11 THEN 'PF' ELSE person_type END,updated_at=now()
  WHERE id=profile AND tenant_id=t.tenant_id AND NOT reviewed;
 END IF;
 INSERT INTO public.exe_proposals(tenant_id,thread_id,source_id,customer_name,title,scope,customer_profile_id)
 VALUES(t.tenant_id,t.id,j.source_id,left(coalesce(nullif(t.customer_name,''),'Cliente'),160),title_text,scope_text,profile)
 ON CONFLICT(thread_id,source_id) DO NOTHING RETURNING id INTO created;
 IF created IS NULL THEN RAISE EXCEPTION 'proposal_conflict';END IF;
 IF created IS NOT NULL THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,luiza_private.assistant_signature(t.tenant_id),'proposal_created','Proposta comercial criada. Aguardando revisão do cadastro e definição de valores pela equipe.');END IF;
 RETURN prepared;
END;
$function$;

CREATE OR REPLACE FUNCTION luiza_private.wa_claim()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE; l uuid:=gen_random_uuid();
BEGIN
 WITH overdue AS (
   SELECT id FROM luiza_private.wa_outbox
   WHERE kind='ai' AND created_at<=now()-interval '15 minutes'
   AND (state='QUEUED' OR (state='RUNNING' AND lease_until<now()))
   ORDER BY created_at LIMIT 100 FOR UPDATE SKIP LOCKED
 ), paused AS (
   UPDATE luiza_private.wa_outbox q SET state='FAILED',last_error='review_required_timeout',
     lease=NULL,lease_until=NULL,updated_at=now()
   FROM overdue d WHERE q.id=d.id RETURNING q.thread_id
 )
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail)
 SELECT thread_id,'Sistema','wa_failed','Resposta automática retida após 15 minutos. Confira a conversa e o histórico de entrega antes de responder.' FROM paused;
 WITH expired AS (
  UPDATE luiza_private.wa_outbox SET state='FAILED',last_error='lease_expired_after_retries',lease=NULL,lease_until=NULL,updated_at=now()
  WHERE state='RUNNING' AND lease_until<now() AND attempts>=3 RETURNING thread_id,author_name
 )
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail)
 SELECT thread_id,coalesce(author_name,'Sistema'),'wa_failed','Envio sem confirmação após expiração das tentativas. Verifique os logs antes de repetir.' FROM expired;
 SELECT o.* INTO j FROM luiza_private.wa_outbox o JOIN public.luiza_threads th ON th.id=o.thread_id
 WHERE ((o.state='QUEUED' AND o.available_at<=now()) OR (o.state='RUNNING' AND o.lease_until<now()))
 AND (o.kind<>'proposal' OR luiza_private.wa_window(o.thread_id) OR th.assigned_to IS NOT NULL OR th.status IN ('RESOLVED','CLOSED'))
 AND (o.kind<>'ai' OR o.created_at>now()-interval '15 minutes')
 AND o.attempts<3 AND NOT EXISTS(SELECT 1 FROM luiza_private.wa_outbox r WHERE r.thread_id=o.thread_id AND r.id<>o.id AND r.state='RUNNING' AND r.lease_until>now())
 ORDER BY CASE WHEN o.kind='proposal' THEN 0 ELSE 1 END,o.available_at,o.created_at,o.id LIMIT 1 FOR UPDATE OF th,o SKIP LOCKED;
 IF NOT FOUND THEN RETURN NULL;END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id;
 UPDATE luiza_private.wa_outbox SET state='RUNNING',lease=l,lease_until=now()+interval '3 minutes',attempts=attempts+1,updated_at=now() WHERE id=j.id;
 RETURN jsonb_build_object('id',j.id,'lease',l,'kind',j.kind,'thread_id',j.thread_id,'source_id',j.source_id,'tenant_id',t.tenant_id,'body',j.body,'handoff',j.handoff,'proposal_sent',CASE WHEN j.kind='ai' THEN luiza_private.exe_proposal_can_handoff(j.thread_id,j.source_id) ELSE false END);
END;
$function$;

CREATE OR REPLACE FUNCTION luiza_private.wa_prepare(p_id uuid, p_lease uuid, p_body text, p_handoff text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE;a public.luiza_accounts%ROWTYPE; latest uuid; content text; h text; name text; sec text; valid boolean;p public.exe_proposals%ROWTYPE;c public.exe_customers%ROWTYPE;
BEGIN
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id;
 IF NOT FOUND THEN RETURN NULL;END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id FOR UPDATE;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND state='RUNNING' AND lease=p_lease AND lease_until>now() FOR UPDATE;
 IF NOT FOUND THEN RETURN NULL;END IF;
 IF j.kind='ai' AND j.created_at<=clock_timestamp()-interval '15 minutes' THEN
  UPDATE luiza_private.wa_outbox SET state='FAILED',last_error='review_required_timeout',lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
  INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Sistema','wa_failed','Resposta retida após 15 minutos. Revise a conversa antes de responder.');
  RETURN NULL;
 END IF;
 valid:=t.channel='whatsapp' AND t.status NOT IN ('RESOLVED','CLOSED') AND luiza_private.wa_window(t.id)
 AND EXISTS(SELECT 1 FROM public.luiza_coexy_channels ch WHERE ch.tenant_id=t.tenant_id AND ch.phone_number_id=t.wa_phone_number_id AND ch.enabled);
 IF j.kind='ai' THEN
  SELECT id INTO latest FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal AND author_role='client' AND coalesce(wa_origin,'live')<>'history' ORDER BY created_at DESC,id DESC LIMIT 1;
  valid:=valid AND ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED')) AND t.assigned_to IS NULL AND latest=j.source_id
   AND EXISTS(SELECT 1 FROM public.luiza_preferences pref WHERE pref.tenant_id=t.tenant_id AND pref.ai_enabled AND pref.auto_whatsapp_enabled);
  content:=coalesce(j.body,trim(p_body));h:=CASE WHEN j.body IS NOT NULL THEN j.handoff ELSE p_handoff END;name:=CASE WHEN j.body IS NOT NULL AND nullif(j.author_name,'') IS NOT NULL THEN j.author_name ELSE luiza_private.assistant_signature(t.tenant_id) END;sec:='ATENDIMENTO';
  IF t.sector<>'ATENDIMENTO' AND NOT (t.sector<>'FINANCEIRO' AND h='FINANCEIRO' AND luiza_private.exe_proposal_can_handoff(t.id,j.source_id)) THEN h:=NULL;END IF;
 ELSIF j.kind='proposal' THEN
  SELECT * INTO p FROM public.exe_proposals WHERE id=j.proposal_id AND tenant_id=t.tenant_id AND thread_id=t.id;
  SELECT * INTO c FROM public.exe_customers WHERE id=p.customer_profile_id AND tenant_id=t.tenant_id AND phone=t.phone;
  valid:=valid AND p.id IS NOT NULL AND c.id IS NOT NULL AND p.status='PRICED' AND p.price IS NOT NULL AND j.proposal_snapshot=luiza_private.exe_proposal_snapshot(p) AND t.assigned_to IS NULL AND ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED')) AND EXISTS(SELECT 1 FROM public.luiza_preferences pref WHERE pref.tenant_id=t.tenant_id AND pref.ai_enabled AND pref.auto_whatsapp_enabled);
  content:=coalesce(j.body,luiza_private.exe_proposal_text(p,c));h:=NULL;name:=luiza_private.assistant_signature(t.tenant_id);sec:='ATENDIMENTO';
 ELSE
  SELECT * INTO a FROM public.luiza_accounts WHERE user_id=j.author_id AND tenant_id=t.tenant_id AND active AND role IN ('admin','team');
  valid:=valid AND FOUND AND t.assigned_to=j.author_id AND t.ai_paused AND t.sector=j.author_sector AND (a.role='admin' OR (t.sector<>'ATENDIMENTO' AND a.sector=t.sector));
  content:=j.body;h:=NULL;name:=j.author_name;sec:=j.author_sector;
 END IF;
 IF valid IS DISTINCT FROM true OR content IS NULL OR char_length(content) NOT BETWEEN 1 AND 3500 OR (h IS NOT NULL AND h NOT IN ('FINANCEIRO','TECNICO','SUPORTE')) THEN
  UPDATE luiza_private.wa_outbox SET state='CANCELLED',last_error='stale_or_unauthorized',lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
  IF j.kind='proposal' THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Sistema','proposal_cancelled','Envio automático da proposta cancelado: situação, dados, canal ou responsável alterado.');END IF;
  IF j.kind='human' THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,coalesce(j.author_name,'Sistema'),'wa_cancelled','Envio cancelado: janela encerrada ou responsabilidade alterada.');END IF;
  RETURN NULL;
 END IF;
 UPDATE luiza_private.wa_outbox SET body=content,handoff=h,author_name=name,author_sector=sec,omit_signature=CASE WHEN j.body IS NOT NULL THEN j.omit_signature WHEN j.kind='ai' THEN coalesce((SELECT NOT pr.signature_each_reply FROM public.luiza_preferences pr WHERE pr.tenant_id=t.tenant_id),false) ELSE false END,updated_at=now() WHERE id=j.id;
 RETURN jsonb_build_object('id',j.id,'phone_number_id',t.wa_phone_number_id,'phone',t.phone,'body',content,'kind',j.kind,'author_name',name,'author_sector',sec,'omit_signature',CASE WHEN j.body IS NOT NULL THEN j.omit_signature WHEN j.kind='ai' THEN coalesce((SELECT NOT pr.signature_each_reply FROM public.luiza_preferences pr WHERE pr.tenant_id=t.tenant_id),false) ELSE false END);
END;
$function$;

CREATE OR REPLACE FUNCTION luiza_private.worker_status(p_thread uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a public.luiza_accounts%ROWTYPE; prefs public.luiza_preferences%ROWTYPE; s luiza_private.edge_worker_state%ROWTYPE; j luiza_private.wa_outbox%ROWTYPE; queued integer; running integer; health jsonb:='{}'::jsonb; review jsonb;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=auth.uid() AND active AND role IN ('admin','team');
 IF NOT FOUND THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 IF p_thread IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.luiza_threads WHERE id=p_thread AND tenant_id=a.tenant_id) THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 SELECT * INTO prefs FROM public.luiza_preferences WHERE tenant_id=a.tenant_id;
 SELECT * INTO s FROM luiza_private.edge_worker_state WHERE singleton;
 IF p_thread IS NOT NULL THEN
  SELECT * INTO j FROM luiza_private.wa_outbox WHERE thread_id=p_thread AND kind='ai' ORDER BY created_at DESC,id DESC LIMIT 1;
  RETURN jsonb_build_object('assistant_name',coalesce(prefs.assistant_name,'Luiza'),'assistant_title',coalesce(prefs.assistant_title,'Atendimento'),'ai_enabled',coalesce(prefs.ai_enabled,false),'auto_whatsapp_enabled',coalesce(prefs.auto_whatsapp_enabled,false),'job_state',j.state,'review_required',coalesce(j.last_error='review_required_timeout',false),'job_updated_at',j.updated_at,'worker_state',s.last_state,'worker_enabled',s.enabled);
 END IF;
 IF a.role='admin' THEN
  SELECT jsonb_build_object(
    'sent',count(*) FILTER(WHERE o.state='ACCEPTED' AND m.wa_status IS DISTINCT FROM 'failed'),
    'failed',count(*) FILTER(WHERE o.state='FAILED' OR (o.state='ACCEPTED' AND m.wa_status='failed')),
    'avg_seconds',round(avg(extract(epoch from o.updated_at-o.created_at)) FILTER(WHERE o.state='ACCEPTED' AND m.wa_status IS DISTINCT FROM 'failed'),1),
    'p90_seconds',round((percentile_cont(0.9) within group(order by extract(epoch from o.updated_at-o.created_at)) FILTER(WHERE o.state='ACCEPTED' AND m.wa_status IS DISTINCT FROM 'failed'))::numeric,1)
  ) INTO health FROM luiza_private.wa_outbox o JOIN public.luiza_threads t ON t.id=o.thread_id
  LEFT JOIN public.luiza_messages m ON m.id=o.message_id AND m.thread_id=o.thread_id
  WHERE t.tenant_id=a.tenant_id AND o.kind='ai' AND o.created_at>=now()-interval '24 hours';
  WITH pending AS (
   SELECT t.id AS thread_id,m.created_at,
     CASE WHEN o.last_error='review_required_timeout' OR (o.state IN ('QUEUED','RUNNING') AND m.created_at<=now()-interval '15 minutes') THEN 'review'
          WHEN o.state='FAILED' OR sent.wa_status='failed' THEN 'failed'
          WHEN o.id IS NULL THEN 'missing' ELSE 'late' END AS issue
   FROM public.luiza_threads t
   JOIN LATERAL (SELECT x.id,x.created_at,x.author_role FROM public.luiza_messages x
    WHERE x.thread_id=t.id AND NOT x.internal AND x.wa_origin IS DISTINCT FROM 'history'
      AND x.created_at>now()-interval '7 days' AND x.wa_status IS DISTINCT FROM 'failed'
    ORDER BY x.created_at DESC,x.id DESC LIMIT 1) m ON m.author_role='client'
   LEFT JOIN luiza_private.wa_outbox o ON o.thread_id=t.id AND o.source_id=m.id AND o.kind='ai'
   LEFT JOIN public.luiza_messages sent ON sent.id=o.message_id AND sent.thread_id=t.id
   WHERE t.tenant_id=a.tenant_id AND t.channel='whatsapp' AND t.assigned_to IS NULL
    AND t.status NOT IN ('CLOSED','RESOLVED') AND prefs.ai_enabled AND prefs.auto_whatsapp_enabled
    AND ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED'))
    AND (o.state='FAILED' OR sent.wa_status='failed' OR (m.created_at<=now()-interval '60 seconds' AND (o.id IS NULL OR o.state IN ('QUEUED','RUNNING'))))
  )
  SELECT jsonb_build_object('attention_count',count(*),'attention',coalesce((select jsonb_agg(v ORDER BY v.created_at) from
    (SELECT thread_id,created_at,issue FROM pending ORDER BY created_at ASC LIMIT 10) v),'[]'::jsonb)) INTO review FROM pending;
  health:=jsonb_build_object('health',health || review || jsonb_build_object('problem',
   CASE WHEN NOT s.enabled THEN 'disabled'
    WHEN s.last_reason='management_http_402' THEN 'coexy_402'
    WHEN s.last_reason LIKE 'openai_%' OR s.last_reason='missing_openai_key' THEN 'openai'
    WHEN s.last_reason LIKE 'management_%' OR s.last_reason LIKE 'provider_%' OR s.last_reason='missing_coexy_key' THEN 'coexy'
    WHEN s.last_state IN ('not_configured','unavailable','unconfirmed','error','disabled') THEN 'worker'
    ELSE NULL END));
 END IF;
 SELECT count(*) FILTER(WHERE o.state='QUEUED'),count(*) FILTER(WHERE o.state='RUNNING') INTO queued,running
 FROM luiza_private.wa_outbox o JOIN public.luiza_threads t ON t.id=o.thread_id
 WHERE t.tenant_id=a.tenant_id AND o.kind='ai';
 RETURN jsonb_build_object('assistant_name',coalesce(prefs.assistant_name,'Luiza'),'assistant_title',coalesce(prefs.assistant_title,'Atendimento'),'ai_enabled',coalesce(prefs.ai_enabled,false),'auto_whatsapp_enabled',coalesce(prefs.auto_whatsapp_enabled,false),'worker_state',s.last_state,'worker_enabled',s.enabled,'last_run_at',s.last_run_at,'last_reason',CASE WHEN a.role='admin' THEN s.last_reason ELSE NULL END,'queued',queued,'running',running) || health;
END;
$function$;
