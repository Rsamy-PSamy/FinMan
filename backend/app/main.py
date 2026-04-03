import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .db import init_db, check_db
from .routes_auth import router as auth_router
from .routes_transactions import router as tx_router
from .routes_lenders import router as lenders_router
from .routes_investments import router as investments_router
from .routes_borrowers import router as borrowers_router
from .routes_lending_transactions import router as lending_transactions_router

app = FastAPI(title="FinMan API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://127.0.0.1:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    await init_db()


@app.get("/health")
async def health():
    db_ok = await check_db()
    if db_ok:
        return {"status": "ok", "db": "ok"}

    return JSONResponse(status_code=503, content={"status": "error", "db": "unreachable"})


app.include_router(auth_router)
app.include_router(tx_router)
app.include_router(lenders_router)
app.include_router(investments_router)
app.include_router(borrowers_router)
app.include_router(lending_transactions_router)

from a2wsgi import ASGIMiddleware
wsgi_app = ASGIMiddleware(app)
