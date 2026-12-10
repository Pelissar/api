-- Queue a reviewed commercial price directly into the existing leased WhatsApp outbox.
ALTER TABLE luiza_private.wa_outbox ADD COLUMN proposal_id uuid REFERENCES public.exe_proposals(id) ON DELETE CASCADE, ADD COLUMN proposal_snapshot jsonb;
ALTER TABLE luiza_private.wa_outbox DROP CONSTRAINT wa_outbox_kind_check, DROP CONSTRAINT wa_outbox_check;
ALTER TABLE luiza_private.wa_outbox ADD CONSTRAINT wa_outbox_kind_check CHECK(kind IN ('human','ai','proposal')),
 ADD CONSTRAINT wa_outbox_check CHECK((kind='ai' AND source_id IS NOT NULL AND proposal_id IS NULL) OR (kind='human' AND body IS NOT NULL AND proposal_id IS NULL) OR (kind='proposal' AND proposal_id IS NOT NULL AND proposal_snapshot IS NOT NULL AND source_id IS NULL));
CREATE INDEX wa_outbox_proposal_idx ON luiza_private.wa_outbox(proposal_id,created_at DESC) WHERE proposal_id IS NOT NULL;
CREATE FUNCTION luiza_private.exe_proposal_snapshot(p public.exe_proposals) RETURNS jsonb LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT jsonb_build_object('title',p.title,'scope',p.scope,'price',p.price,'recurring_price',p.recurring_price,'payment_terms',p.payment_terms,'delivery_terms',p.delivery_terms,'customer_profile_id',p.customer_profile_id,'thread_id',p.thread_id)
$$;
CREATE FUNCTION luiza_private.exe_brl(p numeric) RETURNS text LANGUAGE sql IMMUTABLE SET search_path='' AS $$
 SELECT 'R$ '||replace(replace(replace(to_char(p,'FM999,999,999,990.00'),',','~'),'.',','),'~','.')
$$;
CREATE FUNCTION luiza_private.exe_proposal_text(p public.exe_proposals,c public.exe_customers) RETURNS text LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT concat_ws(E'\n','*PROPOSTA COMERCIAL*',p.title,'',
 'Confira os dados do seu cadastro:',
 'Nome: '||coalesce(nullif(c.full_name,''),nullif(c.display_name,''),'A confirmar'),
 CASE WHEN c.company_name<>'' THEN 'Razão social: '||c.company_name END,
 CASE WHEN c.trade_name<>'' THEN 'Nome fantasia: '||c.trade_name END,
 CASE WHEN c.document<>'' THEN 'CPF/CNPJ (final): ***'||right(c.document,4) END,
 'WhatsApp: +'||c.phone,
 CASE WHEN c.email<>'' THEN 'E-mail: '||c.email ELSE 'E-mail: a confirmar' END,
 CASE WHEN c.city<>'' OR c.state<>'' THEN 'Cidade/UF: '||concat_ws('/',nullif(c.city,''),nullif(c.state,'')) ELSE 'Cidade/UF: a confirmar' END,
 CASE WHEN c.address<>'' THEN 'Endereço: '||left(c.address,180)||CASE WHEN length(c.address)>180 THEN '…' ELSE '' END END,
 CASE WHEN c.postal_code<>'' THEN 'CEP: '||c.postal_code END,
 '', '*Escopo:*',left(p.scope,950)||CASE WHEN length(p.scope)>950 THEN '… (escopo completo disponível com a equipe)' ELSE '' END,
 '', '*Investimento:* '||luiza_private.exe_brl(p.price),
 CASE WHEN p.recurring_price IS NOT NULL THEN '*Mensalidade:* '||luiza_private.exe_brl(p.recurring_price) END,
 CASE WHEN p.payment_terms<>'' THEN 'Pagamento: '||left(p.payment_terms,200)||CASE WHEN length(p.payment_terms)>200 THEN '… (confirme com o financeiro)' ELSE '' END END,
 CASE WHEN p.delivery_terms<>'' THEN 'Entrega: '||left(p.delivery_terms,200)||CASE WHEN length(p.delivery_terms)>200 THEN '… (confirme com a equipe)' ELSE '' END END,
 '', 'Os seus dados estão corretos? Se quiser corrigir alguma informação, me avise. Para negociar valores, formas de pagamento ou fechar a contratação, encaminharei você ao Financeiro. Nenhuma contratação ou cobrança é confirmada automaticamente.')
$$;
CREATE FUNCTION luiza_private.exe_proposal_can_handoff(p_thread uuid,p_source uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT EXISTS(
  SELECT 1 FROM luiza_private.wa_outbox o JOIN public.exe_proposals p ON p.id=o.proposal_id
  JOIN public.luiza_messages sent ON sent.id=o.message_id AND sent.thread_id=o.thread_id
  JOIN public.luiza_messages src ON src.id=p_source AND src.thread_id=o.thread_id AND src.author_role='client' AND NOT src.internal AND src.wa_origin IS DISTINCT FROM 'history'
  WHERE o.thread_id=p_thread AND o.kind='proposal' AND o.state='ACCEPTED' AND p.status IN ('PRICED','APPROVED') AND o.proposal_snapshot=luiza_private.exe_proposal_snapshot(p) AND src.created_at>=sent.created_at
 )
$$;
CREATE FUNCTION luiza_private.exe_queue_priced_proposal() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE t public.luiza_threads%ROWTYPE;c public.exe_customers%ROWTYPE;changed boolean;pending boolean;v_snapshot jsonb;
BEGIN
 v_snapshot:=luiza_private.exe_proposal_snapshot(NEW);
 changed:=OLD.status IS DISTINCT FROM NEW.status OR luiza_private.exe_proposal_snapshot(OLD) IS DISTINCT FROM v_snapshot;
 IF NOT changed THEN RETURN NEW;END IF;
 SELECT EXISTS(SELECT 1 FROM luiza_private.wa_outbox WHERE proposal_id=NEW.id AND state='QUEUED' AND attempts=0) INTO pending;
 UPDATE luiza_private.wa_outbox SET state='CANCELLED',last_error='proposal_changed',lease=NULL,lease_until=NULL,updated_at=now()
 WHERE proposal_id=NEW.id AND (state='QUEUED' OR (state='RUNNING' AND body IS NULL)) AND (NEW.status<>'PRICED' OR proposal_snapshot IS DISTINCT FROM v_snapshot);
 -- Only a transition to PRICED, or an edit to a not-yet-attempted pending proposal, requests delivery.
 IF NEW.status<>'PRICED' OR NEW.price IS NULL OR (OLD.status='PRICED' AND NOT pending) OR NEW.thread_id IS NULL THEN RETURN NEW;END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=NEW.thread_id AND tenant_id=NEW.tenant_id;
 IF NOT FOUND OR t.channel<>'whatsapp' THEN RETURN NEW;END IF;
 SELECT * INTO c FROM public.exe_customers WHERE id=NEW.customer_profile_id AND tenant_id=NEW.tenant_id AND phone=t.phone;
 IF t.assigned_to IS NOT NULL OR t.status IN ('RESOLVED','CLOSED') OR c.id IS NULL OR NOT ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.sector IN ('FINANCEIRO','TECNICO','SUPORTE') AND t.status='TRANSFERRED')) OR NOT EXISTS(SELECT 1 FROM public.luiza_preferences WHERE tenant_id=t.tenant_id AND ai_enabled AND auto_whatsapp_enabled) THEN
  INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Sistema','proposal_manual','Valores definidos. Envio manual necessário: atendimento assumido/inativo, automação desativada ou cadastro não vinculado ao número.');RETURN NEW;
 END IF;
 IF EXISTS(SELECT 1 FROM luiza_private.wa_outbox WHERE proposal_id=NEW.id AND state='RUNNING' AND body IS NOT NULL) THEN
  INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Sistema','proposal_manual','Há um envio de proposta em andamento. Confirme o resultado antes de solicitar outro.');RETURN NEW;
 END IF;
 INSERT INTO luiza_private.wa_outbox(thread_id,kind,proposal_id,proposal_snapshot,available_at) VALUES(t.id,'proposal',NEW.id,v_snapshot,now());
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Sistema','proposal_queued',CASE WHEN luiza_private.wa_window(t.id) THEN 'Proposta com valores definidos enfileirada para envio automático.' ELSE 'Proposta com valores definidos aguardando nova mensagem para reabrir a janela de 24 horas.' END);
 RETURN NEW;
END $$;
CREATE TRIGGER exe_queue_priced_proposal AFTER UPDATE OF status,price,recurring_price,title,scope,payment_terms,delivery_terms,customer_profile_id ON public.exe_proposals FOR EACH ROW EXECUTE FUNCTION luiza_private.exe_queue_priced_proposal();
CREATE FUNCTION luiza_private.exe_cancel_proposal_on_takeover() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.assigned_to IS NOT NULL OR NEW.status IN ('RESOLVED','CLOSED') THEN
  UPDATE luiza_private.wa_outbox SET state='CANCELLED',last_error='human_takeover_or_closed',lease=NULL,lease_until=NULL,updated_at=now() WHERE thread_id=NEW.id AND kind='proposal' AND (state='QUEUED' OR (state='RUNNING' AND body IS NULL));
 END IF; RETURN NEW;
END $$;
CREATE TRIGGER exe_cancel_proposal_on_takeover AFTER UPDATE OF assigned_to,status ON public.luiza_threads FOR EACH ROW EXECUTE FUNCTION luiza_private.exe_cancel_proposal_on_takeover();
CREATE FUNCTION luiza_private.exe_proposal_delivery_states() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.id,'state',CASE
 WHEN o.id IS NULL THEN CASE WHEN p.status='PRICED' THEN 'MANUAL' ELSE 'NOT_REQUESTED' END
 WHEN o.proposal_snapshot IS DISTINCT FROM luiza_private.exe_proposal_snapshot(p) THEN 'OUTDATED'
 WHEN o.state='ACCEPTED' AND m.wa_status IN ('delivered','read','failed') THEN upper(m.wa_status)
 WHEN o.state='QUEUED' AND NOT luiza_private.wa_window(p.thread_id) THEN 'WINDOW'
 ELSE o.state END,'updated_at',o.updated_at)), '[]'::jsonb)
 FROM public.exe_proposals p
 LEFT JOIN LATERAL(SELECT * FROM luiza_private.wa_outbox w WHERE w.proposal_id=p.id ORDER BY w.created_at DESC,w.id DESC LIMIT 1)o ON true
 LEFT JOIN public.luiza_messages m ON m.id=o.message_id
 WHERE luiza_private.role_for(p.tenant_id)='admin' OR (luiza_private.role_for(p.tenant_id)='team' AND luiza_private.sector_for(p.tenant_id) IN ('SUPORTE','FINANCEIRO'))
$$;
CREATE FUNCTION public.exe_proposal_delivery_states() RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.exe_proposal_delivery_states() $$;
REVOKE ALL ON FUNCTION luiza_private.exe_proposal_snapshot(public.exe_proposals),luiza_private.exe_brl(numeric),luiza_private.exe_proposal_text(public.exe_proposals,public.exe_customers),luiza_private.exe_proposal_can_handoff(uuid,uuid),luiza_private.exe_queue_priced_proposal(),luiza_private.exe_cancel_proposal_on_takeover(),luiza_private.exe_proposal_delivery_states(),public.exe_proposal_delivery_states() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.exe_proposal_delivery_states(),public.exe_proposal_delivery_states() TO authenticated;
CREATE OR REPLACE FUNCTION luiza_private.wa_claim()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE; l uuid:=gen_random_uuid();
BEGIN
 WITH expired AS (
  UPDATE luiza_private.wa_outbox SET state='FAILED',last_error='lease_expired_after_retries',lease=NULL,lease_until=NULL,updated_at=now()
  WHERE state='RUNNING' AND lease_until<now() AND attempts>=3 RETURNING thread_id,author_name
 )
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail)
 SELECT thread_id,coalesce(author_name,'Sistema'),'wa_failed','Envio sem confirmação após expiração das tentativas. Verifique os logs antes de repetir.' FROM expired;
 SELECT o.* INTO j FROM luiza_private.wa_outbox o JOIN public.luiza_threads th ON th.id=o.thread_id
 WHERE ((o.state='QUEUED' AND o.available_at<=now()) OR (o.state='RUNNING' AND o.lease_until<now()))
 AND (o.kind<>'proposal' OR luiza_private.wa_window(o.thread_id) OR th.assigned_to IS NOT NULL OR th.status IN ('RESOLVED','CLOSED'))
 AND o.attempts<3 AND NOT EXISTS(SELECT 1 FROM luiza_private.wa_outbox r WHERE r.thread_id=o.thread_id AND r.id<>o.id AND r.state='RUNNING' AND r.lease_until>now())
 ORDER BY CASE WHEN o.kind='proposal' THEN 0 ELSE 1 END,o.available_at,o.created_at,o.id LIMIT 1 FOR UPDATE OF th,o SKIP LOCKED;
 IF NOT FOUND THEN RETURN NULL;END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id;
 UPDATE luiza_private.wa_outbox SET state='RUNNING',lease=l,lease_until=now()+interval '3 minutes',attempts=attempts+1,updated_at=now() WHERE id=j.id;
 RETURN jsonb_build_object('id',j.id,'lease',l,'kind',j.kind,'thread_id',j.thread_id,'source_id',j.source_id,'tenant_id',t.tenant_id,'body',j.body,'handoff',j.handoff,'proposal_sent',CASE WHEN j.kind='ai' THEN luiza_private.exe_proposal_can_handoff(j.thread_id,j.source_id) ELSE false END);
END $function$;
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
  UPDATE luiza_private.wa_outbox SET state=CASE WHEN p_retry AND attempts<3 THEN 'QUEUED' ELSE 'FAILED' END,available_at=now()+interval '1 minute',last_error=left(coalesce(p_error,'unknown'),120),lease=NULL,lease_until=NULL,updated_at=now() WHERE id=j.id;
  IF NOT p_retry OR j.attempts>=3 THEN
   INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,coalesce(j.author_name,'Luiza'),'wa_failed','Envio não confirmado ('||left(coalesce(p_error,'unknown'),120)||'). Verifique Integrações e os logs antes de repetir.');
  END IF;
 END IF;
 RETURN true;
END $function$;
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
  IF NOT EXISTS(SELECT 1 FROM luiza_private.wa_outbox o
    WHERE (o.created_at>now()-interval '24 hours' OR o.kind='proposal') AND (o.kind<>'proposal' OR luiza_private.wa_window(o.thread_id) OR EXISTS(SELECT 1 FROM public.luiza_threads t WHERE t.id=o.thread_id AND (t.assigned_to IS NOT NULL OR t.status IN ('RESOLVED','CLOSED')))) AND ((o.state='QUEUED' AND o.attempts<3 AND o.available_at<=clock_timestamp()+interval '3 seconds') OR (o.state='RUNNING' AND o.lease_until<now()))) THEN RETURN NULL;END IF;
 END IF;
 DELETE FROM luiza_private.edge_worker_tickets WHERE expires_at<clock_timestamp()-interval '10 minutes';
 ticket:=encode(extensions.gen_random_bytes(32),'hex');
 INSERT INTO luiza_private.edge_worker_tickets(ticket_hash,expires_at) VALUES(extensions.digest(convert_to(ticket,'UTF8'),'sha256'),clock_timestamp()+interval '60 seconds');
 req_id:=net.http_post(url:='https://zbqyqdabnsgptgnffoum.supabase.co/functions/v1/luiza-worker',
 headers:=jsonb_build_object('Content-Type','application/json','x-luiza-dispatch',ticket),body:='{}'::jsonb,timeout_milliseconds:=8000);
 UPDATE luiza_private.edge_worker_state SET last_dispatch_at=clock_timestamp(),last_request_id=req_id WHERE singleton;
 RETURN req_id;
END $function$;
NOTIFY pgrst,'reload schema';
