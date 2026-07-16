from pydantic import BaseModel
from typing import List, Dict, Any
from datetime import datetime

class KPICard(BaseModel):
    value: float
    trend: float  # e.g., +12.5 (representing percentage gain)
    trend_direction: str  # "up" or "down"
    mini_sparkline: List[float]

class DashboardKPIs(BaseModel):
    total_employees: KPICard
    monthly_revenue: KPICard
    active_projects: KPICard
    attendance_rate: KPICard
    inventory_skus: KPICard

class RevenueChartItem(BaseModel):
    month: str
    revenue: float
    previous_month_revenue: float

class AttendanceChartItem(BaseModel):
    department: str
    rate: float

class ProjectStatusItem(BaseModel):
    name: str
    value: int  # count
    color: str

class RecentActivity(BaseModel):
    id: str
    user_name: str
    action: str
    description: str
    timestamp: datetime

class UpcomingMeeting(BaseModel):
    id: str
    title: str
    time: str
    participantsCount: int

class PendingTask(BaseModel):
    id: str
    title: str
    dueDate: str
    completed: bool

class DashboardMetricsResponse(BaseModel):
    kpi: DashboardKPIs
    revenue_chart: List[RevenueChartItem]
    attendance_chart: List[AttendanceChartItem]
    project_status: List[ProjectStatusItem]
    recent_activities: List[RecentActivity]
    upcoming_meetings: List[UpcomingMeeting]
    pending_tasks: List[PendingTask]
