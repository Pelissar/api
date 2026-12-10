-- Explicit customer type and guarded commercial approval. Allow staff to start a draft directly from the customer file.
ALTER TABLE public.exe_customers ADD CONSTRAINT exe_customer_reviewed_complete CHECK(NOT reviewed OR (btrim(full_name)<>'' AND person_type IN ('PF','PJ') AND (person_type<>'PJ' OR btrim(company_name)<>'') AND phone IS NOT NULL AND btrim(email)<>'' AND btrim(city)<>'' AND state<>''));
ALTER TABLE public.exe_proposals ALTER COLUMN thread_id DROP NOT NULL;
ALTER TABLE public.exe_proposals ADD CONSTRAINT exe_proposal_has_origin CHECK(thread_id IS NOT NULL OR customer_profile_id IS NOT NULL);
GRANT INSERT(tenant_id,thread_id,customer_profile_id,customer_name,title,scope) ON public.exe_proposals TO authenticated;
CREATE POLICY exe_proposals_staff_insert ON public.exe_proposals FOR INSERT TO authenticated WITH CHECK(
 (luiza_private.role_for(tenant_id)='admin' OR (luiza_private.role_for(tenant_id)='team' AND luiza_private.sector_for(tenant_id) IN ('SUPORTE','FINANCEIRO')))
 AND customer_profile_id IS NOT NULL AND status='DRAFT' AND price IS NULL AND source_id IS NULL
 AND (thread_id IS NULL OR EXISTS(SELECT 1 FROM public.luiza_threads t WHERE t.id=thread_id AND t.tenant_id=exe_proposals.tenant_id))
);
CREATE FUNCTION luiza_private.exe_proposal_check_customer() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$
BEGIN
 IF NEW.status='APPROVED' AND (OLD.status IS DISTINCT FROM NEW.status OR OLD.customer_profile_id IS DISTINCT FROM NEW.customer_profile_id) AND NOT EXISTS(
 SELECT 1 FROM public.exe_customers c WHERE c.id=NEW.customer_profile_id AND c.tenant_id=NEW.tenant_id AND c.reviewed
 ) THEN RAISE EXCEPTION 'customer_review_required' USING ERRCODE='23514';END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION luiza_private.exe_proposal_check_customer() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER exe_proposal_check_customer BEFORE UPDATE OF status,customer_profile_id ON public.exe_proposals FOR EACH ROW EXECUTE FUNCTION luiza_private.exe_proposal_check_customer();
CREATE OR REPLACE FUNCTION luiza_private.wa_prepare_proposal(p_id uuid,p_lease uuid,p_proposal jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE;prepared jsonb;created uuid;title_text text;scope_text text;c jsonb;profile uuid;digits text;n text;co text;tr text;em text;ci text;uf text;doc text;cep text;addr text;pt text;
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
  pt:=lower(luiza_private.exe_customer_evidence(t.id,c->>'person_type',32));
  IF pt IN ('pessoa física','pessoa fisica','pf') THEN pt:='PF'; ELSIF pt IN ('pessoa jurídica','pessoa juridica','pj') THEN pt:='PJ'; ELSE pt:='UNSPECIFIED'; END IF;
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
  UPDATE public.exe_customers SET full_name=coalesce(nullif(full_name,''),n),company_name=coalesce(nullif(company_name,''),co),trade_name=coalesce(nullif(trade_name,''),tr),email=coalesce(nullif(email,''),em),city=coalesce(nullif(city,''),ci),state=coalesce(nullif(state,''),uf),document=coalesce(nullif(document,''),doc),postal_code=coalesce(nullif(postal_code,''),cep),address=coalesce(nullif(address,''),addr),person_type=CASE WHEN person_type='UNSPECIFIED' AND pt IN ('PF','PJ') THEN pt WHEN person_type='UNSPECIFIED' AND (co<>'' OR tr<>'' OR length(doc)=14) THEN 'PJ' WHEN person_type='UNSPECIFIED' AND length(doc)=11 THEN 'PF' ELSE person_type END,updated_at=now()
  WHERE id=profile AND tenant_id=t.tenant_id AND NOT reviewed;
 END IF;
 INSERT INTO public.exe_proposals(tenant_id,thread_id,source_id,customer_name,title,scope,customer_profile_id)
 VALUES(t.tenant_id,t.id,j.source_id,left(coalesce(nullif(t.customer_name,''),'Cliente'),160),title_text,scope_text,profile)
 ON CONFLICT(thread_id) DO NOTHING RETURNING id INTO created;
 IF created IS NOT NULL THEN INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail) VALUES(t.id,luiza_private.assistant_signature(t.tenant_id),'proposal_created','Proposta comercial criada. Aguardando revisão do cadastro e definição de valores pela equipe.');END IF;
 RETURN prepared;
END $$;
NOTIFY pgrst,'reload schema';
