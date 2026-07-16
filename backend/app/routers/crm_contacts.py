from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.crm import ContactCreate, ContactUpdate, ContactResponse
from app.services.crm_service import CRMService
from app.middleware.auth_middleware import get_current_user
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Optional

router = APIRouter(prefix="/contacts", tags=["CRM Contacts"])

ALLOWED_CRM_ROLES = ["Admin", "Manager", "HR", "Employee"]

@router.get("", response_model=List[ContactResponse])
async def list_contacts(
    company_id: Optional[str] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    contacts = await CRMService.list_contacts(db, company_id=company_id, search=search)
    return contacts

@router.get("/{contact_id}", response_model=ContactResponse)
async def get_contact(
    contact_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    contact = await CRMService.get_contact(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    return contact

@router.post("", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
async def create_contact(
    contact_data: ContactCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_CRM_ROLES:
        raise HTTPException(status_code=403, detail="Not authorized to create contacts")
        
    new_contact = await CRMService.create_contact(db, contact_data, user_id, user_name)
    return new_contact

@router.put("/{contact_id}", response_model=ContactResponse)
async def update_contact(
    contact_id: str,
    update_data: ContactUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_CRM_ROLES:
        raise HTTPException(status_code=403, detail="Not authorized to update contacts")
        
    updated = await CRMService.update_contact(db, contact_id, update_data, user_id, user_name)
    if not updated:
        raise HTTPException(status_code=404, detail="Contact not found")
    return updated

@router.delete("/{contact_id}")
async def delete_contact(
    contact_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    if current_user.get("role") not in ["Admin", "Manager", "HR"]:
        raise HTTPException(status_code=403, detail="Insufficient privileges to delete contact")
        
    success = await CRMService.delete_contact(db, contact_id, str(current_user.get("_id")))
    if not success:
        raise HTTPException(status_code=404, detail="Contact not found")
    return {"message": "Contact removed successfully"}
