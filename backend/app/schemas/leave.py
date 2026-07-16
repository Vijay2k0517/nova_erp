from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class LeaveRequestBase(BaseModel):
    leave_type: str = Field(..., description="Annual, Casual, Medical, Work-From-Home, Maternity, Emergency")
    start_date: datetime
    end_date: datetime
    reason: str = Field(..., min_length=5, max_length=500)

class LeaveRequestCreate(LeaveRequestBase):
    pass

class LeaveRequestUpdate(BaseModel):
    leave_type: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    reason: Optional[str] = None
    status: Optional[str] = Field(None, description="Pending, Approved, Rejected, Cancelled")

class LeaveRequestResponse(LeaveRequestBase):
    id: str = Field(..., alias="_id")
    user_id: str
    employee_name: Optional[str] = None
    department: Optional[str] = None
    status: str = "Pending"
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        populate_by_name = True

class LeaveBalanceResponse(BaseModel):
    Annual: int = 15
    Casual: int = 10
    Medical: int = 10
    WorkFromHome: int = 24
    Maternity: int = 0
    Emergency: int = 5
    used_balances: dict = {}
