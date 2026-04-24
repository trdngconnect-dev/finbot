import { Low } from 'lowdb'
import { JSONFile } from 'lowdb/node'
import { existsSync, mkdirSync } from 'fs'

if (!existsSync('./data')) mkdirSync('./data')

const adapter = new JSONFile('./data/finbot.json')
const db = new Low(adapter, { transactions: [] })
await db.read()

function now() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7)
}

export async function addTransaction(phone, type, amount, category, description = '') {
  db.data.transactions.push({ phone, type, amount, category, description, created_at: now() })
  await db.write()
}

export function getBalance(phone) {
  const txs = db.data.transactions.filter(t => t.phone === phone)
  const receitas = txs.filter(t => t.type === 'receita').reduce((s, t) => s + t.amount, 0)
  const gastos   = txs.filter(t => t.type === 'gasto').reduce((s, t)   => s + t.amount, 0)
  return receitas - gastos
}

export function getMonthlySummary(phone) {
  const month = currentMonth()
  const rows  = db.data.transactions.filter(t => t.phone === phone && t.created_at.startsWith(month))
  const receitas = rows.filter(t => t.type === 'receita').reduce((s, t) => s + t.amount, 0)
  const gastos   = rows.filter(t => t.type === 'gasto').reduce((s, t)   => s + t.amount, 0)
  const porCategoria = {}
  rows.filter(t => t.type === 'gasto').forEach(t => {
    porCategoria[t.category] = (porCategoria[t.category] || 0) + t.amount
  })
  return { receitas, gastos, saldo: receitas - gastos, porCategoria }
}

export function getRecentTransactions(phone, limit = 10) {
  return db.data.transactions
    .filter(t => t.phone === phone)
    .slice(-limit)
    .reverse()
}
