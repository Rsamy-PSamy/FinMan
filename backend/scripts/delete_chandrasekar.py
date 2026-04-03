import asyncio
import os
import sys
from pathlib import Path

# Add parent directory to path so we can import app modules
sys.path.insert(0, str(Path(__file__).parent.parent))

from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie

from app.models import Lender, Investment, Borrower, LendingTransaction

async def remove_lending_amount():
    mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017/finman")
    db_name = os.getenv("MONGO_DB", "finman")
    client = AsyncIOMotorClient(mongo_uri)
    await init_beanie(database=client.get_database(db_name), document_models=[Lender, Investment, Borrower, LendingTransaction])

    # 1. Check if Chandrasekar is a lender
    lenders = await Lender.find(Lender.name == "Chandrasekar").to_list()
    if lenders:
        print(f"Found {len(lenders)} Lenders named Chandrasekar")
        for lender in lenders:
            investments = await Investment.find(Investment.lender_id == str(lender.id)).to_list()
            print(f"Found {len(investments)} investments for lender {lender.name}")
            for inv in investments:
                await inv.delete()
                print(f"Deleted investment for lender {lender.name} (Amount: {inv.amount})")

    # 2. Check if Chandrasekar is a borrower
    borrowers = await Borrower.find(Borrower.name == "Chandrasekar").to_list()
    if borrowers:
        print(f"Found {len(borrowers)} Borrowers named Chandrasekar")
        for borrower in borrowers:
            lending_txs = await LendingTransaction.find(LendingTransaction.borrower_id == str(borrower.id)).to_list()
            print(f"Found {len(lending_txs)} lending transactions for borrower {borrower.name}")
            for tx in lending_txs:
                await tx.delete()
                print(f"Deleted lending transaction for borrower {borrower.name} (Amount: {tx.amount})")
    
    # Alternatively, do regex search for partial names:
    # We'll just be safe and do full name exact match first.

if __name__ == "__main__":
    asyncio.run(remove_lending_amount())
