-- Waiting for a sector is not a human takeover. Keep the legacy ai_paused flag on TRANSFERRED rows for backwards-compatible claim UI; only an assigned operator or a closed thread stops AI in that queue.
-- Preserve sector routing after follow-up replies. Keep tenant/ownership checks and provider idempotency unchanged.
CREATE OR REPLACE FUNCTION luiza_private.ai_claim(p_thread uuid, p_user uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE t public.luiza_threads%ROWTYPE; src uuid; inserted uuid;
BEGIN
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread FOR UPDATE;
 IF NOT FOUND OR t.customer_id IS DISTINCT FROM p_user OR t.channel<>'web' OR NOT ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED')) OR t.assigned_to IS NOT NULL OR t.status IN ('RESOLVED','CLOSED') THEN RETURN NULL; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.luiza_accounts a WHERE a.user_id=p_user AND a.tenant_id=t.tenant_id AND a.active AND a.role='client') THEN RETURN NULL; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.tenant_id AND p.ai_enabled AND p.auto_web_enabled) THEN RETURN NULL; END IF;
 SELECT id INTO src FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal ORDER BY created_at DESC,id DESC LIMIT 1;
 IF src IS NULL OR NOT EXISTS(SELECT 1 FROM public.luiza_messages WHERE id=src AND author_role='client' AND created_at>now()-interval '15 minutes') THEN RETURN NULL; END IF;
 INSERT INTO luiza_private.ai_requests(source_id,thread_id) VALUES(src,t.id) ON CONFLICT DO NOTHING RETURNING source_id INTO inserted;
 RETURN inserted;
END $function$;

CREATE OR REPLACE FUNCTION luiza_private.ai_finish(p_thread uuid, p_source uuid, p_body text, p_sector text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE t public.luiza_threads%ROWTYPE; latest uuid;
BEGIN
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM luiza_private.ai_requests WHERE source_id=p_source AND thread_id=p_thread AND state='RUNNING') THEN RETURN false; END IF;
 SELECT id INTO latest FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal ORDER BY created_at DESC,id DESC LIMIT 1;
 IF p_body IS NULL OR char_length(trim(p_body)) NOT BETWEEN 1 AND 6000 OR (p_sector IS NOT NULL AND p_sector NOT IN ('FINANCEIRO','TECNICO','SUPORTE')) OR latest IS DISTINCT FROM p_source OR NOT ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED')) OR t.assigned_to IS NOT NULL OR t.channel<>'web' OR t.status IN ('RESOLVED','CLOSED') OR NOT EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.tenant_id AND p.ai_enabled AND p.auto_web_enabled) THEN
  UPDATE luiza_private.ai_requests SET state='FAILED' WHERE source_id=p_source; RETURN false;
 END IF;
 INSERT INTO public.luiza_messages(thread_id,author_name,author_sector,author_role,body) VALUES(t.id,'Luiza','ATENDIMENTO','ai',trim(p_body));
 UPDATE public.luiza_threads SET updated_at=now(),status=CASE WHEN t.sector<>'ATENDIMENTO' OR p_sector IS NOT NULL THEN 'TRANSFERRED' ELSE 'WAITING' END,sector=CASE WHEN t.sector='ATENDIMENTO' THEN coalesce(p_sector,sector) ELSE sector END,ai_paused=(t.sector<>'ATENDIMENTO' OR p_sector IS NOT NULL) WHERE id=t.id;
 IF t.sector='ATENDIMENTO' AND p_sector IS NOT NULL THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Luiza','transfer','ATENDIMENTO → '||p_sector); END IF;
 UPDATE luiza_private.ai_requests SET state='DONE' WHERE source_id=p_source;
 RETURN true;
END $function$;

CREATE OR REPLACE FUNCTION luiza_private.route_thread(p_thread uuid, p_action text, p_sector text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a public.luiza_accounts%ROWTYPE; t public.luiza_threads%ROWTYPE; detail text; owner_now boolean; eligible boolean;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'authentication required' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=auth.uid() AND active AND role IN ('admin','team');
 IF NOT FOUND THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread AND tenant_id=a.tenant_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 eligible:=a.role='admin' OR a.sector=t.sector;
 owner_now:=t.assigned_to IS NOT DISTINCT FROM a.user_id AND eligible;
 IF p_action='admin_takeover' THEN
  IF a.role<>'admin' OR t.sector<>'ATENDIMENTO' OR t.status IN ('RESOLVED','CLOSED') OR (t.assigned_to IS NOT NULL AND t.assigned_to<>a.user_id) THEN
   RAISE EXCEPTION 'administrator takeover not authorized' USING ERRCODE='42501';
  END IF;
  UPDATE public.luiza_threads SET assigned_to=a.user_id,assigned_name=CASE WHEN a.role='admin' AND a.user_id='da2c397f-bc6e-4406-9f00-2e5bdb0189bc'::uuid THEN 'Lucas - CEO' ELSE a.display_name END,status='OPEN',ai_paused=true,updated_at=now() WHERE id=t.id;
  -- Cancel jobs that have not reached the provider. A request already in flight cannot be recalled.
  UPDATE luiza_private.wa_outbox SET state='CANCELLED',last_error='admin_takeover',lease=NULL,lease_until=NULL,updated_at=now()
  WHERE thread_id=t.id AND kind='ai' AND (state='QUEUED' OR (state='RUNNING' AND body IS NULL));
  detail:='Luiza pausada; atendimento assumido por '||(CASE WHEN a.role='admin' AND a.user_id='da2c397f-bc6e-4406-9f00-2e5bdb0189bc'::uuid THEN 'Lucas - CEO' ELSE a.display_name END);
 ELSIF p_action='claim' THEN
  IF NOT eligible OR t.sector='ATENDIMENTO' OR NOT t.ai_paused OR t.status<>'TRANSFERRED' OR t.assigned_to IS NOT NULL THEN
   RAISE EXCEPTION 'conversation unavailable for claim' USING ERRCODE='42501';
  END IF;
  UPDATE public.luiza_threads SET assigned_to=a.user_id,assigned_name=CASE WHEN a.role='admin' AND a.user_id='da2c397f-bc6e-4406-9f00-2e5bdb0189bc'::uuid THEN 'Lucas - CEO' ELSE a.display_name END,status='OPEN',ai_paused=true,updated_at=now() WHERE id=t.id;
  UPDATE luiza_private.wa_outbox SET state='CANCELLED',last_error='human_takeover',lease=NULL,lease_until=NULL,updated_at=now()
  WHERE thread_id=t.id AND kind='ai' AND (state='QUEUED' OR (state='RUNNING' AND body IS NULL));
  detail:='Luiza pausada; atendimento assumido por '||a.display_name;
 ELSIF p_action='transfer' THEN
  IF p_sector IS NULL OR p_sector NOT IN ('FINANCEIRO','TECNICO','SUPORTE') OR p_sector=t.sector OR t.status IN ('RESOLVED','CLOSED') OR NOT(owner_now OR (a.role='admin' AND t.assigned_to IS NULL)) THEN
   RAISE EXCEPTION 'transfer not authorized' USING ERRCODE='42501';
  END IF;
  UPDATE public.luiza_threads SET sector=p_sector,assigned_to=NULL,assigned_name=NULL,status='TRANSFERRED',ai_paused=true,updated_at=now() WHERE id=t.id;
  detail:=t.sector||' para '||p_sector;
 ELSIF p_action='release' THEN
  IF t.assigned_to IS NULL OR t.sector='ATENDIMENTO' OR t.status IN ('RESOLVED','CLOSED') OR NOT(owner_now OR a.role='admin') THEN RAISE EXCEPTION 'release not authorized' USING ERRCODE='42501'; END IF;
  UPDATE public.luiza_threads SET assigned_to=NULL,assigned_name=NULL,status='TRANSFERRED',ai_paused=true,updated_at=now() WHERE id=t.id;
  detail:='Atendimento liberado; responsável anterior: '||coalesce(t.assigned_name,'Não identificado');
 ELSIF p_action='resolve' THEN
  IF NOT owner_now OR t.status IN ('RESOLVED','CLOSED') THEN RAISE EXCEPTION 'resolve not authorized' USING ERRCODE='42501'; END IF;
  UPDATE public.luiza_threads SET status='RESOLVED',ai_paused=true,updated_at=now() WHERE id=t.id;
  detail:='Atendimento resolvido';
 ELSIF p_action='reopen' THEN
  IF t.status NOT IN ('RESOLVED','CLOSED') OR NOT (owner_now OR a.role='admin') THEN RAISE EXCEPTION 'reopen not authorized' USING ERRCODE='42501'; END IF;
  UPDATE public.luiza_threads SET assigned_to=NULL,assigned_name=NULL,status=CASE WHEN sector='ATENDIMENTO' THEN 'NEW' ELSE 'TRANSFERRED' END,ai_paused=(sector<>'ATENDIMENTO'),updated_at=now() WHERE id=t.id;
  detail:='Atendimento reaberto';
 ELSIF p_action IN ('return_ai','resume_ai') THEN
  IF t.status IN ('RESOLVED','CLOSED') OR NOT (owner_now OR (a.role='admin' AND t.assigned_to IS NULL)) THEN RAISE EXCEPTION 'return not authorized' USING ERRCODE='42501'; END IF;
  UPDATE public.luiza_threads SET sector='ATENDIMENTO',assigned_to=NULL,assigned_name=NULL,status='OPEN',ai_paused=false,updated_at=now() WHERE id=t.id;
  detail:='Atendimento devolvido à Luiza';
 ELSE RAISE EXCEPTION 'invalid action';
 END IF;
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,CASE WHEN a.role='admin' AND a.user_id='da2c397f-bc6e-4406-9f00-2e5bdb0189bc'::uuid THEN 'Lucas - CEO' ELSE a.display_name END,p_action,detail);
END $function$;

CREATE OR REPLACE FUNCTION luiza_private.wa_finish(p_id uuid, p_lease uuid, p_provider_id text, p_error text, p_retry boolean DEFAULT false)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  IF j.kind='ai' AND ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED')) AND t.assigned_to IS NULL AND t.status NOT IN ('RESOLVED','CLOSED') AND current_source=j.source_id THEN
   UPDATE public.luiza_threads SET status=CASE WHEN t.sector<>'ATENDIMENTO' OR j.handoff IS NOT NULL THEN 'TRANSFERRED' ELSE 'WAITING' END,sector=CASE WHEN t.sector='ATENDIMENTO' THEN coalesce(j.handoff,sector) ELSE sector END,ai_paused=(t.sector<>'ATENDIMENTO' OR j.handoff IS NOT NULL),updated_at=now() WHERE id=t.id;
   IF t.sector='ATENDIMENTO' AND j.handoff IS NOT NULL THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Luiza','transfer','ATENDIMENTO para '||j.handoff);END IF;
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
END $function$;

CREATE OR REPLACE FUNCTION luiza_private.wa_prepare(p_id uuid, p_lease uuid, p_body text, p_handoff text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  valid:=valid AND ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED')) AND t.assigned_to IS NULL AND latest=j.source_id
   AND EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.tenant_id AND p.ai_enabled AND p.auto_whatsapp_enabled);
  content:=coalesce(j.body,trim(p_body));h:=CASE WHEN j.body IS NOT NULL THEN j.handoff ELSE p_handoff END;name:='Luiza';sec:='ATENDIMENTO';
  IF t.sector<>'ATENDIMENTO' THEN h:=NULL;END IF;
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
END $function$;

CREATE OR REPLACE FUNCTION luiza_private.wa_queue_inbound()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
 IF NEW.origin='live' AND NEW.direction='inbound' AND NEW.message_id IS NOT NULL AND OLD.message_id IS NULL AND NEW.provider_at>now()-interval '10 minutes'
 AND EXISTS(SELECT 1 FROM public.luiza_threads t JOIN public.luiza_preferences p ON p.tenant_id=t.tenant_id WHERE t.id=NEW.thread_id AND t.channel='whatsapp' AND ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED')) AND t.assigned_to IS NULL AND t.status NOT IN ('RESOLVED','CLOSED') AND p.ai_enabled AND p.auto_whatsapp_enabled) THEN
  INSERT INTO luiza_private.wa_outbox(thread_id,source_id,kind,available_at) VALUES(NEW.thread_id,NEW.message_id,'ai',now()+interval '2 seconds') ON CONFLICT(source_id) DO NOTHING;
 END IF;
 RETURN NEW;
END $function$;
NOTIFY pgrst,'reload schema';
