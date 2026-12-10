-- Hotfix applied to Pelissar IA. Preserve function ACL and all authorization guards.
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
 UPDATE luiza_private.wa_outbox SET body=content,handoff=h,author_name=name,author_sector=sec,updated_at=now() WHERE id=j.id;
 RETURN jsonb_build_object('id',j.id,'phone_number_id',t.wa_phone_number_id,'phone',t.phone,'body',content,'kind',j.kind,'author_name',name,'author_sector',sec);
END $function$;
