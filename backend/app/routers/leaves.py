from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.leave import LeaveRequestResponse, LeaveRequestCreate, LeaveBalanceResponse
from app.services.leave_service import LeaveService
from app.middleware.auth_middleware import get_current_user, RoleChecker
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from typing import List, Optional
from datetime import datetime, timezone

router = APIRouter(prefix="/leaves", tags=["Leaves"])

@router.get("/me", response_model=List[LeaveRequestResponse])
async def get_my_leaves(
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Retrieves the leave history for the logged-in employee.
    """
    user_id = str(current_user["_id"])
    cursor = db["leave_requests"].find({"user_id": user_id}).sort("created_at", -1)
    requests = await cursor.to_list(length=100)
    for r in requests:
        r["_id"] = str(r["_id"])
    return requests

@router.get("/me/balances", response_model=LeaveBalanceResponse)
async def get_my_balances(
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Fetches the remaining and used leave balances for the logged-in employee.
    """
    user_id = str(current_user["_id"])
    balances = await LeaveService.get_leave_balances(db, user_id)
    return balances

@router.post("/", response_model=LeaveRequestResponse, status_code=status.HTTP_201_CREATED)
async def request_leave(
    data: LeaveRequestCreate,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Lodges a leave request. Starts in 'Pending' status.
    """
    user_id = str(current_user["_id"])
    request = await LeaveService.apply_leave(db, user_id, data)
    return request

@router.get("/", response_model=List[LeaveRequestResponse], dependencies=[Depends(RoleChecker(["Admin", "HR", "Manager"]))])
async def list_all_leaves(
    status_filter: Optional[str] = None,
    department: Optional[str] = None,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Lists all leave request applications. Restricted to Admin, HR, and Managers.
    """
    query = {}
    if status_filter:
        query["status"] = status_filter
    if department:
        query["department"] = department
        
    cursor = db["leave_requests"].find(query).sort("created_at", -1)
    requests = await cursor.to_list(length=200)
    for r in requests:
        r["_id"] = str(r["_id"])
    return requests

@router.post("/{request_id}/approve", response_model=LeaveRequestResponse, dependencies=[Depends(RoleChecker(["Admin", "HR", "Manager"]))])
async def approve_leave_request(
    request_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Approves a leave request. Restricted to Admin, HR, and Managers.
    """
    reviewer_id = str(current_user["_id"])
    record = await LeaveService.process_leave_status(db, request_id, reviewer_id, approve=True)
    return record

@router.post("/{request_id}/reject", response_model=LeaveRequestResponse, dependencies=[Depends(RoleChecker(["Admin", "HR", "Manager"]))])
async def reject_leave_request(
    request_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Rejects a leave request. Restricted to Admin, HR, and Managers.
    """
    reviewer_id = str(current_user["_id"])
    record = await LeaveService.process_leave_status(db, request_id, reviewer_id, approve=False)
    return record
