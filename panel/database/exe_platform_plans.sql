-- Commercial catalog and platform administration, not tenant operations.
CREATE TABLE public.exe_plans(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 slug text UNIQUE NOT NULL CHECK(slug ~ '^[a-z0-9][a-z0-9-]{1,49}$'),
 name text NOT NULL CHECK(char_length(btrim(name)) BETWEEN 2 AND 80),
 summary text NOT NULL DEFAULT '' CHECK(char_length(summary)<=600),
 monthly_price numeric(10,2) NOT NULL CHECK(monthly_price>=0),
 monthly_replies integer NOT NULL CHECK(monthly_replies BETWEEN 1 AND 1000000),
 features text[] NOT NULL DEFAULT '{}' CHECK(cardinality(features)<=16 AND char_length(array_to_string(features,' '))<=1600),
 featured boolean NOT NULL DEFAULT false,
 active boolean NOT NULL DEFAULT false,
 display_order integer NOT NULL DEFAULT 10 CHECK(display_order BETWEEN 0 AND 10000),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.exe_plans ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.exe_plans FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.exe_plans TO anon,authenticated;
GRANT INSERT(slug,name,summary,monthly_price,monthly_replies,features,featured,active,display_order),UPDATE(slug,name,summary,monthly_price,monthly_replies,features,featured,active,display_order),DELETE ON public.exe_plans TO authenticated;
CREATE POLICY exe_plans_anon_read ON public.exe_plans FOR SELECT TO anon USING(active);
CREATE POLICY exe_plans_user_read ON public.exe_plans FOR SELECT TO authenticated USING(active OR luiza_private.exe_owner());
CREATE POLICY exe_plans_owner_insert ON public.exe_plans FOR INSERT TO authenticated WITH CHECK(luiza_private.exe_owner());
CREATE POLICY exe_plans_owner_update ON public.exe_plans FOR UPDATE TO authenticated USING(luiza_private.exe_owner()) WITH CHECK(luiza_private.exe_owner());
CREATE POLICY exe_plans_owner_delete ON public.exe_plans FOR DELETE TO authenticated USING(luiza_private.exe_owner());
CREATE TABLE public.exe_platform_costs(
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 model text NOT NULL DEFAULT 'gpt-4o-mini',
 input_usd_m numeric(12,6) NOT NULL CHECK(input_usd_m>=0),
 output_usd_m numeric(12,6) NOT NULL CHECK(output_usd_m>=0),
 usd_brl numeric(8,4) NOT NULL CHECK(usd_brl>0),
 input_tokens integer NOT NULL CHECK(input_tokens BETWEEN 1 AND 2000000),
 output_tokens integer NOT NULL CHECK(output_tokens BETWEEN 1 AND 2000000),
 coexy_monthly numeric(12,2) CHECK(coexy_monthly>=0),
 coexy_reserve numeric(12,2) NOT NULL CHECK(coexy_reserve>=0),
 meta_service numeric(10,5) NOT NULL CHECK(meta_service>=0),
 meta_free integer NOT NULL CHECK(meta_free>=0),
 overhead_brl numeric(12,2) NOT NULL CHECK(overhead_brl>=0),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.exe_platform_costs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.exe_platform_costs FROM PUBLIC,anon,authenticated;
GRANT SELECT,UPDATE ON public.exe_platform_costs TO authenticated;
CREATE POLICY exe_costs_owner_read ON public.exe_platform_costs FOR SELECT TO authenticated USING(luiza_private.exe_owner());
CREATE POLICY exe_costs_owner_update ON public.exe_platform_costs FOR UPDATE TO authenticated USING(luiza_private.exe_owner()) WITH CHECK(luiza_private.exe_owner());
CREATE TABLE public.exe_company_plans(
 tenant_id text PRIMARY KEY REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 plan_id uuid REFERENCES public.exe_plans(id) ON DELETE RESTRICT,
 is_test boolean NOT NULL DEFAULT false,
 status text NOT NULL DEFAULT 'SETUP' CHECK(status IN ('SETUP','ACTIVE','PAUSED')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.exe_company_plans ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.exe_company_plans FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.exe_company_plans TO authenticated;
CREATE POLICY exe_company_plans_read ON public.exe_company_plans FOR SELECT TO authenticated USING(luiza_private.exe_owner() OR luiza_private.role_for(tenant_id)='admin');
CREATE POLICY exe_company_plans_insert ON public.exe_company_plans FOR INSERT TO authenticated WITH CHECK(luiza_private.exe_owner());
CREATE POLICY exe_company_plans_update ON public.exe_company_plans FOR UPDATE TO authenticated USING(luiza_private.exe_owner()) WITH CHECK(luiza_private.exe_owner());
INSERT INTO public.exe_plans(slug,name,summary,monthly_price,monthly_replies,features,featured,active,display_order) VALUES
 ('essencial','Essencial','Para empresas que estão iniciando o atendimento inteligente.',249.90,1000,ARRAY['1 número de WhatsApp conectado','1 administrador + até 5 atendentes','CRM e histórico de conversas','IA personalizada com base de conhecimento','Propostas e transferência para setores'],false,true,10),
 ('profissional','Profissional','Para equipes com rotina comercial e maior volume de conversas.',399.90,3000,ARRAY['1 número de WhatsApp conectado','1 administrador + até 5 atendentes','Tudo do Essencial','Mais capacidade de respostas IA','Fluxo comercial com encaminhamento ao Financeiro'],true,true,20),
 ('empresarial','Empresarial','Para operações com maior demanda de atendimento.',699.90,6000,ARRAY['1 número de WhatsApp conectado','1 administrador + até 5 atendentes','Tudo do Profissional','Maior volume mensal de respostas IA','Implantação e configuração sob consulta'],false,true,30);
-- USD/BRL is a budgeting assumption, Coexy exact amount deliberately null.
INSERT INTO public.exe_platform_costs(model,input_usd_m,output_usd_m,usd_brl,input_tokens,output_tokens,coexy_monthly,coexy_reserve,meta_service,meta_free,overhead_brl)
 VALUES('gpt-4o-mini',0.15,0.60,5.50,8000,400,NULL,100,0.035,1000,30);
INSERT INTO public.exe_company_plans(tenant_id,is_test,status) SELECT t.id,true,'ACTIVE' FROM public."Tenant" t JOIN public.luiza_preferences p ON p.tenant_id=t.id WHERE t.slug='default' AND lower(p.company_name) LIKE '%pelissar%' ON CONFLICT DO NOTHING;
-- Database-level limit also covers direct REST writes and concurrent requests.
CREATE FUNCTION luiza_private.exe_team_limit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NEW.role='team' AND NEW.active THEN
  IF TG_OP='UPDATE' AND OLD.role='team' AND OLD.active AND OLD.tenant_id=NEW.tenant_id THEN RETURN NEW;END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('exe-team-seats:'||NEW.tenant_id,0));
  IF (SELECT count(*) FROM public.luiza_accounts a WHERE a.tenant_id=NEW.tenant_id AND a.role='team' AND a.active AND a.user_id<>NEW.user_id)>=5 THEN
   RAISE EXCEPTION 'EXE_TEAM_LIMIT' USING ERRCODE='23514';
  END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION luiza_private.exe_team_limit() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER exe_team_limit BEFORE INSERT OR UPDATE OF role,active,tenant_id ON public.luiza_accounts FOR EACH ROW EXECUTE FUNCTION luiza_private.exe_team_limit();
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
