-- EXE AI 5.3. Zero disables the feature. Monthly caps count attempts, including failures.
ALTER TABLE public.luiza_preferences
 ADD COLUMN wa_audio_limit integer NOT NULL DEFAULT 0 CHECK (wa_audio_limit BETWEEN 0 AND 1000),
 ADD COLUMN wa_pdf_limit integer NOT NULL DEFAULT 0 CHECK (wa_pdf_limit BETWEEN 0 AND 1000),
 ADD COLUMN wa_search_limit integer NOT NULL DEFAULT 0 CHECK (wa_search_limit BETWEEN 0 AND 1000);
GRANT SELECT(wa_audio_limit,wa_pdf_limit,wa_search_limit), UPDATE(wa_audio_limit,wa_pdf_limit,wa_search_limit)
 ON public.luiza_preferences TO authenticated;
CREATE TABLE luiza_private.exe_v5_media_refs (
 message_id uuid PRIMARY KEY REFERENCES public.luiza_messages(id) ON DELETE CASCADE,
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 thread_id uuid NOT NULL REFERENCES public.luiza_threads(id) ON DELETE CASCADE,
 phone_number_id text NOT NULL CHECK(phone_number_id ~ '^[0-9]{5,40}$'),
 media_id text NOT NULL CHECK(media_id ~ '^[0-9]{5,40}$'),
 kind text NOT NULL CHECK(kind IN ('audio','pdf')),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX exe_v5_media_refs_tenant_idx ON luiza_private.exe_v5_media_refs(tenant_id,thread_id);
CREATE INDEX exe_v5_media_refs_thread_idx ON luiza_private.exe_v5_media_refs(thread_id);

CREATE TABLE luiza_private.exe_v53_calls (
 source_id uuid PRIMARY KEY,
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 period date NOT NULL,
 kind text NOT NULL CHECK (kind IN ('web','pdf','audio')),
 state text NOT NULL DEFAULT 'reserved' CHECK (state IN ('reserved','measured','failed')),
 bytes bigint CHECK(bytes BETWEEN 1 AND 2097152),
 input_tokens bigint CHECK(input_tokens BETWEEN 0 AND 100000000),
 output_tokens bigint CHECK(output_tokens BETWEEN 0 AND 100000000),
 units bigint CHECK(units BETWEEN 0 AND 100000000),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 settled_at timestamptz
);
CREATE INDEX exe_v53_calls_month_idx ON luiza_private.exe_v53_calls(tenant_id,period,kind);
ALTER TABLE luiza_private.exe_v53_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE luiza_private.exe_v5_media_refs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON luiza_private.exe_v53_calls,luiza_private.exe_v5_media_refs FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION luiza_private.exe_v5_ingest_media(p_items jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_result jsonb;
BEGIN
 v_result:=luiza_private.coexy_ingest(p_items);
 INSERT INTO luiza_private.exe_v5_media_refs(message_id,tenant_id,thread_id,phone_number_id,media_id,kind)
 SELECT r.message_id,t.tenant_id,t.id,r.phone_number_id,i->>'exe_media_id',i->>'exe_media_kind'
 FROM jsonb_array_elements(p_items) AS q(i)
 JOIN luiza_private.coexy_receipts r ON r.phone_number_id=i->>'phone_number_id' AND r.provider_message_id=i->>'provider_message_id'
 JOIN public.luiza_messages m ON m.id=r.message_id AND m.thread_id=r.thread_id
 JOIN public.luiza_threads t ON t.id=m.thread_id AND t.wa_phone_number_id=r.phone_number_id AND t.channel='whatsapp' AND t.phone=i->>'phone'
 JOIN public.luiza_coexy_channels c ON c.phone_number_id=r.phone_number_id AND c.tenant_id=t.tenant_id AND c.enabled
 JOIN public.luiza_preferences p ON p.tenant_id=t.tenant_id AND p.ai_enabled AND p.auto_whatsapp_enabled
 AND CASE WHEN i->>'exe_media_kind'='audio' THEN p.wa_audio_limit ELSE p.wa_pdf_limit END>0
 WHERE i->>'exe_media_id' ~ '^[0-9]{5,40}$' AND m.author_role='client' AND NOT m.internal AND coalesce(m.wa_origin,'live')<>'history'
 AND ((i->>'exe_media_kind'='audio' AND m.body LIKE '[Áudio]%') OR (i->>'exe_media_kind'='pdf' AND m.body LIKE '[Documento]%'))
 AND m.created_at>=clock_timestamp()-interval '7 days'
 ON CONFLICT(message_id) DO NOTHING;
 RETURN v_result;
END $$;

CREATE FUNCTION luiza_private.exe_v53_reserve(p_job uuid,p_lease uuid,p_tenant text,p_source uuid,p_kind text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_limit integer; v_period date; v_phone text; v_media text;
BEGIN
 SELECT CASE p_kind WHEN 'audio' THEN p.wa_audio_limit WHEN 'pdf' THEN p.wa_pdf_limit WHEN 'web' THEN p.wa_search_limit END,
 t.wa_phone_number_id INTO v_limit,v_phone
 FROM luiza_private.wa_outbox j
 JOIN public.luiza_threads t ON j.thread_id=t.id AND t.tenant_id=p_tenant AND t.channel='whatsapp'
 JOIN public.luiza_preferences p ON p.tenant_id=t.tenant_id AND p.ai_enabled AND p.auto_whatsapp_enabled
 JOIN public.luiza_coexy_channels c ON c.phone_number_id=t.wa_phone_number_id AND c.tenant_id=t.tenant_id AND c.enabled
 JOIN public."Tenant" ten ON ten.id=t.tenant_id AND ten."isActive"
 JOIN public.exe_company_plans cp ON cp.tenant_id=t.tenant_id AND cp.status='ACTIVE'
 WHERE j.id=p_job AND j.lease=p_lease AND j.lease_until>clock_timestamp() AND j.source_id=p_source
 AND j.state='RUNNING' AND j.kind='ai' AND j.body IS NULL AND t.assigned_to IS NULL AND t.status NOT IN ('CLOSED','RESOLVED')
 AND ((t.sector='ATENDIMENTO' AND NOT t.ai_paused) OR (t.status='TRANSFERRED' AND t.sector IN ('FINANCEIRO','TECNICO','SUPORTE')))
 AND p_source=(SELECT m.id FROM public.luiza_messages m WHERE m.thread_id=t.id AND m.author_role='client' AND NOT m.internal AND coalesce(m.wa_origin,'live')<>'history' ORDER BY m.created_at DESC,m.id DESC LIMIT 1)
 FOR UPDATE OF p;
 IF coalesce(v_limit,0)=0 THEN RETURN jsonb_build_object('allowed',false); END IF;
 IF p_kind<>'web' THEN
  SELECT r.media_id INTO v_media FROM luiza_private.exe_v5_media_refs r
  WHERE r.message_id=p_source AND r.kind=p_kind AND r.tenant_id=p_tenant AND r.phone_number_id=v_phone;
  IF NOT FOUND THEN RETURN jsonb_build_object('allowed',false); END IF;
 END IF;
 v_period:=date_trunc('month',clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
 IF (SELECT count(*) FROM luiza_private.exe_v53_calls WHERE tenant_id=p_tenant AND period=v_period AND kind=p_kind)>=v_limit THEN
  RETURN jsonb_build_object('allowed',false,'reason','quota_exceeded');
 END IF;
 INSERT INTO luiza_private.exe_v53_calls(source_id,tenant_id,kind,period) VALUES(p_source,p_tenant,p_kind,v_period) ON CONFLICT DO NOTHING;
 IF NOT FOUND THEN RETURN jsonb_build_object('allowed',false); END IF;
 RETURN jsonb_build_object('allowed',true,'request_id',p_source,'media_id',v_media,'kind',p_kind,'phone_number_id',v_phone);
END $$;
CREATE FUNCTION luiza_private.exe_v53_settle(p_tenant text,p_source uuid,p_state text,p_bytes bigint,p_input bigint,p_output bigint,p_units bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_state IS NULL OR p_state NOT IN ('measured','failed') THEN RETURN false; END IF;
 UPDATE luiza_private.exe_v53_calls SET state=p_state,bytes=p_bytes,input_tokens=p_input,output_tokens=p_output,units=p_units,settled_at=clock_timestamp()
 WHERE source_id=p_source AND tenant_id=p_tenant AND state='reserved';
 RETURN FOUND;
END $$;
CREATE FUNCTION public.exe_v5_media_ingest(p_items jsonb) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.exe_v5_ingest_media(p_items) $$;
CREATE FUNCTION public.exe_v53_reserve(p_job uuid,p_lease uuid,p_tenant text,p_source uuid,p_kind text)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.exe_v53_reserve(p_job,p_lease,p_tenant,p_source,p_kind) $$;
CREATE FUNCTION public.exe_v53_settle(p_tenant text,p_source uuid,p_state text,p_bytes bigint,p_input bigint,p_output bigint,p_units bigint)
RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.exe_v53_settle(p_tenant,p_source,p_state,p_bytes,p_input,p_output,p_units) $$;
REVOKE ALL ON FUNCTION luiza_private.exe_v5_ingest_media(jsonb),
public.exe_v5_media_ingest(jsonb),
public.exe_v53_reserve(uuid,uuid,text,uuid,text),
public.exe_v53_settle(text,uuid,text,bigint,bigint,bigint,bigint),
luiza_private.exe_v53_reserve(uuid,uuid,text,uuid,text),
luiza_private.exe_v53_settle(text,uuid,text,bigint,bigint,bigint,bigint) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION luiza_private.exe_v5_ingest_media(jsonb),
public.exe_v5_media_ingest(jsonb),
public.exe_v53_reserve(uuid,uuid,text,uuid,text),
public.exe_v53_settle(text,uuid,text,bigint,bigint,bigint,bigint),
luiza_private.exe_v53_reserve(uuid,uuid,text,uuid,text),
luiza_private.exe_v53_settle(text,uuid,text,bigint,bigint,bigint,bigint) TO service_role;
NOTIFY pgrst, 'reload schema';
