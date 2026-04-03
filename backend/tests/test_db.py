import os
import pytest

from backend.app.db import check_db


@pytest.mark.asyncio
async def test_db_ping():
    # Skip test unless a MongoDB URI is explicitly provided for CI/local test runs
    if not os.getenv("MONGO_URI"):
        pytest.skip("MONGO_URI not set; skip DB integration test")

    assert await check_db() is True
