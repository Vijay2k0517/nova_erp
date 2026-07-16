import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import sys
import os
from datetime import datetime, timedelta, timezone
import random

# Add app parent directory to import path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import settings
from app.core.security import get_password_hash

# Dynamic pools for generation
FIRST_NAMES = ["Vijay", "Aarav", "Priya", "Amit", "Sneha", "Rahul", "Anjali", "Vikram", "Neha", "Rohan", 
               "James", "Olivia", "William", "Emily", "Sophia", "Daniel", "Michael", "Isabella", "David", "Alexander",
               "John", "Sarah", "Jane", "Robert", "Patricia", "Jennifer", "Charles", "Jessica", "Thomas", "Karen"]
LAST_NAMES = ["Kumar", "Sharma", "Patel", "Singh", "Gupta", "Verma", "Mehta", "Reddy", "Rao", "Nair",
              "Smith", "Johnson", "Williams", "Jones", "Brown", "Davis", "Miller", "Wilson", "Moore", "Taylor",
              "Anderson", "Thomas", "Jackson", "White", "Harris", "Martin", "Thompson", "Garcia", "Martinez", "Robinson"]
DEPARTMENTS = ["Technical", "Sales", "HR", "Procurement", "Finance", "QA"]
PROJECT_NAMES = ["Aura Portal Core", "Nova CRM Upgrade", "ERP Ledger Sync", "Velo Stock Tracker", "Sentinel Gatekeeper",
                 "Helios HR Portal", "Hyperion Analytics", "Aero Delivery Pipeline", "Chronus Scheduler", "Nebula CMS Client",
                 "Apex Customer Desk", "Quantum Core Database", "Titan Inventory Scanner", "Aegis Privacy Compliance", "Apollo Billing Core"]

async def seed():
    print("Initiating MongoDB Seed Script...")
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]
    
    print("Clearing existing collections...")
    collections = ["users", "activities", "notifications", "revenue", "attendance", 
                   "attendance_departments", "projects", "inventory", "meetings", "tasks", "customers"]
    for col in collections:
        await db[col].drop()
        print(f"Dropped collection: '{col}'")
        
    print("\n--- Seeding Base Roles & Users ---")
    # Base user accounts (Admin, Manager, HR, Employee)
    base_users = [
        {
            "email": settings.SEED_ADMIN_EMAIL,
            "first_name": "Admin",
            "last_name": "User",
            "role": "Admin",
            "department": "Admin",
            "password_hash": get_password_hash(settings.SEED_ADMIN_PASSWORD),
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        },
        {
            "email": settings.SEED_MANAGER_EMAIL,
            "first_name": "Manager",
            "last_name": "Alpha",
            "role": "Manager",
            "department": "Technical",
            "password_hash": get_password_hash(settings.SEED_MANAGER_PASSWORD),
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        },
        {
            "email": settings.SEED_HR_EMAIL,
            "first_name": "HR",
            "last_name": "Professional",
            "role": "HR",
            "department": "HR",
            "password_hash": get_password_hash(settings.SEED_HR_PASSWORD),
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        },
        {
            "email": settings.SEED_EMPLOYEE_EMAIL,
            "first_name": "Employee",
            "last_name": "Omega",
            "role": "Employee",
            "department": "Technical",
            "password_hash": get_password_hash(settings.SEED_EMPLOYEE_PASSWORD),
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
    ]
    
    await db["users"].insert_many(base_users)
    print(f"Inserted default System Users: Admin, Manager, HR, Employee.")
    
    # Seed remaining out of 150 employees
    extra_users = []
    default_hashed_pw = get_password_hash("Nova_user_password_123!")
    
    # 150 employees total (4 base + 146 generated)
    used_emails = {u["email"] for u in base_users}
    
    for i in range(146):
        fn = random.choice(FIRST_NAMES)
        ln = random.choice(LAST_NAMES)
        dept = random.choice(DEPARTMENTS)
        role = "Employee"
        
        # Select some to be managers and HR
        if i < 8:
            role = "Manager"
        elif i < 12:
            role = "HR"
            dept = "HR"
            
        email = f"{fn.lower()}.{ln.lower()}{random.randint(10, 99)}@novaerp.com"
        while email in used_emails:
            email = f"{fn.lower()}.{ln.lower()}{random.randint(100, 999)}@novaerp.com"
        used_emails.add(email)
        
        extra_users.append({
            "email": email,
            "first_name": fn,
            "last_name": ln,
            "role": role,
            "department": dept,
            "password_hash": default_hashed_pw,
            "is_active": random.choice([True, True, True, True, False]), # 20% inactive rate
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(10, 365)),
            "updated_at": datetime.now(timezone.utc)
        })
        
    await db["users"].insert_many(extra_users)
    print(f"Generated 146 additional directory users ({len(extra_users) + len(base_users)} employee documents seeded).")
    
    print("\n--- Seeding 24 Months Revenue Financials ---")
    months_keys = [
        "Aug 2024", "Sep 2024", "Oct 2024", "Nov 2024", "Dec 2024",
        "Jan 2025", "Feb 2025", "Mar 2025", "Apr 2025", "May 2025", "Jun 2025", "Jul 2025",
        "Aug 2025", "Sep 2025", "Oct 2025", "Nov 2025", "Dec 2025",
        "Jan 2026", "Feb 2026", "Mar 2026", "Apr 2026", "May 2026", "Jun 2026", "Jul 2026"
    ]
    
    revenue_records = []
    base_val = 52000.00
    for idx, m_name in enumerate(months_keys):
        # Apply seasonal metrics & random gains
        growth = random.uniform(1000.0, 3500.0)
        coef = 1.2 if "Dec" in m_name or "Nov" in m_name else 0.95 if "Jan" in m_name else 1.00
        current_val = round((base_val + growth) * coef, 2)
        
        revenue_records.append({
            "month_index": idx,
            "month_name": m_name,
            "revenue": current_val,
            "prev_revenue": base_val,
            "created_at": datetime.now(timezone.utc)
        })
        base_val = current_val
        
    await db["revenue"].insert_many(revenue_records)
    print(f"Generated 24 months of revenue history.")
    
    print("\n--- Seeding Attendance Logs ---")
    # Department attendance compliance lists
    dept_rates = [
        {"name": "Technical", "rate": 96.4},
        {"name": "Sales", "rate": 91.8},
        {"name": "HR", "rate": 95.2},
        {"name": "Procurement", "rate": 90.7},
        {"name": "Finance", "rate": 97.4},
        {"name": "QA", "rate": 94.2}
    ]
    await db["attendance_departments"].insert_many(dept_rates)
    
    # 30 day daily metrics sparkline trends
    attendance_records = []
    for day in range(30):
        rate = round(random.uniform(92.0, 98.2), 2)
        attendance_records.append({
            "date": (datetime.now(timezone.utc) - timedelta(days=day)).strftime("%Y-%m-%d"),
            "rate": rate
        })
    await db["attendance"].insert_many(attendance_records)
    print(f"Generated compliance rate structures inside attendance collections.")
    
    print("\n--- Seeding 50 Projects ---")
    projects = []
    statuses = ["Planning", "In Progress", "In Review", "Completed"]
    priorities = ["Low", "Medium", "High"]
    
    for i in range(50):
        status = random.choice(statuses)
        priority = random.choice(priorities)
        name = f"{random.choice(PROJECT_NAMES)} {chr(65 + (i % 26))}"
        
        projects.append({
            "name": name,
            "description": f"Internal design sprint operations for the {name} project boards.",
            "status": status,
            "priority": priority,
            "due_date": (datetime.now(timezone.utc) + timedelta(days=random.randint(5, 90))).strftime("%Y-%m-%d"),
            "created_at": datetime.now(timezone.utc)
        })
    await db["projects"].insert_many(projects)
    print(f"Generated 50 active projects boards documents.")
    
    print("\n--- Seeding 500 CRM Customers ---")
    customers = []
    customer_companies = ["Vercel Inc", "Stripe Inc", "Linear App", "Acme Corp", "Lumina Tech", 
                          "Prism Ventures", "Echo Digital", "Apex Logistics", "Globex", "Initech"]
    
    for i in range(500):
        fn = random.choice(FIRST_NAMES)
        ln = random.choice(LAST_NAMES)
        company = f"{random.choice(customer_companies)} {chr(65 + (i % 10))}"
        email = f"{fn.lower()}.{ln.lower()}{i}@company.com"
        
        customers.append({
            "name": f"{fn} {ln}",
            "email": email,
            "company": company,
            "status": random.choice(["Active", "Inactive", "Target"]),
            "phone": f"+1-555-01{random.randint(10, 99)}-{random.randint(1000, 9999)}",
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(1, 150))
        })
    await db["customers"].insert_many(customers)
    print(f"Generated 500 customer records in CRM collections.")
    
    print("\n--- Seeding 80 Inventory SKUs ---")
    inventory = []
    categories = ["IT Hardware", "Office Supplies", "Server Reserves", "Safety Fittings"]
    
    for i in range(80):
        category = random.choice(categories)
        qty = random.randint(2, 400)
        cost = round(random.uniform(5.50, 1200.00), 2)
        sku = f"SKU-{random.randint(100, 999)}-{i}"
        
        inventory.append({
            "sku": sku,
            "name": f"Material Fitting {sku}",
            "quantity": qty,
            "cost": cost,
            "category": category,
            "created_at": datetime.now(timezone.utc)
        })
    await db["inventory"].insert_many(inventory)
    print(f"Generated 80 inventory item SKUs.")
    
    print("\n--- Seeding Activities logs & agendas ---")
    # Agenda and meetings
    meetings = [
        {"title": "Global Board Standup", "scheduled_time": "09:30 AM", "participants_count": 12, "scheduled_at": datetime.now(timezone.utc)},
        {"title": "Weekly Dev Backlog grooming", "scheduled_time": "11:00 AM", "participants_count": 6, "scheduled_at": datetime.now(timezone.utc)},
        {"title": "HR Feedback Alignment", "scheduled_time": "03:00 PM", "participants_count": 3, "scheduled_at": datetime.now(timezone.utc)},
        {"title": "Financial Audit Call", "scheduled_time": "04:30 PM", "participants_count": 4, "scheduled_at": datetime.now(timezone.utc) + timedelta(days=1)}
    ]
    await db["meetings"].insert_many(meetings)
    
    tasks = [
        {"title": "Approve Q3 expenses files", "completed": False, "due_date": "Today"},
        {"title": "Conduct security audit scan", "completed": False, "due_date": "Tomorrow"},
        {"title": "Submit payroll excel logs", "completed": False, "due_date": "In 2 days"},
        {"title": "Assign project roles in Kanban", "completed": True, "due_date": "Yesterday"}
    ]
    await db["tasks"].insert_many(tasks)
    
    # Systems activities log
    activities = [
        {"user_name": "Vijay Kumar", "action": "USER_LOGIN", "description": "Logged into administration panel.", "timestamp": datetime.now(timezone.utc) - timedelta(minutes=7)},
        {"user_name": "HR Professional", "action": "EMPLOYEE_ADD", "description": "Created employee folder for Vijay Kumar.", "timestamp": datetime.now(timezone.utc) - timedelta(hours=2)},
        {"user_name": "System Engine", "action": "INVENTORY_LOW", "description": "Item SKU-302-12 inventory count has fallen below thresholds.", "timestamp": datetime.now(timezone.utc) - timedelta(hours=5)}
    ]
    await db["activities"].insert_many(activities)
    
    print("\n--- Initial Seed Script finished successfully ---")
    client.close()

if __name__ == "__main__":
    asyncio.run(seed())
