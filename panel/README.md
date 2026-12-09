# Painel Pelissar IA — Netlify

Branch `whatsapp/coexy-preflight`. Configuração automática em `netlify.toml` na raiz. Base directory: panel; Build command: npm run build; Publish directory: public; Functions directory: functions. Não use o servidor NEXUS da raiz como site estático.

Variáveis privadas (Functions / Production): COEXY_API_KEY e OPENAI_API_KEY. O painel inclui apenas a chave publicável do Supabase. Não use VITE_ nem publique secrets. O status indica presença de chave, não teste de autenticação externa.

Login: crie o usuário autorizado em Supabase Dashboard > Authentication > Users > Add user (não habilite cadastro público no painel). Copie o UUID do usuário e autorize-o no SQL Editor do projeto dedicado:

```sql
INSERT INTO public.pelissar_panel_members (user_id, tenant_id)
SELECT u.id, t.id FROM auth.users u CROSS JOIN public."Tenant" t
WHERE u.id = 'UUID_DO_USUARIO'::uuid AND t.slug = 'default'
ON CONFLICT DO NOTHING;
```

Somente usuários autenticados com associação ao tenant padrão acessam os dados. Não existe administrador cadastrado inicialmente. O banco já recebeu tenant e configuração inicial com IA desativada/aprovação humana obrigatória. As políticas permitem ler conversas/mensagens/sugestões e alterar somente a preferência de IA; os segredos e outras tabelas permanecem sem acesso pelo navegador.

O painel consulta o banco real, sem registros simulados. A implantação atual não inclui recebimento de mensagens, geração efetiva de sugestões ou envio via Coexy; não ative webhooks ainda. O histórico de migrations do Prisma continua pendente de reconciliação conforme docs/whatsapp-coexy.md antes de iniciar a API original. Não rodar seed com senha padrão.

Build local: cd panel && npm run build. Teste de login/REST e deploy real devem ser feitos no ambiente publicado com usuário autorizado.
