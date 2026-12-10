CREATE OR REPLACE FUNCTION luiza_private.route_thread(p_thread uuid,p_action text,p_sector text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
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
  detail:='Atendimento assumido por '||a.display_name;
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
END $$;

CREATE OR REPLACE FUNCTION luiza_private.send_message(p_thread uuid,p_body text,p_internal boolean DEFAULT false) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.luiza_accounts%ROWTYPE; t public.luiza_threads%ROWTYPE; msg uuid;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'authentication required' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=auth.uid() AND active;
 IF NOT FOUND THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread AND tenant_id=a.tenant_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 IF a.role='client' THEN
  IF t.customer_id IS DISTINCT FROM a.user_id OR t.channel<>'web' OR p_internal THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 ELSE
  IF (t.sector='ATENDIMENTO' AND a.role<>'admin') OR NOT t.ai_paused OR t.assigned_to IS DISTINCT FROM a.user_id OR (a.role='team' AND a.sector IS DISTINCT FROM t.sector) THEN
   RAISE EXCEPTION 'claim the transferred conversation first' USING ERRCODE='42501';
  END IF;
 END IF;
 IF t.status IN ('CLOSED','RESOLVED') THEN RAISE EXCEPTION 'atendimento encerrado'; END IF;
 IF p_body IS NULL OR char_length(trim(p_body)) NOT BETWEEN 1 AND 6000 OR p_internal IS NULL THEN RAISE EXCEPTION 'invalid message' USING ERRCODE='42501'; END IF;
 -- WhatsApp outbound transport has not been verified. Never persist a local note as a delivered external reply.
 IF t.channel<>'web' AND NOT p_internal THEN RAISE EXCEPTION 'WhatsApp outbound provider not connected' USING ERRCODE='55000'; END IF;
 IF a.role='client' AND (SELECT count(*) FROM public.luiza_messages WHERE author_id=a.user_id AND created_at>now()-interval '1 hour')>=60 THEN RAISE EXCEPTION 'limite de mensagens'; END IF;
 INSERT INTO public.luiza_messages(thread_id,author_id,author_name,author_sector,author_role,body,internal)
 VALUES(t.id,a.user_id,CASE WHEN a.role='admin' AND a.user_id='da2c397f-bc6e-4406-9f00-2e5bdb0189bc'::uuid THEN 'Lucas - CEO' ELSE a.display_name END,CASE WHEN a.role='client' THEN NULL ELSE t.sector END,a.role,trim(p_body),p_internal) RETURNING id INTO msg;
 UPDATE public.luiza_threads SET updated_at=now(),status=CASE WHEN p_internal THEN status WHEN a.role='client' AND t.sector<>'ATENDIMENTO' AND t.assigned_to IS NULL THEN 'TRANSFERRED' WHEN a.role='client' THEN 'OPEN' ELSE 'WAITING' END WHERE id=t.id;
 RETURN msg;
END $$;

CREATE OR REPLACE FUNCTION luiza_private.wa_enqueue(p_thread uuid,p_body text,p_request uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.luiza_accounts%ROWTYPE;t public.luiza_threads%ROWTYPE;j luiza_private.wa_outbox%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR p_request IS NULL THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=auth.uid() AND active AND role IN ('admin','team');
 IF NOT FOUND THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread AND tenant_id=a.tenant_id FOR UPDATE;
 IF NOT FOUND OR t.channel<>'whatsapp' OR (t.sector='ATENDIMENTO' AND a.role<>'admin') OR NOT t.ai_paused OR t.assigned_to IS DISTINCT FROM a.user_id OR (a.role='team' AND a.sector IS DISTINCT FROM t.sector) OR t.status IN ('RESOLVED','CLOSED') THEN RAISE EXCEPTION 'exclusive conversation owner required' USING ERRCODE='42501';END IF;
 IF p_body IS NULL OR char_length(trim(p_body)) NOT BETWEEN 1 AND 3500 THEN RAISE EXCEPTION 'invalid text length'; END IF;
 IF NOT luiza_private.wa_window(t.id) THEN RAISE EXCEPTION 'whatsapp_24h_window_closed' USING ERRCODE='P0001';END IF;
 IF NOT EXISTS(SELECT 1 FROM public.luiza_coexy_channels c WHERE c.tenant_id=t.tenant_id AND c.phone_number_id=t.wa_phone_number_id AND c.enabled) THEN RAISE EXCEPTION 'channel not enabled';END IF;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_request;
 IF FOUND THEN
  IF j.thread_id IS DISTINCT FROM t.id OR j.author_id IS DISTINCT FROM a.user_id OR j.body IS DISTINCT FROM trim(p_body) THEN RAISE EXCEPTION 'idempotency conflict' USING ERRCODE='42501';END IF;
  RETURN j.id;
 END IF;
 INSERT INTO luiza_private.wa_outbox(id,thread_id,author_id,kind,body,author_name,author_sector) VALUES(p_request,t.id,a.user_id,'human',trim(p_body),CASE WHEN a.role='admin' AND a.user_id='da2c397f-bc6e-4406-9f00-2e5bdb0189bc'::uuid THEN 'Lucas - CEO' ELSE a.display_name END,t.sector);
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,CASE WHEN a.role='admin' AND a.user_id='da2c397f-bc6e-4406-9f00-2e5bdb0189bc'::uuid THEN 'Lucas - CEO' ELSE a.display_name END,'wa_queued','Mensagem aguardando confirmação de envio pelo WhatsApp.');
 RETURN p_request;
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
  SELECT id INTO latest FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal AND author_role='client' ORDER BY created_at DESC,id DESC LIMIT 1;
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
NOTIFY pgrst,'reload schema';
