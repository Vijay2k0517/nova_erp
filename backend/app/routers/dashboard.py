from fastapi import APIRouter, Depends
from app.core.database import get_db
from app.schemas.dashboard import DashboardMetricsResponse
from app.services.dashboard_service import DashboardService
from app.middleware.auth_middleware import get_current_user
from motor.motor_asyncio import AsyncIOMotorDatabase

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/metrics", response_model=DashboardMetricsResponse)
async def get_dashboard_metrics(
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Retrieves aggregated enterprise stats, sparklines, chart feeds and meetings events.
    """
    metrics = await DashboardService.get_dashboard_metrics(db)
    return metrics
