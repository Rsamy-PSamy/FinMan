from fastapi import APIRouter, HTTPException, Depends
from .schemas import UserCreate, Token
from .models import User
from .auth import hash_password, verify_password, create_access_token
import traceback
import logging

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=Token)
async def register(payload: UserCreate):
    try:
        existing = await User.find_one(User.email == payload.email)
        if existing:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        hashed = hash_password(payload.password)
        user = User(email=payload.email, hashed_password=hashed)
        await user.insert()
        token = create_access_token(str(user.id))
        return {"access_token": token}
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Registration error: %s", e)
        raise HTTPException(status_code=500, detail=f"Registration failed: {str(e)}")


@router.post("/login", response_model=Token)
async def login(payload: UserCreate):
    try:
        user = await User.find_one(User.email == payload.email)
        if not user or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(status_code=401, detail="Invalid credentials")
        token = create_access_token(str(user.id))
        return {"access_token": token}
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Login error: %s", e)
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")
