import pytest
from httpx import AsyncClient

from app.main import app


@pytest.mark.asyncio
async def test_transactions_flow():
    async with AsyncClient(app=app, base_url='http://test') as client:
        # register and get token
        r = await client.post('/auth/register', json={"email": "u1@example.com", "password": "pw"})
        token = r.json()['access_token']

        # create transaction
        r2 = await client.post('/transactions/', json={"amount": 12.5, "category": "groceries"}, headers={"Authorization": f"Bearer {token}"})
        assert r2.status_code == 200
        tx = r2.json()
        assert tx['amount'] == 12.5

        # list transactions
        r3 = await client.get('/transactions/', headers={"Authorization": f"Bearer {token}"})
        assert r3.status_code == 200
        lst = r3.json()
        assert len(lst) >= 1
