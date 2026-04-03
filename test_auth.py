#!/usr/bin/env python
"""Quick test script for auth endpoints"""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie
from app.models import User
from app.auth import hash_password

async def main():
    mongo_uri = "mongodb://localhost:27017/finman"
    client = AsyncIOMotorClient(mongo_uri)
    await init_beanie(database=client.get_database("finman"), document_models=[User])
    
    email = "rathinasamy@gmail.com"
    password = "Admin@102030"
    
    # Check if user exists
    existing = await User.find_one(User.email == email)
    if existing:
        print(f"User {email} already exists in DB")
    else:
        try:
            user = User(email=email, hashed_password=hash_password(password))
            await user.insert()
            print(f"Created user {email}")
        except Exception as e:
            print(f"Error creating user: {e}")
    
    await client.close()

if __name__ == "__main__":
    asyncio.run(main())
