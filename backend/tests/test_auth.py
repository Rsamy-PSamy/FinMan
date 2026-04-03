import asyncio
import pytest
from httpx import AsyncClient

from app.main import app
from app.models import User
from app.auth import hash_password


@pytest.mark.asyncio
async def test_register_and_login(monkeypatch):
    async with AsyncClient(app=app, base_url="http://test") as client:
        # register
        r = await client.post('/auth/register', json={"email": "t1@example.com", "password": "secret"})
        assert r.status_code == 200
        data = r.json()
        assert 'access_token' in data

        # login
        r2 = await client.post('/auth/login', json={"email": "t1@example.com", "password": "secret"})
        assert r2.status_code == 200
        data2 = r2.json()
        assert 'access_token' in data2
