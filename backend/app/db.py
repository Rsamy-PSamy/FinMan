import os
import logging
from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie

from .models import User, Transaction, Budget, Lender, Investment, Borrower, LendingTransaction

logger = logging.getLogger(__name__)
client: AsyncIOMotorClient | None = None


async def init_db():
    """Initialize the Beanie ODM with the configured MongoDB.

    Sets a module-level `client` that can be used elsewhere and for health checks.
    """
    global client
    mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017/finman")
    db_name = os.getenv("MONGO_DB", "finman")
    client = AsyncIOMotorClient(mongo_uri)
    await init_beanie(database=client.get_database(db_name), document_models=[User, Transaction, Budget, Lender, Investment, Borrower, LendingTransaction])
    logger.info("Connected to MongoDB at %s/%s", mongo_uri, db_name)


async def check_db() -> bool:
    """Ping the MongoDB server to verify connectivity."""
    global client
    if client is None:
        logger.warning("check_db called before client initialized")
        return False
    try:
        await client.admin.command("ping")
        return True
    except Exception as exc:  # pragma: no cover - runtime dependent
        logger.exception("MongoDB ping failed: %s", exc)
        return False


def get_client() -> AsyncIOMotorClient | None:
    return client
