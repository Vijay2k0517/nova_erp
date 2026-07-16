from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.department import DepartmentResponse, DepartmentCreate, DepartmentUpdate
from app.services.department_service import DepartmentService
from app.middleware.auth_middleware import get_current_user, RoleChecker
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List

router = APIRouter(prefix="/departments", tags=["Departments"])

@router.get("/", response_model=List[DepartmentResponse])
async def list_departments(
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Lists all departments with employee counts and attendance aggregations.
    """
    departments = await DepartmentService.get_all_departments(db)
    return departments

@router.post("/", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(RoleChecker(["Admin", "HR"]))])
async def create_department(
    data: DepartmentCreate,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Creates a new department. Restricted to Admin and HR.
    """
    exists = await db["departments"].find_one({"code": data.code.upper()})
    if exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Department with code '{data.code}' already exists."
        )
        
    created = await DepartmentService.create_department(db, data)
    return created

@router.put("/{department_id}", response_model=DepartmentResponse, dependencies=[Depends(RoleChecker(["Admin", "HR"]))])
async def update_department(
    department_id: str,
    data: DepartmentUpdate,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Updates department configurations. Restricted to Admin and HR.
    """
    updated = await DepartmentService.update_department(db, department_id, data)
    if not updated:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found."
        )
    return updated
