-- Coexy outbound text: durable queue, exclusive ownership, opt-in AI.
ALTER TABLE public.luiza_preferences ADD COLUMN IF NOT EXISTS auto_whatsapp_enabled boolean NOT NULL DEFAULT false;
GRANT UPDATE(auto_whatsapp_enabled) ON public.luiza_preferences TO authenticated;
CREATE TABLE luiza_private.wa_outbox(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 thread_id uuid NOT NULL REFERENCES public.luiza_threads(id) ON DELETE CASCADE,
 source_id uuid UNIQUE REFERENCES public.luiza_messages(id) ON DELETE CASCADE,
 author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 kind text NOT NULL CHECK(kind IN ('human','ai')),
 body text CHECK(body IS NULL OR char_length(trim(body)) BETWEEN 1 AND 3500),
 handoff text CHECK(handoff IN ('FINANCEIRO','TECNICO','SUPORTE')),
 state text NOT NULL DEFAULT 'QUEUED' CHECK(state IN ('QUEUED','RUNNING','ACCEPTED','FAILED','CANCELLED')),
 lease uuid, lease_until timestamptz,
 attempts int NOT NULL DEFAULT 0,
 available_at timestamptz NOT NULL DEFAULT now(),
 author_name text, author_sector text,
 provider_id text UNIQUE,
 message_id uuid REFERENCES public.luiza_messages(id) ON DELETE SET NULL,
 last_error text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK((kind='ai' AND source_id IS NOT NULL) OR (kind='human' AND body IS NOT NULL))
);
CREATE INDEX wa_outbox_pending_idx ON luiza_private.wa_outbox(state,available_at,created_at);
CREATE INDEX wa_outbox_thread_idx ON luiza_private.wa_outbox(thread_id,state);
ALTER TABLE luiza_private.wa_outbox ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON luiza_private.wa_outbox FROM PUBLIC,anon,authenticated,service_role;
-- The inbound RPC already deduplicates by (phone_number_id, wamid).
-- Retain the provider's original timestamp for the 24-hour service window.
CREATE FUNCTION luiza_private.wa_window(p_thread uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM luiza_private.coexy_receipts r WHERE r.thread_id=p_thread AND r.message_id IS NOT NULL AND r.provider_at>now()-interval '24 hours' AND r.provider_at<=now()+interval '2 minutes')
$$;
REVOKE ALL ON FUNCTION luiza_private.wa_window(uuid) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION luiza_private.wa_queue_inbound() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.message_id IS NOT NULL AND OLD.message_id IS NULL AND NEW.provider_at>now()-interval '10 minutes'
 AND EXISTS(SELECT 1 FROM public.luiza_threads t JOIN public.luiza_preferences p ON p.tenant_id=t.tenant_id WHERE t.id=NEW.thread_id AND t.channel='whatsapp' AND t.sector='ATENDIMENTO' AND NOT t.ai_paused AND t.assigned_to IS NULL AND t.status NOT IN ('RESOLVED','CLOSED') AND p.ai_enabled AND p.auto_whatsapp_enabled) THEN
  INSERT INTO luiza_private.wa_outbox(thread_id,source_id,kind,available_at) VALUES(NEW.thread_id,NEW.message_id,'ai',now()+interval '2 seconds') ON CONFLICT(source_id) DO NOTHING;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION luiza_private.wa_queue_inbound() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER wa_queue_inbound AFTER UPDATE OF message_id ON luiza_private.coexy_receipts FOR EACH ROW EXECUTE FUNCTION luiza_private.wa_queue_inbound();
CREATE FUNCTION luiza_private.wa_enqueue(p_thread uuid,p_body text,p_request uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.luiza_accounts%ROWTYPE;t public.luiza_threads%ROWTYPE;j luiza_private.wa_outbox%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR p_request IS NULL THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=auth.uid() AND active AND role IN ('admin','team');
 IF NOT FOUND THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread AND tenant_id=a.tenant_id FOR UPDATE;
 IF NOT FOUND OR t.channel<>'whatsapp' OR t.sector='ATENDIMENTO' OR NOT t.ai_paused OR t.assigned_to IS DISTINCT FROM a.user_id OR (a.role='team' AND a.sector IS DISTINCT FROM t.sector) OR t.status IN ('RESOLVED','CLOSED') THEN RAISE EXCEPTION 'exclusive conversation owner required' USING ERRCODE='42501';END IF;
 IF p_body IS NULL OR char_length(trim(p_body)) NOT BETWEEN 1 AND 3500 THEN RAISE EXCEPTION 'invalid text length'; END IF;
 IF NOT luiza_private.wa_window(t.id) THEN RAISE EXCEPTION 'whatsapp_24h_window_closed' USING ERRCODE='P0001';END IF;
 IF NOT EXISTS(SELECT 1 FROM public.luiza_coexy_channels c WHERE c.tenant_id=t.tenant_id AND c.phone_number_id=t.wa_phone_number_id AND c.enabled) THEN RAISE EXCEPTION 'channel not enabled';END IF;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_request;
 IF FOUND THEN
  IF j.thread_id IS DISTINCT FROM t.id OR j.author_id IS DISTINCT FROM a.user_id OR j.body IS DISTINCT FROM trim(p_body) THEN RAISE EXCEPTION 'idempotency conflict' USING ERRCODE='42501';END IF;
  RETURN j.id;
 END IF;
 INSERT INTO luiza_private.wa_outbox(id,thread_id,author_id,kind,body,author_name,author_sector) VALUES(p_request,t.id,a.user_id,'human',trim(p_body),a.display_name,t.sector);
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,a.display_name,'wa_queued','Mensagem aguardando confirmação de envio pelo WhatsApp.');
 RETURN p_request;
END $$;
CREATE FUNCTION public.luiza_wa_enqueue(p_thread uuid,p_body text,p_request uuid) RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.wa_enqueue(p_thread,p_body,p_request) $$;
REVOKE ALL ON FUNCTION luiza_private.wa_enqueue(uuid,text,uuid),public.luiza_wa_enqueue(uuid,text,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.wa_enqueue(uuid,text,uuid),public.luiza_wa_enqueue(uuid,text,uuid) TO authenticated;
-- A short thread lock and expiring lease ensure at most one worker per conversation.
CREATE FUNCTION luiza_private.wa_claim() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE; l uuid:=gen_random_uuid();
BEGIN
 SELECT o.* INTO j FROM luiza_private.wa_outbox o JOIN public.luiza_threads th ON th.id=o.thread_id
 WHERE ((o.state='QUEUED' AND o.available_at<=now()) OR (o.state='RUNNING' AND o.lease_until<now()))
 AND o.attempts<3 AND NOT EXISTS(SELECT 1 FROM luiza_private.wa_outbox r WHERE r.thread_id=o.thread_id AND r.id<>o.id AND r.state='RUNNING' AND r.lease_until>now())
 ORDER BY o.available_at,o.created_at,o.id LIMIT 1 FOR UPDATE OF th,o SKIP LOCKED;
 IF NOT FOUND THEN RETURN NULL;END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id;
 UPDATE luiza_private.wa_outbox SET state='RUNNING',lease=l,lease_until=now()+interval '3 minutes',attempts=attempts+1,updated_at=now() WHERE id=j.id;
 RETURN jsonb_build_object('id',j.id,'lease',l,'kind',j.kind,'thread_id',j.thread_id,'source_id',j.source_id,'tenant_id',t.tenant_id,'body',j.body,'handoff',j.handoff);
END $$;
CREATE FUNCTION luiza_private.wa_prepare(p_id uuid,p_lease uuid,p_body text,p_handoff text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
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
  SELECT id INTO latest FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal ORDER BY created_at DESC,id DESC LIMIT 1;
  valid:=valid AND t.sector='ATENDIMENTO' AND NOT t.ai_paused AND t.assigned_to IS NULL AND latest=j.source_id
   AND EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.tenant_id AND p.ai_enabled AND p.auto_whatsapp_enabled);
  content:=coalesce(j.body,trim(p_body));h:=CASE WHEN j.body IS NOT NULL THEN j.handoff ELSE p_handoff END;name:='Luiza';sec:='ATENDIMENTO';
 ELSE
  SELECT * INTO a FROM public.luiza_accounts WHERE user_id=j.author_id AND tenant_id=t.tenant_id AND active AND role IN ('admin','team');
  valid:=valid AND FOUND AND t.assigned_to=j.author_id AND t.ai_paused AND t.sector=j.author_sector AND t.sector<>'ATENDIMENTO' AND (a.role='admin' OR a.sector=t.sector);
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
CREATE FUNCTION luiza_private.wa_finish(p_id uuid,p_lease uuid,p_provider_id text,p_error text,p_retry boolean DEFAULT false) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE;m uuid;current_source uuid;
BEGIN
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id;
 IF NOT FOUND THEN RETURN false;END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id FOR UPDATE;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND state='RUNNING' AND lease=p_lease FOR UPDATE;
 IF NOT FOUND THEN RETURN false;END IF;
 IF p_provider_id IS NOT NULL AND char_length(p_provider_id) BETWEEN 1 AND 512 AND j.body IS NOT NULL THEN
  INSERT INTO public.luiza_messages(thread_id,author_id,author_name,author_role,author_sector,body) VALUES(t.id,j.author_id,coalesce(j.author_name,'Luiza'),CASE WHEN j.kind='ai' THEN 'ai' ELSE 'team' END,j.author_sector,j.body) RETURNING id INTO m;
  UPDATE luiza_private.wa_outbox SET state='ACCEPTED',provider_id=p_provider_id,message_id=m,lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
  SELECT id INTO current_source FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal AND id<>m ORDER BY created_at DESC,id DESC LIMIT 1;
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
CREATE FUNCTION public.luiza_wa_claim() RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$SELECT luiza_private.wa_claim()$$;
CREATE FUNCTION public.luiza_wa_prepare(p_id uuid,p_lease uuid,p_body text,p_handoff text) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$SELECT luiza_private.wa_prepare(p_id,p_lease,p_body,p_handoff)$$;
CREATE FUNCTION public.luiza_wa_finish(p_id uuid,p_lease uuid,p_provider_id text,p_error text,p_retry boolean DEFAULT false) RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$SELECT luiza_private.wa_finish(p_id,p_lease,p_provider_id,p_error,p_retry)$$;
REVOKE ALL ON FUNCTION luiza_private.wa_claim(),luiza_private.wa_prepare(uuid,uuid,text,text),luiza_private.wa_finish(uuid,uuid,text,text,boolean),public.luiza_wa_claim(),public.luiza_wa_prepare(uuid,uuid,text,text),public.luiza_wa_finish(uuid,uuid,text,text,boolean) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.wa_claim(),luiza_private.wa_prepare(uuid,uuid,text,text),luiza_private.wa_finish(uuid,uuid,text,text,boolean),public.luiza_wa_claim(),public.luiza_wa_prepare(uuid,uuid,text,text),public.luiza_wa_finish(uuid,uuid,text,text,boolean) TO service_role;
NOTIFY pgrst,'reload schema';
