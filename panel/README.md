# Luiza v2 — Central de atendimento

Branch de publicação: whatsapp/coexy-preflight. Netlify: base panel, build npm run build, publish public, functions functions.

## Acessos e dados reais
O banco dedicado já recebeu a migration em database/luiza_v2.sql. O administrador anteriormente autorizado foi migrado para luiza_accounts. O painel distingue admin, team e client por perfil ativo no banco. Para autorizar atendentes e clientes, crie contas individuais no Supabase Authentication, copie o UUID e use os menus Equipe e Clientes. Não compartilhe senhas. Não há cadastro público automático. Use autorização individual por setor. A equipe só enxerga a própria fila e o cliente só enxerga os próprios atendimentos; notas internas são restritas. Desative o acesso no menu quando necessário.

## IA
OPENAI_API_KEY (já cadastrada no Netlify) é necessária para sugestões. Para modo automático web, adicione SUPABASE_SERVICE_ROLE_KEY com a chave legada service_role do projeto dedicado em Functions/Production, marcada como secreta; não coloque no frontend ou em GitHub. A chave de serviço é utilizada no servidor somente após autenticação e verificação de acesso. OPENAI_MODEL é opcional (padrão gpt-4o-mini). Após redeploy, configure as preferências no menu Luiza IA. Respostas automáticas iniciam desativadas. Teste primeiro com conta de cliente autorizada; envio de resposta automática depende do cliente acionar a função depois de enviar mensagem. Falhas permanecem registradas no chat e podem exigir atendimento humano; ainda não há fila durável de reprocessamento. A IA limita a consulta aos registros recentes e relevantes; não promete consulta exaustiva. A interface usa polling de 7 segundos em vez de realtime.

## WhatsApp
O módulo anterior e seus dados foram preservados. Existe menu Histórico WhatsApp de leitura para admin. A versão nova ainda não recebe nem envia WhatsApp. COEXY_API_KEY cadastrada não significa conexão testada. A integração real depende do contrato de webhooks/assinatura/envio oficial, canal e testes reais. Ligações não são atendidas.

## Verificação
npm run build verifica sintaxe de JS. Teste de browser, autenticação real, envio pelo portal e OpenAI devem ser executados após publicação. Não execute a API Prisma original sem reconciliar seu histórico; este painel não depende de Prisma.

## Luiza 2.2 — operação supervisionada

O layout foi reformulado. A equipe autorizada da mesma empresa acompanha as mensagens públicas, independentemente do setor. A fila inicial não permite respostas humanas. Após transferência, um atendente elegível do setor precisa assumir; a atribuição é exclusiva e verificada no banco sob bloqueio transacional. O administrador pode encaminhar conversas não atribuídas, liberar um responsável de modo auditado e assumir conversas encaminhadas. Notas internas continuam restritas; cada cliente só acessa os próprios atendimentos web.

As configurações de saudação, estilo, desconhecimento, encaminhamento, horário e limite de resposta são salvas em luiza_preferences. O laboratório usa a OpenAI com informações reais do catálogo, sem enviar mensagens. Pode consumir créditos. O chat atualiza por consultas periódicas de cinco segundos, não por WebSocket.

### WhatsApp

O endpoint de entrada está em functions/webhook.mjs. Consulte docs/coexy-webhook.md. A migration database/luiza_ownership_coexy_inbox.sql deve ser aplicada uma única vez no banco dedicado (já aplicada no projeto Pelissar IA). A integração de entrada exige o contrato de assinatura real da Coexy e um phone_number_id habilitado. Até confirmar uma entrega real, não trate como conectado. O envio externo, automação WhatsApp, eco do aplicativo móvel, status de entrega e anexos completos ainda não estão implementados. A caixa de WhatsApp permite supervisão, transferência e notas internas do responsável, mas não simula mensagens enviadas. O diagnóstico MCP lista ferramentas e, quando disponíveis na página, suas especificações de integração para conferência do contrato oficial.

Publicação: branch whatsapp/coexy-preflight, base panel, build npm run build. O build verifica sintaxe e executa testes locais do webhook. O ambiente publicado e as credenciais reais ainda precisam ser verificados.
