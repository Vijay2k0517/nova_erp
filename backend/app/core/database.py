from motor.motor_asyncio import AsyncIOMotorClient
import logging
from app.core.config import settings

logger = logging.getLogger("novaerp.db")

class Database:
    client: AsyncIOMotorClient = None
    db = None

db_helper = Database()

async def connect_to_mongo():
    logger.info("Connecting to MongoDB Client...")
    db_helper.client = AsyncIOMotorClient(settings.MONGODB_URL)
    db_helper.db = db_helper.client[settings.DATABASE_NAME]
    logger.info(f"Connected to MongoDB database: '{settings.DATABASE_NAME}'")

async def close_mongo_connection():
    if db_helper.client:
        logger.info("Closing MongoDB Connection...")
        db_helper.client.close()
        logger.info("MongoDB Connection Closed.")

async def get_db():
    return db_helper.db
