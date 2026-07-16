from fastapi import APIRouter, Depends, status
from app.core.database import get_db
from app.services.crm_service import CRMService
from app.middleware.auth_middleware import get_current_user
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import Dict, Any

router = APIRouter(prefix="/crm", tags=["CRM Integrated Dashboard"])

@router.get("/dashboard", response_model=Dict[str, Any])
async def get_crm_dashboard(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Returns full CRM KPIs, historical sales trends, funnels, and AI intelligence suggestions.
    """
    data = await CRMService.get_crm_dashboard(db)
    
    # Hide raw financials if simple standard employee
    user_role = current_user.get("role")
    if user_role not in ["Admin", "Manager", "HR"]:
         data["pipeline_value"] = 0.0
         data["revenue"] = 0.0
         data["average_deal_size"] = 0.0
         for f in data.get("funnel", []):
              f["value"] = 0.0
         for t in data.get("revenue_trend", []):
              t["revenue"] = 0.0
              
    return data
