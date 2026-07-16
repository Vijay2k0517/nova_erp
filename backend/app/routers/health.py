from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from motor.motor_asyncio import AsyncIOMotorDatabase
from datetime import datetime, timezone

router = APIRouter(tags=["Health"])

@router.get("/health")
async def health_check(db: AsyncIOMotorDatabase = Depends(get_db)):
    """
    Validates API runtime metrics and MongoDB datastore availability status.
    """
    try:
        # Perform minor ping
        await db.command("ping")
        return {
            "status": "healthy",
            "timestamp": datetime.now(timezone.utc),
            "service": "NovaERP Backend API Gateway",
            "database": {
                "connection": "connected",
                "target": db.name
            }
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database connection failed: {str(e)}"
        )
