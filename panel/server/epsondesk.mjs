// Fixed checkout. Only the private store and an accepted confirmation step can issue a Pix.
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const product=/\b(?:epson(?:\s*desk)?|almofadas?|reset(?:ar)? (?:da |de |a )?impressora)\b/;
const modelRx=/\b((?:et|xp|l|wf|tx|sx|cx|t|stylus|r|m|ec|sc|fx|lx|tm|p|s|c|b|me|n|k|w|d|ex|epson)[ -]?\d{2,5}[a-z0-9-]{0,6})\b/i;
const prices='A licença mensal custa R$ 25,90 e a vitalícia custa R$ 55,90.';
const plans={monthly:'mensal de R$ 25,90',lifetime:'vitalícia de R$ 55,90'};
const consent=/^(?:sim|confirmo|confirmado|pode (?:mandar|enviar|gerar)(?: (?:o |a )?(?:pix|qr ?code|chave))?|(?:manda|envia|quero|me manda|me envia) (?:o |a )?(?:pix|qr ?code|chave)(?: pix)?|pix)(?: por favor)?[.!, ]*$/;
const mention=s=>product.test(s)||modelRx.test(s)&&/reset|impressora/.test(s);
export async function epsonStep({hist,j,rpc}){
 const rows=hist.filter(m=>!m.internal&&m.wa_origin!=='history');
 if(rows[0]?.author_role!=='client'||rows[0].id!==j.source_id)return null;
 const msg=norm(rows[0].body);
 const batch=[];
 for(const row of rows.slice(0,5)){
  if(row.author_role!=='client'||Date.parse(rows[0].created_at)-Date.parse(row.created_at)>120000)break;
  batch.unshift(norm(row.body));
 }
 const query=batch.join(' ');
 const prev=rows.find(m=>m.author_role!=='client');
 if(!mention(query)&&!(prev?.author_role==='ai'&&/epsondesk/i.test(prev.body)))return null;
 const ctx=await rpc('exe_pix_context',{p_id:j.id,p_lease:j.lease});
 if(!ctx)return null;
 const active=ctx.stage&&ctx.stage!=='done';
 if(!mention(query)&&!active)return null;
 const result=(reply,stage='done',sector=null)=>({reply,sector,step:{stage,model,plan}});
 const found=query.match(modelRx)?.[1]?.replace(/ /g,'').toUpperCase();
 let model=found||(active?ctx.model:null);
 const monthly=/\b(mensal|mes|mensalidade|temporaria|25[,.]90)\b/.test(msg)||/^(?:opcao )?1$/.test(msg);
 const forever=/\b(vitalici[ao]|permanente|pra sempre|55[,.]90)\b/.test(msg)||/^(?:opcao )?2$/.test(msg);
 let plan=monthly&&forever?null:monthly?'monthly':forever?'lifetime':active?ctx.plan:null;
 if(/\b(nao quero|cancelar|cancela|desisti|deixa pra la|pare|parar|nao preciso)\b/.test(query)||/^nao[.! ]*$/.test(msg))
  return result('Tudo bem, não vou seguir com a compra do EpsonDesk. Se precisar, é só chamar.');
 if(!/\b(nao|ainda vou|como)\b/.test(query)&&/\b(ja paguei|paguei|enviei o pix|fiz (?:o )?pix|comprovante|pagamento feito|ja fiz o pagamento|transferi|codigo da maquina)\b/.test(query)||ctx.stage==='issued'&&rows[0].wa_image_id)
  return result('Vou encaminhar ao Financeiro para conferir o crédito do EpsonDesk. A equipe faz a entrega digital após a confirmação. Se já instalou o programa, use “Copiar código” na tela de ativação e envie o código deste computador.','done','FINANCEIRO');
 if(/\b(atendente|quero falar com|suporte|erro de ativacao|estorno|reembolso|ja comprei|tecnico|financeiro|desconto|parcelar|outra chave|troca[ra]? (?:o |a )?(?:chave|cpf|pix)|android|celular|macos|linux|iphone|sem windows|nao tenho windows|nao uso windows)\b/.test(query))
  return result('O EpsonDesk funciona no Windows. Vou encaminhar sua dúvida para a equipe antes de qualquer pagamento.','done','SUPORTE');
 if(!ctx.sales)return result('A equipe já foi chamada e pode orientar você sobre o EpsonDesk. Aguarde a conferência antes de pagar.');
 if(/\b(nao imprime|papel preso|falha mecanica|nao liga|nao conecta|vazamento|vazando|entupida|erro fatal)\b/.test(query))
  return result('O reset do contador de almofadas pode não resolver esse problema. Vou chamar o suporte para avaliar sua Epson antes da compra.','done','TECNICO');
 if(/\b(como funciona|o que faz|pra que serve|para que serve|o que e o epsondesk|o que e esse)\b/.test(query))
  return result('O EpsonDesk permite ler os contadores e fazer o reset após a manutenção das almofadas. Funciona no Windows por USB ou rede local. Alguns recursos dependem do modelo e firmware. '+prices+(model?' Qual licença você prefere?':' Qual é o modelo da sua Epson?'),model?'plan':'model');
 if(!ctx.enabled)return result('Vou pedir à equipe que confira a disponibilidade do EpsonDesk antes do pagamento.','done','SUPORTE');
 if(/\b(hp|canon|brother|samsung|lexmark)\b/.test(query))
  return result('O EpsonDesk é para impressoras Epson. Vou encaminhar sua dúvida ao suporte.','done','SUPORTE');
 if(active&&!mention(query)&&/\b(site|loja virtual|sistema de gestao|erp|outra coisa|pdv|exe ai|outro assunto)\b/.test(query))return null;
 if(ctx.stage==='issued'&&!found&&!monthly&&!forever){
  if(/\b(reenvia|reenviar|novo pix|outra vez|novamente|nao paguei|nao recebi)\b/.test(msg))return result('Quer solicitar novamente o Pix do EpsonDesk para a '+model+', licença '+plans[plan]+'? Se ainda não pagou, responda “confirmo”.','confirm');
  return result('Se já fez o Pix do EpsonDesk, envie o comprovante para a equipe conferir. Não pague duas vezes. Para pedir o QR novamente, escreva “reenviar”.','done','FINANCEIRO');
 }
 if(/\b(ativar|instalar|renovar|ativacao|renovacao|pellic)\b/.test(query)&&!monthly&&!forever){
  return result('A licença do EpsonDesk é vinculada ao computador Windows. Abra o programa, clique em “Copiar código” e envie o código à Pelissar. A equipe devolve um arquivo .pellic ou um código de ativação. Você quer comprar uma licença ou precisa de suporte?',model?'plan':'model');
 }
 if(!model&&ctx.stage==='model'&&/^\d{3,5}$/.test(msg))model=msg;
 if(!model)return result('O EpsonDesk faz o reset do contador de almofadas das impressoras Epson pelo Windows. '+prices+' Qual é o modelo da sua Epson? Por exemplo, L3250. Se o problema for outro, me conte o que aparece na tela.','model');
 if(!plan)return result('Para a '+model+', o EpsonDesk funciona no Windows e a licença fica vinculada ao computador. '+prices+' Qual você prefere, 1 para mensal ou 2 para vitalícia?','plan');
 if(!ctx.approved)return result('A chave Pix do EpsonDesk ainda precisa de conferência. Vou chamar o Financeiro. Aguarde antes de pagar.','done','FINANCEIRO');
 if(ctx.stage==='confirm'&&ctx.same_key&&ctx.model===model&&ctx.plan===plan&&batch.length===1&&consent.test(msg)){
  return result('EpsonDesk · '+model+' · licença '+plans[plan]+'. Pix solicitado. Aguardando conferência do crédito.','issued');
 }
 return result('EpsonDesk para a '+model+', licença '+plans[plan]+', vinculada a um computador Windows. A entrega é digital após a conferência do pagamento. O reset do contador exige manutenção prévia das almofadas. Algumas funções variam por modelo e firmware. Confirma essa opção para eu enviar o Pix?','confirm');
}

export function pixMessage(prepared){
 const p=prepared.pix;
 if(!p||!/^([0-9]{11}|[0-9]{14})$/.test(p.key)||!/^ED[A-F0-9]{20}$/.test(p.txid)||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(p.token)||![2590,5590].includes(p.cents))throw Error('invalid_message');
 const plan=p.cents===2590?'monthly':'lifetime';
 if(!prepared.body.includes(plans[plan]))throw Error('invalid_message');
 const body=['EpsonDesk · licença '+plans[plan],'','Chave Pix ('+(p.key.length===11?'CPF':'CNPJ')+')',p.key,'Titular: '+p.name,'Banco: '+p.bank,'Pedido: '+p.txid,'','Confira o titular e o valor no aplicativo do banco. Se os dados forem diferentes, não pague. Após o Pix, envie o comprovante por aqui. A equipe confere o crédito e faz a entrega digital.'].join('\n');
 return {...prepared,body,qrLink:'https://zbqyqdabnsgptgnffoum.supabase.co/functions/v1/exe-pix-qr/'+p.token+'.png'};
}
