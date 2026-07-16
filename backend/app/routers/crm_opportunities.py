from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.crm import OpportunityCreate, OpportunityUpdate, OpportunityResponse
from app.services.crm_service import CRMService
from app.middleware.auth_middleware import get_current_user
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Optional, Dict, Any

router = APIRouter(prefix="", tags=["CRM Opportunities & Pipeline"])

ALLOWED_CRM_ROLES = ["Admin", "Manager", "HR", "Employee"]

@router.get("/opportunities", response_model=List[OpportunityResponse])
async def list_opportunities(
    search: Optional[str] = None,
    stage: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    opportunities = await CRMService.list_opportunities(db, search=search, stage=stage)
    
    # PROTECTED FIELD GUARD: Hide opportunity values for simple non-sales employees
    user_role = current_user.get("role")
    if user_role not in ["Admin", "Manager", "HR"]:
         # Mask value as 0.0 or restrict if not permitted
         for o in opportunities:
              o["value"] = 0.0 # Guarded reference values representation
              
    return opportunities

@router.get("/opportunities/{opp_id}", response_model=OpportunityResponse)
async def get_opportunity(
    opp_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    opp = await CRMService.get_opportunity(db, opp_id)
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
        
    user_role = current_user.get("role")
    if user_role not in ["Admin", "Manager", "HR"] and opp["assigned_salesperson_id"] != str(current_user["_id"]):
         opp["value"] = 0.0 # Guarded value field
         
    return opp

@router.post("/opportunities", response_model=OpportunityResponse, status_code=status.HTTP_201_CREATED)
async def create_opportunity(
    opp_data: OpportunityCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_CRM_ROLES:
        raise HTTPException(status_code=403, detail="Unauthorized client")
        
    if not opp_data.assigned_salesperson_id:
        opp_data.assigned_salesperson_id = user_id

    new_opp = await CRMService.create_opportunity(db, opp_data, user_id, user_name)
    return new_opp

@router.put("/opportunities/{opp_id}", response_model=OpportunityResponse)
async def update_opportunity(
    opp_id: str,
    update_data: OpportunityUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_CRM_ROLES:
        raise HTTPException(status_code=403, detail="Unauthorized user edit request")
        
    updated = await CRMService.update_opportunity(db, opp_id, update_data, user_id, user_name)
    if not updated:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    return updated

@router.delete("/opportunities/{opp_id}")
async def delete_opportunity(
    opp_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    if current_user.get("role") not in ["Admin", "Manager"]:
        raise HTTPException(status_code=403, detail="Only Managers or Admins can purge deals")
        
    success = await CRMService.delete_opportunity(db, opp_id, str(current_user.get("_id")))
    if not success:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    return {"message": "Opportunity deleted successfully"}


# --- KANBAN AGGREGATION VIEW ---
@router.get("/pipeline")
async def get_pipeline_kanban(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
) -> Dict[str, List[Dict[str, Any]]]:
    """
    Returns pipeline board opportunities grouped by stage.
    """
    stages_list = ["New", "Qualified", "Discovery", "Proposal", "Negotiation", "Contract", "Won", "Lost"]
    pipeline = {stage: [] for stage in stages_list}
    
    opportunities = await CRMService.list_opportunities(db)
    
    # Hide values for unauthorized users
    user_role = current_user.get("role")
    is_sales_role = user_role in ["Admin", "Manager", "HR"]
    
    for opp in opportunities:
        stage = opp.get("stage", "New")
        if stage not in pipeline:
            pipeline[stage] = []
            
        if not is_sales_role and opp.get("assigned_salesperson_id") != str(current_user["_id"]):
             opp["value"] = 0.0 # Guarded value field
             
        pipeline[stage].append(opp)
        
    return pipeline
