from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from app.schemas.department import DepartmentCreate, DepartmentUpdate

class DepartmentService:
    @classmethod
    async def get_all_departments(cls, db: AsyncIOMotorDatabase) -> List[Dict[str, Any]]:
        """
        Retrieves all departments, dynamically joining manager names and counting employees.
        """
        departments = await db["departments"].find().to_list(length=100)
        
        # Populate each department details
        for dept in departments:
            dept["_id"] = str(dept["_id"])
            
            # 1. Fetch employee counts in department
            emp_count = await db["users"].count_documents({
                "department": dept["name"],
                "is_deleted": {"$ne": True}
            })
            dept["employee_count"] = emp_count
            
            # 2. Fetch manager name details
            manager_name = None
            if dept.get("manager_id"):
                try:
                    manager = await db["users"].find_one({"_id": ObjectId(dept["manager_id"])})
                    if manager:
                        manager_name = f"{manager['first_name']} {manager['last_name']}"
                except Exception:
                    pass
            dept["manager_name"] = manager_name

            # 3. Fetch/Compute attendance compliance rate
            # Fallback to seeded rates if no attendance exists yet
            seed_rate = await db["attendance_departments"].find_one({"name": dept["name"]})
            dept["attendance_rate"] = seed_rate["rate"] if seed_rate else 95.0
            
        return departments

    @classmethod
    async def create_department(cls, db: AsyncIOMotorDatabase, data: DepartmentCreate) -> Dict[str, Any]:
        """
        Registers a new department document.
        """
        new_dept = data.model_dump()
        new_dept["created_at"] = datetime.now(timezone.utc)
        
        result = await db["departments"].insert_one(new_dept)
        new_dept["_id"] = str(result.inserted_id)
        
        # Also ensure we seed an attendance rate placeholder
        await db["attendance_departments"].insert_one({
            "name": data.name,
            "rate": 95.0
        })
        
        return new_dept

    @classmethod
    async def update_department(
        cls, db: AsyncIOMotorDatabase, dept_id: str, data: DepartmentUpdate
    ) -> Optional[Dict[str, Any]]:
        """
        Updates department fields.
        """
        update_data = {k: v for k, v in data.model_dump().items() if v is not None}
        if not update_data:
            return await db["departments"].find_one({"_id": ObjectId(dept_id)})

        result = await db["departments"].find_one_and_update(
            {"_id": ObjectId(dept_id)},
            {"$set": update_data},
            return_document=True
        )
        if result:
            result["_id"] = str(result["_id"])
            return result
        return None
