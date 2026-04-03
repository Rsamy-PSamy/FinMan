from fastapi import APIRouter, Depends, HTTPException
from typing import List
from datetime import datetime
from .schemas import LendingTransactionCreate, LendingTransactionUpdate, RepaymentCreate, SettlementCreate
from .models import LendingTransaction, Repayment
from .dependencies import get_current_user

router = APIRouter(prefix="/lending-transactions", tags=["lending_transactions"])


@router.get("/", response_model=List[LendingTransaction])
async def list_lending_transactions(user = Depends(get_current_user)):
    return await LendingTransaction.find(LendingTransaction.user_id == str(user.id)).to_list()


@router.post("/", response_model=LendingTransaction)
async def create_lending_transaction(payload: LendingTransactionCreate, user = Depends(get_current_user)):
    lending_date = payload.lending_date
    if lending_date and isinstance(lending_date, str):
        lending_date = datetime.fromisoformat(lending_date)

    # Check available investment
    from .models import Investment
    investments = await Investment.find(Investment.user_id == str(user.id)).to_list()
    total_invested = sum(inv.amount - inv.disinvested_amount for inv in investments)
    from .models import LendingTransaction
    lendings = await LendingTransaction.find(LendingTransaction.user_id == str(user.id)).to_list()
    # Total lent is sum of (amount - total repayments)
    total_lent = sum(lt.amount - sum(r.amount for r in (lt.repayments or [])) for lt in lendings)
    available_investment = total_invested - total_lent
    if payload.amount > available_investment:
        raise HTTPException(status_code=400, detail=f"Lending amount exceeds available investment. Available: {available_investment}")
    transaction = LendingTransaction(
        user_id=str(user.id),
        borrower_id=payload.borrower_id,
        amount=payload.amount,
        lending_date=lending_date or datetime.utcnow(),
        interest_rate_per_month=payload.interest_rate_per_month,
        notes=payload.notes
    )
    await transaction.insert()
    return transaction


@router.get("/{transaction_id}", response_model=LendingTransaction)
async def get_lending_transaction(transaction_id: str, user = Depends(get_current_user)):
    transaction = await LendingTransaction.get(transaction_id)
    if not transaction or transaction.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Lending transaction not found")
    return transaction


@router.put("/{transaction_id}", response_model=LendingTransaction)
async def update_lending_transaction(transaction_id: str, payload: LendingTransactionUpdate, user = Depends(get_current_user)):
    transaction = await LendingTransaction.get(transaction_id)
    if not transaction or transaction.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Lending transaction not found")
    
    if payload.amount is not None:
        # Check available investment (excluding this specific transaction's current outstanding amount)
        from .models import Investment
        investments = await Investment.find(Investment.user_id == str(user.id)).to_list()
        total_invested = sum(inv.amount - inv.disinvested_amount for inv in investments)
        from .models import LendingTransaction
        lendings = await LendingTransaction.find(LendingTransaction.user_id == str(user.id)).to_list()
        
        # Calculate total lent EXCLUDING the current transaction
        other_lendings = [lt for lt in lendings if str(lt.id) != transaction_id]
        total_lent_others = sum(lt.amount - sum(r.amount for r in (lt.repayments or [])) for lt in other_lendings)
        
        available_investment = total_invested - total_lent_others
        if payload.amount > available_investment:
            raise HTTPException(status_code=400, detail=f"Lending amount exceeds available investment. Available: {available_investment}")

    update_data = payload.dict(exclude_unset=True)
    await transaction.update({"$set": update_data})
    return transaction


@router.delete("/{transaction_id}")
async def delete_lending_transaction(transaction_id: str, user = Depends(get_current_user)):
    transaction = await LendingTransaction.get(transaction_id)
    if not transaction or transaction.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Lending transaction not found")
    
    await transaction.delete()
    return {"status": "deleted"}


@router.post("/{transaction_id}/repay", response_model=LendingTransaction)
async def record_repayment(transaction_id: str, payload: RepaymentCreate, user = Depends(get_current_user)):
    transaction = await LendingTransaction.get(transaction_id)
    if not transaction or transaction.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Lending transaction not found")
    
    repayment_date = payload.repayment_date
    if repayment_date and isinstance(repayment_date, str):
        repayment_date = datetime.fromisoformat(repayment_date)
    
    repayment = Repayment(
        amount=payload.amount,
        repayment_date=repayment_date or datetime.utcnow()
    )
    
    if transaction.repayments is None:
        transaction.repayments = []
        
    transaction.repayments.append(repayment)
    await transaction.save()
    return transaction

@router.post("/{transaction_id}/settle", response_model=LendingTransaction)
async def record_settlement(transaction_id: str, payload: SettlementCreate, user = Depends(get_current_user)):
    transaction = await LendingTransaction.get(transaction_id)
    if not transaction or transaction.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Lending transaction not found")
    
    settlement_date = payload.settlement_date
    if settlement_date and isinstance(settlement_date, str):
        settlement_date = datetime.fromisoformat(settlement_date)
    
    from .models import Settlement
    settlement = Settlement(
        year=payload.year,
        month=payload.month,
        settled_amount=payload.settled_amount,
        settlement_date=settlement_date or datetime.utcnow()
    )
    
    if transaction.settlements is None:
        transaction.settlements = []
        
    # Check if this Year/Month is already settled
    if any(s.year == payload.year and s.month == payload.month for s in transaction.settlements):
        raise HTTPException(status_code=400, detail=f"Month {payload.month} of {payload.year} is already settled")

    transaction.settlements.append(settlement)
    await transaction.save()
    return transaction
