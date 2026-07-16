from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class AttendanceBase(BaseModel):
    date: str = Field(..., description="Format: YYYY-MM-DD")
    clock_in: datetime
    clock_out: Optional[datetime] = None
    working_hours: float = 0.0
    break_time: int = 0  # In minutes
    status: str = Field("Present", description="Present, Late, Half-Day, Absent, On-Leave")

class AttendanceClockIn(BaseModel):
    date: Optional[str] = Field(None, description="Format: YYYY-MM-DD - Defaults to Server Current Date")
    clock_in: Optional[datetime] = Field(None, description="Defaults to Server Current DateTime")

class AttendanceClockOut(BaseModel):
    clock_out: Optional[datetime] = Field(None, description="Defaults to Server Current DateTime")
    break_time: Optional[int] = Field(0, description="Total break time minutes logged during shift")

class AttendanceResponse(AttendanceBase):
    id: str = Field(..., alias="_id")
    user_id: str
    employee_name: Optional[str] = None
    department: Optional[str] = None

    class Config:
        populate_by_name = True

class AttendanceTodayStatus(BaseModel):
    is_clocked_in: bool
    clock_in_time: Optional[datetime] = None
    clock_out_time: Optional[datetime] = None
    working_hours: float = 0.0
    status: str = "Absent"

class AttendanceStatsSummary(BaseModel):
    total_headcount: int
    clocked_in_count: int
    late_arrivals_count: int
    on_leave_count: int
    attendance_rate: float
    weekly_chart_rates: List[Dict[str, Any]] = [] # Weekly historical mappings
