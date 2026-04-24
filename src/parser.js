const CATEGORIES = {
  'alimentação': ['mercado','supermercado','feira','restaurante','lanche','almoço','jantar','comida','ifood','pizza','hamburger'],
  'transporte':  ['uber','99','ônibus','metrô','gasolina','combustível','táxi','passagem','estacionamento'],
  'saúde':       ['farmácia','remédio','médico','consulta','plano','academia','dentista'],
  'lazer':       ['cinema','netflix','spotify','show','bar','viagem','jogo','streaming'],
  'moradia':     ['aluguel','luz','água','internet','condomínio','gás','energia'],
  'vestuário':   ['roupa','sapato','tênis','calça','camisa','vestido'],
}

function inferCategory(text) {
  const t = text.toLowerCase()
  for (const [cat, keys] of Object.entries(CATEGORIES)) {
    if (keys.some(k => t.includes(k))) return cat
  }
  return 'outros'
}

function parseAmount(text) {
  const m = text.replace(',', '.').match(/r?\$?\s*(\d+(?:\.\d{1,2})?)/)
  return m ? parseFloat(m[1]) : null
}

export function parseMessage(body) {
  const raw  = body.trim()
  const low  = raw.toLowerCase()

  if (['resumo','extrato','saldo','ajuda','oi','menu'].includes(low))
    return { command: low }

  for (const kw of ['gastei','paguei','comprei','gasto']) {
    if (low.startsWith(kw)) {
      const rest   = raw.slice(kw.length).trim()
      const amount = parseAmount(rest)
      if (!amount) return null
      const desc   = rest.replace(/r?\$?\s*\d+[,.]?\d*/i, '').trim()
      return { command: 'gasto', amount, category: inferCategory(desc), description: desc }
    }
  }

  for (const kw of ['recebi','ganhei','entrada']) {
    if (low.startsWith(kw)) {
      const rest   = raw.slice(kw.length).trim()
      const amount = parseAmount(rest)
      if (!amount) return null
      const desc   = rest.replace(/r?\$?\s*\d+[,.]?\d*/i, '').trim()
      return { command: 'receita', amount, category: 'receita', description: desc }
    }
  }

  return null
}
