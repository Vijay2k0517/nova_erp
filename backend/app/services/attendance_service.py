from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime, timezone, time as dt_time, timedelta
from typing import List, Dict, Any, Optional
from fastapi import HTTPException, status

class AttendanceService:
    @classmethod
    async def get_today_status(cls, db: AsyncIOMotorDatabase, user_id: str) -> Dict[str, Any]:
        """
        Gives active clocked state for the current day.
        """
        today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        record = await db["attendance"].find_one({
            "user_id": user_id,
            "date": today_str
        })
        
        if not record:
            return {
                "is_clocked_in": False,
                "clock_in_time": None,
                "clock_out_time": None,
                "working_hours": 0.0,
                "status": "Absent"
            }
            
        return {
            "is_clocked_in": record.get("clock_out") is None,
            "clock_in_time": record.get("clock_in"),
            "clock_out_time": record.get("clock_out"),
            "working_hours": record.get("working_hours", 0.0),
            "status": record.get("status", "Present")
        }

    @classmethod
    async def clock_in(cls, db: AsyncIOMotorDatabase, user_id: str) -> Dict[str, Any]:
        """
        Registers clock-in event. Lateness starts after 09:15 AM local/standard time.
        """
        now = datetime.now(timezone.utc)
        today_str = now.strftime("%Y-%m-%d")
        
        # Check duplicate
        exists = await db["attendance"].find_one({
            "user_id": user_id,
            "date": today_str
        })
        if exists:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Employee has already logged a clock-in event for today."
            )
            
        # Check lateness threshold (e.g. 09:15 AM)
        local_hour = now.hour
        local_minute = now.minute
        status_label = "Present"
        if local_hour > 9 or (local_hour == 9 and local_minute > 15):
            status_label = "Late"
            
        log = {
            "user_id": user_id,
            "date": today_str,
            "clock_in": now,
            "clock_out": None,
            "working_hours": 0.0,
            "break_time": 0,
            "status": status_label,
            "created_at": now
        }
        
        result = await db["attendance"].insert_one(log)
        log["_id"] = str(result.inserted_id)
        
        # Log system audit event
        user = await db["users"].find_one({"_id": ObjectId(user_id)})
        user_name = f"{user['first_name']} {user['last_name']}" if user else "Unknown Employee"
        await db["activities"].insert_one({
            "user_name": user_name,
            "action": "ATTENDANCE_MARKED",
            "description": f"Clocked IN at {now.strftime('%I:%M %p')}. Status: {status_label}.",
            "timestamp": now
        })
        
        return log

    @classmethod
    async def clock_out(cls, db: AsyncIOMotorDatabase, user_id: str, break_time: int = 15) -> Dict[str, Any]:
        """
        Clocks out matching today's record and calculates work durations.
        """
        now = datetime.now(timezone.utc)
        today_str = now.strftime("%Y-%m-%d")
        
        record = await db["attendance"].find_one({
            "user_id": user_id,
            "date": today_str,
            "clock_out": None
        })
        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Active clock-in session for today not found."
            )
            
        clock_in_time = record["clock_in"]
        # Calculate active time
        delta = now - clock_in_time
        hours = delta.total_seconds() / 3600.0
        # Deduct break time
        hours = max(0.0, hours - (break_time / 60.0))
        hours = round(hours, 2)
        
        # Status adjustments based on final timings
        status_label = record["status"]
        if hours < 4.0:
            status_label = "Half-Day"
            
        updated = await db["attendance"].find_one_and_update(
            {"_id": record["_id"]},
            {
                "$set": {
                    "clock_out": now,
                    "working_hours": hours,
                    "break_time": break_time,
                    "status": status_label
                }
            },
            return_document=True
        )
        updated["_id"] = str(updated["_id"])
        
        user = await db["users"].find_one({"_id": ObjectId(user_id)})
        user_name = f"{user['first_name']} {user['last_name']}" if user else "Unknown Employee"
        await db["activities"].insert_one({
            "user_name": user_name,
            "action": "ATTENDANCE_MARKED",
            "description": f"Clocked OUT at {now.strftime('%I:%M %p')}. Worked {hours} hrs.",
            "timestamp": now
        })
        
        return updated

    @classmethod
    async def get_stats_summary(cls, db: AsyncIOMotorDatabase) -> Dict[str, Any]:
        """
        Compiles global employee attendance counts.
        """
        today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        total_headcount = await db["users"].count_documents({"is_active": True, "is_deleted": {"$ne": True}})
        
        # Fetch status distributions
        clocked_in = await db["attendance"].count_documents({"date": today_str})
        late_arrivals = await db["attendance"].count_documents({"date": today_str, "status": "Late"})
        on_leave = await db["leave_requests"].count_documents({
            "status": "Approved",
            "start_date": {"$lte": datetime.now(timezone.utc)},
            "end_date": {"$gte": datetime.now(timezone.utc)}
        })
        
        attendance_rate = 100.0
        if total_headcount > 0:
            attendance_rate = round((clocked_in / total_headcount) * 100, 2)
            
        # Get weekly sparklines rates mapping
        weekly_chart = []
        for i in range(7):
            d = (datetime.now(timezone.utc) - timedelta(days=i)).strftime("%Y-%m-%d")
            total = await db["attendance"].count_documents({"date": d})
            weekly_chart.append({
                "date": d,
                "rate": round((total / total_headcount * 100) if total_headcount > 0 else 100, 1)
            })
        weekly_chart.reverse()
        
        return {
            "total_headcount": total_headcount,
            "clocked_in_count": clocked_in,
            "late_arrivals_count": late_arrivals,
            "on_leave_count": on_leave,
            "attendance_rate": attendance_rate,
            "weekly_chart_rates": weekly_chart
        }
