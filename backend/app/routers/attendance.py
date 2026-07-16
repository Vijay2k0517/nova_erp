from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.attendance import AttendanceResponse, AttendanceTodayStatus, AttendanceStatsSummary
from app.services.attendance_service import AttendanceService
from app.middleware.auth_middleware import get_current_user, RoleChecker
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from typing import List, Optional
from datetime import datetime, timezone

router = APIRouter(prefix="/attendance", tags=["Attendance"])

@router.get("/me/status", response_model=AttendanceTodayStatus)
async def get_today_attendance_status(
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Returns the daily clocking status for the currently authenticated employee.
    """
    user_id = str(current_user["_id"])
    today_status = await AttendanceService.get_today_status(db, user_id)
    return today_status

@router.post("/clock-in", response_model=AttendanceResponse)
async def clock_in_employee(
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Logs a clock-in event for today. If after 09:15 AM, flags status as 'Late'.
    """
    user_id = str(current_user["_id"])
    record = await AttendanceService.clock_in(db, user_id)
    return record

@router.post("/clock-out", response_model=AttendanceResponse)
async def clock_out_employee(
    break_time: int = 15,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Logs a clock-out event for today, calculating decimal working hours minus break adjustments.
    """
    user_id = str(current_user["_id"])
    record = await AttendanceService.clock_out(db, user_id, break_time)
    return record

@router.get("/stats", response_model=AttendanceStatsSummary, dependencies=[Depends(RoleChecker(["Admin", "HR", "Manager"]))])
async def get_overall_attendance_stats(
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Compiles daily headcounts and active statuses (Present, Late, Leave). Restricted to Management.
    """
    stats = await AttendanceService.get_stats_summary(db)
    return stats

@router.get("/history", response_model=List[AttendanceResponse])
async def retrieve_attendance_history(
    employee_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Retrieves historical clocks logs. Non-admin users are restricted to viewing their own records.
    """
    # Authorization checks
    is_mgmt = current_user.get("role") in ["Admin", "HR", "Manager"]
    user_id = str(current_user["_id"])
    
    query = {}
    if is_mgmt and employee_id:
        query["user_id"] = employee_id
    elif not is_mgmt:
        query["user_id"] = user_id
        
    if start_date and end_date:
        query["date"] = {"$gte": start_date, "$lte": end_date}
    elif start_date:
        query["date"] = {"$gte": start_date}

    skip = (page - 1) * limit
    cursor = db["attendance"].find(query).skip(skip).limit(limit).sort("date", -1)
    records = await cursor.to_list(length=limit)
    
    # Map employee names to response documents
    for rec in records:
        rec["_id"] = str(rec["_id"])
        user_info = await db["users"].find_one({"_id": ObjectId(rec["user_id"])})
        if user_info:
            rec["employee_name"] = f"{user_info['first_name']} {user_info['last_name']}"
            rec["department"] = user_info.get("department", "Technical")
            
    return records
