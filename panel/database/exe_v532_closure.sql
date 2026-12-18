-- EXE AI 5.3.2. No historical backfill or direct provider calls.
ALTER TABLE luiza_private.wa_outbox
 ADD COLUMN closure_obsolete boolean NOT NULL DEFAULT false,
 DROP CONSTRAINT wa_outbox_kind_check, DROP CONSTRAINT wa_outbox_check,
 ADD CONSTRAINT wa_outbox_kind_check CHECK(kind IN ('human','ai','proposal','closure')),
 ADD CONSTRAINT wa_outbox_check CHECK(
 (kind='ai' AND source_id IS NOT NULL AND proposal_id IS NULL)
 OR (kind='human' AND body IS NOT NULL AND proposal_id IS NULL)
 OR (kind='proposal' AND proposal_id IS NOT NULL AND proposal_snapshot IS NOT NULL AND source_id IS NULL)
 OR (kind='closure' AND body IS NOT NULL AND author_id IS NULL AND source_id IS NULL AND proposal_id IS NULL AND handoff IS NULL AND omit_signature));
CREATE INDEX exe_waiting_threads_idx ON public.luiza_threads(updated_at,id) WHERE status='WAITING';
CREATE INDEX exe_last_public_message_idx ON public.luiza_messages(thread_id,created_at DESC,id DESC)
 WHERE NOT internal AND wa_origin IS DISTINCT FROM 'history';

-- Call only with a locked, newly ended thread. Keeping this server-side also handles closed browsers.
CREATE FUNCTION luiza_private.exe_end_notice(t public.luiza_threads,reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE content text; result text;
BEGIN
 IF t.status NOT IN ('CLOSED','RESOLVED') OR reason IS NULL OR reason NOT IN ('resolve','close','idle','legacy') THEN RETURN; END IF;
 IF reason='legacy' THEN
  result:='Conversa anterior à ativação. Nenhum aviso retroativo enviado.';
 ELSE
  content:=CASE reason WHEN 'idle' THEN 'Conversa encerrada automaticamente após 2 horas sem resposta.'
            WHEN 'resolve' THEN 'Chat concluído!' ELSE 'Chat finalizado!' END;
  IF t.channel='web' THEN
   INSERT INTO public.luiza_messages(thread_id,author_name,author_role,body,internal)
    VALUES(t.id,'Atendimento','system',content||' Se precisar de mais alguma coisa, abra um novo atendimento e mande um oi.',false);
   RETURN;
  ELSIF t.channel='whatsapp' AND luiza_private.wa_window(t.id)
   AND EXISTS(SELECT 1 FROM public.luiza_coexy_channels c WHERE c.tenant_id=t.tenant_id AND c.phone_number_id=t.wa_phone_number_id AND c.enabled) THEN
   INSERT INTO luiza_private.wa_outbox(thread_id,kind,body,author_name,omit_signature)
    VALUES(t.id,'closure',content||' Se precisar de mais alguma coisa, é só mandar um oi por aqui.','Atendimento',true);
   result:='Aviso de encerramento na fila do WhatsApp.';
  ELSE
   result:='Aviso de encerramento não enviado. Canal indisponível ou janela do WhatsApp encerrada.';
  END IF;
 END IF;
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Sistema','closure_notice',result);
END $$;

CREATE FUNCTION luiza_private.exe_cancel_end_notice() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 UPDATE luiza_private.wa_outbox SET closure_obsolete=true,
  state=CASE WHEN state='QUEUED' THEN 'CANCELLED' ELSE state END,
  last_error='thread_reopened',updated_at=now()
 WHERE thread_id=NEW.id AND kind='closure' AND state IN ('QUEUED','RUNNING') AND NOT closure_obsolete;
 RETURN NEW;
END $$;
CREATE TRIGGER exe_cancel_end_notice AFTER UPDATE OF status ON public.luiza_threads
 FOR EACH ROW WHEN (OLD.status IN ('RESOLVED','CLOSED') AND NEW.status NOT IN ('RESOLVED','CLOSED'))
 EXECUTE FUNCTION luiza_private.exe_cancel_end_notice();

-- No extra permission for operators. Extend the existing owner-only action.
DO $patch$
DECLARE src text; original text;
BEGIN
 src:=pg_get_functiondef('luiza_private.route_thread(uuid,text,text)'::regprocedure);
 original:=$old$ELSIF p_action='resolve' THEN
  IF NOT owner_now OR t.status IN ('RESOLVED','CLOSED') THEN RAISE EXCEPTION 'resolve not authorized' USING ERRCODE='42501'; END IF;
  UPDATE public.luiza_threads SET status='RESOLVED',ai_paused=true,updated_at=now() WHERE id=t.id;
  detail:='Atendimento resolvido';$old$;
 IF strpos(src,original)=0 THEN RAISE EXCEPTION 'Unexpected route_thread version'; END IF;
 EXECUTE replace(src,original,$patch1$ELSIF p_action IN ('resolve','close') THEN
  IF NOT owner_now OR t.status IN ('RESOLVED','CLOSED') THEN RAISE EXCEPTION 'resolve not authorized' USING ERRCODE='42501'; END IF;
  IF EXISTS(SELECT 1 FROM luiza_private.wa_outbox o WHERE o.thread_id=t.id AND o.kind='human' AND o.state IN ('QUEUED','RUNNING')) THEN
   RAISE EXCEPTION 'Aguarde a confirmação da última mensagem antes de encerrar o atendimento.';
  END IF;
  UPDATE public.luiza_threads SET status=CASE WHEN p_action='resolve' THEN 'RESOLVED' ELSE 'CLOSED' END,ai_paused=true,updated_at=now() WHERE id=t.id RETURNING * INTO t;
  PERFORM luiza_private.exe_end_notice(t,p_action);
  detail:=CASE WHEN p_action='resolve' THEN 'Atendimento concluído' ELSE 'Atendimento encerrado' END;$patch1$);
 src:=pg_get_functiondef('luiza_private.wa_prepare(uuid,uuid,text,text)'::regprocedure);
 original:=$old$valid:=t.channel='whatsapp' AND t.status NOT IN ('RESOLVED','CLOSED') AND luiza_private.wa_window(t.id)$old$;
 IF strpos(src,original)=0 OR strpos(src,$old$ELSIF j.kind='proposal' THEN$old$)=0 THEN RAISE EXCEPTION 'Unexpected wa_prepare version'; END IF;
 src:=replace(src,original,$patch2$valid:=t.channel='whatsapp' AND
  (CASE WHEN j.kind='closure' THEN t.status IN ('RESOLVED','CLOSED') AND NOT j.closure_obsolete AND j.created_at>clock_timestamp()-interval '15 minutes'
   ELSE t.status NOT IN ('RESOLVED','CLOSED') END) AND luiza_private.wa_window(t.id)$patch2$);
 EXECUTE replace(src,$old$ELSIF j.kind='proposal' THEN$old$,$patch3$ELSIF j.kind='closure' THEN
  content:=j.body; h:=NULL; name:='Atendimento'; sec:=NULL;
 ELSIF j.kind='proposal' THEN$patch3$);
 src:=pg_get_functiondef('luiza_private.wa_finish(uuid,uuid,text,text,boolean)'::regprocedure);
 original:=$old$CASE WHEN j.kind IN ('ai','proposal') THEN 'ai'$old$;
 IF strpos(src,original)=0 THEN RAISE EXCEPTION 'Unexpected wa_finish version'; END IF;
 src:=replace(src,original,$patch4$CASE WHEN j.kind='closure' THEN 'system' WHEN j.kind IN ('ai','proposal') THEN 'ai'$patch4$);
 EXECUTE replace(src,$old$SET state=CASE WHEN p_retry AND attempts<3$old$,$patch5$SET state=CASE WHEN j.kind='closure' AND j.closure_obsolete THEN 'CANCELLED' WHEN p_retry AND attempts<3$patch5$);
END $patch$;
-- The activation time is fixed in the scheduled job, never reset by a worker restart.
CREATE FUNCTION luiza_private.exe_close_idle_chats(p_activated timestamptz)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE t public.luiza_threads%ROWTYPE; closed_count integer:=0; stamp timestamptz; deadline timestamptz:=now()-interval '2 hours';
BEGIN
 IF p_activated IS NULL OR deadline<p_activated THEN RETURN 0; END IF;
 FOR t IN
  SELECT th.* FROM public.luiza_threads th
  JOIN public."Tenant" ten ON ten.id=th.tenant_id AND ten."isActive"
  CROSS JOIN LATERAL (
   SELECT m.created_at,m.author_role,m.wa_status FROM public.luiza_messages m
   WHERE m.thread_id=th.id AND NOT m.internal AND m.wa_origin IS DISTINCT FROM 'history'
   ORDER BY m.created_at DESC,m.id DESC LIMIT 1
  ) last_msg
  WHERE th.status='WAITING' AND last_msg.author_role IN ('ai','admin','team')
   AND last_msg.created_at<=deadline
   AND (th.channel='web' OR last_msg.wa_status IN ('accepted','sent','delivered','read'))
   AND NOT EXISTS(SELECT 1 FROM luiza_private.wa_outbox o WHERE o.thread_id=th.id AND o.state IN ('QUEUED','RUNNING'))
  ORDER BY th.updated_at,th.id LIMIT 50 FOR UPDATE OF th SKIP LOCKED
 LOOP
  -- Re-check after locking, including a possible inbound reply racing this scan.
  SELECT m.created_at INTO stamp FROM public.luiza_messages m
   WHERE m.thread_id=t.id AND NOT m.internal AND m.wa_origin IS DISTINCT FROM 'history'
   ORDER BY m.created_at DESC,m.id DESC LIMIT 1;
  IF stamp IS NULL OR stamp>deadline OR EXISTS(SELECT 1 FROM luiza_private.wa_outbox o WHERE o.thread_id=t.id AND o.state IN ('QUEUED','RUNNING')) THEN CONTINUE; END IF;
  UPDATE public.luiza_threads SET status='CLOSED',ai_paused=true,updated_at=now()
   WHERE id=t.id AND status='WAITING' RETURNING * INTO t;
  IF NOT FOUND THEN CONTINUE; END IF;
  INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail)
   VALUES(t.id,'Sistema','idle_close','Atendimento encerrado automaticamente após 2 horas sem resposta do cliente.');
  PERFORM luiza_private.exe_end_notice(t,CASE WHEN stamp<p_activated THEN 'legacy' ELSE 'idle' END);
  closed_count:=closed_count+1;
 END LOOP;
 RETURN closed_count;
END $$;
REVOKE ALL ON FUNCTION luiza_private.exe_end_notice(public.luiza_threads,text),
 luiza_private.exe_close_idle_chats(timestamptz),luiza_private.exe_cancel_end_notice() FROM PUBLIC,anon,authenticated,service_role;
SELECT cron.schedule('exe-close-idle-chats','* * * * *',
 format('select luiza_private.exe_close_idle_chats(%L::timestamptz);',clock_timestamp()));
