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
