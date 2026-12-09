-- Luiza v2: independent web customer service, keeping the legacy NEXUS tables.
-- Only the dedicated Pelissar IA database.
CREATE SCHEMA IF NOT EXISTS luiza_private;
REVOKE ALL ON SCHEMA luiza_private FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA luiza_private TO authenticated, service_role;

CREATE TABLE public.luiza_accounts (
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 2 AND 100),
 role text NOT NULL CHECK (role IN ('admin','team','client')),
 sector text CHECK (sector IN ('FINANCEIRO','TECNICO','SUPORTE')),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((role='team') = (sector IS NOT NULL))
);
CREATE INDEX luiza_accounts_tenant_idx ON public.luiza_accounts(tenant_id,role,sector);
CREATE TABLE public.luiza_sectors (
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 code text NOT NULL CHECK (code IN ('ATENDIMENTO','FINANCEIRO','TECNICO','SUPORTE')),
 label text NOT NULL, description text NOT NULL DEFAULT '',
 PRIMARY KEY(tenant_id,code)
);
CREATE TABLE public.luiza_catalog (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK (kind IN ('product','service')),
 name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 160),
 sku text NOT NULL DEFAULT '', category text NOT NULL DEFAULT '',
 description text NOT NULL DEFAULT '', details text NOT NULL DEFAULT '',
 price numeric(12,2) CHECK (price>=0),
 stock integer CHECK (stock>=0),
 lead_time text NOT NULL DEFAULT '',
 sector text NOT NULL DEFAULT 'SUPORTE',
 active boolean NOT NULL DEFAULT true,
 updated_at timestamptz NOT NULL DEFAULT now(),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(tenant_id,sector) REFERENCES public.luiza_sectors(tenant_id,code),
 CHECK (kind='product' OR stock IS NULL)
);
CREATE INDEX luiza_catalog_tenant_idx ON public.luiza_catalog(tenant_id,kind,active);
CREATE UNIQUE INDEX luiza_catalog_sku_unique ON public.luiza_catalog(tenant_id,lower(sku)) WHERE sku<>'';
CREATE TABLE public.luiza_knowledge (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 180),
 content text NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 12000),
 active boolean NOT NULL DEFAULT true,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX luiza_knowledge_tenant_idx ON public.luiza_knowledge(tenant_id,active);
CREATE TABLE public.luiza_preferences (
 tenant_id text PRIMARY KEY REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 company_name text NOT NULL DEFAULT 'Pelissar Software',
 tone text NOT NULL DEFAULT 'Natural, acolhedora, objetiva; português do Brasil. Não repita saudações a cada mensagem.',
 instructions text NOT NULL DEFAULT '',
 ai_enabled boolean NOT NULL DEFAULT false,
 auto_web_enabled boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (NOT auto_web_enabled OR ai_enabled)
);
CREATE TABLE public.luiza_threads (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 customer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 customer_name text NOT NULL, phone text,
 subject text NOT NULL CHECK(char_length(subject) BETWEEN 1 AND 200),
 channel text NOT NULL DEFAULT 'web' CHECK(channel IN ('web','whatsapp')),
 sector text NOT NULL DEFAULT 'ATENDIMENTO',
 status text NOT NULL DEFAULT 'NEW' CHECK(status IN ('NEW','OPEN','WAITING','TRANSFERRED','RESOLVED','CLOSED')),
 assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 ai_paused boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(tenant_id,sector) REFERENCES public.luiza_sectors(tenant_id,code)
);
CREATE INDEX luiza_threads_queue_idx ON public.luiza_threads(tenant_id,sector,status,updated_at DESC);
CREATE INDEX luiza_threads_client_idx ON public.luiza_threads(customer_id,updated_at DESC);
CREATE TABLE public.luiza_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 thread_id uuid NOT NULL REFERENCES public.luiza_threads(id) ON DELETE CASCADE,
 author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 author_name text NOT NULL, author_sector text,
 author_role text NOT NULL CHECK(author_role IN ('client','team','admin','ai','system')),
 body text NOT NULL CHECK(char_length(trim(body)) BETWEEN 1 AND 6000),
 internal boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX luiza_messages_thread_idx ON public.luiza_messages(thread_id,created_at DESC,id);
CREATE TABLE public.luiza_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 thread_id uuid NOT NULL REFERENCES public.luiza_threads(id) ON DELETE CASCADE,
 actor_name text NOT NULL, event_type text NOT NULL,
 detail text NOT NULL DEFAULT '',
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX luiza_events_thread_idx ON public.luiza_events(thread_id,created_at DESC);
CREATE TABLE public.luiza_stock_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 product_id uuid NOT NULL REFERENCES public.luiza_catalog(id) ON DELETE RESTRICT,
 actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
 actor_name text NOT NULL, previous_stock integer, new_stock integer,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX luiza_stock_tenant_idx ON public.luiza_stock_history(tenant_id,created_at DESC);
CREATE TABLE luiza_private.ai_requests (
 source_id uuid PRIMARY KEY REFERENCES public.luiza_messages(id) ON DELETE CASCADE,
 thread_id uuid NOT NULL REFERENCES public.luiza_threads(id) ON DELETE CASCADE,
 state text NOT NULL DEFAULT 'RUNNING' CHECK(state IN ('RUNNING','DONE','FAILED')),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE luiza_private.ai_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON luiza_private.ai_requests FROM PUBLIC, anon, authenticated, service_role;

-- Existing explicitly authorized administrators only; no new public self-signup authorization.
INSERT INTO public.luiza_accounts(user_id,tenant_id,display_name,role)
SELECT m.user_id,m.tenant_id,coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'),''),'Lucas Pelissar'),'admin'
FROM public.pelissar_panel_members m JOIN auth.users u ON u.id=m.user_id
JOIN public."Tenant" t ON t.id=m.tenant_id WHERE t.slug='default' AND t."isActive"
ON CONFLICT(user_id) DO NOTHING;
INSERT INTO public.luiza_sectors(tenant_id,code,label,description)
SELECT t.id,v.code,v.label,v.description FROM public."Tenant" t
CROSS JOIN (VALUES ('ATENDIMENTO','Atendimento','Fila inicial da Luiza'),('FINANCEIRO','Financeiro','Pagamentos e cobranças'),('TECNICO','Técnico','Diagnóstico e assistência técnica'),('SUPORTE','Suporte','Dúvidas e pós-venda')) v(code,label,description)
WHERE t.slug='default' ON CONFLICT DO NOTHING;
INSERT INTO public.luiza_preferences(tenant_id) SELECT id FROM public."Tenant" WHERE slug='default' ON CONFLICT DO NOTHING;

-- All public tables protected. Explicit grants, no direct chat writes.
DO $$ DECLARE n text; BEGIN
 FOREACH n IN ARRAY ARRAY['luiza_accounts','luiza_sectors','luiza_catalog','luiza_knowledge','luiza_preferences','luiza_threads','luiza_messages','luiza_events','luiza_stock_history'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',n);
  EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated, service_role',n);
  EXECUTE format('GRANT SELECT ON public.%I TO authenticated',n);
 END LOOP;
END $$;
GRANT INSERT,UPDATE ON public.luiza_accounts TO authenticated;
GRANT INSERT,UPDATE ON public.luiza_catalog,public.luiza_knowledge TO authenticated;
GRANT UPDATE (company_name,tone,instructions,ai_enabled,auto_web_enabled,updated_at) ON public.luiza_preferences TO authenticated;
-- Server-side AI uses service key only for read access; mutations through narrowly scoped RPC.
GRANT SELECT ON public.luiza_threads,public.luiza_messages,public.luiza_catalog,public.luiza_knowledge,public.luiza_preferences TO service_role;

CREATE POLICY luiza_account_read ON public.luiza_accounts FOR SELECT TO authenticated USING (
 user_id=(SELECT auth.uid()) OR EXISTS(SELECT 1 FROM public.pelissar_panel_members m WHERE m.user_id=(SELECT auth.uid()) AND m.tenant_id=luiza_accounts.tenant_id)
);
CREATE POLICY luiza_account_insert ON public.luiza_accounts FOR INSERT TO authenticated WITH CHECK (
 role IN ('team','client') AND EXISTS(SELECT 1 FROM public.pelissar_panel_members m WHERE m.user_id=(SELECT auth.uid()) AND m.tenant_id=luiza_accounts.tenant_id)
);
CREATE POLICY luiza_account_update ON public.luiza_accounts FOR UPDATE TO authenticated USING (
 role IN ('team','client') AND EXISTS(SELECT 1 FROM public.pelissar_panel_members m WHERE m.user_id=(SELECT auth.uid()) AND m.tenant_id=luiza_accounts.tenant_id)
) WITH CHECK (
 role IN ('team','client') AND EXISTS(SELECT 1 FROM public.pelissar_panel_members m WHERE m.user_id=(SELECT auth.uid()) AND m.tenant_id=luiza_accounts.tenant_id)
);
-- These helpers are invoker functions; the accounts policy does not call them.
CREATE FUNCTION luiza_private.role_for(p_tenant text) RETURNS text LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT a.role FROM public.luiza_accounts a WHERE a.user_id=(SELECT auth.uid()) AND a.tenant_id=p_tenant AND a.active
$$;
CREATE FUNCTION luiza_private.sector_for(p_tenant text) RETURNS text LANGUAGE sql STABLE SECURITY INVOKER SET search_path='' AS $$
 SELECT a.sector FROM public.luiza_accounts a WHERE a.user_id=(SELECT auth.uid()) AND a.tenant_id=p_tenant AND a.active
$$;
REVOKE ALL ON FUNCTION luiza_private.role_for(text),luiza_private.sector_for(text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.role_for(text),luiza_private.sector_for(text) TO authenticated;

CREATE POLICY luiza_sectors_read ON public.luiza_sectors FOR SELECT TO authenticated USING (luiza_private.role_for(tenant_id) IS NOT NULL);
CREATE POLICY luiza_catalog_read ON public.luiza_catalog FOR SELECT TO authenticated USING (luiza_private.role_for(tenant_id) IN ('admin','team'));
CREATE POLICY luiza_catalog_insert ON public.luiza_catalog FOR INSERT TO authenticated WITH CHECK(luiza_private.role_for(tenant_id)='admin');
CREATE POLICY luiza_catalog_update ON public.luiza_catalog FOR UPDATE TO authenticated USING(luiza_private.role_for(tenant_id)='admin') WITH CHECK(luiza_private.role_for(tenant_id)='admin');
CREATE POLICY luiza_knowledge_read ON public.luiza_knowledge FOR SELECT TO authenticated USING (luiza_private.role_for(tenant_id) IN ('admin','team'));
CREATE POLICY luiza_knowledge_insert ON public.luiza_knowledge FOR INSERT TO authenticated WITH CHECK(luiza_private.role_for(tenant_id)='admin');
CREATE POLICY luiza_knowledge_update ON public.luiza_knowledge FOR UPDATE TO authenticated USING(luiza_private.role_for(tenant_id)='admin') WITH CHECK(luiza_private.role_for(tenant_id)='admin');
CREATE POLICY luiza_prefs_read ON public.luiza_preferences FOR SELECT TO authenticated USING (luiza_private.role_for(tenant_id) IN ('admin','team'));
CREATE POLICY luiza_prefs_update ON public.luiza_preferences FOR UPDATE TO authenticated USING(luiza_private.role_for(tenant_id)='admin') WITH CHECK(luiza_private.role_for(tenant_id)='admin');
CREATE POLICY luiza_thread_read ON public.luiza_threads FOR SELECT TO authenticated USING (
 luiza_private.role_for(tenant_id)='admin'
 OR (luiza_private.role_for(tenant_id)='team' AND sector=luiza_private.sector_for(tenant_id))
 OR (luiza_private.role_for(tenant_id)='client' AND customer_id=(SELECT auth.uid()))
);
CREATE POLICY luiza_message_read ON public.luiza_messages FOR SELECT TO authenticated USING (
 EXISTS(SELECT 1 FROM public.luiza_threads t WHERE t.id=luiza_messages.thread_id AND (NOT luiza_messages.internal OR luiza_private.role_for(t.tenant_id) IN ('admin','team')))
);
CREATE POLICY luiza_events_read ON public.luiza_events FOR SELECT TO authenticated USING (
 EXISTS(SELECT 1 FROM public.luiza_threads t WHERE t.id=luiza_events.thread_id AND luiza_private.role_for(t.tenant_id) IN ('admin','team'))
);
CREATE POLICY luiza_stock_read ON public.luiza_stock_history FOR SELECT TO authenticated USING(luiza_private.role_for(tenant_id)='admin');

-- Audit inventory adjustments (trusted trigger only, no client callable function).
CREATE FUNCTION luiza_private.stock_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE actor public.luiza_accounts%ROWTYPE;
BEGIN
 IF NEW.kind='product' AND (TG_OP='INSERT' OR NEW.stock IS DISTINCT FROM OLD.stock) THEN
  SELECT * INTO actor FROM public.luiza_accounts WHERE user_id=auth.uid() AND tenant_id=NEW.tenant_id AND active;
  IF actor.role IS DISTINCT FROM 'admin' THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
  INSERT INTO public.luiza_stock_history(tenant_id,product_id,actor_id,actor_name,previous_stock,new_stock)
  VALUES(NEW.tenant_id,NEW.id,actor.user_id,actor.display_name,CASE WHEN TG_OP='INSERT' THEN NULL ELSE OLD.stock END,NEW.stock);
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION luiza_private.stock_audit() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER luiza_stock_audit AFTER INSERT OR UPDATE OF stock ON public.luiza_catalog FOR EACH ROW EXECUTE FUNCTION luiza_private.stock_audit();

-- Atomic chat commands live outside exposed schemas. Check the real actor and tenant each time.
CREATE FUNCTION luiza_private.open_thread(p_subject text,p_body text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.luiza_accounts%ROWTYPE; t uuid;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'authentication required' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=auth.uid() AND active AND role='client';
 IF NOT FOUND THEN RAISE EXCEPTION 'client only' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(a.user_id::text,0));
 IF p_subject IS NULL OR p_body IS NULL OR char_length(trim(p_subject)) NOT BETWEEN 1 AND 200 OR char_length(trim(p_body)) NOT BETWEEN 1 AND 6000 THEN RAISE EXCEPTION 'invalid subject or message'; END IF;
 IF (SELECT count(*) FROM public.luiza_threads WHERE customer_id=a.user_id AND created_at>now()-interval '1 hour')>=10 THEN RAISE EXCEPTION 'limite de novos atendimentos'; END IF;
 INSERT INTO public.luiza_threads(tenant_id,customer_id,customer_name,subject) VALUES(a.tenant_id,a.user_id,a.display_name,trim(p_subject)) RETURNING id INTO t;
 INSERT INTO public.luiza_messages(thread_id,author_id,author_name,author_role,body) VALUES(t,a.user_id,a.display_name,'client',trim(p_body));
 RETURN t;
END $$;
CREATE FUNCTION luiza_private.send_message(p_thread uuid,p_body text,p_internal boolean DEFAULT false) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.luiza_accounts%ROWTYPE; t public.luiza_threads%ROWTYPE; msg uuid;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'authentication required' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=auth.uid() AND active;
 IF NOT FOUND THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread AND tenant_id=a.tenant_id FOR UPDATE;
 IF NOT FOUND OR NOT (a.role='admin' OR (a.role='team' AND a.sector=t.sector) OR (a.role='client' AND t.customer_id=a.user_id)) THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 IF t.channel<>'web' THEN RAISE EXCEPTION 'WhatsApp provider not connected'; END IF;
 IF t.status IN ('CLOSED','RESOLVED') THEN RAISE EXCEPTION 'atendimento encerrado'; END IF;
 IF p_body IS NULL OR char_length(trim(p_body)) NOT BETWEEN 1 AND 6000 OR p_internal IS NULL OR (p_internal AND a.role='client') THEN RAISE EXCEPTION 'invalid message' USING ERRCODE='42501'; END IF;
 IF a.role='client' AND (SELECT count(*) FROM public.luiza_messages WHERE author_id=a.user_id AND created_at>now()-interval '1 hour')>=60 THEN RAISE EXCEPTION 'limite de mensagens'; END IF;
 INSERT INTO public.luiza_messages(thread_id,author_id,author_name,author_sector,author_role,body,internal)
 VALUES(t.id,a.user_id,a.display_name,CASE WHEN a.role='client' THEN NULL ELSE coalesce(a.sector,CASE WHEN t.sector='ATENDIMENTO' THEN 'ADMINISTRACAO' ELSE t.sector END) END,a.role,trim(p_body),p_internal) RETURNING id INTO msg;
 UPDATE public.luiza_threads SET updated_at=now(),status=CASE WHEN p_internal THEN status WHEN a.role='client' THEN 'OPEN' ELSE 'WAITING' END,ai_paused=CASE WHEN a.role<>'client' AND NOT p_internal THEN true ELSE ai_paused END WHERE id=t.id;
 RETURN msg;
END $$;
CREATE FUNCTION luiza_private.route_thread(p_thread uuid,p_action text,p_sector text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE a public.luiza_accounts%ROWTYPE; t public.luiza_threads%ROWTYPE; detail text;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'authentication required' USING ERRCODE='42501'; END IF;
 SELECT * INTO a FROM public.luiza_accounts WHERE user_id=auth.uid() AND active AND role IN ('admin','team');
 IF NOT FOUND THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread AND tenant_id=a.tenant_id FOR UPDATE;
 IF NOT FOUND OR (a.role='team' AND a.sector IS DISTINCT FROM t.sector) THEN RAISE EXCEPTION 'not authorized' USING ERRCODE='42501'; END IF;
 IF p_action='transfer' AND p_sector IN ('FINANCEIRO','TECNICO','SUPORTE') THEN
  IF t.status IN ('RESOLVED','CLOSED') THEN RAISE EXCEPTION 'atendimento encerrado'; END IF;
  UPDATE public.luiza_threads SET sector=p_sector,assigned_to=NULL,status='TRANSFERRED',ai_paused=true,updated_at=now() WHERE id=t.id;
  detail:=t.sector||' → '||p_sector;
 ELSIF p_action='claim' AND t.status NOT IN ('RESOLVED','CLOSED') THEN
  UPDATE public.luiza_threads SET assigned_to=a.user_id,status='OPEN',ai_paused=true,updated_at=now() WHERE id=t.id; detail:='Atendimento assumido';
 ELSIF p_action='resolve' AND t.status NOT IN ('RESOLVED','CLOSED') THEN
  UPDATE public.luiza_threads SET status='RESOLVED',ai_paused=true,updated_at=now() WHERE id=t.id; detail:='Atendimento resolvido';
 ELSIF p_action='reopen' AND t.status IN ('RESOLVED','CLOSED') THEN
  UPDATE public.luiza_threads SET status='OPEN',ai_paused=true,updated_at=now() WHERE id=t.id; detail:='Atendimento reaberto';
 ELSIF p_action='resume_ai' AND a.role='admin' AND t.sector='ATENDIMENTO' AND t.status NOT IN ('RESOLVED','CLOSED') THEN
  UPDATE public.luiza_threads SET ai_paused=false,assigned_to=NULL,updated_at=now() WHERE id=t.id; detail:='Luiza reativada';
 ELSE RAISE EXCEPTION 'invalid action';
 END IF;
 INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,a.display_name,p_action,detail);
END $$;
-- Public invoker RPC wrappers; private implementation never exposed as an API schema.
CREATE FUNCTION public.luiza_open_thread(p_subject text,p_body text) RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.open_thread(p_subject,p_body) $$;
CREATE FUNCTION public.luiza_send_message(p_thread uuid,p_body text,p_internal boolean DEFAULT false) RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.send_message(p_thread,p_body,p_internal) $$;
CREATE FUNCTION public.luiza_route_thread(p_thread uuid,p_action text,p_sector text DEFAULT NULL) RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.route_thread(p_thread,p_action,p_sector) $$;
REVOKE ALL ON FUNCTION luiza_private.open_thread(text,text),luiza_private.send_message(uuid,text,boolean),luiza_private.route_thread(uuid,text,text),public.luiza_open_thread(text,text),public.luiza_send_message(uuid,text,boolean),public.luiza_route_thread(uuid,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.open_thread(text,text),luiza_private.send_message(uuid,text,boolean),luiza_private.route_thread(uuid,text,text),public.luiza_open_thread(text,text),public.luiza_send_message(uuid,text,boolean),public.luiza_route_thread(uuid,text,text) TO authenticated;

-- Optional automatic web reply: server-only, one request per incoming message.
-- No direct service-role write to business tables. Fail closed if paused/transferred/new message.
CREATE FUNCTION luiza_private.ai_claim(p_thread uuid,p_user uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE t public.luiza_threads%ROWTYPE; src uuid; inserted uuid;
BEGIN
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread FOR UPDATE;
 IF NOT FOUND OR t.customer_id IS DISTINCT FROM p_user OR t.channel<>'web' OR t.sector<>'ATENDIMENTO' OR t.ai_paused OR t.assigned_to IS NOT NULL OR t.status IN ('RESOLVED','CLOSED') THEN RETURN NULL; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.luiza_accounts a WHERE a.user_id=p_user AND a.tenant_id=t.tenant_id AND a.active AND a.role='client') THEN RETURN NULL; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.tenant_id AND p.ai_enabled AND p.auto_web_enabled) THEN RETURN NULL; END IF;
 SELECT id INTO src FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal ORDER BY created_at DESC,id DESC LIMIT 1;
 IF src IS NULL OR NOT EXISTS(SELECT 1 FROM public.luiza_messages WHERE id=src AND author_role='client' AND created_at>now()-interval '15 minutes') THEN RETURN NULL; END IF;
 INSERT INTO luiza_private.ai_requests(source_id,thread_id) VALUES(src,t.id) ON CONFLICT DO NOTHING RETURNING source_id INTO inserted;
 RETURN inserted;
END $$;
CREATE FUNCTION luiza_private.ai_finish(p_thread uuid,p_source uuid,p_body text,p_sector text DEFAULT NULL) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE t public.luiza_threads%ROWTYPE; latest uuid;
BEGIN
 SELECT * INTO t FROM public.luiza_threads WHERE id=p_thread FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM luiza_private.ai_requests WHERE source_id=p_source AND thread_id=p_thread AND state='RUNNING') THEN RETURN false; END IF;
 SELECT id INTO latest FROM public.luiza_messages WHERE thread_id=t.id AND NOT internal ORDER BY created_at DESC,id DESC LIMIT 1;
 IF p_body IS NULL OR char_length(trim(p_body)) NOT BETWEEN 1 AND 6000 OR (p_sector IS NOT NULL AND p_sector NOT IN ('FINANCEIRO','TECNICO','SUPORTE')) OR latest IS DISTINCT FROM p_source OR t.ai_paused OR t.assigned_to IS NOT NULL OR t.sector<>'ATENDIMENTO' OR t.channel<>'web' OR t.status IN ('RESOLVED','CLOSED') OR NOT EXISTS(SELECT 1 FROM public.luiza_preferences p WHERE p.tenant_id=t.tenant_id AND p.ai_enabled AND p.auto_web_enabled) THEN
  UPDATE luiza_private.ai_requests SET state='FAILED' WHERE source_id=p_source; RETURN false;
 END IF;
 INSERT INTO public.luiza_messages(thread_id,author_name,author_sector,author_role,body) VALUES(t.id,'Luiza','ATENDIMENTO','ai',trim(p_body));
 UPDATE public.luiza_threads SET updated_at=now(),status=CASE WHEN p_sector IS NULL THEN 'WAITING' ELSE 'TRANSFERRED' END,sector=coalesce(p_sector,sector),ai_paused=(p_sector IS NOT NULL) WHERE id=t.id;
 IF p_sector IS NOT NULL THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,'Luiza','transfer','ATENDIMENTO → '||p_sector); END IF;
 UPDATE luiza_private.ai_requests SET state='DONE' WHERE source_id=p_source;
 RETURN true;
END $$;
CREATE FUNCTION public.luiza_ai_claim(p_thread uuid,p_user uuid) RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.ai_claim(p_thread,p_user) $$;
CREATE FUNCTION public.luiza_ai_finish(p_thread uuid,p_source uuid,p_body text,p_sector text DEFAULT NULL) RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.ai_finish(p_thread,p_source,p_body,p_sector) $$;
REVOKE ALL ON FUNCTION luiza_private.ai_claim(uuid,uuid),luiza_private.ai_finish(uuid,uuid,text,text),public.luiza_ai_claim(uuid,uuid),public.luiza_ai_finish(uuid,uuid,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.ai_claim(uuid,uuid),luiza_private.ai_finish(uuid,uuid,text,text),public.luiza_ai_claim(uuid,uuid),public.luiza_ai_finish(uuid,uuid,text,text) TO service_role;
NOTIFY pgrst, 'reload schema';
