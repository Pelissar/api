# Ativação do WhatsApp com Coexy — diagnóstico inicial

O módulo existente em `src/modules/whatsapp` usa PostgreSQL/Prisma, OpenAI e Meta Cloud API direta. O Coexy será um provedor de WhatsApp, não um banco de dados nem o motor de IA. Esta etapa não troca o provedor nem ativa disparos automáticos.

## Atualização — banco Pelissar IA provisionado em 09/12/2026

O projeto dedicado foi criado na organização Pelissar Software (São Paulo). As cinco migrations originais abaixo, do commit `f52ffd85c6cb1616f129073662720664d220f6f5`, foram aplicadas via Supabase em uma única migration administrativa. As 22 tabelas foram verificadas, todas com RLS ativo e privilégios diretos revogados de anon, authenticated e service_role. O banco ainda não tem usuários administrativos, tenants ou mensagens. As credenciais não estão neste repositório.

**Importante:** a tabela `_prisma_migrations` ainda não existe porque a execução ocorreu pelo Supabase, não pelo Prisma. Antes de iniciar a API (o entrypoint executa migrate deploy por padrão), configure DATABASE_URL e DIRECT_URL no ambiente privado e confirme que ambas apontam exclusivamente para o novo projeto. Compare o schema com as migrations originais; então registre as migrations já aplicadas pelo mecanismo oficial do Prisma, uma única vez, em ordem:

```bash
npx prisma migrate resolve --applied 202603200001_init
npx prisma migrate resolve --applied 202603270001_desktop_sync
npx prisma migrate resolve --applied 202603270002_portal_support_editions
npx prisma migrate resolve --applied 202604282050_employee_desktop_sync
npx prisma migrate resolve --applied 202604290930_whatsapp_atendimento
npx prisma migrate status
npm run prisma:deploy
```

Não execute migrate deploy ou seed antes de confirmar a conexão correta e reconciliar o histórico. O usuário PostgreSQL do backend precisa de acesso às tabelas; as chaves públicas da Data API não devem acessar essas tabelas. Defina credenciais fortes e únicas do administrador antes de criar o usuário inicial. Não reutilize a senha padrão do código.

## 1. Identificar o banco correto (para outras instalações)

Use o PostgreSQL original do NEXUS ou um projeto dedicado (não reutilize bancos de outros produtos). Se for um Supabase novo, crie-o na organização escolhida, em região próxima, com senha forte; obtenha as strings do painel Connect. Configure conexão de sessão para o backend persistente e a URL direta apropriada para migrations. Nunca publique essas strings.

Na raiz de Pelissar/api, instale as dependências e gere o cliente:

```bash
npm install
npm run prisma:generate
node scripts/whatsapp-preflight.mjs --db-only
npm exec -- prisma migrate status
```

Somente após confirmar que a conexão é para o banco correto e que existe backup quando aplicável, aplique as migrations oficiais com `npm run prisma:deploy`. Não use db push ou migrate reset em produção. Verifique novamente as tabelas e o tenant. Em um Supabase, mantenha as tabelas de negócio fora do acesso público da Data API ou restrinja privilégios e RLS antes de publicar o backend.

Não execute o seed com a senha padrão existente no código. Configure credenciais novas e fortes em ambiente privado; caso as antigas tenham sido utilizadas, altere-as.

## 2. Conexão Coexy

Configuração do Codex em ~/.codex/config.toml:

```toml
[mcp_servers.coexy]
url = "https://api.coexy.com.br/functions/v1/mcp"
bearer_token_env_var = "COEXY_API_KEY"
```

A variável deve existir no ambiente do processo. Não coloque o valor da chave no GitHub, frontend ou mensagens. O diagnóstico consulta apenas tools/list e, quando necessário, inicializa/encerra a sessão MCP; não chama ferramentas de envio.

```bash
node scripts/whatsapp-preflight.mjs --coexy-only
```

Com a chave autorizada, identifique as ferramentas disponíveis e confirme o contrato oficial de REST/webhooks, autenticação, channel_id, identificação de mensagem e validação de assinatura. Não trate o payload Coexy como se fosse automaticamente igual ao da Meta.

## 3. Antes de habilitar a IA em produção

- Configure OPENAI_API_KEY (ou por empresa) e CONFIG_ENCRYPTION_SECRET; mantenha o modelo configurável.
- Implemente o adaptador Coexy de acordo com seu contrato autenticado, com roteamento explícito por canal/empresa. O webhook atual da Meta não valida a assinatura do corpo e faz fallback para o tenant padrão: não o exponha como webhook de produção sem corrigir essas condições.
- O código atualmente gera sugestões, não envia respostas automaticamente. Mantenha aprovação humana inicialmente, valide a separação de empresas e os dados de pedido (a busca atual por nome/trecho de telefone não prova identidade).
- Use um número de teste, valide recebimento, resposta, duplicidade, falhas e handoff humano. Só habilite modo automático depois dessa validação.
- Garanta política de privacidade, minimização de dados, janela de atendimento e regras oficiais do WhatsApp.

Para executar as verificações juntas: `node scripts/whatsapp-preflight.mjs`. Nenhuma delas aplica migrations, altera dados, registra webhook ou envia mensagens. A existência das tabelas não prova que o schema/migrations estejam completos; confirme o status do Prisma.

Status desta branch: preparação e diagnóstico, sem deploy ou integração funcional do Coexy ainda.
