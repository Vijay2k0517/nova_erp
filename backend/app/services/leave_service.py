from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from fastapi import HTTPException, status
from app.schemas.leave import LeaveRequestCreate

class LeaveService:
    @classmethod
    async def get_leave_balances(cls, db: AsyncIOMotorDatabase, user_id: str) -> Dict[str, Any]:
        """
        Calculates remaining leave allocations. Allots max limits per type.
        """
        limits = {
            "Annual": 15,
            "Casual": 10,
            "Medical": 10,
            "Work-From-Home": 24,
            "Maternity": 0,
            "Emergency": 5
        }
        
        # Aggregate approved leave request days per type
        approved_requests = await db["leave_requests"].find({
            "user_id": user_id,
            "status": "Approved"
        }).to_list(length=100)
        
        used = {k: 0 for k in limits.keys()}
        for req in approved_requests:
            lt = req.get("leave_type")
            if lt in used:
                # Calculate elapsed days in request range
                start = req["start_date"]
                end = req["end_date"]
                days = (end - start).days + 1
                used[lt] += max(1, days)
                
        balances = {lt: max(0, limits[lt] - used[lt]) for lt in limits.keys()}
        
        return {
            "allotted": limits,
            "used": used,
            "balances": balances
        }

    @classmethod
    async def apply_leave(
        cls, db: AsyncIOMotorDatabase, user_id: str, data: LeaveRequestCreate
    ) -> Dict[str, Any]:
        """
        Creates a leave request. Checks for overlapping dates.
        """
        # Ensure dates are valid
        if data.start_date > data.end_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Starting date cannot fall after ending date."
            )
            
        # Check collision with other active leaves
        overlapping = await db["leave_requests"].find_one({
            "user_id": user_id,
            "status": {"$in": ["Pending", "Approved"]},
            "$or": [
                {
                    "start_date": {"$lte": data.end_date},
                    "end_date": {"$gte": data.start_date}
                }
            ]
        })
        if overlapping:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You have a pending or approved leave request overlapping this date range."
            )
            
        user = await db["users"].find_one({"_id": ObjectId(user_id)})
        emp_name = f"{user['first_name']} {user['last_name']}" if user else "Unknown Employee"
        dept = user.get("department", "Technical") if user else "Technical"
        
        doc = {
            "user_id": user_id,
            "employee_name": emp_name,
            "department": dept,
            "leave_type": data.leave_type,
            "start_date": data.start_date,
            "end_date": data.end_date,
            "reason": data.reason,
            "status": "Pending",
            "approved_by": None,
            "approved_at": None,
            "created_at": datetime.now(timezone.utc)
        }
        
        result = await db["leave_requests"].insert_one(doc)
        doc["_id"] = str(result.inserted_id)
        
        # Log system activity
        await db["activities"].insert_one({
            "user_name": emp_name,
            "action": "LEAVE_APPLIED",
            "description": f"Applied for {data.leave_type} Leave: {data.start_date.strftime('%b %d')} to {data.end_date.strftime('%b %d')}.",
            "timestamp": datetime.now(timezone.utc)
        })
        
        return doc

    @classmethod
    async def process_leave_status(
        cls, db: AsyncIOMotorDatabase, request_id: str, reviewer_id: str, approve: bool
    ) -> Dict[str, Any]:
        """
        Approves or Rejects a leave request. Logs the transaction.
        """
        request = await db["leave_requests"].find_one({"_id": ObjectId(request_id)})
        if not request:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Leave application record not found."
            )
            
        if request["status"] != "Pending":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot edit request. Already {request['status']}."
            )
            
        reviewer = await db["users"].find_one({"_id": ObjectId(reviewer_id)})
        reviewer_name = f"{reviewer['first_name']} {reviewer['last_name']}" if reviewer else "Supervisor"
        
        new_status = "Approved" if approve else "Rejected"
        
        updated = await db["leave_requests"].find_one_and_update(
            {"_id": ObjectId(request_id)},
            {
                "$set": {
                    "status": new_status,
                    "approved_by": reviewer_name,
                    "approved_at": datetime.now(timezone.utc)
                }
            },
            return_document=True
        )
        updated["_id"] = str(updated["_id"])
        
        # Audit log creation
        await db["activities"].insert_one({
            "user_name": reviewer_name,
            "action": "LEAVE_APPROVED" if approve else "LEAVE_REJECTED",
            "description": f"{new_status} leave Request ({request['leave_type']}) for {request['employee_name']}.",
            "timestamp": datetime.now(timezone.utc)
        })
        
        # Automatically update user status to "On-Leave" if approved and leave overlaps today
        if approve:
            now = datetime.now(timezone.utc)
            if request["start_date"] <= now <= request["end_date"]:
                await db["users"].update_one(
                    {"_id": ObjectId(request["user_id"])},
                    {"$set": {"employee_status": "On-Leave"}}
                )
                
        return updated
