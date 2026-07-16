from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.crm import LeadCreate, LeadUpdate, LeadResponse
from app.services.crm_service import CRMService
from app.middleware.auth_middleware import get_current_user
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Optional

router = APIRouter(prefix="/leads", tags=["CRM Leads"])

ALLOWED_CRM_ROLES = ["Admin", "Manager", "HR", "Employee"]

@router.get("", response_model=List[LeadResponse])
async def list_leads(
    search: Optional[str] = None,
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    leads = await CRMService.list_leads(db, search=search, status=status)
    return leads

@router.get("/{lead_id}", response_model=LeadResponse)
async def get_lead(
    lead_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    lead = await CRMService.get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

@router.post("", response_model=LeadResponse, status_code=status.HTTP_201_CREATED)
async def create_lead(
    lead_data: LeadCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_CRM_ROLES:
        raise HTTPException(status_code=403, detail="Unauthorized to save leads")

    # Automatically set owner if details not specified
    if not lead_data.owner_id:
         lead_data.owner_id = user_id
         
    new_lead = await CRMService.create_lead(db, lead_data, user_id, user_name)
    return new_lead

@router.put("/{lead_id}", response_model=LeadResponse)
async def update_lead(
    lead_id: str,
    update_data: LeadUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_CRM_ROLES:
        raise HTTPException(status_code=403, detail="Unauthorized to modify leads")
        
    updated = await CRMService.update_lead(db, lead_id, update_data, user_id, user_name)
    if not updated:
        raise HTTPException(status_code=404, detail="Lead not found")
    return updated

@router.delete("/{lead_id}")
async def delete_lead(
    lead_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    if current_user.get("role") not in ["Admin", "Manager", "HR"]:
        raise HTTPException(status_code=403, detail="Permission denied to delete lead")
        
    success = await CRMService.delete_lead(db, lead_id, str(current_user.get("_id")))
    if not success:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"message": "Lead archived successfully"}
