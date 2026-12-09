-- CRM comercial da EXE AI: separado de contas de acesso ao portal.
CREATE TABLE public.exe_customers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 display_name text NOT NULL DEFAULT 'Cliente' CHECK(char_length(display_name) BETWEEN 1 AND 160),
 full_name text NOT NULL DEFAULT '' CHECK(char_length(full_name)<=160),
 person_type text NOT NULL DEFAULT 'UNSPECIFIED' CHECK(person_type IN ('UNSPECIFIED','PF','PJ')),
 company_name text NOT NULL DEFAULT '' CHECK(char_length(company_name)<=180),
 trade_name text NOT NULL DEFAULT '' CHECK(char_length(trade_name)<=180),
 document text NOT NULL DEFAULT '' CHECK(document='' OR document ~ '^([0-9]{11}|[0-9]{14})$' OR document ~ '^[A-Z0-9]{12}[0-9]{2}$'),
 email text NOT NULL DEFAULT '' CHECK(char_length(email)<=254 AND (email='' OR email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')),
 phone text CHECK(phone IS NULL OR phone ~ '^[0-9]{7,20}$'),
 postal_code text NOT NULL DEFAULT '' CHECK(postal_code='' OR postal_code ~ '^[0-9]{8}$'),
 address text NOT NULL DEFAULT '' CHECK(char_length(address)<=300),
 city text NOT NULL DEFAULT '' CHECK(char_length(city)<=120),
 state text NOT NULL DEFAULT '' CHECK(state='' OR state IN ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO')),
 notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=4000),
 reviewed boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(tenant_id,phone), UNIQUE(tenant_id,id)
);
ALTER TABLE public.exe_customers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.exe_customers FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT ON public.exe_customers TO authenticated,service_role;
GRANT INSERT(tenant_id,display_name,full_name,person_type,company_name,trade_name,document,email,phone,postal_code,address,city,state,notes,reviewed) ON public.exe_customers TO authenticated;
GRANT UPDATE(display_name,full_name,person_type,company_name,trade_name,document,email,phone,postal_code,address,city,state,notes,reviewed,updated_at) ON public.exe_customers TO authenticated;
CREATE POLICY exe_customers_read ON public.exe_customers FOR SELECT TO authenticated USING(luiza_private.role_for(tenant_id)='admin' OR (luiza_private.role_for(tenant_id)='team' AND luiza_private.sector_for(tenant_id) IN ('SUPORTE','FINANCEIRO')));
CREATE POLICY exe_customers_insert ON public.exe_customers FOR INSERT TO authenticated WITH CHECK(luiza_private.role_for(tenant_id)='admin' OR (luiza_private.role_for(tenant_id)='team' AND luiza_private.sector_for(tenant_id) IN ('SUPORTE','FINANCEIRO')));
CREATE POLICY exe_customers_update ON public.exe_customers FOR UPDATE TO authenticated USING(luiza_private.role_for(tenant_id)='admin' OR (luiza_private.role_for(tenant_id)='team' AND luiza_private.sector_for(tenant_id) IN ('SUPORTE','FINANCEIRO'))) WITH CHECK(luiza_private.role_for(tenant_id)='admin' OR (luiza_private.role_for(tenant_id)='team' AND luiza_private.sector_for(tenant_id) IN ('SUPORTE','FINANCEIRO')));
CREATE INDEX exe_customers_updated_idx ON public.exe_customers(tenant_id,updated_at DESC);
ALTER TABLE public.exe_proposals ADD COLUMN customer_profile_id uuid;
ALTER TABLE public.exe_proposals ADD CONSTRAINT exe_proposals_customer_tenant_fk FOREIGN KEY(tenant_id,customer_profile_id) REFERENCES public.exe_customers(tenant_id,id);
GRANT UPDATE(customer_profile_id) ON public.exe_proposals TO authenticated;
CREATE INDEX exe_proposals_customer_idx ON public.exe_proposals(tenant_id,customer_profile_id);
-- Trigger cannot be called as a public RPC. Only captures the provider phone and display name.
CREATE FUNCTION luiza_private.exe_customer_from_thread() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE digits text;
BEGIN
 IF NEW.channel IS DISTINCT FROM 'whatsapp' THEN RETURN NEW;END IF;
 digits:=regexp_replace(coalesce(NEW.phone,''),'[^0-9]','','g');
 IF digits !~ '^[0-9]{7,20}$' THEN RETURN NEW;END IF;
 INSERT INTO public.exe_customers(tenant_id,phone,display_name)
 VALUES(NEW.tenant_id,digits,left(coalesce(nullif(btrim(NEW.customer_name),''),digits),160))
 ON CONFLICT(tenant_id,phone) DO NOTHING;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION luiza_private.exe_customer_from_thread() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER exe_customer_from_thread AFTER INSERT OR UPDATE OF phone,channel ON public.luiza_threads FOR EACH ROW EXECUTE FUNCTION luiza_private.exe_customer_from_thread();
-- Existing contacts are reused, not duplicated.
INSERT INTO public.exe_customers(tenant_id,phone,display_name)
SELECT DISTINCT ON (tenant_id,digits) tenant_id,digits,left(coalesce(nullif(btrim(customer_name),''),digits),160)
FROM (SELECT tenant_id,customer_name,updated_at,regexp_replace(coalesce(phone,''),'[^0-9]','','g') digits FROM public.luiza_threads WHERE channel='whatsapp') s
WHERE digits ~ '^[0-9]{7,20}$' ORDER BY tenant_id,digits,updated_at DESC
ON CONFLICT(tenant_id,phone) DO NOTHING;
-- Only copy explicitly supplied literal values from messages of this same conversation.
CREATE FUNCTION luiza_private.exe_customer_evidence(p_thread uuid,p_value text,p_max integer,p_digits boolean DEFAULT false) RETURNS text
LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT CASE WHEN p_value IS NOT NULL AND char_length(btrim(p_value)) BETWEEN 2 AND p_max AND EXISTS(
 SELECT 1 FROM public.luiza_messages m WHERE m.thread_id=p_thread AND m.author_role='client' AND NOT m.internal AND m.wa_origin IS DISTINCT FROM 'history'
 AND CASE WHEN p_digits THEN length(regexp_replace(p_value,'[^0-9]','','g'))>=8 AND strpos(regexp_replace(m.body,'[^0-9]','','g'),regexp_replace(p_value,'[^0-9]','','g'))>0
 ELSE strpos(lower(m.body),lower(btrim(p_value)))>0 END
 ) THEN btrim(p_value) ELSE '' END
$$;
REVOKE ALL ON FUNCTION luiza_private.exe_customer_evidence(uuid,text,integer,boolean) FROM PUBLIC,anon,authenticated,service_role;
-- Preserve all previous queue, ownership, lease and 24h checks.
CREATE OR REPLACE FUNCTION luiza_private.wa_prepare_proposal(p_id uuid,p_lease uuid,p_proposal jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE;prepared jsonb;created uuid;title_text text;scope_text text;c jsonb;profile uuid;digits text;n text;co text;tr text;em text;ci text;uf text;doc text;cep text;addr text;
BEGIN
 IF jsonb_typeof(p_proposal) IS DISTINCT FROM 'object' OR jsonb_typeof(p_proposal->'title') IS DISTINCT FROM 'string' OR jsonb_typeof(p_proposal->'scope') IS DISTINCT FROM 'string' THEN RAISE EXCEPTION 'invalid_proposal';END IF;
 title_text:=trim(p_proposal->>'title');scope_text:=trim(p_proposal->>'scope');
 IF char_length(title_text) NOT BETWEEN 1 AND 160 OR char_length(scope_text) NOT BETWEEN 1 AND 6000 THEN RAISE EXCEPTION 'invalid_proposal';END IF;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND kind='ai' AND state='RUNNING' AND lease=p_lease AND lease_until>now() AND body IS NULL;
 IF NOT FOUND THEN RETURN NULL;END IF;
 prepared:=luiza_private.wa_prepare(p_id,p_lease,'Perfeito! Já organizei as informações para a proposta. Nossa equipe vai conferir os valores e condições. Se faltar algum dado, entraremos em contato.','SUPORTE');
 IF prepared IS NULL THEN RETURN NULL;END IF;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND state='RUNNING' AND lease=p_lease AND kind='ai';
 IF NOT FOUND THEN RAISE EXCEPTION 'proposal_job_changed';END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'proposal_thread_missing';END IF;
 digits:=regexp_replace(coalesce(t.phone,''),'[^0-9]','','g');
 IF digits ~ '^[0-9]{7,20}$' THEN
  INSERT INTO public.exe_customers(tenant_id,phone,display_name) VALUES(t.tenant_id,digits,left(coalesce(nullif(btrim(t.customer_name),''),digits),160)) ON CONFLICT(tenant_id,phone) DO NOTHING;
  SELECT id INTO profile FROM public.exe_customers WHERE tenant_id=t.tenant_id AND phone=digits FOR UPDATE;
 END IF;
 c:=p_proposal->'customer';
 IF profile IS NOT NULL AND jsonb_typeof(c)='object' THEN
  n:=luiza_private.exe_customer_evidence(t.id,c->>'full_name',160);
  co:=luiza_private.exe_customer_evidence(t.id,c->>'company_name',180);
  tr:=luiza_private.exe_customer_evidence(t.id,c->>'trade_name',180);
  em:=luiza_private.exe_customer_evidence(t.id,c->>'email',254);
  IF em !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' THEN em:='';END IF;
  ci:=luiza_private.exe_customer_evidence(t.id,c->>'city',120);
  uf:=upper(luiza_private.exe_customer_evidence(t.id,c->>'state',2));
  IF uf NOT IN ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO') THEN uf:='';END IF;
  doc:=regexp_replace(upper(luiza_private.exe_customer_evidence(t.id,c->>'document',24)),'[^A-Z0-9]','','g');
  IF doc !~ '^([0-9]{11}|[0-9]{14}|[A-Z0-9]{12}[0-9]{2})$' THEN doc:='';END IF;
  cep:=regexp_replace(luiza_private.exe_customer_evidence(t.id,c->>'postal_code',12,true),'[^0-9]','','g');
  IF cep !~ '^[0-9]{8}$' THEN cep:='';END IF;
  addr:=luiza_private.exe_customer_evidence(t.id,c->>'address',300);
  UPDATE public.exe_customers SET full_name=coalesce(nullif(full_name,''),n),company_name=coalesce(nullif(company_name,''),co),trade_name=coalesce(nullif(trade_name,''),tr),email=coalesce(nullif(email,''),em),city=coalesce(nullif(city,''),ci),state=coalesce(nullif(state,''),uf),document=coalesce(nullif(document,''),doc),postal_code=coalesce(nullif(postal_code,''),cep),address=coalesce(nullif(address,''),addr),person_type=CASE WHEN person_type='UNSPECIFIED' AND (co<>'' OR tr<>'' OR length(doc)=14) THEN 'PJ' WHEN person_type='UNSPECIFIED' AND length(doc)=11 THEN 'PF' ELSE person_type END,updated_at=now()
  WHERE id=profile AND tenant_id=t.tenant_id AND NOT reviewed;
 END IF;
 INSERT INTO public.exe_proposals(tenant_id,thread_id,source_id,customer_name,title,scope,customer_profile_id)
 VALUES(t.tenant_id,t.id,j.source_id,left(coalesce(nullif(t.customer_name,''),'Cliente'),160),title_text,scope_text,profile)
 ON CONFLICT(thread_id) DO NOTHING RETURNING id INTO created;
 IF created IS NOT NULL THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,luiza_private.assistant_signature(t.tenant_id),'proposal_created','Proposta comercial criada. Aguardando revisão do cadastro e definição de valores pela equipe.');END IF;
 RETURN prepared;
END $$;
UPDATE public.exe_proposals p SET customer_profile_id=c.id FROM public.luiza_threads t JOIN public.exe_customers c ON c.tenant_id=t.tenant_id AND c.phone=regexp_replace(coalesce(t.phone,''),'[^0-9]','','g') WHERE p.thread_id=t.id AND p.tenant_id=t.tenant_id AND p.customer_profile_id IS NULL;
NOTIFY pgrst,'reload schema';
