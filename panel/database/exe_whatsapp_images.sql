-- Image references follow the existing message and thread RLS. No provider token or raw media URL in the database/browser.
ALTER TABLE public.luiza_messages ADD COLUMN IF NOT EXISTS wa_image_id text CHECK(wa_image_id IS NULL OR wa_image_id ~ '^[0-9]{5,40}$');
GRANT SELECT(wa_image_id) ON public.luiza_messages TO authenticated;
CREATE OR REPLACE FUNCTION public.luiza_image_access(p_message uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT jsonb_build_object('image_id',m.wa_image_id,'phone_number_id',t.wa_phone_number_id)
 FROM public.luiza_messages m JOIN public.luiza_threads t ON t.id=m.thread_id
 WHERE auth.uid() IS NOT NULL AND m.id=p_message AND m.wa_image_id IS NOT NULL AND t.channel='whatsapp' AND NOT m.internal
$$;
REVOKE ALL ON FUNCTION public.luiza_image_access(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.luiza_image_access(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION luiza_private.coexy_aux(p_history jsonb, p_events jsonb, p_statuses jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE item jsonb; ch public.luiza_coexy_channels%ROWTYPE; t public.luiza_threads%ROWTYPE; pn text; pid text; waba text; v_phone text; customer text; content text; direction text; stamp timestamptz; typ text; st text; key text; mid uuid; n_history int:=0;n_events int:=0;n_status int:=0; n_ignored int:=0; progress int;
BEGIN
 IF jsonb_typeof(p_history)<>'array' OR jsonb_typeof(p_events)<>'array' OR jsonb_typeof(p_statuses)<>'array' OR jsonb_array_length(p_history)>400 OR jsonb_array_length(p_events)>100 OR jsonb_array_length(p_statuses)>400 THEN RAISE EXCEPTION 'invalid auxiliary batch'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(p_history) LOOP
  pn:=item->>'phone_number_id';pid:=item->>'provider_message_id';v_phone:=item->>'phone';direction:=item->>'direction';content:=trim(item->>'body');
  IF pn IS NULL OR pn!~'^[0-9]{5,40}$' OR pid IS NULL OR char_length(pid) NOT BETWEEN 1 AND 512 OR v_phone IS NULL OR v_phone!~'^[0-9]{7,20}$' OR direction IS NULL OR direction NOT IN ('inbound','outbound') OR content IS NULL OR char_length(content) NOT BETWEEN 1 AND 6000 THEN n_ignored:=n_ignored+1;CONTINUE; END IF;
  stamp:=(item->>'provider_at')::timestamptz;
  IF stamp IS NULL OR stamp<now()-interval '190 days' OR stamp>now()+interval '2 minutes' THEN n_ignored:=n_ignored+1;CONTINUE;END IF;
  SELECT * INTO ch FROM public.luiza_coexy_channels c WHERE c.phone_number_id=pn AND c.enabled AND (c.waba_id IS NULL OR c.waba_id=item->>'waba_id');
  IF NOT FOUND THEN n_ignored:=n_ignored+1;CONTINUE;END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(ch.tenant_id||':'||pn||':'||v_phone,0));
  SELECT * INTO t FROM public.luiza_threads tr WHERE tr.tenant_id=ch.tenant_id AND tr.channel='whatsapp' AND tr.wa_phone_number_id=pn AND tr.phone=v_phone FOR UPDATE;
  IF NOT FOUND THEN
   INSERT INTO public.luiza_threads(tenant_id,customer_name,phone,subject,channel,wa_phone_number_id,status,ai_paused,created_at,updated_at)
   VALUES(ch.tenant_id,v_phone,v_phone,'Histórico WhatsApp','whatsapp',pn,'CLOSED',true,stamp,stamp) RETURNING * INTO t;
  END IF;
  IF EXISTS(SELECT 1 FROM public.luiza_messages m WHERE m.thread_id=t.id AND m.wa_provider_id=pid) OR EXISTS(SELECT 1 FROM luiza_private.coexy_receipts r WHERE r.phone_number_id=pn AND r.provider_message_id=pid) THEN CONTINUE;END IF;
  INSERT INTO luiza_private.coexy_receipts(phone_number_id,provider_message_id,provider_at,origin,direction,thread_id)
  VALUES(pn,pid,stamp,'history',direction,t.id) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN CONTINUE;END IF;
  INSERT INTO public.luiza_messages(thread_id,author_name,author_role,body,created_at,wa_provider_id,wa_origin,wa_image_id)
  VALUES(t.id,CASE WHEN direction='inbound' THEN t.customer_name ELSE 'Empresa - histórico' END,CASE WHEN direction='inbound' THEN 'client' ELSE 'team' END,content,stamp,pid,'history',CASE WHEN item->>'image_id' ~ '^[0-9]{5,40}
  UPDATE luiza_private.coexy_receipts SET message_id=mid WHERE phone_number_id=pn AND provider_message_id=pid;
  UPDATE public.luiza_threads SET updated_at=greatest(updated_at,stamp),created_at=least(created_at,stamp) WHERE id=t.id;
  PERFORM luiza_private.wa_apply_status(pn,pid);
  n_history:=n_history+1;
 END LOOP;
 FOR item IN SELECT value FROM jsonb_array_elements(p_statuses) LOOP
  pn:=item->>'phone_number_id';pid:=item->>'provider_message_id';st:=item->>'status';stamp:=(item->>'occurred_at')::timestamptz;
  IF pn IS NULL OR pid IS NULL OR char_length(pid) NOT BETWEEN 1 AND 512 OR st IS NULL OR st NOT IN ('sent','delivered','read','failed') OR stamp IS NULL OR stamp>now()+interval '10 minutes' OR NOT EXISTS(SELECT 1 FROM public.luiza_coexy_channels c WHERE c.phone_number_id=pn AND c.enabled) THEN n_ignored:=n_ignored+1;CONTINUE;END IF;
  INSERT INTO luiza_private.wa_delivery_status AS existing(phone_number_id,provider_message_id,status,occurred_at) VALUES(pn,pid,st,stamp)
  ON CONFLICT(phone_number_id,provider_message_id) DO UPDATE SET status=excluded.status,occurred_at=excluded.occurred_at
  WHERE (CASE excluded.status WHEN 'sent' THEN 1 WHEN 'failed' THEN 2 WHEN 'delivered' THEN 3 WHEN 'read' THEN 4 END) > (CASE existing.status WHEN 'sent' THEN 1 WHEN 'failed' THEN 2 WHEN 'delivered' THEN 3 WHEN 'read' THEN 4 END)
    OR (excluded.status=existing.status AND excluded.occurred_at>existing.occurred_at);
  PERFORM luiza_private.wa_apply_status(pn,pid);n_status:=n_status+1;
 END LOOP;
 FOR item IN SELECT value FROM jsonb_array_elements(p_events) LOOP
  typ:=item->>'type';pn:=item->>'phone_number_id';waba:=item->>'waba_id';v_phone:=item->>'display_phone';key:=item->>'key';content:=left(trim(item->>'summary'),1500);
  IF typ IS NULL OR typ NOT IN ('phone_number_name_update','account_update','account_alerts','history') OR key IS NULL OR char_length(key) NOT BETWEEN 1 AND 128 OR content IS NULL OR content='' THEN n_ignored:=n_ignored+1;CONTINUE;END IF;
  FOR ch IN SELECT * FROM public.luiza_coexy_channels c WHERE c.enabled AND
   (CASE WHEN pn IS NOT NULL THEN c.phone_number_id=pn AND (c.waba_id IS NULL OR c.waba_id=waba)
    WHEN typ='phone_number_name_update' THEN c.waba_id=waba AND c.display_phone=v_phone
    WHEN typ IN ('account_update','account_alerts') THEN c.waba_id=waba AND waba IS NOT NULL
    ELSE false END)
  LOOP
   INSERT INTO public.luiza_coexy_events(tenant_id,channel_id,event_type,dedupe_key,summary,occurred_at)
   VALUES(ch.tenant_id,ch.id,typ,key,content,coalesce((item->>'occurred_at')::timestamptz,now())) ON CONFLICT(channel_id,dedupe_key) DO NOTHING;
   IF FOUND THEN
    n_events:=n_events+1;
    IF typ='phone_number_name_update' THEN UPDATE public.luiza_coexy_channels SET name_decision=left(item->>'decision',100),verified_name=CASE WHEN item->>'decision'='APPROVED' THEN left(item->>'name',150) ELSE verified_name END WHERE id=ch.id; END IF;
    IF typ='history' THEN progress:=(item->>'progress')::integer;IF progress BETWEEN 0 AND 100 THEN UPDATE public.luiza_coexy_channels SET history_progress=greatest(coalesce(history_progress,0),progress),history_updated_at=now() WHERE id=ch.id;END IF;END IF;
   END IF;
  END LOOP;
 END LOOP;
 RETURN jsonb_build_object('history',n_history,'events',n_events,'statuses',n_status,'aux_ignored',n_ignored);
END $function$
 THEN item->>'image_id' ELSE NULL END) RETURNING id INTO mid;
  UPDATE luiza_private.coexy_receipts SET message_id=mid WHERE phone_number_id=pn AND provider_message_id=pid;
  UPDATE public.luiza_threads SET updated_at=greatest(updated_at,stamp),created_at=least(created_at,stamp) WHERE id=t.id;
  PERFORM luiza_private.wa_apply_status(pn,pid);
  n_history:=n_history+1;
 END LOOP;
 FOR item IN SELECT value FROM jsonb_array_elements(p_statuses) LOOP
  pn:=item->>'phone_number_id';pid:=item->>'provider_message_id';st:=item->>'status';stamp:=(item->>'occurred_at')::timestamptz;
  IF pn IS NULL OR pid IS NULL OR char_length(pid) NOT BETWEEN 1 AND 512 OR st IS NULL OR st NOT IN ('sent','delivered','read','failed') OR stamp IS NULL OR stamp>now()+interval '10 minutes' OR NOT EXISTS(SELECT 1 FROM public.luiza_coexy_channels c WHERE c.phone_number_id=pn AND c.enabled) THEN n_ignored:=n_ignored+1;CONTINUE;END IF;
  INSERT INTO luiza_private.wa_delivery_status AS existing(phone_number_id,provider_message_id,status,occurred_at) VALUES(pn,pid,st,stamp)
  ON CONFLICT(phone_number_id,provider_message_id) DO UPDATE SET status=excluded.status,occurred_at=excluded.occurred_at
  WHERE (CASE excluded.status WHEN 'sent' THEN 1 WHEN 'failed' THEN 2 WHEN 'delivered' THEN 3 WHEN 'read' THEN 4 END) > (CASE existing.status WHEN 'sent' THEN 1 WHEN 'failed' THEN 2 WHEN 'delivered' THEN 3 WHEN 'read' THEN 4 END)
    OR (excluded.status=existing.status AND excluded.occurred_at>existing.occurred_at);
  PERFORM luiza_private.wa_apply_status(pn,pid);n_status:=n_status+1;
 END LOOP;
 FOR item IN SELECT value FROM jsonb_array_elements(p_events) LOOP
  typ:=item->>'type';pn:=item->>'phone_number_id';waba:=item->>'waba_id';v_phone:=item->>'display_phone';key:=item->>'key';content:=left(trim(item->>'summary'),1500);
  IF typ IS NULL OR typ NOT IN ('phone_number_name_update','account_update','account_alerts','history') OR key IS NULL OR char_length(key) NOT BETWEEN 1 AND 128 OR content IS NULL OR content='' THEN n_ignored:=n_ignored+1;CONTINUE;END IF;
  FOR ch IN SELECT * FROM public.luiza_coexy_channels c WHERE c.enabled AND
   (CASE WHEN pn IS NOT NULL THEN c.phone_number_id=pn AND (c.waba_id IS NULL OR c.waba_id=waba)
    WHEN typ='phone_number_name_update' THEN c.waba_id=waba AND c.display_phone=v_phone
    WHEN typ IN ('account_update','account_alerts') THEN c.waba_id=waba AND waba IS NOT NULL
    ELSE false END)
  LOOP
   INSERT INTO public.luiza_coexy_events(tenant_id,channel_id,event_type,dedupe_key,summary,occurred_at)
   VALUES(ch.tenant_id,ch.id,typ,key,content,coalesce((item->>'occurred_at')::timestamptz,now())) ON CONFLICT(channel_id,dedupe_key) DO NOTHING;
   IF FOUND THEN
    n_events:=n_events+1;
    IF typ='phone_number_name_update' THEN UPDATE public.luiza_coexy_channels SET name_decision=left(item->>'decision',100),verified_name=CASE WHEN item->>'decision'='APPROVED' THEN left(item->>'name',150) ELSE verified_name END WHERE id=ch.id; END IF;
    IF typ='history' THEN progress:=(item->>'progress')::integer;IF progress BETWEEN 0 AND 100 THEN UPDATE public.luiza_coexy_channels SET history_progress=greatest(coalesce(history_progress,0),progress),history_updated_at=now() WHERE id=ch.id;END IF;END IF;
   END IF;
  END LOOP;
 END LOOP;
 RETURN jsonb_build_object('history',n_history,'events',n_events,'statuses',n_status,'aux_ignored',n_ignored);
END $function$;

CREATE OR REPLACE FUNCTION luiza_private.coexy_ingest(p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE item jsonb; ch public.luiza_coexy_channels%ROWTYPE; t public.luiza_threads%ROWTYPE; msg uuid; inserted text; pn text; pid text; v_phone text; customer text; content text; provider_time timestamptz; accepted int:=0; duplicates int:=0; ignored int:=0;
BEGIN
 IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items)>50 THEN RAISE EXCEPTION 'invalid event batch'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
  pn:=item->>'phone_number_id'; pid:=item->>'provider_message_id'; v_phone:=item->>'phone'; customer:=left(coalesce(nullif(trim(item->>'customer_name'),''),v_phone),120);content:=trim(item->>'body');
  IF pn IS NULL OR pn !~ '^[0-9]{5,40}$' OR pid IS NULL OR char_length(pid) NOT BETWEEN 1 AND 512 OR v_phone IS NULL OR v_phone !~ '^[0-9]{7,20}$' OR content IS NULL OR char_length(content) NOT BETWEEN 1 AND 6000 THEN RAISE EXCEPTION 'invalid message'; END IF;
  SELECT * INTO ch FROM public.luiza_coexy_channels WHERE phone_number_id=pn AND enabled;
  IF NOT FOUND THEN ignored:=ignored+1; CONTINUE; END IF;
  provider_time:=NULL;
  IF item->>'provider_at' IS NOT NULL THEN provider_time:=(item->>'provider_at')::timestamptz; END IF;
  IF provider_time IS NOT NULL AND (provider_time<now()-interval '7 days' OR provider_time>now()+interval '10 minutes') THEN ignored:=ignored+1; CONTINUE; END IF;
  INSERT INTO luiza_private.coexy_receipts(phone_number_id,provider_message_id,provider_at) VALUES(pn,pid,provider_time) ON CONFLICT DO NOTHING RETURNING provider_message_id INTO inserted;
  IF NOT FOUND THEN
   -- A signed duplicate may enrich an existing placeholder; never recreate erased conversations.
   IF item->>'image_id' ~ '^[0-9]{5,40}
  PERFORM pg_advisory_xact_lock(hashtextextended(ch.tenant_id||':'||pn||':'||v_phone,0));
  SELECT * INTO t FROM public.luiza_threads WHERE tenant_id=ch.tenant_id AND channel='whatsapp' AND wa_phone_number_id=pn AND public.luiza_threads.phone=v_phone FOR UPDATE;
  IF NOT FOUND THEN
   INSERT INTO public.luiza_threads(tenant_id,customer_name,phone,subject,channel,wa_phone_number_id) VALUES(ch.tenant_id,customer,v_phone,'Atendimento WhatsApp','whatsapp',pn) RETURNING * INTO t;
  ELSE
   UPDATE public.luiza_threads SET customer_name=coalesce(nullif(customer,''),customer_name),updated_at=now(),
    status=CASE WHEN status IN ('RESOLVED','CLOSED') THEN 'NEW' WHEN sector<>'ATENDIMENTO' AND assigned_to IS NULL THEN 'TRANSFERRED' ELSE 'OPEN' END,
    sector=CASE WHEN status IN ('RESOLVED','CLOSED') THEN 'ATENDIMENTO' ELSE sector END,
    assigned_to=CASE WHEN status IN ('RESOLVED','CLOSED') THEN NULL ELSE assigned_to END,
    assigned_name=CASE WHEN status IN ('RESOLVED','CLOSED') THEN NULL ELSE assigned_name END,
    ai_paused=CASE WHEN status IN ('RESOLVED','CLOSED') THEN false ELSE ai_paused END
   WHERE id=t.id;
  END IF;
  INSERT INTO public.luiza_messages(thread_id,author_name,author_role,body,wa_image_id)
  VALUES(t.id,customer,'client',content,CASE WHEN item->>'image_id' ~ '^[0-9]{5,40} RETURNING id INTO msg;
  UPDATE luiza_private.coexy_receipts SET thread_id=t.id,message_id=msg WHERE phone_number_id=pn AND provider_message_id=pid;
  UPDATE public.luiza_coexy_channels SET last_received_at=now() WHERE id=ch.id;
  accepted:=accepted+1;
 END LOOP;
 RETURN jsonb_build_object('accepted',accepted,'duplicates',duplicates,'ignored',ignored);
END $function$
 THEN
    UPDATE public.luiza_messages m SET wa_image_id=item->>'image_id'
    FROM luiza_private.coexy_receipts cr, public.luiza_threads tr
    WHERE cr.phone_number_id=pn AND cr.provider_message_id=pid AND cr.message_id=m.id AND tr.id=m.thread_id
      AND tr.tenant_id=ch.tenant_id AND tr.wa_phone_number_id=pn AND m.author_role='client'
      AND m.wa_image_id IS NULL AND m.body LIKE '[Imagem]%';
   END IF;
   duplicates:=duplicates+1;CONTINUE;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(ch.tenant_id||':'||pn||':'||v_phone,0));
  SELECT * INTO t FROM public.luiza_threads WHERE tenant_id=ch.tenant_id AND channel='whatsapp' AND wa_phone_number_id=pn AND public.luiza_threads.phone=v_phone FOR UPDATE;
  IF NOT FOUND THEN
   INSERT INTO public.luiza_threads(tenant_id,customer_name,phone,subject,channel,wa_phone_number_id) VALUES(ch.tenant_id,customer,v_phone,'Atendimento WhatsApp','whatsapp',pn) RETURNING * INTO t;
  ELSE
   UPDATE public.luiza_threads SET customer_name=coalesce(nullif(customer,''),customer_name),updated_at=now(),
    status=CASE WHEN status IN ('RESOLVED','CLOSED') THEN 'NEW' WHEN sector<>'ATENDIMENTO' AND assigned_to IS NULL THEN 'TRANSFERRED' ELSE 'OPEN' END,
    sector=CASE WHEN status IN ('RESOLVED','CLOSED') THEN 'ATENDIMENTO' ELSE sector END,
    assigned_to=CASE WHEN status IN ('RESOLVED','CLOSED') THEN NULL ELSE assigned_to END,
    assigned_name=CASE WHEN status IN ('RESOLVED','CLOSED') THEN NULL ELSE assigned_name END,
    ai_paused=CASE WHEN status IN ('RESOLVED','CLOSED') THEN false ELSE ai_paused END
   WHERE id=t.id;
  END IF;
  INSERT INTO public.luiza_messages(thread_id,author_name,author_role,body) VALUES(t.id,customer,'client',content) RETURNING id INTO msg;
  UPDATE luiza_private.coexy_receipts SET thread_id=t.id,message_id=msg WHERE phone_number_id=pn AND provider_message_id=pid;
  UPDATE public.luiza_coexy_channels SET last_received_at=now() WHERE id=ch.id;
  accepted:=accepted+1;
 END LOOP;
 RETURN jsonb_build_object('accepted',accepted,'duplicates',duplicates,'ignored',ignored);
END $function$
 THEN item->>'image_id' ELSE NULL END) RETURNING id INTO msg;
  UPDATE luiza_private.coexy_receipts SET thread_id=t.id,message_id=msg WHERE phone_number_id=pn AND provider_message_id=pid;
  UPDATE public.luiza_coexy_channels SET last_received_at=now() WHERE id=ch.id;
  accepted:=accepted+1;
 END LOOP;
 RETURN jsonb_build_object('accepted',accepted,'duplicates',duplicates,'ignored',ignored);
END $function$
 THEN
    UPDATE public.luiza_messages m SET wa_image_id=item->>'image_id'
    FROM luiza_private.coexy_receipts cr, public.luiza_threads tr
    WHERE cr.phone_number_id=pn AND cr.provider_message_id=pid AND cr.message_id=m.id AND tr.id=m.thread_id
      AND tr.tenant_id=ch.tenant_id AND tr.wa_phone_number_id=pn AND m.author_role='client'
      AND m.wa_image_id IS NULL AND m.body LIKE '[Imagem]%';
   END IF;
   duplicates:=duplicates+1;CONTINUE;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(ch.tenant_id||':'||pn||':'||v_phone,0));
  SELECT * INTO t FROM public.luiza_threads WHERE tenant_id=ch.tenant_id AND channel='whatsapp' AND wa_phone_number_id=pn AND public.luiza_threads.phone=v_phone FOR UPDATE;
  IF NOT FOUND THEN
   INSERT INTO public.luiza_threads(tenant_id,customer_name,phone,subject,channel,wa_phone_number_id) VALUES(ch.tenant_id,customer,v_phone,'Atendimento WhatsApp','whatsapp',pn) RETURNING * INTO t;
  ELSE
   UPDATE public.luiza_threads SET customer_name=coalesce(nullif(customer,''),customer_name),updated_at=now(),
    status=CASE WHEN status IN ('RESOLVED','CLOSED') THEN 'NEW' WHEN sector<>'ATENDIMENTO' AND assigned_to IS NULL THEN 'TRANSFERRED' ELSE 'OPEN' END,
    sector=CASE WHEN status IN ('RESOLVED','CLOSED') THEN 'ATENDIMENTO' ELSE sector END,
    assigned_to=CASE WHEN status IN ('RESOLVED','CLOSED') THEN NULL ELSE assigned_to END,
    assigned_name=CASE WHEN status IN ('RESOLVED','CLOSED') THEN NULL ELSE assigned_name END,
    ai_paused=CASE WHEN status IN ('RESOLVED','CLOSED') THEN false ELSE ai_paused END
   WHERE id=t.id;
  END IF;
  INSERT INTO public.luiza_messages(thread_id,author_name,author_role,body) VALUES(t.id,customer,'client',content) RETURNING id INTO msg;
  UPDATE luiza_private.coexy_receipts SET thread_id=t.id,message_id=msg WHERE phone_number_id=pn AND provider_message_id=pid;
  UPDATE public.luiza_coexy_channels SET last_received_at=now() WHERE id=ch.id;
  accepted:=accepted+1;
 END LOOP;
 RETURN jsonb_build_object('accepted',accepted,'duplicates',duplicates,'ignored',ignored);
END $function$;

NOTIFY pgrst,'reload schema';
