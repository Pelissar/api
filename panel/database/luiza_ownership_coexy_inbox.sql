-- Luiza: shared supervision, exclusive operator ownership, verified WhatsApp inbox.
-- Apply only to the dedicated Pelissar IA database after luiza_v2.sql.
ALTER TABLE public.luiza_threads ADD COLUMN IF NOT EXISTS assigned_name text;
ALTER TABLE public.luiza_threads ADD COLUMN IF NOT EXISTS wa_phone_number_id text;
UPDATE public.luiza_threads t SET assigned_name=a.display_name FROM public.luiza_accounts a WHERE t.assigned_to=a.user_id AND t.tenant_id=a.tenant_id AND t.assigned_name IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS luiza_wa_contact_unique ON public.luiza_threads(tenant_id,wa_phone_number_id,phone) WHERE channel='whatsapp' AND wa_phone_number_id IS NOT NULL AND phone IS NOT NULL;
-- Staff observe public conversation history throughout their own tenant.
DROP POLICY luiza_thread_read ON public.luiza_threads;
CREATE POLICY luiza_thread_read ON public.luiza_threads FOR SELECT TO authenticated USING (
 luiza_private.role_for(tenant_id) IN ('admin','team')
 OR (luiza_private.role_for(tenant_id)='client' AND customer_id=(SELECT auth.uid()))
);
DROP POLICY luiza_message_read ON public.luiza_messages;
CREATE POLICY luiza_message_read ON public.luiza_messages FOR SELECT TO authenticated USING (
 EXISTS(SELECT 1 FROM public.luiza_threads t WHERE t.id=luiza_messages.thread_id AND (
 NOT luiza_messages.internal OR luiza_private.role_for(t.tenant_id)='admin'
 OR (luiza_private.role_for(t.tenant_id)='team' AND t.sector=luiza_private.sector_for(t.tenant_id)
 AND luiza_messages.author_sector=t.sector)
 ))
);
-- Write permissions remain RPC-only. Row locks enforce exclusive claims even with simultaneous clients.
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
  IF t.sector='ATENDIMENTO' OR NOT t.ai_paused OR t.assigned_to IS DISTINCT FROM a.user_id OR (a.role='team' AND a.sector IS DISTINCT FROM t.sector) THEN
   RAISE EXCEPTION 'claim the transferred conversation first' USING ERRCODE='42501';
  END IF;
 END IF;
 IF t.status IN ('CLOSED','RESOLVED') THEN RAISE EXCEPTION 'atendimento encerrado'; END IF;
 IF p_body IS NULL OR char_length(trim(p_body)) NOT BETWEEN 1 AND 6000 OR p_internal IS NULL THEN RAISE EXCEPTION 'invalid message' USING ERRCODE='42501'; END IF;
 -- WhatsApp outbound transport has not been verified. Never persist a local note as a delivered external reply.
 IF t.channel<>'web' AND NOT p_internal THEN RAISE EXCEPTION 'WhatsApp outbound provider not connected' USING ERRCODE='55000'; END IF;
 IF a.role='client' AND (SELECT count(*) FROM public.luiza_messages WHERE author_id=a.user_id AND created_at>now()-interval '1 hour')>=60 THEN RAISE EXCEPTION 'limite de mensagens'; END IF;
 INSERT INTO public.luiza_messages(thread_id,author_id,author_name,author_sector,author_role,body,internal)
 VALUES(t.id,a.user_id,a.display_name,CASE WHEN a.role='client' THEN NULL ELSE t.sector END,a.role,trim(p_body),p_internal) RETURNING id INTO msg;
 UPDATE public.luiza_threads SET updated_at=now(),status=CASE WHEN p_internal THEN status WHEN a.role='client' AND t.sector<>'ATENDIMENTO' AND t.assigned_to IS NULL THEN 'TRANSFERRED' WHEN a.role='client' THEN 'OPEN' ELSE 'WAITING' END WHERE id=t.id;
 RETURN msg;
END $$;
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
 IF p_action='claim' THEN
  IF NOT eligible OR t.sector='ATENDIMENTO' OR NOT t.ai_paused OR t.status<>'TRANSFERRED' OR t.assigned_to IS NOT NULL THEN
   RAISE EXCEPTION 'conversation unavailable for claim' USING ERRCODE='42501';
  END IF;
  UPDATE public.luiza_threads SET assigned_to=a.user_id,assigned_name=a.display_name,status='OPEN',ai_paused=true,updated_at=now() WHERE id=t.id;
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
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,a.display_name,p_action,detail);
END $$;
REVOKE ALL ON FUNCTION luiza_private.send_message(uuid,text,boolean),luiza_private.route_thread(uuid,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.send_message(uuid,text,boolean),luiza_private.route_thread(uuid,text,text) TO authenticated;
-- Structured persona and operational instructions. No secrets or external actions.
ALTER TABLE public.luiza_preferences
 ADD COLUMN IF NOT EXISTS greeting_policy text NOT NULL DEFAULT 'Cumprimente de modo natural somente no início, adapte-se ao cliente e identifique-se como Luiza, atendente virtual.',
 ADD COLUMN IF NOT EXISTS response_style text NOT NULL DEFAULT 'Use frases claras, curtas e contextuais. Evite respostas genéricas, repetição, emojis e promessas não confirmadas.',
 ADD COLUMN IF NOT EXISTS unknown_policy text NOT NULL DEFAULT 'Se uma informação não estiver cadastrada, diga que precisa verificar. Pergunte o necessário ou encaminhe ao setor competente.',
 ADD COLUMN IF NOT EXISTS handoff_rules text NOT NULL DEFAULT 'Financeiro: pagamentos e cobranças. Técnico: instalação, diagnóstico e assistência. Suporte: pós-venda, dúvidas e solicitação de pessoa humana.',
 ADD COLUMN IF NOT EXISTS business_hours text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS max_reply_chars integer NOT NULL DEFAULT 1200 CHECK(max_reply_chars BETWEEN 100 AND 3000);
GRANT UPDATE (greeting_policy,response_style,unknown_policy,handoff_rules,business_hours,max_reply_chars) ON public.luiza_preferences TO authenticated;

-- Exact, explicitly enabled number mapping. API token and HMAC secret stay in Netlify.
CREATE TABLE public.luiza_coexy_channels (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 label text NOT NULL CHECK(char_length(trim(label)) BETWEEN 1 AND 120),
 phone_number_id text NOT NULL UNIQUE CHECK(phone_number_id ~ '^[0-9]{5,40}$'),
 enabled boolean NOT NULL DEFAULT false,
 last_received_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX luiza_coexy_channels_tenant_idx ON public.luiza_coexy_channels(tenant_id);
ALTER TABLE public.luiza_coexy_channels ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.luiza_coexy_channels FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT ON public.luiza_coexy_channels TO authenticated;
GRANT INSERT(tenant_id,label,phone_number_id,enabled),UPDATE(label,phone_number_id,enabled) ON public.luiza_coexy_channels TO authenticated;
CREATE POLICY luiza_coexy_read ON public.luiza_coexy_channels FOR SELECT TO authenticated USING(luiza_private.role_for(tenant_id)='admin');
CREATE POLICY luiza_coexy_insert ON public.luiza_coexy_channels FOR INSERT TO authenticated WITH CHECK(luiza_private.role_for(tenant_id)='admin');
CREATE POLICY luiza_coexy_update ON public.luiza_coexy_channels FOR UPDATE TO authenticated USING(luiza_private.role_for(tenant_id)='admin') WITH CHECK(luiza_private.role_for(tenant_id)='admin');

CREATE TABLE luiza_private.coexy_receipts(
 phone_number_id text NOT NULL,
 provider_message_id text NOT NULL,
 thread_id uuid REFERENCES public.luiza_threads(id) ON DELETE SET NULL,
 message_id uuid REFERENCES public.luiza_messages(id) ON DELETE SET NULL,
 received_at timestamptz NOT NULL DEFAULT now(),
 provider_at timestamptz,
 PRIMARY KEY(phone_number_id,provider_message_id)
);
ALTER TABLE luiza_private.coexy_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON luiza_private.coexy_receipts FROM PUBLIC,anon,authenticated,service_role;
-- Only the server after webhook verification may invoke this routine. No fake sent messages.
CREATE FUNCTION luiza_private.coexy_ingest(p_items jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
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
  IF NOT FOUND THEN duplicates:=duplicates+1;CONTINUE; END IF;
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
END $$;
CREATE FUNCTION public.luiza_coexy_ingest(p_items jsonb) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.coexy_ingest(p_items) $$;
REVOKE ALL ON FUNCTION luiza_private.coexy_ingest(jsonb),public.luiza_coexy_ingest(jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.coexy_ingest(jsonb),public.luiza_coexy_ingest(jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
