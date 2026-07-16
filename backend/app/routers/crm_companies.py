from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.crm import CompanyCreate, CompanyUpdate, CompanyResponse
from app.services.crm_service import CRMService
from app.middleware.auth_middleware import get_current_user, RoleChecker
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Optional

router = APIRouter(prefix="", tags=["CRM Companies & Customers"])

# Admin, Manager, Sales Manager, Sales Rep, HR allowed
ALLOWED_CRM_ROLES = ["Admin", "Manager", "HR", "Employee"] 

@router.get("/companies", response_model=List[CompanyResponse])
async def list_companies(
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    List all active organizations.
    """
    companies = await CRMService.list_companies(db, search=search)
    return companies

@router.get("/customers", response_model=List[CompanyResponse])
async def list_customers(
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    List active companies/accounts (synonymous with status = Active).
    """
    companies = await CRMService.list_companies(db, search=search)
    # Filter only Active companies
    return [c for c in companies if c.get("status") == "Active"]

@router.get("/companies/{company_id}", response_model=CompanyResponse)
async def get_company(
    company_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    company = await CRMService.get_company(db, company_id)
    if not company:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found"
        )
    return company

@router.post("/companies", response_model=CompanyResponse, status_code=status.HTTP_201_CREATED)
async def create_company(
    company_data: CompanyCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    # Restrict creation to Admin, Manager and Sales representatives
    if current_user.get("role") not in ALLOWED_CRM_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions to register a company"
        )
    
    new_company = await CRMService.create_company(db, company_data, user_id, user_name)
    return new_company

@router.put("/companies/{company_id}", response_model=CompanyResponse)
async def update_company(
    company_id: str,
    update_data: CompanyUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_CRM_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to edit company profiles"
        )
        
    updated = await CRMService.update_company(db, company_id, update_data, user_id, user_name)
    if not updated:
        raise HTTPException(status_code=404, detail="Company not found")
    return updated

@router.delete("/companies/{company_id}")
async def delete_company(
    company_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    # Only Admin, Manager, HR can delete companies
    if current_user.get("role") not in ["Admin", "Manager", "HR"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins or Managers can archive company profiles"
        )
        
    success = await CRMService.delete_company(db, company_id, str(current_user.get("_id")))
    if not success:
        raise HTTPException(status_code=404, detail="Company not found")
    return {"message": "Company archived successfully"}
