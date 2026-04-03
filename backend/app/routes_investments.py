from fastapi import APIRouter, Depends, HTTPException
from typing import List
from datetime import datetime
from .schemas import InvestmentCreate, InvestmentUpdate, DisinvestmentCreate
from .models import Investment
from .dependencies import get_current_user

router = APIRouter(prefix="/investments", tags=["investments"])


@router.get("/", response_model=List[Investment])
async def list_investments(user = Depends(get_current_user)):
    return await Investment.find(Investment.user_id == str(user.id)).to_list()


@router.get("/lender/{lender_id}", response_model=List[Investment])
async def list_investments_by_lender(lender_id: str, user = Depends(get_current_user)):
    return await Investment.find(Investment.user_id == str(user.id), Investment.lender_id == lender_id).to_list()


@router.post("/", response_model=Investment)
async def create_investment(payload: InvestmentCreate, user = Depends(get_current_user)):
    investment = Investment(
        user_id=str(user.id),
        lender_id=payload.lender_id,
        amount=payload.amount,
        invested_date=payload.invested_date,
        notes=payload.notes
    )
    await investment.insert()
    return investment


@router.get("/{investment_id}", response_model=Investment)
async def get_investment(investment_id: str, user = Depends(get_current_user)):
    investment = await Investment.get(investment_id)
    if not investment or investment.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Investment not found")
    return investment


@router.put("/{investment_id}", response_model=Investment)
async def update_investment(investment_id: str, payload: InvestmentUpdate, user = Depends(get_current_user)):
    investment = await Investment.get(investment_id)
    if not investment or investment.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Investment not found")
    
    update_data = payload.dict(exclude_unset=True)
    await investment.update({"$set": update_data})
    return investment


@router.delete("/{investment_id}")
async def delete_investment(investment_id: str, user = Depends(get_current_user)):
    investment = await Investment.get(investment_id)
    if not investment or investment.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Investment not found")
    
    await investment.delete()
    return {"status": "deleted"}


@router.post("/{investment_id}/disinvest", response_model=Investment)
async def disinvest(investment_id: str, payload: DisinvestmentCreate, user = Depends(get_current_user)):
    investment = await Investment.get(investment_id)
    if not investment or investment.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Investment not found")
    
    if payload.disinvested_amount > investment.amount - investment.disinvested_amount:
        raise HTTPException(status_code=400, detail="Disinvested amount exceeds remaining investment")
    
    disinvested_date = payload.disinvested_date
    if disinvested_date and isinstance(disinvested_date, str):
        disinvested_date = datetime.fromisoformat(disinvested_date)
    
    investment.disinvested_amount += payload.disinvested_amount
    investment.disinvested_date = disinvested_date or datetime.utcnow()
    await investment.save()
    return investment
