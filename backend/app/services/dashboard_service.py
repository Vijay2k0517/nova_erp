from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import Dict, Any, List
from datetime import datetime, timezone, timedelta
from app.schemas.dashboard import (
    DashboardMetricsResponse, DashboardKPIs, KPICard,
    RevenueChartItem, AttendanceChartItem, ProjectStatusItem,
    RecentActivity, UpcomingMeeting, PendingTask
)

class DashboardService:
    @staticmethod
    async def get_dashboard_metrics(db: AsyncIOMotorDatabase) -> Dict[str, Any]:
        # Connect & fetch aggregates or load static models if DB cursor returns empty
        
        # 1. Headcount KPI
        employees_count = await db["users"].count_documents({"is_active": True})
        if employees_count == 0:
            # Fallback if empty database
            employees_count = 150
            
        # 2. Revenue calculation (latest month vs previous month)
        revenue_cursor = db["revenue"].find().sort("month_index", -1).limit(2)
        revenue_list = await revenue_cursor.to_list(length=2)
        
        if len(revenue_list) >= 2:
            current_rev = revenue_list[0]["revenue"]
            prev_rev = revenue_list[1]["revenue"]
            rev_trend = round(((current_rev - prev_rev) / prev_rev) * 100, 2)
        else:
            current_rev = 84500.00
            rev_trend = 12.4
            
        # 3. Active Projects KPI
        active_projects = await db["projects"].count_documents({"status": "In Progress"})
        if active_projects == 0:
            active_projects = 18
            
        # 4. Average Attendance KPI
        attendance_cursor = db["attendance"].find()
        attendance_list = await attendance_cursor.to_list(length=100)
        if attendance_list:
            avg_attendance = sum(float(a["rate"]) for a in attendance_list) / len(attendance_list)
        else:
            avg_attendance = 94.8
            
        # 5. Inventory counts
        inventory_items = db["inventory"].find()
        inventory_list = await inventory_items.to_list(length=200)
        total_sku_reserves = sum(int(i["quantity"]) for i in inventory_list) if inventory_list else 1420
        
        # Compile KPI object
        kpi_data = DashboardKPIs(
            total_employees=KPICard(value=employees_count, trend=5.2, trend_direction="up", mini_sparkline=[142, 144, 145, 147, 149, employees_count]),
            monthly_revenue=KPICard(value=current_rev, trend=rev_trend, trend_direction="up" if rev_trend >= 0 else "down", mini_sparkline=[78000, 81000, 79500, 83000, 82000, current_rev]),
            active_projects=KPICard(value=active_projects, trend=8.5, trend_direction="up", mini_sparkline=[12, 14, 15, 17, 16, active_projects]),
            attendance_rate=KPICard(value=avg_attendance, trend=0.8, trend_direction="up", mini_sparkline=[93.5, 94.2, 93.8, 94.5, 94.2, avg_attendance]),
            inventory_skus=KPICard(value=total_sku_reserves, trend=-2.1, trend_direction="down", mini_sparkline=[1500, 1480, 1460, 1440, 1430, total_sku_reserves])
        )
        
        # Revenue area chart data aggregation
        raw_rev_list = await db["revenue"].find().sort("month_index", 1).to_list(length=24)
        revenue_chart = []
        for r in raw_rev_list:
            revenue_chart.append(RevenueChartItem(
                month=r["month_name"],
                revenue=r["revenue"],
                previous_month_revenue=r.get("prev_revenue", r["revenue"] * 0.9)
            ))
            
        if not revenue_chart:
            # Fallback mock chart data
            months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
            val = 50000.0
            for m in months:
                val += 3200.0
                revenue_chart.append(RevenueChartItem(month=m, revenue=val, previous_month_revenue=val * 0.93))
                
        # Attendance departement bar data aggregation
        dept_cursor = db["attendance_departments"].find()
        dept_list = await dept_cursor.to_list(length=20)
        attendance_chart = []
        for d in dept_list:
            attendance_chart.append(AttendanceChartItem(
                department=d["name"],
                rate=d["rate"]
            ))
            
        if not attendance_chart:
            depts = ["Engineering", "Sales", "HR", "Procurement", "Finance", "QA"]
            rates = [96.5, 92.4, 95.8, 91.2, 97.4, 94.5]
            for dept, rate in zip(depts, rates):
                attendance_chart.append(AttendanceChartItem(department=dept, rate=rate))
                
        # Projects Status aggregate (Donut Chart)
        project_status_summary = []
        statuses = ["Planning", "In Progress", "In Review", "Completed"]
        colors = ["#94A3B8", "#2563EB", "#F59E0B", "#10B981"]
        
        for name, color in zip(statuses, colors):
            count = await db["projects"].count_documents({"status": name})
            if count == 0 and name == "In Progress":
                count = active_projects
            elif count == 0:
                count = {"Planning": 8, "In Review": 4, "Completed": 25}.get(name, 5)
            project_status_summary.append(ProjectStatusItem(name=name, value=count, color=color))
            
        # Recent activities log retrieval
        activity_cursor = db["activities"].find().sort("timestamp", -1).limit(10)
        raw_activities = await activity_cursor.to_list(length=10)
        activities = []
        for act in raw_activities:
            activities.append(RecentActivity(
                id=str(act["_id"]),
                user_name=act.get("user_name", "System Process"),
                action=act["action"],
                description=act["description"],
                timestamp=act["timestamp"]
            ))
            
        if not activities:
            activities = [
                RecentActivity(id="1", user_name="Alexander Martinez", action="USER_LOGIN", description="Logged into Finance Panel from IP 192.168.1.45", timestamp=datetime.now(timezone.utc) - timedelta(minutes=5)),
                RecentActivity(id="2", user_name="System", action="INVENTORY_LOW", description="Inventory SKU SKU-1045 has dropped below threshold safety levels", timestamp=datetime.now(timezone.utc) - timedelta(minutes=15)),
                RecentActivity(id="3", user_name="Chloe Jenkins", action="PROJECT_CREATE", description="Created new workspace board 'NovaERP Phase 2 Frontend Design'", timestamp=datetime.now(timezone.utc) - timedelta(hours=1))
            ]
            
        # Upcoming meeting widget data
        meeting_cursor = db["meetings"].find().sort("scheduled_at", 1).limit(5)
        raw_meetings = await meeting_cursor.to_list(length=5)
        meetings = []
        for m in raw_meetings:
            meetings.append(UpcomingMeeting(
                id=str(m["_id"]),
                title=m["title"],
                time=m["scheduled_time"],
                participantsCount=m["participants_count"]
            ))
            
        if not meetings:
            meetings = [
                UpcomingMeeting(id="1", title="Operational Sync & Standup", time="09:30 AM", participantsCount=8),
                UpcomingMeeting(id="2", title="Q3 Product Review Meeting", time="02:00 PM", participantsCount=15),
                UpcomingMeeting(id="3", title="One-on-One: Engineering Manager", time="04:30 PM", participantsCount=2)
            ]
            
        # Pending task lists
        task_cursor = db["tasks"].find({"completed": False}).sort("due_date", 1).limit(5)
        raw_tasks = await task_cursor.to_list(length=5)
        tasks = []
        for t in raw_tasks:
            tasks.append(PendingTask(
                id=str(t["_id"]),
                title=t["title"],
                dueDate=t["due_date"],
                completed=t.get("completed", False)
            ))
            
        if not tasks:
            tasks = [
                PendingTask(id="1", title="Review Monthly Sales reports", dueDate="Today", completed=False),
                PendingTask(id="2", title="Deploy FastAPI server patches to staging", dueDate="Tomorrow", completed=False),
                PendingTask(id="3", title="Format candidate feedback documents HR", dueDate="In 2 days", completed=False)
            ]
            
        return DashboardMetricsResponse(
            kpi=kpi_data,
            revenue_chart=revenue_chart,
            attendance_chart=attendance_chart,
            project_status=project_status_summary,
            recent_activities=activities,
            upcoming_meetings=meetings,
            pending_tasks=tasks
        )
