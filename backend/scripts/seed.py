"""Simple seeding script to create a test admin user.

Run with:
    python -m backend.scripts.seed

"""
import asyncio
import os
import sys
from pathlib import Path

# Add parent directory to path so we can import app modules
sys.path.insert(0, str(Path(__file__).parent.parent))

from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie

from app.models import User, Transaction
from app.auth import hash_password


async def seed():
    mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017/finman")
    db_name = os.getenv("MONGO_DB", "finman")
    client = AsyncIOMotorClient(mongo_uri)
    await init_beanie(database=client.get_database(db_name), document_models=[User, Transaction])

    # Default admin (for historical compatibility)
    admin_email = os.getenv("ADMIN_EMAIL", "admin@example.com")
    admin_pass = os.getenv("ADMIN_PASSWORD", "password")

    existing = await User.find_one(User.email == admin_email)
    if not existing:
        user = User(email=admin_email, hashed_password=hash_password(admin_pass))
        await user.insert()
        print(f"Created admin user -> {admin_email} / {admin_pass}")
    else:
        print(f"Admin user ({admin_email}) already exists")

    # Developer/test user (added as requested)
    dev_email = os.getenv("DEV_USER_EMAIL", "rathinasamy@gmail.com")
    dev_pass = os.getenv("DEV_USER_PASSWORD", "Admin@102030")

    existing_dev = await User.find_one(User.email == dev_email)
    if not existing_dev:
        dev = User(email=dev_email, hashed_password=hash_password(dev_pass))
        await dev.insert()
        print(f"Created dev user -> {dev_email} / {dev_pass}")
    else:
        print(f"Dev user ({dev_email}) already exists")


if __name__ == "__main__":
    asyncio.run(seed())
