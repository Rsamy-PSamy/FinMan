from fastapi import APIRouter, Depends, HTTPException
from typing import List
from .schemas import BorrowerCreate, BorrowerUpdate
from .models import Borrower
from .dependencies import get_current_user

router = APIRouter(prefix="/borrowers", tags=["borrowers"])


@router.get("/", response_model=List[Borrower])
async def list_borrowers(user = Depends(get_current_user)):
    return await Borrower.find(Borrower.user_id == str(user.id)).to_list()


@router.post("/", response_model=Borrower)
async def create_borrower(payload: BorrowerCreate, user = Depends(get_current_user)):
    borrower = Borrower(
        user_id=str(user.id),
        name=payload.name,
        contact=payload.contact,
        address=payload.address,
        notes=payload.notes
    )
    await borrower.insert()
    return borrower


@router.get("/{borrower_id}", response_model=Borrower)
async def get_borrower(borrower_id: str, user = Depends(get_current_user)):
    borrower = await Borrower.get(borrower_id)
    if not borrower or borrower.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Borrower not found")
    return borrower


@router.put("/{borrower_id}", response_model=Borrower)
async def update_borrower(borrower_id: str, payload: BorrowerUpdate, user = Depends(get_current_user)):
    borrower = await Borrower.get(borrower_id)
    if not borrower or borrower.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Borrower not found")
    
    update_data = payload.dict(exclude_unset=True)
    await borrower.update({"$set": update_data})
    return borrower


@router.delete("/{borrower_id}")
async def delete_borrower(borrower_id: str, user = Depends(get_current_user)):
    borrower = await Borrower.get(borrower_id)
    if not borrower or borrower.user_id != str(user.id):
        raise HTTPException(status_code=404, detail="Borrower not found")
    
    await borrower.delete()
    return {"status": "deleted"}
