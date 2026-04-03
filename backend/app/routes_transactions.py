from fastapi import APIRouter, Depends
from typing import List
from .schemas import TransactionCreate
from .models import Transaction
from .dependencies import get_current_user

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("/", response_model=List[Transaction])
async def list_transactions(user = Depends(get_current_user)):
    return await Transaction.find(Transaction.user_id == str(user.id)).to_list()


@router.post("/", response_model=Transaction)
async def create_transaction(payload: TransactionCreate, user = Depends(get_current_user)):
    tx = Transaction(user_id=str(user.id), amount=payload.amount, category=payload.category, note=payload.note)
    await tx.insert()
    return tx
