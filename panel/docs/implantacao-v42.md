# EXE AI 4.2 — publicação e primeiro acesso

## Publicar em outra conta do Netlify
Importe o repositório Pelissar/api e selecione a branch whatsapp/coexy-preflight. O netlify.toml define base panel, build npm run build, publish public e functions functions. Não crie outro projeto Supabase nem execute migrações de criação de banco novamente no projeto atual.

Configure no novo Netlify, com escopo Functions e valores fornecidos pelos respectivos serviços, OPENAI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, COEXY_API_KEY, COEXY_WEBHOOK_SECRET, COEXY_WEBHOOK_SIGNATURE_HEADER=x-coexy-signature, COEXY_WEBHOOK_SIGNATURE_FORMAT=hex-or-prefix, COEXY_SEND_ENABLED (habilitar só após validar a conexão), e OPENAI_MODEL se aplicável. Não envie credenciais ao GitHub. As funções Supabase mantêm seus próprios secrets.

Depois de obter a nova URL HTTPS, inclua sua origem exata (sem caminho nem barra final) no secret Supabase EXE_ALLOWED_ORIGINS, separado por vírgulas para mais de uma origem. As Edge Functions exe-management e exe-media utilizam essa lista. Configure no Supabase Authentication > URL Configuration o Site URL e a URL de redirecionamento https://NOVO-HOST/primeiro-acesso.html. Configure SMTP próprio para entrega de e-mails aos clientes. Atualize o webhook na Coexy para https://NOVO-HOST/.netlify/functions/webhook e aponte o chat do site institucional, caso utilizado, para o endpoint / .netlify/functions/site-chat (sem espaço). Teste o recebimento e envio antes de desativar a hospedagem antiga.

## Acessos
- / : home pública, sem referências ao portal privado.
- /painel.html : login de empresas; só a própria empresa e a própria equipe.
- /gestao.html : portal privado e separado; a autorização exige a identidade de proprietário. Não distribua esta URL aos clientes.
- /primeiro-acesso.html : definição/recuperação de senha por e-mail.
- /demo.html : código real da interface, com dados fictícios e sem chamadas ao backend.

O cadastro de empresa exige nome, identificador, primeiro administrador e e-mail; plano é opcional durante a implantação. O backend provisiona uma credencial aleatória que não é retornada à gestão e registra empresa e administrador juntos. O responsável recebe uma solicitação de definição de senha, não uma senha. Em falha de entrega, pode solicitar o link no portal da empresa; SMTP e URL de redirecionamento devem estar configurados. Não trate uma solicitação de e-mail como confirmação de entrega. A gestão não pode criar outro administrador para uma empresa já configurada, nem cadastrar seus atendentes. O responsável da empresa pode gerir até cinco atendentes ativos.

A vinculação de novos números de WhatsApp exige validação técnica de titularidade: usuários não podem reclamar identificadores de canais arbitrários. O ambiente empresarial mantém sua própria operação. Permissões de infraestrutura, como acesso ao dashboard do Supabase pelo dono do projeto, são distintas do login da plataforma.
