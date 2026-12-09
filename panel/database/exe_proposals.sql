-- Internal commercial proposal, one per conversation. No AI-generated prices.
CREATE TABLE public.exe_proposals(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 tenant_id text NOT NULL REFERENCES public."Tenant"(id) ON DELETE CASCADE,
 thread_id uuid NOT NULL UNIQUE REFERENCES public.luiza_threads(id) ON DELETE CASCADE,
 source_id uuid REFERENCES public.luiza_messages(id) ON DELETE SET NULL,
 customer_name text NOT NULL CHECK(char_length(customer_name) BETWEEN 1 AND 160),
 title text NOT NULL CHECK(char_length(trim(title)) BETWEEN 1 AND 160),
 scope text NOT NULL CHECK(char_length(trim(scope)) BETWEEN 1 AND 6000),
 price numeric(12,2) CHECK(price IS NULL OR price>=0),
 recurring_price numeric(12,2) CHECK(recurring_price IS NULL OR recurring_price>=0),
 payment_terms text NOT NULL DEFAULT '' CHECK(char_length(payment_terms)<=2000),
 delivery_terms text NOT NULL DEFAULT '' CHECK(char_length(delivery_terms)<=2000),
 status text NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','PRICED','APPROVED') AND (status='DRAFT' OR price IS NOT NULL)),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX exe_proposals_tenant_updated_idx ON public.exe_proposals(tenant_id,updated_at DESC);
ALTER TABLE public.exe_proposals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.exe_proposals FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT ON public.exe_proposals TO authenticated,service_role;
GRANT UPDATE(title,scope,price,recurring_price,payment_terms,delivery_terms,status,updated_at) ON public.exe_proposals TO authenticated;
CREATE POLICY exe_proposals_staff_read ON public.exe_proposals FOR SELECT TO authenticated
 USING(luiza_private.role_for(tenant_id)='admin' OR (luiza_private.role_for(tenant_id)='team' AND luiza_private.sector_for(tenant_id) IN ('SUPORTE','FINANCEIRO')));
CREATE POLICY exe_proposals_staff_update ON public.exe_proposals FOR UPDATE TO authenticated
 USING(luiza_private.role_for(tenant_id)='admin' OR (luiza_private.role_for(tenant_id)='team' AND luiza_private.sector_for(tenant_id) IN ('SUPORTE','FINANCEIRO')))
 WITH CHECK(luiza_private.role_for(tenant_id)='admin' OR (luiza_private.role_for(tenant_id)='team' AND luiza_private.sector_for(tenant_id) IN ('SUPORTE','FINANCEIRO')));
-- This function is only used by the authenticated service worker. Existing prepare checks
-- the lease, active tenant, last source, 24h window and conversation ownership under locks.
CREATE FUNCTION luiza_private.wa_prepare_proposal(p_id uuid,p_lease uuid,p_proposal jsonb) RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE j luiza_private.wa_outbox%ROWTYPE;t public.luiza_threads%ROWTYPE; prepared jsonb; created uuid; title_text text; scope_text text;
BEGIN
 IF jsonb_typeof(p_proposal) IS DISTINCT FROM 'object' OR jsonb_typeof(p_proposal->'title') IS DISTINCT FROM 'string' OR jsonb_typeof(p_proposal->'scope') IS DISTINCT FROM 'string' THEN RAISE EXCEPTION 'invalid_proposal';END IF;
 title_text:=trim(p_proposal->>'title');scope_text:=trim(p_proposal->>'scope');
 IF char_length(title_text) NOT BETWEEN 1 AND 160 OR char_length(scope_text) NOT BETWEEN 1 AND 6000 THEN RAISE EXCEPTION 'invalid_proposal';END IF;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND kind='ai' AND state='RUNNING' AND lease=p_lease AND lease_until>now() AND body IS NULL;
 IF NOT FOUND THEN RETURN NULL;END IF;
 -- The acknowledgement cannot be transmitted unless the draft and prepared message commit together.
 prepared:=luiza_private.wa_prepare(p_id,p_lease,'Perfeito! Já organizei as informações para a proposta. Aguarde, por favor: nossa equipe vai conferir os valores e condições. Se precisar de mais detalhes, o pessoal do setor entrará em contato.','SUPORTE');
 IF prepared IS NULL THEN RETURN NULL;END IF;
 SELECT * INTO j FROM luiza_private.wa_outbox WHERE id=p_id AND state='RUNNING' AND lease=p_lease AND kind='ai';
 IF NOT FOUND THEN RAISE EXCEPTION 'proposal_job_changed';END IF;
 SELECT * INTO t FROM public.luiza_threads WHERE id=j.thread_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'proposal_thread_missing';END IF;
 INSERT INTO public.exe_proposals(tenant_id,thread_id,source_id,customer_name,title,scope)
 VALUES(t.tenant_id,t.id,j.source_id,left(coalesce(nullif(t.customer_name,''),'Cliente'),160),title_text,scope_text)
 ON CONFLICT(thread_id) DO NOTHING RETURNING id INTO created;
 IF created IS NOT NULL THEN
  INSERT INTO public.luiza_events(thread_id,actor_name,event_type,detail)
  VALUES(t.id,luiza_private.assistant_signature(t.tenant_id),'proposal_created','Proposta comercial criada. Aguardando revisão e definição de valores pela equipe.');
 END IF;
 RETURN prepared;
END $$;
CREATE FUNCTION public.luiza_wa_prepare_proposal(p_id uuid,p_lease uuid,p_proposal jsonb) RETURNS jsonb
 LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$ SELECT luiza_private.wa_prepare_proposal(p_id,p_lease,p_proposal) $$;
REVOKE ALL ON FUNCTION luiza_private.wa_prepare_proposal(uuid,uuid,jsonb),public.luiza_wa_prepare_proposal(uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION luiza_private.wa_prepare_proposal(uuid,uuid,jsonb),public.luiza_wa_prepare_proposal(uuid,uuid,jsonb) TO service_role;
-- Backfill exactly the user's current test conversation, based on its actual messages.
INSERT INTO public.exe_proposals(tenant_id,thread_id,source_id,customer_name,title,scope)
SELECT t.tenant_id,t.id,'1c4864f2-1677-480e-8f28-2118f8f06ae7'::uuid,t.customer_name,
'Desenvolvimento de página institucional',
'Objetivo: apresentar o negócio do cliente em uma página simples.\n\nEscopo solicitado:\n- Desenvolvimento de uma página institucional para apresentar a empresa.\n- Inclusão do Instagram da empresa.\n- Inclusão do número do WhatsApp para contato.\n- Considerar a referência visual enviada pelo cliente; a imagem precisa ser conferida pela equipe.\n\nA confirmar pela equipe: identidade visual, textos, links e dados finais de contato, hospedagem/domínio, prazo e condições comerciais. O cliente informou que não deseja adicionar outros detalhes neste momento.'
FROM public.luiza_threads t
WHERE t.id='6c5a5382-831b-4f89-9911-14212cd4eec3' AND t.tenant_id='04048ae4-6dcb-4f77-9c70-c3d62bd895c5' AND t.phone='5513992142175'
AND EXISTS(SELECT 1 FROM public.luiza_messages m WHERE m.id='1c4864f2-1677-480e-8f28-2118f8f06ae7' AND m.thread_id=t.id AND m.author_role='client')
ON CONFLICT(thread_id) DO NOTHING;
UPDATE public.exe_proposals SET scope=replace(scope,E'\\n',E'\n') WHERE thread_id='6c5a5382-831b-4f89-9911-14212cd4eec3' AND tenant_id='04048ae4-6dcb-4f77-9c70-c3d62bd895c5';
UPDATE public.luiza_preferences SET response_style=left(response_style||E'\nEm solicitações de orçamento, não repita perguntas quando o cliente confirmar que terminou de fornecer os detalhes. Organize os requisitos e deixe preços, prazo e condições para a equipe. Não prometa uma proposta já pronta ou um contato que ainda não ocorreu.',4000),updated_at=now()
WHERE tenant_id='04048ae4-6dcb-4f77-9c70-c3d62bd895c5';
NOTIFY pgrst,'reload schema';