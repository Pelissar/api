CREATE OR REPLACE FUNCTION luiza_private.exe_manage(p_actor uuid, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a public.luiza_accounts%ROWTYPE; target public.luiza_accounts%ROWTYPE; own boolean; tid text; company text; v_slug text; display text; r text; sec text; uid uuid; provision uuid; v_email text; v_active boolean; result jsonb;
BEGIN
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=p_actor AND active;
 IF NOT FOUND THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 own:=a.role='admin' AND EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners WHERE user_id=p_actor);
 IF p_action='access' THEN RETURN jsonb_build_object('owner',own,'admin',a.role='admin','tenant_id',a.tenant_id);END IF;
 IF a.role<>'admin' THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 IF p_action='list_companies' THEN
  IF NOT own THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  SELECT coalesce(jsonb_agg(x ORDER BY x.name),'[]'::jsonb) INTO result FROM
  (SELECT t.id,coalesce((SELECT p.company_name FROM public.luiza_preferences p WHERE p.tenant_id=t.id),t.name) AS name,t.slug,t."isActive" AS active,t."createdAt" AS created_at,
    (SELECT count(*) FROM public.luiza_accounts u WHERE u.tenant_id=t.id AND u.active) AS users,
    (SELECT count(*) FROM public.luiza_accounts u WHERE u.tenant_id=t.id AND u.role='admin' AND u.active) AS admins,
    (SELECT count(*) FROM public.luiza_coexy_channels c WHERE c.tenant_id=t.id AND c.enabled) AS channels,
    coalesce((SELECT p.ai_enabled FROM public.luiza_preferences p WHERE p.tenant_id=t.id),false) AS ai_enabled
   FROM public."Tenant" t WHERE EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.id))x;
  RETURN result;
 ELSIF p_action='create_company' THEN
  IF NOT own THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  company:=btrim(p_data->>'name');v_slug:=lower(btrim(p_data->>'slug'));
  IF company IS NULL OR char_length(company) NOT BETWEEN 2 AND 120 OR company~'[[:cntrl:]]' OR v_slug IS NULL OR v_slug!~'^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$' THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('exe-company:'||v_slug,0));
  IF EXISTS(SELECT 1 FROM public."Tenant" t WHERE lower(t.slug)=v_slug) THEN RAISE EXCEPTION 'EXE_SLUG_EXISTS';END IF;
  tid:=gen_random_uuid()::text;
  INSERT INTO public."Tenant"(id,name,slug,"isActive","updatedAt") VALUES(tid,company,v_slug,true,now());
  INSERT INTO public.luiza_preferences(tenant_id,company_name,assistant_name,assistant_title,greeting_policy,ai_enabled,auto_web_enabled,auto_site_enabled,auto_whatsapp_enabled)
   VALUES(tid,company,'Assistente','Atendimento','Cumprimente naturalmente, use o nome configurado e responda ao assunto. Se perguntarem, informe que o atendimento é automatizado.',false,false,false,false);
  INSERT INTO public.luiza_sectors(tenant_id,code,label,description) VALUES
   (tid,'ATENDIMENTO','Atendimento inicial','Triagem e automação'),(tid,'FINANCEIRO','Financeiro','Pagamentos e cobranças'),(tid,'TECNICO','Técnico','Instalação e suporte técnico'),(tid,'SUPORTE','Suporte','Atendimento comercial e pós-venda');
  INSERT INTO luiza_private.exe_management_audit(actor_id,tenant_id,action) VALUES(p_actor,tid,'create_company');
  RETURN jsonb_build_object('id',tid,'name',company,'slug',v_slug);
 END IF;
 tid:=coalesce(nullif(p_data->>'tenant_id',''),a.tenant_id);
 IF NOT own AND tid<>a.tenant_id THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM public."Tenant" t JOIN public.luiza_preferences p ON p.tenant_id=t.id WHERE t.id=tid AND t."isActive") THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 IF p_action='list_users' THEN
  SELECT coalesce(jsonb_agg(x ORDER BY x.display_name),'[]'::jsonb) INTO result FROM
   (SELECT u.user_id,u.display_name,u.role,u.sector,u.active,u.created_at,au.email,
     EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners po WHERE po.user_id=u.user_id) AS platform_owner
    FROM public.luiza_accounts u JOIN auth.users au ON au.id=u.user_id WHERE u.tenant_id=tid)x;
  RETURN result;
 ELSIF p_action IN ('check_create','attach_user') THEN
  display:=btrim(p_data->>'display_name');r:=p_data->>'role';sec:=nullif(p_data->>'sector','');v_email:=lower(btrim(p_data->>'email'));
  IF display IS NULL OR char_length(display) NOT BETWEEN 2 AND 100 OR display~'[[:cntrl:]]'
   OR r IS NULL OR r NOT IN ('admin','team','client') OR (r='admin' AND NOT own)
   OR (r='team' AND (sec IS NULL OR sec NOT IN ('FINANCEIRO','TECNICO','SUPORTE'))) OR (r<>'team' AND sec IS NOT NULL)
   OR v_email IS NULL OR char_length(v_email)>254 OR v_email!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
   THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  provision:=(p_data->>'provision_id')::uuid;
  IF provision IS NULL THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  IF p_action='check_create' THEN
   SELECT u.id INTO uid FROM auth.users u WHERE lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_tenant_id'=tid AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text;
   IF FOUND THEN RETURN jsonb_build_object('allowed',true,'user_id',uid);END IF;
   IF EXISTS(SELECT 1 FROM auth.users u WHERE lower(u.email)=v_email) THEN RAISE EXCEPTION 'EXE_EMAIL_EXISTS';END IF;
   RETURN jsonb_build_object('allowed',true);
  END IF;
  uid:=(p_data->>'user_id')::uuid;
  IF NOT EXISTS(SELECT 1 FROM auth.users u WHERE u.id=uid AND lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_tenant_id'=tid AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text) THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('exe-login:'||uid::text,0));
  SELECT * INTO target FROM public.luiza_accounts WHERE user_id=uid;
  IF FOUND THEN
   IF target.tenant_id<>tid OR target.role<>r OR target.sector IS DISTINCT FROM sec OR target.display_name<>display OR NOT target.active THEN RAISE EXCEPTION 'EXE_EMAIL_EXISTS';END IF;
   RETURN jsonb_build_object('user_id',uid,'email',v_email,'display_name',display,'role',r,'sector',sec,'active',true);
  END IF;
  INSERT INTO public.luiza_accounts(user_id,tenant_id,display_name,role,sector,active) VALUES(uid,tid,display,r,sec,true);
  INSERT INTO luiza_private.exe_management_audit(actor_id,tenant_id,action,target_id) VALUES(p_actor,tid,'create_user',uid);
  RETURN jsonb_build_object('user_id',uid,'email',v_email,'display_name',display,'role',r,'sector',sec,'active',true);
 ELSIF p_action='update_user' THEN
  uid:=(p_data->>'user_id')::uuid;
  SELECT * INTO target FROM public.luiza_accounts WHERE user_id=uid AND tenant_id=tid FOR UPDATE;
  IF NOT FOUND OR uid=p_actor OR EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners WHERE user_id=uid) OR (target.role='admin' AND NOT own) THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  display:=btrim(p_data->>'display_name');sec:=nullif(p_data->>'sector','');
  IF jsonb_typeof(p_data->'active') IS DISTINCT FROM 'boolean' OR display IS NULL OR char_length(display) NOT BETWEEN 2 AND 100 OR display~'[[:cntrl:]]'
   OR (target.role='team' AND (sec IS NULL OR sec NOT IN ('FINANCEIRO','TECNICO','SUPORTE'))) OR (target.role<>'team' AND sec IS NOT NULL) THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  v_active:=(p_data->>'active')::boolean;
  UPDATE public.luiza_accounts SET display_name=display,sector=sec,active=v_active WHERE user_id=uid;
  IF NOT v_active OR sec IS DISTINCT FROM target.sector THEN
   UPDATE public.luiza_threads SET assigned_to=NULL,assigned_name=NULL,status=CASE WHEN sector='ATENDIMENTO' THEN 'OPEN' ELSE 'TRANSFERRED' END,ai_paused=(sector<>'ATENDIMENTO'),updated_at=now()
    WHERE tenant_id=tid AND assigned_to=uid AND status NOT IN ('RESOLVED','CLOSED');
   UPDATE luiza_private.wa_outbox o SET state='CANCELLED',last_error='access_changed',lease=NULL,lease_until=NULL,updated_at=now()
    FROM public.luiza_threads t WHERE o.thread_id=t.id AND t.tenant_id=tid AND o.author_id=uid AND o.kind='human' AND o.state='QUEUED';
  END IF;
  INSERT INTO luiza_private.exe_management_audit(actor_id,tenant_id,action,target_id) VALUES(p_actor,tid,'update_user',uid);
  RETURN jsonb_build_object('updated',true);
 END IF;
 RAISE EXCEPTION 'EXE_INVALID';
END $function$;
NOTIFY pgrst,'reload schema';
