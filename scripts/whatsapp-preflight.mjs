// Diagnostico somente leitura. Nao envia mensagens, nao executa tools/call,
// nao cria tabelas e nao imprime credenciais.
import 'dotenv/config'

const COEXY_URL = 'https://api.coexy.com.br/functions/v1/mcp'
const requiredTables = [
  'Tenant', 'Client', 'DesktopRecord', 'WhatsAppConversation',
  'WhatsAppMessage', 'WhatsAppAiSuggestion', 'WhatsAppSettings',
  '_prisma_migrations'
]

function result(ok, message) {
  console.log((ok ? '[OK] ' : '[PENDENTE] ') + message)
  if (!ok) process.exitCode = 1
}

async function checkDatabase() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl || !/^postgres(?:ql)?:\/\//.test(databaseUrl)) {
    result(false, 'DATABASE_URL PostgreSQL nao configurada.')
    return
  }
  result(Boolean(process.env.DIRECT_URL), 'DIRECT_URL para migrations configurada.')
  let prisma
  try {
    const { PrismaClient } = await import('@prisma/client')
    prisma = new PrismaClient()
    const rows = await prisma.$queryRawUnsafe(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema()"
    )
    const existing = new Set(rows.map((row) => row.table_name))
    const missing = requiredTables.filter((name) => !existing.has(name))
    result(true, 'Conexao PostgreSQL e consulta de metadados.')
    result(missing.length === 0, missing.length ? 'Tabelas ausentes: ' + missing.join(', ') : 'Todas as tabelas esperadas do NEXUS/WhatsApp presentes.')
    if (missing.length === 0) {
      const tenant = await prisma.tenant.findUnique({
        where: { slug: process.env.DEFAULT_TENANT_SLUG || 'default' },
        select: { id: true }
      })
      result(Boolean(tenant), 'Tenant padrao existe.')
    }
  } catch (error) {
    // Nao exibir a mensagem original: pode conter a connection string.
    const code = typeof error?.code === 'string' && /^P\d{4}$/.test(error.code) ? ' (' + error.code + ')' : ''
    result(false, 'Nao foi possivel validar o banco' + code + '. Confira acesso, Prisma Client e SSL.')
  } finally {
    if (prisma) await prisma.$disconnect().catch(() => {})
  }
}

function decodeRpc(text, contentType, id) {
  const candidates = contentType.includes('text/event-stream')
    ? text.replace(/\r\n/g, '\n').split('\n\n').map((event) => event.split('\n')
        .filter((line) => line.startsWith('data:')).map((line) => line.slice(5).trimStart()).join('\n'))
    : [text]
  for (const candidate of candidates) {
    if (!candidate.trim()) continue
    let parsed
    try { parsed = JSON.parse(candidate) } catch { continue }
    if (parsed?.id !== id) continue
    if (parsed.error) throw new Error('MCP_RPC_ERROR')
    if (parsed.result && typeof parsed.result === 'object') return parsed.result
  }
  throw new Error('MCP_INVALID_RESPONSE')
}

async function checkCoexy() {
  const key = process.env.COEXY_API_KEY
  if (!key?.trim()) {
    result(false, 'COEXY_API_KEY ausente. Configure a chave no ambiente privado.')
    return
  }
  let sessionId
  let version
  let id = 0
  const rpc = async (method, params = {}, notification = false) => {
    const requestId = notification ? undefined : ++id
    const headers = {
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...(sessionId ? { 'Mcp-Session-Id': sessionId } : {}),
      ...(version ? { 'MCP-Protocol-Version': version } : {})
    }
    const response = await fetch(COEXY_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({ jsonrpc: '2.0', method, params, ...(notification ? {} : { id: requestId }) }),
      redirect: 'error',
      signal: AbortSignal.timeout(12000)
    })
    if (!response.ok) throw new Error('MCP_HTTP_' + response.status)
    const nextSession = response.headers.get('mcp-session-id')
    if (nextSession) sessionId = nextSession
    if (notification) {
      await response.body?.cancel()
      return
    }
    const text = await response.text()
    return decodeRpc(text, response.headers.get('content-type') || '', requestId)
  }
  try {
    let page
    let modern = true
    const meta = {
      'io.modelcontextprotocol/protocolVersion': '2026-07-28',
      'io.modelcontextprotocol/clientCapabilities': {},
      'io.modelcontextprotocol/clientInfo': { name: 'nexus-preflight', version: '1.0.0' }
    }
    try {
      version = '2026-07-28'
      page = await rpc('tools/list', { _meta: meta })
      if (!Array.isArray(page.tools)) throw new Error('MCP_INVALID_RESPONSE')
    } catch (error) {
      // Fallback somente para respostas de protocolo, nunca para falha de autorizacao.
      if (!/^(MCP_HTTP_(400|404|405|406|415|422)|MCP_RPC_ERROR|MCP_INVALID_RESPONSE)$/.test(error.message)) throw error
      modern = false
      sessionId = undefined
      version = undefined
      const initialized = await rpc('initialize', {
        protocolVersion: '2025-11-25',
        capabilities: {},
        clientInfo: { name: 'nexus-preflight', version: '1.0.0' }
      })
      if (!['2025-11-25', '2025-06-18', '2025-03-26'].includes(initialized.protocolVersion)) throw new Error('MCP_UNSUPPORTED_VERSION')
      version = initialized.protocolVersion
      await rpc('notifications/initialized', {}, true)
      page = await rpc('tools/list')
    }
    const names = new Set()
    const cursors = new Set()
    for (let n = 0; n < 10; n++) {
      if (!Array.isArray(page.tools)) throw new Error('MCP_INVALID_RESPONSE')
      for (const tool of page.tools) {
        if (typeof tool?.name === 'string' && /^[A-Za-z0-9_.:-]{1,128}$/.test(tool.name)) names.add(tool.name)
      }
      if (!page.nextCursor) {
        result(true, 'Coexy MCP autenticado: ' + names.size + ' ferramentas visiveis.')
        console.log([...names].sort().join('\n') || '(sem ferramentas disponiveis)')
        return
      }
      if (typeof page.nextCursor !== 'string' || cursors.has(page.nextCursor)) throw new Error('MCP_INVALID_CURSOR')
      cursors.add(page.nextCursor)
      if (n === 9) break
      page = await rpc('tools/list', { cursor: page.nextCursor, ...(modern ? { _meta: meta } : {}) })
    }
    result(false, 'Coexy respondeu, mas a listagem excedeu o limite de paginas.')
  } catch (error) {
    const code = /^MCP_(HTTP_\d{3}|RPC_ERROR|INVALID_RESPONSE|UNSUPPORTED_VERSION|INVALID_CURSOR)$/.test(error?.message || '') ? error.message : 'CONNECTION_ERROR'
    result(false, 'Coexy MCP nao validado: ' + code)
  } finally {
    if (sessionId && version && version !== '2026-07-28') {
      await fetch(COEXY_URL, {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + key, 'Mcp-Session-Id': sessionId, 'MCP-Protocol-Version': version },
        redirect: 'error',
        signal: AbortSignal.timeout(3000)
      }).then((r) => r.body?.cancel()).catch(() => {})
    }
  }
}

const mode = process.argv[2]
if (mode && !['--db-only', '--coexy-only'].includes(mode)) {
  console.log('Uso: node scripts/whatsapp-preflight.mjs [--db-only | --coexy-only]')
  process.exitCode = 2
} else {
  if (mode !== '--coexy-only') {
    await checkDatabase()
    result(Boolean(process.env.OPENAI_API_KEY), 'OPENAI_API_KEY no ambiente (ou configure por tenant no painel).')
    result(Boolean(process.env.CONFIG_ENCRYPTION_SECRET && process.env.CONFIG_ENCRYPTION_SECRET.length >= 32), 'CONFIG_ENCRYPTION_SECRET com pelo menos 32 caracteres.')
  }
  if (mode !== '--db-only') await checkCoexy()
  console.log('Diagnostico concluido. Nenhuma mensagem enviada e nenhum dado gravado.')
}
