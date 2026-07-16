from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class DepartmentBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    code: str = Field(..., min_length=2, max_length=20)
    manager_id: Optional[str] = None
    description: Optional[str] = None
    status: str = Field("Active", description="Active, Inactive")

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    code: Optional[str] = Field(None, min_length=2, max_length=20)
    manager_id: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None

# Custom Response incorporating aggregated business statistics
class DepartmentResponse(DepartmentBase):
    id: str = Field(..., alias="_id")
    employee_count: int = 0
    attendance_rate: float = 0.0
    manager_name: Optional[str] = None
    created_at: datetime

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "id": "603d21f8a846c927f8a9e6eb",
                "name": "Technical Engineering",
                "code": "DEPT-TECH",
                "manager_id": "603d21f8a846c927f8a9e6ea",
                "manager_name": "Manager Alpha",
                "employee_count": 45,
                "attendance_rate": 96.4,
                "description": "Enterprise Core Logic Team",
                "status": "Active",
                "created_at": "2026-07-15T23:24:28Z"
            }
        }
