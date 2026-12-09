# Recebimento Coexy — Luiza

Endpoint POST: https://pelissaria.netlify.app/.netlify/functions/webhook

O endpoint aceita o envelope Meta `whatsapp_business_account`, evento `messages`, apenas após validação HMAC-SHA256 dos bytes originais. O contrato específico da Coexy ainda precisa ser confirmado na documentação autenticada; não configure formatos por tentativa em produção. Variáveis secretas no Netlify Functions / Production: `COEXY_WEBHOOK_SECRET` (segredo real de assinatura), `SUPABASE_SERVICE_ROLE_KEY`. Variáveis de configuração: `COEXY_WEBHOOK_SIGNATURE_HEADER` (nome exato do cabeçalho), `COEXY_WEBHOOK_SIGNATURE_FORMAT` (`hex` ou `sha256-prefix`, somente se confirmado que a assinatura é HMAC-SHA256 do corpo bruto). Se o provedor usar outro formato, adapte o código antes de ativar.

Associe o `phone_number_id` Meta ao tenant em `luiza_coexy_channels` e habilite o canal. Não confunda o identificador do canal Coexy com o identificador numérico do número Meta. O endpoint retorna 503 quando faltam configurações, 401 se a assinatura for inválida, 409 para canal não habilitado ou evento antigo, 200 após confirmação de persistência/deduplicação. Não há suporte a GET challenge sem confirmação do contrato. Não registra tokens nem payloads nos logs. Não envia mensagens; envio, status de entrega, espelhamento de mensagens do celular e IA WhatsApp automática aguardam contrato oficial e teste real. O recebimento de mídia registra apenas tipo e legenda, sem baixar anexos. Não reative o webhook até validar a configuração.

Testes: `cd panel && npm run build`. Inclui testes locais com HMAC real e transporte Supabase simulado.
