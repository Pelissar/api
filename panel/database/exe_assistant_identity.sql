-- EXE AI: each tenant owns its virtual attendant identity. Existing agent remains Luiza.
ALTER TABLE public.luiza_preferences
 ADD COLUMN IF NOT EXISTS assistant_name text NOT NULL DEFAULT 'Luiza',
 ADD COLUMN IF NOT EXISTS assistant_title text NOT NULL DEFAULT 'Atendimento';
ALTER TABLE public.luiza_preferences ADD CONSTRAINT luiza_assistant_name_valid CHECK (assistant_name=btrim(assistant_name) AND char_length(assistant_name) BETWEEN 1 AND 48 AND assistant_name !~ '[[:cntrl:]*_~]'),
 ADD CONSTRAINT luiza_assistant_title_valid CHECK (assistant_title=btrim(assistant_title) AND char_length(assistant_title) BETWEEN 1 AND 48 AND assistant_title !~ '[[:cntrl:]*_~]');
GRANT SELECT(assistant_name,assistant_title),UPDATE(assistant_name,assistant_title) ON public.luiza_preferences TO authenticated;
-- Existing tenant-scoped RLS permits reads by staff and updates by tenant administrators only.
CREATE OR REPLACE FUNCTION luiza_private.assistant_signature(p_tenant text) RETURNS text LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT coalesce((SELECT assistant_name||' - '||assistant_title FROM public.luiza_preferences WHERE tenant_id=p_tenant),'Luiza - Atendimento')
$$;
REVOKE ALL ON FUNCTION luiza_private.assistant_signature(text) FROM PUBLIC,anon,authenticated,service_role;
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
 INSERT INTO public.luiza_messages(thread_id,author_name,author_sector,author_role,body) VALUES(t.id,luiza_private.assistant_signature(t.tenant_id),'ATENDIMENTO','ai',trim(p_body));
 UPDATE public.luiza_threads SET updated_at=now(),status=CASE WHEN t.sector<>'ATENDIMENTO' OR p_sector IS NOT NULL THEN 'TRANSFERRED' ELSE 'WAITING' END,sector=CASE WHEN t.sector='ATENDIMENTO' THEN coalesce(p_sector,sector) ELSE sector END,ai_paused=(t.sector<>'ATENDIMENTO' OR p_sector IS NOT NULL) WHERE id=t.id;
 IF t.sector='ATENDIMENTO' AND p_sector IS NOT NULL THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,luiza_private.assistant_signature(t.tenant_id),'transfer','ATENDIMENTO → '||p_sector); END IF;
 UPDATE luiza_private.ai_requests SET state='DONE' WHERE source_id=p_source;
 RETURN true;
END $function$;

CREATE OR REPLACE FUNCTION luiza_private.site_chat(p_action text, p_hash text, p_ip text DEFAULT NULL::text, p_id uuid DEFAULT NULL::uuid, p_body text DEFAULT NULL::text, p_human boolean DEFAULT false, p_sector text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare s luiza_private.site_sessions%rowtype;t public.luiza_threads%rowtype;j luiza_private.site_jobs%rowtype;tenant text;auto boolean;latest uuid;msg text;
begin
 if p_hash is null or p_hash!~'^[a-f0-9]{64}$' or p_action is null or p_action not in ('send','read','finish','fail') then raise exception 'SITE_INVALID';end if;
 if p_action='read' then
  select * into s from luiza_private.site_sessions where session_hash=p_hash;
  if not found then return jsonb_build_object('state','missing');end if;
  if s.created_at<=now()-interval '24 hours' then return jsonb_build_object('state','expired');end if;
  return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(s.thread_id));
 end if;
 perform pg_advisory_xact_lock(hashtextextended('luiza-site:'||p_hash,0));
 select * into s from luiza_private.site_sessions where session_hash=p_hash;
 if found then
  if s.created_at<=now()-interval '24 hours' then return jsonb_build_object('state','expired');end if;
  select * into t from public.luiza_threads where id=s.thread_id for update;
 elsif p_action<>'send' then return jsonb_build_object('state','missing');
 end if;
 if p_action='send' then
  msg:=case when p_human is true then 'Quero falar com um atendente humano.' else btrim(p_body) end;
  if p_ip is null or p_ip!~'^[a-f0-9]{64}$' or p_id is null or p_human is null or msg is null or length(msg) not between 1 and 1600 then raise exception 'SITE_INVALID';end if;
  if exists(select 1 from public.luiza_messages where id=p_id) then
   if t.id is null or not exists(select 1 from public.luiza_messages where id=p_id and thread_id=t.id and author_role='client' and body=msg) then raise exception 'SITE_CONFLICT';end if;
   return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id),'generate',false);
  end if;
  if t.id is not null and t.status in ('RESOLVED','CLOSED') then return jsonb_build_object('state','closed','chat',luiza_private.site_snapshot(t.id));end if;
  perform pg_advisory_xact_lock(hashtextextended('luiza-site-global',0));
  delete from luiza_private.site_usage where created_at<now()-interval '1 day';
  if (select count(*) from luiza_private.site_usage where created_at>now()-interval '1 hour')>=60
   or (select count(*) from luiza_private.site_usage)>=240
   or (select count(*) from luiza_private.site_usage where ip_hash=p_ip and created_at>now()-interval '10 minutes')>=10
   or (select count(*) from luiza_private.site_usage where ip_hash=p_ip)>=40
   or (select count(*) from luiza_private.site_usage where session_hash=p_hash)>=25 then return jsonb_build_object('state','limited');end if;
  select tenant_id into tenant from luiza_private.site_config where singleton;
  if tenant is null then raise exception 'SITE_NOT_CONFIGURED';end if;
  if t.id is null then
   insert into public.luiza_threads(tenant_id,customer_name,subject,channel,sector,status,ai_paused)
   values(tenant,'Visitante do site','Site institucional','web','ATENDIMENTO','NEW',false) returning * into t;
   insert into luiza_private.site_sessions(session_hash,thread_id) values(p_hash,t.id);
   insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,'Site','created','Atendimento iniciado no site institucional.');
  end if;
  if t.tenant_id<>tenant or t.channel<>'web' or t.customer_id is not null then raise exception 'SITE_DENIED';end if;
  insert into public.luiza_messages(id,thread_id,author_name,author_role,body,internal,created_at) values(p_id,t.id,'Visitante do site','client',msg,false,greatest(clock_timestamp(),coalesce((select max(created_at)+interval '1 microsecond' from public.luiza_messages where thread_id=t.id),clock_timestamp())));
  insert into luiza_private.site_usage(id,ip_hash,session_hash) values(p_id,p_ip,p_hash);
  auto:=exists(select 1 from public.luiza_preferences where tenant_id=tenant and ai_enabled and auto_site_enabled);
  if t.assigned_to is null and t.sector='ATENDIMENTO' and (p_human or not auto) then
   update public.luiza_threads set sector='SUPORTE',ai_paused=true,status='TRANSFERRED',updated_at=now() where id=t.id;
   insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,'Site','transfer','Atendimento humano solicitado ou IA indisponível.');
   return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id),'generate',false);
  end if;
  update public.luiza_threads set status=case when sector<>'ATENDIMENTO' and assigned_to is null then 'TRANSFERRED' else 'OPEN' end,updated_at=now() where id=t.id;
  if auto and not p_human and t.sector='ATENDIMENTO' and not t.ai_paused and t.assigned_to is null then
   insert into luiza_private.site_jobs(source_id,thread_id) values(p_id,t.id);
   return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id),'generate',true,'tenant_id',tenant,'thread_id',t.id,'source_id',p_id);
  end if;
  return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id),'generate',false);
 end if;
 -- Finalization is scoped to an existing visitor session and an exact pending message.
 select * into j from luiza_private.site_jobs where source_id=p_id and thread_id=t.id and state='RUNNING' for update;
 if not found then return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id));end if;
 select id into latest from public.luiza_messages where thread_id=t.id and not internal order by created_at desc,id desc limit 1;
 if latest is distinct from p_id or t.ai_paused or t.assigned_to is not null or t.sector<>'ATENDIMENTO' or t.status in ('RESOLVED','CLOSED') or j.created_at<now()-interval '2 minutes' then
  update luiza_private.site_jobs set state='CANCELLED' where source_id=p_id;
  return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id));
 end if;
 auto:=exists(select 1 from public.luiza_preferences where tenant_id=t.tenant_id and ai_enabled and auto_site_enabled);
 if p_action='fail' or not auto then
  update luiza_private.site_jobs set state='FAILED' where source_id=p_id;
  update public.luiza_threads set sector='SUPORTE',ai_paused=true,status='TRANSFERRED',updated_at=now() where id=t.id;
  insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,'Site','transfer','Resposta automática indisponível; encaminhado para atendimento humano.');
  return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id));
 end if;
 if p_body is null or length(btrim(p_body)) not between 1 and 3000 or (p_sector is not null and p_sector not in ('FINANCEIRO','TECNICO','SUPORTE')) then raise exception 'SITE_INVALID';end if;
 insert into public.luiza_messages(thread_id,author_name,author_sector,author_role,body,created_at) values(t.id,luiza_private.assistant_signature(t.tenant_id),'ATENDIMENTO','ai',btrim(p_body),greatest(clock_timestamp(),coalesce((select max(created_at)+interval '1 microsecond' from public.luiza_messages where thread_id=t.id),clock_timestamp())));
 update public.luiza_threads set updated_at=now(),status=case when p_sector is null then 'WAITING' else 'TRANSFERRED' end,sector=coalesce(p_sector,sector),ai_paused=(p_sector is not null) where id=t.id;
 if p_sector is not null then insert into public.luiza_events(thread_id,actor_name,event_type,detail) values(t.id,luiza_private.assistant_signature(t.tenant_id),'transfer','ATENDIMENTO → '||p_sector);end if;
 update luiza_private.site_jobs set state='DONE' where source_id=p_id;
 return jsonb_build_object('state','ok','chat',luiza_private.site_snapshot(t.id));
end $function$;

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
  content:=coalesce(j.body,trim(p_body));h:=CASE WHEN j.body IS NOT NULL THEN j.handoff ELSE p_handoff END;name:=CASE WHEN j.body IS NOT NULL AND nullif(j.author_name,'') IS NOT NULL THEN j.author_name ELSE luiza_private.assistant_signature(t.tenant_id) END;sec:='ATENDIMENTO';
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

CREATE OR REPLACE FUNCTION luiza_private.worker_status(p_thread uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a public.luiza_accounts%ROWTYPE; prefs public.luiza_preferences%ROWTYPE; s luiza_private.edge_worker_state%ROWTYPE; j luiza_private.wa_outbox%ROWTYPE; queued integer; running integer;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=auth.uid() AND active AND role IN ('admin','team');
 IF NOT FOUND THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 IF p_thread IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.luiza_threads WHERE id=p_thread AND tenant_id=a.tenant_id) THEN RAISE EXCEPTION 'unauthorized' USING ERRCODE='42501';END IF;
 SELECT * INTO prefs FROM public.luiza_preferences WHERE tenant_id=a.tenant_id;
 SELECT * INTO s FROM luiza_private.edge_worker_state WHERE singleton;
 IF p_thread IS NOT NULL THEN
  SELECT * INTO j FROM luiza_private.wa_outbox WHERE thread_id=p_thread AND kind='ai' ORDER BY created_at DESC,id DESC LIMIT 1;
  RETURN jsonb_build_object('assistant_name',coalesce(prefs.assistant_name,'Luiza'),'assistant_title',coalesce(prefs.assistant_title,'Atendimento'),'ai_enabled',coalesce(prefs.ai_enabled,false),'auto_whatsapp_enabled',coalesce(prefs.auto_whatsapp_enabled,false),'job_state',j.state,'job_updated_at',j.updated_at,'worker_state',s.last_state,'worker_enabled',s.enabled);
 END IF;
 SELECT count(*) FILTER(WHERE o.state='QUEUED'),count(*) FILTER(WHERE o.state='RUNNING') INTO queued,running
 FROM luiza_private.wa_outbox o JOIN public.luiza_threads t ON t.id=o.thread_id
 WHERE t.tenant_id=a.tenant_id AND o.kind='ai';
 RETURN jsonb_build_object('assistant_name',coalesce(prefs.assistant_name,'Luiza'),'assistant_title',coalesce(prefs.assistant_title,'Atendimento'),'ai_enabled',coalesce(prefs.ai_enabled,false),'auto_whatsapp_enabled',coalesce(prefs.auto_whatsapp_enabled,false),'worker_state',s.last_state,'worker_enabled',s.enabled,'last_run_at',s.last_run_at,'last_reason',CASE WHEN a.role='admin' THEN s.last_reason ELSE NULL END,'queued',queued,'running',running);
END $function$;

UPDATE public.luiza_preferences SET greeting_policy=replace(greeting_policy,'Sou a Luiza, atendente virtual','Sou sua atendente virtual'),instructions=replace(instructions,'atendente virtual Luiza','atendente virtual') WHERE assistant_name='Luiza' AND tenant_id='04048ae4-6dcb-4f77-9c70-c3d62bd895c5';
NOTIFY pgrst,'reload schema';
