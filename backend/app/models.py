from beanie import Document
from pydantic import EmailStr, BaseModel
from typing import Optional, List
from datetime import datetime

class User(Document):
    email: EmailStr
    hashed_password: str
    created_at: datetime = datetime.utcnow()

    class Settings:
        name = "users"

class Transaction(Document):
    user_id: str
    amount: float
    category: str
    note: Optional[str] = None
    created_at: datetime = datetime.utcnow()

    class Settings:
        name = "transactions"

class Budget(Document):
    user_id: str
    name: str
    limit: float

    class Settings:
        name = "budgets"
class Lender(Document):
    user_id: str
    name: str
    contact: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = datetime.utcnow()

    class Settings:
        name = "lenders"

class Investment(Document):
    user_id: str
    lender_id: str
    amount: float
    invested_date: datetime = datetime.utcnow()
    disinvested_amount: float = 0.0
    disinvested_date: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime = datetime.utcnow()

    class Settings:
        name = "investments"

class Borrower(Document):
    user_id: str
    name: str
    contact: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = datetime.utcnow()

    class Settings:
        name = "borrowers"

class Repayment(BaseModel):
    amount: float
    repayment_date: datetime
    created_at: datetime = datetime.utcnow()

class Settlement(BaseModel):
    year: int
    month: int
    settled_amount: float
    settlement_date: datetime
    created_at: datetime = datetime.utcnow()

class LendingTransaction(Document):
    user_id: str
    borrower_id: str
    amount: float
    lending_date: datetime = datetime.utcnow()
    interest_rate_per_month: float
    notes: Optional[str] = None
    repayments: List[Repayment] = []
    settlements: List[Settlement] = []
    created_at: datetime = datetime.utcnow()

    class Settings:
        name = "lending_transactions"