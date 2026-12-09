-- Independent platform-owner identity and atomic company/admin onboarding.
CREATE TABLE luiza_private.exe_company_onboarding (
 provision_id uuid PRIMARY KEY, actor_id uuid NOT NULL REFERENCES auth.users(id),
 tenant_id text NOT NULL UNIQUE, company_name text NOT NULL, slug text NOT NULL UNIQUE,
 admin_name text NOT NULL, admin_email text NOT NULL UNIQUE, plan_id uuid,
 user_id uuid UNIQUE REFERENCES auth.users(id), created_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz
);
REVOKE ALL ON luiza_private.exe_company_onboarding FROM PUBLIC,anon,authenticated,service_role;
ALTER TABLE luiza_private.exe_company_onboarding ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION luiza_private.exe_owner() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners o JOIN auth.users u ON u.id=o.user_id WHERE o.user_id=auth.uid() AND u.email_confirmed_at IS NOT NULL AND (u.banned_until IS NULL OR u.banned_until<=now()))
$$;
REVOKE ALL ON FUNCTION luiza_private.exe_owner() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION luiza_private.exe_owner() TO authenticated,service_role;
-- Operational roles must never belong to an active platform-owner identity.
CREATE FUNCTION luiza_private.exe_exclusive_identity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.active AND EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners o WHERE o.user_id=NEW.user_id) THEN RAISE EXCEPTION 'EXE_SEPARATE_IDENTITY' USING ERRCODE='42501';END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION luiza_private.exe_exclusive_identity() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER exe_exclusive_identity BEFORE INSERT OR UPDATE OF active,user_id ON public.luiza_accounts FOR EACH ROW EXECUTE FUNCTION luiza_private.exe_exclusive_identity();
-- Restrictive policies make even accidental operational grants insufficient for the owner.
DO $$
DECLARE tbl text;
BEGIN
 FOREACH tbl IN ARRAY ARRAY['luiza_accounts','luiza_catalog','luiza_coexy_channels','luiza_coexy_events','luiza_events','luiza_knowledge','luiza_messages','luiza_preferences','luiza_sectors','luiza_stock_history','luiza_threads','exe_customers','exe_proposals'] LOOP
  EXECUTE format('CREATE POLICY exe_owner_no_operation ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (NOT luiza_private.exe_owner()) WITH CHECK (NOT luiza_private.exe_owner())',tbl);
 END LOOP;
END $$;
-- Channel identifiers remain tenant scoped. Company administrators manage only their own connection.
DROP POLICY luiza_coexy_insert ON public.luiza_coexy_channels;
DROP POLICY luiza_coexy_update ON public.luiza_coexy_channels;
CREATE POLICY luiza_coexy_insert ON public.luiza_coexy_channels FOR INSERT TO authenticated WITH CHECK(luiza_private.exe_tenant_admin(tenant_id) AND NOT luiza_private.exe_owner());
CREATE POLICY luiza_coexy_update ON public.luiza_coexy_channels FOR UPDATE TO authenticated USING(luiza_private.exe_tenant_admin(tenant_id) AND NOT luiza_private.exe_owner()) WITH CHECK(luiza_private.exe_tenant_admin(tenant_id) AND NOT luiza_private.exe_owner());
CREATE OR REPLACE FUNCTION luiza_private.exe_manage(p_actor uuid, p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE a public.luiza_accounts%ROWTYPE; target public.luiza_accounts%ROWTYPE; own boolean; tid text; company text; v_slug text; display text; r text; sec text; uid uuid; provision uuid; v_email text; v_active boolean; result jsonb; setup luiza_private.exe_company_onboarding%ROWTYPE; chosen_plan uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM auth.users u WHERE u.id=p_actor AND u.email_confirmed_at IS NOT NULL AND (u.banned_until IS NULL OR u.banned_until<=now())) THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 own:=EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners WHERE user_id=p_actor);
 IF NOT own THEN
  SELECT * INTO a FROM public.luiza_accounts WHERE user_id=p_actor AND active;
  IF NOT FOUND THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 END IF;
 IF p_action='access' THEN RETURN jsonb_build_object('owner',own,'admin',own OR a.role='admin','tenant_id',CASE WHEN own THEN NULL ELSE a.tenant_id END);END IF;
 IF NOT own AND a.role<>'admin' THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 IF p_action='list_companies' THEN
  IF NOT own THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  SELECT coalesce(jsonb_agg(x ORDER BY x.name),'[]'::jsonb) INTO result FROM
  (SELECT t.id,t.name,t.slug,t."isActive" AS active,t."createdAt" AS created_at,
    (SELECT count(*) FROM public.luiza_accounts u WHERE u.tenant_id=t.id AND u.active AND u.role IN ('admin','team')) AS users,
    (SELECT count(*) FROM public.luiza_accounts u WHERE u.tenant_id=t.id AND u.role='admin' AND u.active) AS admins
   FROM public."Tenant" t WHERE EXISTS(SELECT 1 FROM public.exe_company_plans p WHERE p.tenant_id=t.id) OR EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.id))x;
  RETURN result;

 ELSIF p_action IN ('prepare_company','finish_company') THEN
  IF NOT own THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  provision:=(p_data->>'provision_id')::uuid;
  company:=btrim(p_data->>'name');v_slug:=lower(btrim(p_data->>'slug'));display:=btrim(p_data->>'display_name');v_email:=lower(btrim(p_data->>'email'));chosen_plan:=nullif(p_data->>'plan_id','')::uuid;
  IF provision IS NULL OR company IS NULL OR char_length(company) NOT BETWEEN 2 AND 120 OR company~'[[:cntrl:]]' OR v_slug IS NULL OR v_slug!~'^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$' OR display IS NULL OR char_length(display) NOT BETWEEN 2 AND 100 OR display~'[[:cntrl:]]' OR v_email IS NULL OR char_length(v_email)>254 OR v_email!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  IF chosen_plan IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.exe_plans WHERE id=chosen_plan AND active) THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('exe-company:'||v_slug,0));
  PERFORM pg_advisory_xact_lock(hashtextextended('exe-onboarding-email:'||v_email,0));
  SELECT * INTO setup FROM luiza_private.exe_company_onboarding WHERE provision_id=provision FOR UPDATE;
  IF FOUND THEN
   IF setup.actor_id<>p_actor OR setup.company_name<>company OR setup.slug<>v_slug OR setup.admin_name<>display OR setup.admin_email<>v_email OR setup.plan_id IS DISTINCT FROM chosen_plan THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  ELSE
   IF p_action<>'prepare_company' THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
   IF EXISTS(SELECT 1 FROM public."Tenant" t WHERE lower(t.slug)=v_slug) OR EXISTS(SELECT 1 FROM luiza_private.exe_company_onboarding o WHERE o.slug=v_slug) THEN RAISE EXCEPTION 'EXE_SLUG_EXISTS';END IF;
   IF EXISTS(SELECT 1 FROM auth.users u WHERE lower(u.email)=v_email) OR EXISTS(SELECT 1 FROM luiza_private.exe_company_onboarding o WHERE o.admin_email=v_email) THEN RAISE EXCEPTION 'EXE_EMAIL_EXISTS';END IF;
   INSERT INTO luiza_private.exe_company_onboarding(provision_id,actor_id,tenant_id,company_name,slug,admin_name,admin_email,plan_id)
    VALUES(provision,p_actor,gen_random_uuid()::text,company,v_slug,display,v_email,chosen_plan) RETURNING * INTO setup;
  END IF;
  tid:=setup.tenant_id;
  IF setup.user_id IS NOT NULL THEN RETURN jsonb_build_object('id',tid,'name',company,'slug',v_slug,'user_id',setup.user_id,'completed',true);END IF;
  IF p_action='prepare_company' THEN
   SELECT u.id INTO uid FROM auth.users u WHERE lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_tenant_id'=tid AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text;
   IF uid IS NULL AND EXISTS(SELECT 1 FROM auth.users u WHERE lower(u.email)=v_email) THEN RAISE EXCEPTION 'EXE_EMAIL_EXISTS';END IF;
   RETURN jsonb_build_object('id',tid,'user_id',uid,'completed',false);
  END IF;
  uid:=(p_data->>'user_id')::uuid;
  IF uid IS NULL OR NOT EXISTS(SELECT 1 FROM auth.users u WHERE u.id=uid AND lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_tenant_id'=tid AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text) OR EXISTS(SELECT 1 FROM public.luiza_accounts WHERE user_id=uid) OR EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners WHERE user_id=uid) THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
  INSERT INTO public."Tenant"(id,name,slug,"isActive","updatedAt") VALUES(tid,company,v_slug,true,now());
  INSERT INTO public.luiza_preferences(tenant_id,company_name,assistant_name,assistant_title,greeting_policy,ai_enabled,auto_web_enabled,auto_site_enabled,auto_whatsapp_enabled)
   VALUES(tid,company,'Assistente','Atendimento','Cumprimente naturalmente, use o nome configurado e responda ao assunto. Se perguntarem, informe que o atendimento é automatizado.',false,false,false,false);
  INSERT INTO public.luiza_sectors(tenant_id,code,label,description) VALUES
   (tid,'ATENDIMENTO','Atendimento inicial','Triagem e automação'),(tid,'FINANCEIRO','Financeiro','Pagamentos e cobranças'),(tid,'TECNICO','Técnico','Instalação e suporte técnico'),(tid,'SUPORTE','Suporte','Atendimento comercial e pós-venda');
  INSERT INTO public.exe_company_plans(tenant_id,plan_id,status) VALUES(tid,chosen_plan,'SETUP');
  INSERT INTO public.luiza_accounts(user_id,tenant_id,display_name,role,sector,active) VALUES(uid,tid,display,'admin',NULL,true);
  UPDATE luiza_private.exe_company_onboarding SET user_id=uid,completed_at=now() WHERE provision_id=provision;
  INSERT INTO luiza_private.exe_management_audit(actor_id,tenant_id,action,target_id) VALUES(p_actor,tid,'create_company_with_admin',uid);
  RETURN jsonb_build_object('id',tid,'name',company,'slug',v_slug,'user_id',uid,'completed',true);
 ELSIF p_action='create_company' THEN
  RAISE EXCEPTION 'EXE_ADMIN_REQUIRED';
 END IF;
 tid:=coalesce(nullif(p_data->>'tenant_id',''),a.tenant_id);
 IF tid IS NULL OR (NOT own AND tid<>a.tenant_id) THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 IF NOT EXISTS(SELECT 1 FROM public."Tenant" t JOIN public.luiza_preferences p ON p.tenant_id=t.id WHERE t.id=tid AND t."isActive") THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
 IF p_action='list_users' THEN
  SELECT coalesce(jsonb_agg(x ORDER BY x.display_name),'[]'::jsonb) INTO result FROM
   (SELECT u.user_id,u.display_name,u.role,u.sector,u.active,u.created_at,au.email,
     EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners po WHERE po.user_id=u.user_id) AS platform_owner
    FROM public.luiza_accounts u JOIN auth.users au ON au.id=u.user_id WHERE u.tenant_id=tid AND (NOT own OR u.role='admin') AND NOT EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners po WHERE po.user_id=u.user_id))x;
  RETURN result;
 ELSIF p_action IN ('check_create','attach_user') THEN
  display:=btrim(p_data->>'display_name');r:=p_data->>'role';sec:=nullif(p_data->>'sector','');v_email:=lower(btrim(p_data->>'email'));
  IF display IS NULL OR char_length(display) NOT BETWEEN 2 AND 100 OR display~'[[:cntrl:]]'
   OR r IS NULL OR r NOT IN ('admin','team','client') OR (own AND r<>'admin') OR (NOT own AND r='admin')
   OR (r='team' AND (sec IS NULL OR sec NOT IN ('FINANCEIRO','TECNICO','SUPORTE'))) OR (r<>'team' AND sec IS NOT NULL)
   OR v_email IS NULL OR char_length(v_email)>254 OR v_email!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
   THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  provision:=(p_data->>'provision_id')::uuid;
  IF provision IS NULL THEN RAISE EXCEPTION 'EXE_INVALID';END IF;
  IF r='admin' THEN
   PERFORM pg_advisory_xact_lock(hashtextextended('exe-first-admin:'||tid,0));
   IF EXISTS(SELECT 1 FROM public.luiza_accounts x JOIN auth.users u ON u.id=x.user_id WHERE x.tenant_id=tid AND x.role='admin' AND NOT EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners o WHERE o.user_id=x.user_id) AND NOT (lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text)) THEN RAISE EXCEPTION 'EXE_ADMIN_EXISTS';END IF;
  END IF;
  IF p_action='check_create' THEN
   IF r='team' AND (SELECT count(*) FROM public.luiza_accounts x WHERE x.tenant_id=tid AND x.role='team' AND x.active)>=5 AND NOT EXISTS(SELECT 1 FROM public.luiza_accounts x JOIN auth.users u ON u.id=x.user_id WHERE x.tenant_id=tid AND x.role='team' AND x.active AND lower(u.email)=v_email AND u.raw_app_meta_data->>'exe_provision_id'=provision::text AND u.raw_app_meta_data->>'exe_actor_id'=p_actor::text) THEN RAISE EXCEPTION 'EXE_TEAM_LIMIT'; END IF;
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
  IF NOT FOUND OR uid=p_actor OR EXISTS(SELECT 1 FROM luiza_private.exe_platform_owners WHERE user_id=uid) OR (target.role='admin' AND NOT own) OR (own AND target.role<>'admin') THEN RAISE EXCEPTION 'EXE_DENIED' USING ERRCODE='42501';END IF;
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

REVOKE ALL ON FUNCTION public.exe_manage(uuid,text,jsonb),luiza_private.exe_manage(uuid,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.exe_manage(uuid,text,jsonb),luiza_private.exe_manage(uuid,text,jsonb) TO service_role;
NOTIFY pgrst,'reload schema';
