from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.crm import QuotationCreate, QuotationUpdate, QuotationResponse, ContractCreate, ContractUpdate, ContractResponse
from app.services.crm_service import CRMService
from app.middleware.auth_middleware import get_current_user
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Optional

router = APIRouter(prefix="", tags=["CRM Quotations & Contracts"])

ALLOWED_SALES_ROLES = ["Admin", "Manager", "HR"]

# --- QUOTATIONS ---
@router.get("/quotations", response_model=List[QuotationResponse])
async def list_quotations(
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    quotes = await CRMService.list_quotations(db, search=search)
    
    # RBAC protection: Mask grand total for simple employee views
    user_role = current_user.get("role")
    if user_role not in ALLOWED_SALES_ROLES:
        for q in quotes:
            q["grand_total"] = 0.0
            
    return quotes

@router.get("/quotations/{quote_id}", response_model=QuotationResponse)
async def get_quotation(
    quote_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    quote = await CRMService.get_quotation(db, quote_id)
    if not quote:
        raise HTTPException(status_code=404, detail="Quotation not found")
        
    user_role = current_user.get("role")
    if user_role not in ALLOWED_SALES_ROLES:
        quote["grand_total"] = 0.0
        
    return quote

@router.post("/quotations", response_model=QuotationResponse, status_code=status.HTTP_201_CREATED)
async def create_quotation(
    quote_data: QuotationCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_SALES_ROLES and current_user.get("role") != "Employee":
        raise HTTPException(status_code=403, detail="Unauthorized")
        
    new_quote = await CRMService.create_quotation(db, quote_data, user_id, user_name)
    return new_quote

@router.put("/quotations/{quote_id}", response_model=QuotationResponse)
async def update_quotation(
    quote_id: str,
    update_data: QuotationUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_SALES_ROLES:
        raise HTTPException(status_code=403, detail="Unauthorized to edit quotations pricing")
        
    updated = await CRMService.update_quotation(db, quote_id, update_data, user_id, user_name)
    if not updated:
        raise HTTPException(status_code=404, detail="Quotation not found")
    return updated


# --- CONTRACTS ---
@router.get("/contracts", response_model=List[ContractResponse])
async def list_contracts(
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    contracts = await CRMService.list_contracts(db, search=search)
    
    # Mask contract values for standard roles
    user_role = current_user.get("role")
    if user_role not in ALLOWED_SALES_ROLES:
        for c in contracts:
            c["value"] = 0.0
            
    return contracts

@router.get("/contracts/{contract_id}", response_model=ContractResponse)
async def get_contract(
    contract_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    contract = await CRMService.get_contract(db, contract_id)
    if not contract:
        raise HTTPException(status_code=404, detail="Contract not found")
        
    user_role = current_user.get("role")
    if user_role not in ALLOWED_SALES_ROLES:
        contract["value"] = 0.0
        
    return contract

@router.post("/contracts", response_model=ContractResponse, status_code=status.HTTP_201_CREATED)
async def create_contract(
    contract_data: ContractCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_SALES_ROLES:
        raise HTTPException(status_code=403, detail="Unauthorized to upload contracts details")
        
    new_contract = await CRMService.create_contract(db, contract_data, user_id, user_name)
    return new_contract

@router.put("/contracts/{contract_id}", response_model=ContractResponse)
async def update_contract(
    contract_id: str,
    update_data: ContractUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    
    if current_user.get("role") not in ALLOWED_SALES_ROLES:
        raise HTTPException(status_code=403, detail="Unauthorized to edit contract details")
        
    updated = await CRMService.update_contract(db, contract_id, update_data, user_id, user_name)
    if not updated:
        raise HTTPException(status_code=404, detail="Contract not found")
    return updated
