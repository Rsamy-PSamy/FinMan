from pydantic import BaseModel, EmailStr
from typing import Optional

class UserCreate(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TransactionCreate(BaseModel):
    amount: float
    category: str
    note: Optional[str] = None
class LenderCreate(BaseModel):
    name: str
    contact: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None

class LenderUpdate(BaseModel):
    name: Optional[str] = None
    contact: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None

class InvestmentCreate(BaseModel):
    lender_id: str
    amount: float
    invested_date: Optional[str] = None
    notes: Optional[str] = None

class InvestmentUpdate(BaseModel):
    amount: Optional[float] = None
    invested_date: Optional[str] = None
    notes: Optional[str] = None

class DisinvestmentCreate(BaseModel):
    disinvested_amount: float
    disinvested_date: Optional[str] = None

class BorrowerCreate(BaseModel):
    name: str
    contact: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None

class BorrowerUpdate(BaseModel):
    name: Optional[str] = None
    contact: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None

class LendingTransactionCreate(BaseModel):
    borrower_id: str
    amount: float
    lending_date: Optional[str] = None
    interest_rate_per_month: float
    notes: Optional[str] = None

class LendingTransactionUpdate(BaseModel):
    borrower_id: Optional[str] = None
    amount: Optional[float] = None
    lending_date: Optional[str] = None
    interest_rate_per_month: Optional[float] = None
    notes: Optional[str] = None

class RepaymentCreate(BaseModel):
    amount: float
    repayment_date: Optional[str] = None

class SettlementCreate(BaseModel):
    year: int
    month: int
    settled_amount: float
    settlement_date: Optional[str] = None