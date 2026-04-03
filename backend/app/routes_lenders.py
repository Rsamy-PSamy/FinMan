from fastapi import APIRouter, Depends, HTTPException
from typing import List
from .schemas import LenderCreate, LenderUpdate
from .models import Lender
from .dependencies import get_current_user

router = APIRouter(prefix="/lenders", tags=["lenders"])


@router.get("/", response_model=List[Lender])
async def list_lenders(user = Depends(get_current_user)):
    return await Lender.find(Lender.user_id == str(user.id)).to_list()


@router.post("/", response_model=Lender)
async def create_lender(payload: LenderCreate, user = Depends(get_current_user)):
    lender = Lender(
        user_id=str(user.id),
        name=payload.name,
        contact=payload.contact,
        address=payload.address,
        notes=payload.notes
    )
    await lender.insert()
    return lender


@router.get("/{lender_id}", response_model=Lender)
async def get_lender(lender_id: str, user = Depends(get_current_user)):
    lender = await Lender.get(lender_id)
    if not lender or lender.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Lender not found")
    return lender


@router.put("/{lender_id}", response_model=Lender)
async def update_lender(lender_id: str, payload: LenderUpdate, user = Depends(get_current_user)):
    lender = await Lender.get(lender_id)
    if not lender or lender.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Lender not found")
    
    update_data = payload.dict(exclude_unset=True)
    await lender.update({"$set": update_data})
    return lender


@router.delete("/{lender_id}")
async def delete_lender(lender_id: str, user = Depends(get_current_user)):
    lender = await Lender.get(lender_id)
    if not lender or lender.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Lender not found")
    
    await lender.delete()
    return {"status": "deleted"}
