from datetime import datetime
from sqlalchemy import extract, func
from app.database import Session, Transaction


def add_transaction(phone: str, type_: str, amount: float, category: str, description: str = ""):
    with Session() as s:
        t = Transaction(phone=phone, type=type_, amount=amount, category=category, description=description)
        s.add(t)
        s.commit()


def get_balance(phone: str) -> float:
    with Session() as s:
        receitas = s.query(func.sum(Transaction.amount)).filter(
            Transaction.phone == phone, Transaction.type == "receita"
        ).scalar() or 0
        gastos = s.query(func.sum(Transaction.amount)).filter(
            Transaction.phone == phone, Transaction.type == "gasto"
        ).scalar() or 0
        return receitas - gastos


def get_monthly_summary(phone: str) -> dict:
    now = datetime.utcnow()
    with Session() as s:
        rows = s.query(Transaction).filter(
            Transaction.phone == phone,
            extract("month", Transaction.created_at) == now.month,
            extract("year", Transaction.created_at) == now.year,
        ).all()

    receitas = sum(t.amount for t in rows if t.type == "receita")
    gastos = sum(t.amount for t in rows if t.type == "gasto")
    by_category: dict[str, float] = {}
    for t in rows:
        if t.type == "gasto":
            by_category[t.category] = by_category.get(t.category, 0) + t.amount

    return {"receitas": receitas, "gastos": gastos, "por_categoria": by_category, "saldo": receitas - gastos}


def get_recent_transactions(phone: str, limit: int = 10) -> list[Transaction]:
    with Session() as s:
        return (
            s.query(Transaction)
            .filter(Transaction.phone == phone)
            .order_by(Transaction.created_at.desc())
            .limit(limit)
            .all()
        )
