-- Read-only runtime diagnostics. No tokens, raw errors, message bodies or third-party customer data.
CREATE OR REPLACE FUNCTION luiza_private.worker_status(p_thread uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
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
  RETURN jsonb_build_object('ai_enabled',coalesce(prefs.ai_enabled,false),'auto_whatsapp_enabled',coalesce(prefs.auto_whatsapp_enabled,false),'job_state',j.state,'job_updated_at',j.updated_at,'worker_state',s.last_state,'worker_enabled',s.enabled);
 END IF;
 SELECT count(*) FILTER(WHERE o.state='QUEUED'),count(*) FILTER(WHERE o.state='RUNNING') INTO queued,running
 FROM luiza_private.wa_outbox o JOIN public.luiza_threads t ON t.id=o.thread_id
 WHERE t.tenant_id=a.tenant_id AND o.kind='ai';
 RETURN jsonb_build_object('ai_enabled',coalesce(prefs.ai_enabled,false),'auto_whatsapp_enabled',coalesce(prefs.auto_whatsapp_enabled,false),'worker_state',s.last_state,'worker_enabled',s.enabled,'last_run_at',s.last_run_at,'last_reason',CASE WHEN a.role='admin' THEN s.last_reason ELSE NULL END,'queued',queued,'running',running);
END $$;
CREATE OR REPLACE FUNCTION public.luiza_worker_status(p_thread uuid DEFAULT NULL) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.worker_status(p_thread) $$;
REVOKE ALL ON FUNCTION luiza_private.worker_status(uuid),public.luiza_worker_status(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.worker_status(uuid),public.luiza_worker_status(uuid) TO authenticated;
NOTIFY pgrst,'reload schema';
