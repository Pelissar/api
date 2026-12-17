-- V5: bounded provider backoff and faster retries for confirmed pre-send OpenAI failures.
CREATE OR REPLACE FUNCTION luiza_private.edge_worker_dispatch(p_force boolean DEFAULT false)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE cfg luiza_private.edge_worker_state%ROWTYPE; ticket text; req_id bigint;
BEGIN
 SELECT * INTO cfg FROM luiza_private.edge_worker_state WHERE singleton FOR UPDATE SKIP LOCKED;
 IF NOT FOUND OR NOT cfg.enabled THEN RETURN NULL;END IF;
 IF NOT p_force THEN
  IF cfg.last_dispatch_at>clock_timestamp()-interval '8 seconds' THEN RETURN NULL;END IF;
  IF cfg.last_state='not_configured' AND cfg.last_run_at>clock_timestamp()-interval '2 minutes' THEN RETURN NULL;END IF;
  IF cfg.last_state='unavailable' AND cfg.last_run_at>clock_timestamp()-(
    CASE WHEN cfg.last_reason IN ('management_http_401','management_http_402','management_http_403') THEN interval '2 minutes'
         WHEN cfg.last_reason='management_http_429' THEN interval '1 minute'
         ELSE interval '30 seconds' END) THEN RETURN NULL;END IF;
  IF NOT EXISTS(SELECT 1 FROM luiza_private.wa_outbox o
    WHERE (o.created_at>now()-interval '24 hours' OR o.kind='proposal') AND (o.kind<>'proposal' OR luiza_private.wa_window(o.thread_id) OR EXISTS(SELECT 1 FROM public.luiza_threads t WHERE t.id=o.thread_id AND (t.assigned_to IS NOT NULL OR t.status IN ('RESOLVED','CLOSED')))) AND ((o.state='QUEUED' AND o.attempts<3 AND o.available_at<=clock_timestamp()+interval '4 seconds') OR (o.state='RUNNING' AND o.lease_until<now()))) THEN RETURN NULL;END IF;
 END IF;
 DELETE FROM luiza_private.edge_worker_tickets WHERE expires_at<clock_timestamp()-interval '10 minutes';
 ticket:=encode(extensions.gen_random_bytes(32),'hex');
 INSERT INTO luiza_private.edge_worker_tickets(ticket_hash,expires_at) VALUES(extensions.digest(convert_to(ticket,'UTF8'),'sha256'),clock_timestamp()+interval '60 seconds');
 req_id:=net.http_post(url:='https://zbqyqdabnsgptgnffoum.supabase.co/functions/v1/luiza-worker',
 headers:=jsonb_build_object('Content-Type','application/json','x-luiza-dispatch',ticket),body:='{}'::jsonb,timeout_milliseconds:=8000);
 UPDATE luiza_private.edge_worker_state SET last_dispatch_at=clock_timestamp(),last_request_id=req_id WHERE singleton;
 RETURN req_id;
END;
$function$;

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
  VALUES(t.id,j.author_id,coalesce(j.author_name,'Luiza'),CASE WHEN j.kind IN ('ai','proposal') THEN 'ai' WHEN EXISTS(SELECT 1 FROM public.luiza_accounts WHERE user_id=j.author_id AND role='admin') THEN 'admin' ELSE 'team' END,j.author_sector,j.body,p_provider_id,'api','accepted')
  ON CONFLICT(thread_id,wa_provider_id) WHERE wa_provider_id IS NOT NULL DO UPDATE SET author_id=excluded.author_id,author_name=excluded.author_name,author_role=excluded.author_role,author_sector=excluded.author_sector,body=excluded.body,wa_origin='api'
  RETURNING id INTO m;
  PERFORM luiza_private.wa_apply_status(t.wa_phone_number_id,p_provider_id);
  UPDATE luiza_private.wa_outbox SET state='ACCEPTED',provider_id=p_provider_id,message_id=m,lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
  SELECT id INTO current_source FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal AND author_role='client' AND coalesce(wa_origin,'live')<>'history' ORDER BY created_at DESC,id DESC LIMIT 1;
  IF j.kind='ai' AND ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED')) AND t.assigned_to IS NULL AND t.status NOT IN ('RESOLVED','CLOSED') AND current_source=j.source_id THEN
   UPDATE public.luiza_threads SET status=CASE WHEN t.sector<>'ATENDIMENTO' OR j.handoff IS NOT NULL THEN 'TRANSFERRED' ELSE 'WAITING' END,sector=CASE WHEN t.sector='ATENDIMENTO' THEN coalesce(j.handoff,sector) WHEN t.sector<>'FINANCEIRO' AND j.handoff='FINANCEIRO' AND luiza_private.exe_proposal_can_handoff(t.id,j.source_id) THEN 'FINANCEIRO' ELSE sector END,ai_paused=(t.sector<>'ATENDIMENTO' OR j.handoff IS NOT NULL),updated_at=now() WHERE id=t.id;
   IF t.sector='ATENDIMENTO' AND j.handoff IS NOT NULL THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,luiza_private.assistant_signature(t.tenant_id),'transfer','ATENDIMENTO para '||j.handoff);ELSIF t.sector<>'FINANCEIRO' AND j.handoff='FINANCEIRO' AND luiza_private.exe_proposal_can_handoff(t.id,j.source_id) THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,luiza_private.assistant_signature(t.tenant_id),'transfer',t.sector||' para FINANCEIRO · negociação da proposta');END IF;
  ELSIF j.kind='human' AND t.assigned_to=j.author_id AND t.status NOT IN ('RESOLVED','CLOSED') THEN
   UPDATE public.luiza_threads SET updated_at=now(),status='WAITING' WHERE id=t.id;
  ELSE UPDATE public.luiza_threads SET updated_at=now() WHERE id=t.id;END IF;
  IF j.kind='proposal' THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,coalesce(j.author_name,'Sistema'),'proposal_sent','Proposta aceita pela API do WhatsApp; aguardando conferência dos dados e interesse na negociação.');END IF;
  INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,coalesce(j.author_name,'Luiza'),'wa_accepted','Mensagem aceita pela API do WhatsApp; entrega ao dispositivo ainda não confirmada.');
 ELSE
  UPDATE luiza_private.wa_outbox SET state=CASE WHEN p_retry AND attempts<3 THEN 'QUEUED' ELSE 'FAILED' END,available_at=now()+CASE WHEN p_retry AND p_error ~ '^openai_http_5[0-9][0-9]$' AND j.body IS NULL THEN CASE WHEN j.attempts=1 THEN interval '20 seconds' ELSE interval '45 seconds' END WHEN p_retry AND p_error='openai_http_429' THEN CASE WHEN j.attempts=1 THEN interval '1 minute' ELSE interval '2 minutes' END ELSE interval '1 minute' END,last_error=left(coalesce(p_error,'unknown'),120),lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
  IF NOT p_retry OR j.attempts>=3 THEN
   INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,coalesce(j.author_name,'Luiza'),'wa_failed','Envio não confirmado ('||left(coalesce(p_error,'unknown'),120)||'). Verifique Integrações e os logs antes de repetir.');
  END IF;
 END IF;
 RETURN true;
END;
$function$;
