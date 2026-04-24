from app.parser import parse_message
from app.finance import add_transaction, get_balance, get_monthly_summary, get_recent_transactions

HELP_TEXT = """*FinBot* - Seus financas no WhatsApp 💰

*Registrar gasto:*
  gastei 50 no mercado
  paguei 120 aluguel
  comprei 30 no ifood

*Registrar receita:*
  recebi 2000 salário
  ganhei 500 freela

*Consultas:*
  resumo  — resumo do mês
  extrato — últimas 10 transações
  saldo   — saldo atual
  ajuda   — esta mensagem"""


def handle_message(phone: str, body: str) -> str:
    parsed = parse_message(body)

    if parsed is None:
        return "Não entendi. Tente:\n  gastei 50 mercado\n  recebi 1000 salário\n  ou mande *ajuda*"

    cmd = parsed["command"]

    if cmd in ("ajuda", "oi", "menu"):
        return HELP_TEXT

    if cmd == "saldo":
        saldo = get_balance(phone)
        emoji = "✅" if saldo >= 0 else "⚠️"
        return f"{emoji} Seu saldo atual: *R$ {saldo:.2f}*"

    if cmd == "resumo":
        s = get_monthly_summary(phone)
        lines = [
            "📊 *Resumo do mês:*",
            f"  Receitas: R$ {s['receitas']:.2f}",
            f"  Gastos:   R$ {s['gastos']:.2f}",
            f"  Saldo:    R$ {s['saldo']:.2f}",
        ]
        if s["por_categoria"]:
            lines.append("\n*Por categoria:*")
            for cat, val in sorted(s["por_categoria"].items(), key=lambda x: -x[1]):
                lines.append(f"  {cat}: R$ {val:.2f}")
        return "\n".join(lines)

    if cmd == "extrato":
        txs = get_recent_transactions(phone)
        if not txs:
            return "Nenhuma transação registrada ainda."
        lines = ["📋 *Últimas transações:*"]
        for t in txs:
            emoji = "➕" if t.type == "receita" else "➖"
            date = t.created_at.strftime("%d/%m")
            lines.append(f"  {emoji} {date} {t.category} R$ {t.amount:.2f} {t.description}")
        return "\n".join(lines)

    if cmd == "gasto":
        add_transaction(phone, "gasto", parsed["amount"], parsed["category"], parsed.get("description", ""))
        saldo = get_balance(phone)
        return (
            f"✅ Gasto anotado!\n"
            f"  Valor: R$ {parsed['amount']:.2f}\n"
            f"  Categoria: {parsed['category']}\n"
            f"  Saldo atual: R$ {saldo:.2f}"
        )

    if cmd == "receita":
        add_transaction(phone, "receita", parsed["amount"], "receita", parsed.get("description", ""))
        saldo = get_balance(phone)
        return (
            f"✅ Receita anotada!\n"
            f"  Valor: R$ {parsed['amount']:.2f}\n"
            f"  Saldo atual: R$ {saldo:.2f}"
        )

    return "Comando não reconhecido. Mande *ajuda*."
