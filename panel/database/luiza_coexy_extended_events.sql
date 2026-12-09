-- Extended Meta events, scoped to explicitly mapped channels.
ALTER TABLE public.luiza_coexy_channels ADD COLUMN IF NOT EXISTS waba_id text CHECK(waba_id IS NULL OR waba_id ~ '^[0-9]{5,40}$');
ALTER TABLE public.luiza_coexy_channels ADD COLUMN IF NOT EXISTS display_phone text CHECK(display_phone IS NULL OR display_phone ~ '^[0-9]{7,20}$');
ALTER TABLE public.luiza_coexy_channels ADD COLUMN IF NOT EXISTS verified_name text;
ALTER TABLE public.luiza_coexy_channels ADD COLUMN IF NOT EXISTS name_decision text;
ALTER TABLE public.luiza_coexy_channels ADD COLUMN IF NOT EXISTS history_progress integer CHECK(history_progress BETWEEN 0 AND 100);
ALTER TABLE public.luiza_coexy_channels ADD COLUMN IF NOT EXISTS history_updated_at timestamptz;
GRANT UPDATE(waba_id,display_phone),INSERT(waba_id,display_phone) ON public.luiza_coexy_channels TO authenticated;
-- Number and WABA observed in the owner's Coexy configuration screenshot.
UPDATE public.luiza_coexy_channels SET waba_id='2215195309030747',display_phone='15558479989'
WHERE tenant_id='04048ae4-6dcb-4f77-9c70-c3d62bd895c5' AND phone_number_id='1585700924615865' AND waba_id IS NULL;

ALTER TABLE public.luiza_messages ADD COLUMN IF NOT EXISTS wa_provider_id text;
ALTER TABLE public.luiza_messages ADD COLUMN IF NOT EXISTS wa_origin text CHECK(wa_origin IS NULL OR wa_origin IN ('live','history','api'));
ALTER TABLE public.luiza_messages ADD COLUMN IF NOT EXISTS wa_status text CHECK(wa_status IS NULL OR wa_status IN ('accepted','sent','delivered','read','failed'));
ALTER TABLE public.luiza_messages ADD COLUMN IF NOT EXISTS wa_status_at timestamptz;
ALTER TABLE luiza_private.coexy_receipts ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'live' CHECK(origin IN ('live','history'));
ALTER TABLE luiza_private.coexy_receipts ADD COLUMN IF NOT EXISTS direction text NOT NULL DEFAULT 'inbound' CHECK(direction IN ('inbound','outbound'));
UPDATE public.luiza_messages m SET wa_provider_id=r.provider_message_id,wa_origin='live' FROM luiza_private.coexy_receipts r WHERE r.message_id=m.id AND m.wa_provider_id IS NULL;
UPDATE public.luiza_messages m SET wa_provider_id=o.provider_id,wa_origin='api',wa_status='accepted' FROM luiza_private.wa_outbox o WHERE o.message_id=m.id AND o.provider_id IS NOT NULL AND m.wa_provider_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS luiza_msg_provider_unique ON public.luiza_messages(thread_id,wa_provider_id) WHERE wa_provider_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.luiza_coexy_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 channel_id uuid NOT NULL REFERENCES public.luiza_coexy_channels(id) ON DELETE CASCADE,
 event_type text NOT NULL CHECK(event_type IN ('phone_number_name_update','account_update','account_alerts','history')),
 dedupe_key text NOT NULL CHECK(char_length(dedupe_key) BETWEEN 1 AND 128),
 summary text NOT NULL CHECK(char_length(summary) BETWEEN 1 AND 1500),
 occurred_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(channel_id,dedupe_key)
);
CREATE INDEX IF NOT EXISTS luiza_coexy_events_idx ON public.luiza_coexy_events(tenant_id,occurred_at DESC);
ALTER TABLE public.luiza_coexy_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.luiza_coexy_events FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT ON public.luiza_coexy_events TO authenticated;
CREATE POLICY luiza_coexy_events_admin ON public.luiza_coexy_events FOR SELECT TO authenticated USING(luiza_private.role_for(tenant_id)='admin');
CREATE TABLE IF NOT EXISTS luiza_private.wa_delivery_status (
 phone_number_id text NOT NULL,
 provider_message_id text NOT NULL,
 status text NOT NULL CHECK(status IN ('sent','delivered','read','failed')),
 occurred_at timestamptz NOT NULL,
 PRIMARY KEY(phone_number_id,provider_message_id)
);
ALTER TABLE luiza_private.wa_delivery_status ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON luiza_private.wa_delivery_status FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION luiza_private.wa_window(p_thread uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM luiza_private.coexy_receipts r WHERE r.thread_id=p_thread AND r.message_id IS NOT NULL AND r.origin='live' AND r.direction='inbound' AND r.provider_at>now()-interval '24 hours' AND r.provider_at<=now()+interval '2 minutes')
$$;
CREATE FUNCTION luiza_private.wa_apply_status(p_phone text,p_id text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 UPDATE public.luiza_messages m SET wa_status=s.status,wa_status_at=s.occurred_at
 FROM public.luiza_threads t,luiza_private.wa_delivery_status s
 WHERE t.id=m.thread_id AND t.wa_phone_number_id=p_phone AND m.wa_provider_id=p_id AND s.phone_number_id=p_phone AND s.provider_message_id=p_id AND m.author_role<>'client'
 AND (m.wa_status IS NULL OR m.wa_status='accepted' OR
 (CASE s.status WHEN 'sent' THEN 1 WHEN 'failed' THEN 2 WHEN 'delivered' THEN 3 WHEN 'read' THEN 4 END) >=
 (CASE m.wa_status WHEN 'sent' THEN 1 WHEN 'failed' THEN 2 WHEN 'delivered' THEN 3 WHEN 'read' THEN 4 ELSE 0 END))
$$;
REVOKE ALL ON FUNCTION luiza_private.wa_apply_status(text,text) FROM PUBLIC,anon,authenticated,service_role;

-- History is a separate ingestion path. It never opens the 24h window or triggers Luiza.
CREATE FUNCTION luiza_private.coexy_aux(p_history jsonb,p_events jsonb,p_statuses jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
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
  INSERT INTO public.luiza_messages(thread_id,author_name,author_role,body,created_at,wa_provider_id,wa_origin)
  VALUES(t.id,CASE WHEN direction='inbound' THEN t.customer_name ELSE 'Empresa - histórico' END,CASE WHEN direction='inbound' THEN 'client' ELSE 'team' END,content,stamp,pid,'history') RETURNING id INTO mid;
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
END $$;
CREATE FUNCTION public.luiza_coexy_aux(p_history jsonb,p_events jsonb,p_statuses jsonb) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.coexy_aux(p_history,p_events,p_statuses) $$;
REVOKE ALL ON FUNCTION luiza_private.coexy_aux(jsonb,jsonb,jsonb),public.luiza_coexy_aux(jsonb,jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.coexy_aux(jsonb,jsonb,jsonb),public.luiza_coexy_aux(jsonb,jsonb,jsonb) TO service_role;

-- Keep provider IDs on live messages, using the existing receipt update.
CREATE FUNCTION luiza_private.coexy_mark_live() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.origin='live' AND NEW.message_id IS NOT NULL AND OLD.message_id IS NULL THEN
  UPDATE public.luiza_messages SET wa_provider_id=NEW.provider_message_id,wa_origin='live' WHERE id=NEW.message_id;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION luiza_private.coexy_mark_live() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER coexy_mark_live AFTER UPDATE OF message_id ON luiza_private.coexy_receipts FOR EACH ROW EXECUTE FUNCTION luiza_private.coexy_mark_live();

CREATE OR REPLACE FUNCTION luiza_private.wa_queue_inbound() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.origin='live' AND NEW.direction='inbound' AND NEW.message_id IS NOT NULL AND OLD.message_id IS NULL AND NEW.provider_at>now()-interval '10 minutes'
 AND EXISTS(SELECT 1 FROM public.luiza_threads t JOIN public.luiza_preferences p ON p.tenant_id=t.tenant_id WHERE t.id=NEW.thread_id AND t.channel='whatsapp' AND t.sector='ATENDIMENTO' AND NOT t.ai_paused AND t.assigned_to IS NULL AND t.status NOT IN ('RESOLVED','CLOSED') AND p.ai_enabled AND p.auto_whatsapp_enabled) THEN
  INSERT INTO luiza_private.wa_outbox(thread_id,source_id,kind,available_at) VALUES(NEW.thread_id,NEW.message_id,'ai',now()+interval '2 seconds') ON CONFLICT(source_id) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION luiza_private.wa_prepare(p_id uuid,p_lease uuid,p_body text,p_handoff text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE;a public.luiza_accounts%ROWTYPE; latest uuid; content text; h text; name text; sec text; valid boolean;
BEGIN
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id;
 IF NOT FOUND THEN RETURN NULL;END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id FOR UPDATE;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND state='RUNNING' AND lease=p_lease AND lease_until>now() FOR UPDATE;
 IF NOT FOUND THEN RETURN NULL;END IF;
 valid:=t.channel='whatsapp' AND t.status NOT IN ('RESOLVED','CLOSED') AND luiza_private.wa_window(t.id)
 AND EXISTS(SELECT 1 FROM public.luiza_coexy_channels c WHERE c.tenant_id=t.tenant_id AND c.phone_number_id=t.wa_phone_number_id AND c.enabled);
 IF j.kind='ai' THEN
  SELECT id INTO latest FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal AND author_role='client' AND coalesce(wa_origin,'live')<>'history' ORDER BY created_at DESC,id DESC LIMIT 1;
  valid:=valid AND t.sector='ATENDIMENTO' AND NOT t.ai_paused AND t.assigned_to IS NULL AND latest=j.source_id
   AND EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.tenant_id AND p.ai_enabled AND p.auto_whatsapp_enabled);
  content:=coalesce(j.body,trim(p_body));h:=CASE WHEN j.body IS NOT NULL THEN j.handoff ELSE p_handoff END;name:='Luiza';sec:='ATENDIMENTO';
 ELSE
  SELECT * INTO a FROM public.luiza_accounts WHERE user_id=j.author_id AND tenant_id=t.tenant_id AND active AND role IN ('admin','team');
  valid:=valid AND FOUND AND t.assigned_to=j.author_id AND t.ai_paused AND t.sector=j.author_sector AND (a.role='admin' OR (t.sector<>'ATENDIMENTO' AND a.sector=t.sector));
  content:=j.body;h:=NULL;name:=j.author_name;sec:=j.author_sector;
 END IF;
 IF valid IS DISTINCT FROM true OR content IS NULL OR char_length(content) NOT BETWEEN 1 AND 3500 OR (h IS NOT NULL AND h NOT IN ('FINANCEIRO','TECNICO','SUPORTE')) THEN
  UPDATE luiza_private.wa_outbox SET state='CANCELLED',last_error='stale_or_unauthorized',lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
  IF j.kind='human' THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,coalesce(j.author_name,'Sistema'),'wa_cancelled','Envio cancelado: janela encerrada ou responsabilidade alterada.');END IF;
  RETURN NULL;
 END IF;
 UPDATE luiza_private.wa_outbox SET body=content,handoff=h,author_name=name,author_sector=sec,updated_at=now() WHERE id=j.id;
 RETURN jsonb_build_object('id',j.id,'phone_number_id',t.wa_phone_number_id,'phone',t.phone,'body',content,'kind',j.kind,'author_name',name,'author_sector',sec);
END $$;
CREATE OR REPLACE FUNCTION luiza_private.wa_finish(p_id uuid,p_lease uuid,p_provider_id text,p_error text,p_retry boolean DEFAULT false) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE;m uuid;current_source uuid;
BEGIN
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id;
 IF NOT FOUND THEN RETURN false;END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id FOR UPDATE;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND state='RUNNING' AND lease=p_lease FOR UPDATE;
 IF NOT FOUND THEN RETURN false;END IF;
 IF p_provider_id IS NOT NULL AND char_length(p_provider_id) BETWEEN 1 AND 512 AND j.body IS NOT NULL THEN
  INSERT INTO public.luiza_messages(thread_id,author_id,author_name,author_role,author_sector,body,wa_provider_id,wa_origin,wa_status)
  VALUES(t.id,j.author_id,coalesce(j.author_name,'Luiza'),CASE WHEN j.kind='ai' THEN 'ai' WHEN EXISTS(SELECT 1 FROM public.luiza_accounts WHERE user_id=j.author_id AND role='admin') THEN 'admin' ELSE 'team' END,j.author_sector,j.body,p_provider_id,'api','accepted')
  ON CONFLICT(thread_id,wa_provider_id) WHERE wa_provider_id IS NOT NULL DO UPDATE SET author_id=excluded.author_id,author_name=excluded.author_name,author_role=excluded.author_role,author_sector=excluded.author_sector,body=excluded.body,wa_origin='api'
  RETURNING id INTO m;
  PERFORM luiza_private.wa_apply_status(t.wa_phone_number_id,p_provider_id);
  UPDATE luiza_private.wa_outbox SET state='ACCEPTED',provider_id=p_provider_id,message_id=m,lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
  SELECT id INTO current_source FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal AND author_role='client' AND coalesce(wa_origin,'live')<>'history' ORDER BY created_at DESC,id DESC LIMIT 1;
  IF j.kind='ai' AND t.sector='ATENDIMENTO' AND NOT t.ai_paused AND t.assigned_to IS NULL AND t.status NOT IN ('RESOLVED','CLOSED') AND current_source=j.source_id THEN
   UPDATE public.luiza_threads SET status=CASE WHEN j.handoff IS NULL THEN 'WAITING' ELSE 'TRANSFERRED' END,sector=coalesce(j.handoff,sector),ai_paused=j.handoff IS NOT NULL,updated_at=now() WHERE id=t.id;
   IF j.handoff IS NOT NULL THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Luiza','transfer','ATENDIMENTO para '||j.handoff);END IF;
  ELSIF j.kind='human' AND t.assigned_to=j.author_id AND t.status NOT IN ('RESOLVED','CLOSED') THEN
   UPDATE public.luiza_threads SET updated_at=now(),status='WAITING' WHERE id=t.id;
  ELSE UPDATE public.luiza_threads SET updated_at=now() WHERE id=t.id;END IF;
  INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,coalesce(j.author_name,'Luiza'),'wa_accepted','Mensagem aceita pela API do WhatsApp; entrega ao dispositivo ainda não confirmada.');
 ELSE
  UPDATE luiza_private.wa_outbox SET state=CASE WHEN p_retry AND attempts<3 THEN 'QUEUED' ELSE 'FAILED' END,available_at=now()+interval '1 minute',last_error=left(coalesce(p_error,'unknown'),120),lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
  IF NOT p_retry OR j.attempts>=3 THEN
   INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,coalesce(j.author_name,'Luiza'),'wa_failed','Envio não confirmado ('||left(coalesce(p_error,'unknown'),120)||'). Verifique Integrações e os logs antes de repetir.');
  END IF;
 END IF;
 RETURN true;
END $$;
NOTIFY pgrst,'reload schema';
