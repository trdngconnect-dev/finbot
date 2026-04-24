import { parseMessage } from './parser.js'
import { addTransaction, getBalance, getMonthlySummary, getRecentTransactions } from './database.js'

const fmt = n => `R$ ${n.toFixed(2)}`

const HELP = `*FinBot* 💰 — Suas finanças no WhatsApp

*Registrar gasto:*
  gastei 50 mercado
  paguei 120 aluguel
  comprei 30 ifood

*Registrar receita:*
  recebi 2000 salário
  ganhei 500 freela

*Consultas:*
  resumo  — resumo do mês por categoria
  extrato — últimas 10 transações
  saldo   — saldo atual
  ajuda   — esta mensagem`

export async function handleMessage(phone, body) {
  const parsed = parseMessage(body)

  if (!parsed)
    return 'Não entendi 🤔\nTente: _gastei 50 mercado_ ou mande *ajuda*'

  const { command } = parsed

  if (['ajuda','oi','menu'].includes(command)) return HELP

  if (command === 'saldo') {
    const saldo = getBalance(phone)
    return `${saldo >= 0 ? '✅' : '⚠️'} Saldo atual: *${fmt(saldo)}*`
  }

  if (command === 'resumo') {
    const { receitas, gastos, saldo, porCategoria } = getMonthlySummary(phone)
    const cats = Object.entries(porCategoria)
      .sort((a,b) => b[1]-a[1])
      .map(([c,v]) => `  • ${c}: ${fmt(v)}`)
      .join('\n')
    return [
      '📊 *Resumo do mês:*',
      `  Receitas: ${fmt(receitas)}`,
      `  Gastos:   ${fmt(gastos)}`,
      `  Saldo:    ${fmt(saldo)}`,
      cats ? `\n*Por categoria:*\n${cats}` : ''
    ].join('\n')
  }

  if (command === 'extrato') {
    const txs = getRecentTransactions(phone)
    if (!txs.length) return 'Nenhuma transação registrada ainda.'
    const lines = txs.map(t => {
      const emoji = t.type === 'receita' ? '➕' : '➖'
      const date  = t.created_at.slice(5,10).replace('-','/')
      return `${emoji} ${date} *${t.category}* ${fmt(t.amount)} ${t.description}`
    })
    return `📋 *Últimas transações:*\n${lines.join('\n')}`
  }

  if (command === 'gasto') {
    await addTransaction(phone, 'gasto', parsed.amount, parsed.category, parsed.description)
    const saldo = getBalance(phone)
    return `✅ Gasto anotado!\n  Valor: *${fmt(parsed.amount)}*\n  Categoria: ${parsed.category}\n  Saldo atual: *${fmt(saldo)}*`
  }

  if (command === 'receita') {
    await addTransaction(phone, 'receita', parsed.amount, 'receita', parsed.description)
    const saldo = getBalance(phone)
    return `✅ Receita anotada!\n  Valor: *${fmt(parsed.amount)}*\n  Saldo atual: *${fmt(saldo)}*`
  }

  return 'Comando não reconhecido. Mande *ajuda*.'
}
