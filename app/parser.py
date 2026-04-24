import re

CATEGORY_KEYWORDS = {
    "alimentação": ["mercado", "supermercado", "feira", "restaurante", "lanche", "almoço", "jantar", "comida", "ifood"],
    "transporte": ["uber", "99", "ônibus", "metrô", "gasolina", "combustível", "táxi", "passagem"],
    "saúde": ["farmácia", "remédio", "médico", "consulta", "plano", "academia"],
    "lazer": ["cinema", "netflix", "spotify", "show", "bar", "viagem"],
    "moradia": ["aluguel", "luz", "água", "internet", "condomínio", "gás"],
    "vestuário": ["roupa", "sapato", "tênis", "calça", "camisa"],
}


def infer_category(text: str) -> str:
    text_lower = text.lower()
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(kw in text_lower for kw in keywords):
            return category
    return "outros"


def parse_amount(text: str) -> float | None:
    text = text.replace(",", ".")
    match = re.search(r"r?\$?\s*(\d+(?:\.\d{1,2})?)", text, re.IGNORECASE)
    return float(match.group(1)) if match else None


def parse_message(body: str) -> dict | None:
    body = body.strip()
    lower = body.lower()

    if lower in ("resumo", "extrato", "saldo", "ajuda", "oi", "menu"):
        return {"command": lower}

    for keyword in ("gastei", "paguei", "comprei", "gasto"):
        if lower.startswith(keyword):
            rest = body[len(keyword):].strip()
            amount = parse_amount(rest)
            if not amount:
                return None
            desc = re.sub(r"r?\$?\s*\d+[,.]?\d*", "", rest, flags=re.IGNORECASE).strip()
            category = infer_category(desc) if desc else "outros"
            return {"command": "gasto", "amount": amount, "category": category, "description": desc}

    for keyword in ("recebi", "ganhei", "entrada"):
        if lower.startswith(keyword):
            rest = body[len(keyword):].strip()
            amount = parse_amount(rest)
            if not amount:
                return None
            desc = re.sub(r"r?\$?\s*\d+[,.]?\d*", "", rest, flags=re.IGNORECASE).strip()
            return {"command": "receita", "amount": amount, "category": "receita", "description": desc}

    return None
