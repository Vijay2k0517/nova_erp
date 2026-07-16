import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import sys
import os
from datetime import datetime, timedelta, timezone
import random

# Add app parent directory to import path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.config import settings

# --- CRM SEED DATA POOLS ---
COMPANY_NAMES = [
    "Aero SpaceTech", "Blue Ocean Logistics", "CloudVelo Systems", "Delta Heavy Industries",
    "EcoCore Materials", "FinTech Nexus", "GreenGrid Energy", "Helios Solar", "Apex Retailers",
    "Apex Global", "Apex Holdings", "Alpha Consulting", "Beta Pharma", "Gamma BioLabs",
    "Zeta Automations", "Omega Real Estate", "Nova Retail Group", "Quantum Analytics",
    "Titan Security", "Aegis Cyber", "CyberGuard Industries", "Velo Stock", "Helios Logistics",
    "Oracle Prime", "Matrix Software", "Vanguard Media", "Pinnacle Foods", "NextGen Mobility",
    "Pioneer Seeds", "Peak Wealth", "Summit Ventures", "Stellar Hospitality", "Crestline Insurance",
    "Trident Engineering", "Ironclad Manufacturing", "Redwood Lumber", "Evergreen Farms",
    "Horizon Utilities", "Frontier Travel", "Infinity Creations", "Zenith Designs", "Radiant Electronics",
    "Atlas Capital", "Meridian Telecoms", "Elysium Healthcare", "Paradigm Robotics", "Catalyst Chemicals",
    "Enigma Cryptography", "Spectre Media", "Phantoms Aero"
]

INDUSTRIES = ["Technology", "Logistics", "Manufacturing", "Finance", "Healthcare", "Aerospace", "Energy", "Retail", "Pharmaceuticals", "Automotive"]
LOCATIONS = ["New York, USA", "San Francisco, USA", "London, UK", "Berlin, Germany", "Mumbai, India", "Munic, Germany", "Tokyo, Japan", "Sydney, Australia", "Toronto, Canada", "Paris, France"]
CATEGORIES = ["Enterprise", "Mid-Market", "SME", "Government", "Strategic"]
TIMEZONES = ["EST", "PST", "GMT", "CET", "IST", "JST"]

FIRST_NAMES = ["James", "Olivia", "William", "Emily", "Sophia", "Daniel", "Michael", "Isabella", "David", "Alexander", "Aarav", "Priya", "Amit", "Sneha", "Rahul", "Anjali"]
LAST_NAMES = ["Smith", "Johnson", "Williams", "Jones", "Brown", "Davis", "Miller", "Wilson", "Kumar", "Sharma", "Patel", "Singh", "Gupta", "Verma", "Mehta"]
DESIGNATIONS = ["CEO", "CTO", "CFO", "Sales Director", "Purchasing Manager", "Lead Architect", "Business Analyst", "VP Engineering", "Product Owner", "Legal Counsel"]
DEPARTMENTS = ["Executive", "Engineering", "Purchasing", "Operations", "Product Management", "Legal", "Finance"]

LEAD_SOURCES = ["Website", "Referral", "Email", "Phone", "Campaign", "LinkedIn", "Manual"]
LEADS_STATUSES = ["New", "Qualified", "Contacted", "Proposal Sent", "Negotiation", "Won", "Lost", "Cold"]
PRIORITIES = ["Low", "Medium", "High"]

OPPORTUNITY_STAGES = ["New", "Qualified", "Discovery", "Proposal", "Negotiation", "Contract", "Won", "Lost"]
PRODUCT_NAMES = ["Enterprise ERP License", "Cloud Storage Volume", "Nova Analytics Suite", "Velo Integration Adapter", "Database Support Plan", "Custom Migration Pipeline"]

ACTIVITY_TYPES = ["Call", "Email", "Meeting", "Task", "Note"]
ACTIVITY_DESC = {
    "Call": [
        "Inbound sales inquiry regarding integrations.",
        "Outbound follow-up call with procurement team.",
        "Direct discussion on pricing discounts.",
        "Relationship nurturing check-in."
    ],
    "Email": [
        "Sent initial technical onboarding specs.",
        "Shared draft proposal details PDF.",
        "Sent contract renewal terms proposal.",
        "Follow-up regarding scheduled portal demo."
    ],
    "Meeting": [
        "Conducted discovery session with technical lead.",
        "Conducted pricing review with business sponsor.",
        "Executive product integration briefing.",
        "Security compliance architecture review."
    ],
    "Task": [
        "Review pricing structure parameters.",
        "Send revised contract template.",
        "Upload customer testimonials portfolio.",
        "Verify sandbox database availability."
    ],
    "Note": [
        "Customer preferred using Slack channels for quick contact.",
        "Competitor company Microsoft is also bidding for this deal.",
        "Expected closing date shifted forward by 2 weeks.",
        "Negotiation focus is on data residency requirements."
    ]
}

async def seed_crm():
    print("Initiating MongoDB CRM Seeding Script...")
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client[settings.DATABASE_NAME]

    # Dropping old CRM collections
    crm_collections = ["companies", "contacts", "leads", "opportunities", "activities", "meetings", "quotations", "contracts"]
    for c in crm_collections:
        await db[c].drop()
        print(f"Dropped collection: '{c}'")

    # Fetch users to assign owners
    users = await db["users"].find({"is_deleted": {"$ne": True}}).to_list(length=200)
    if not users:
        print("ALERT: No users found. Run primary database seed first.")
        return
        
    user_ids = [str(u["_id"]) for u in users]
    user_map = {str(u["_id"]): f"{u.get('first_name')} {u.get('last_name')}" for u in users}

    # Helper: pick random owner
    def get_random_owner():
        return random.choice(user_ids)

    # 1. GENERATE COMPANIES (200 records)
    print("\n--- Seeding 200 Companies ---")
    companies_list = []
    
    # Use pool names, and extend dynamically if needed
    for i in range(200):
        if i < len(COMPANY_NAMES):
            name = COMPANY_NAMES[i]
        else:
            name = f"{random.choice(COMPANY_NAMES)} {random.randint(100, 999)} Corp"
            
        companies_list.append({
            "name": name,
            "industry": random.choice(INDUSTRIES),
            "website": f"www.{name.lower().replace(' ', '')}.com",
            "location": random.choice(LOCATIONS),
            "employees": random.randint(10, 15000),
            "annual_revenue": float(random.randint(50000, 25000000)),
            "primary_contact_id": None,
            "assigned_manager_id": get_random_owner(),
            "status": "Active" if random.random() > 0.15 else "Lead",
            "description": f"Enabling digital transitions for {name}.",
            "business_category": random.choice(CATEGORIES),
            "timezone": random.choice(TIMEZONES),
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(30, 365)),
            "updated_at": datetime.now(timezone.utc)
        })
        
    res_companies = await db["companies"].insert_many(companies_list)
    company_inserted_ids = [str(cid) for cid in res_companies.inserted_ids]
    print(f"Seeded {len(company_inserted_ids)} companies.")

    # 2. GENERATE CONTACTS (1,500 records)
    print("\n--- Seeding 1,500 Contacts ---")
    contacts_list = []
    for i in range(1500):
        fn = random.choice(FIRST_NAMES)
        ln = random.choice(LAST_NAMES)
        comp_id = random.choice(company_inserted_ids)
        
        contacts_list.append({
            "full_name": f"{fn} {ln}",
            "designation": random.choice(DESIGNATIONS),
            "department": random.choice(DEPARTMENTS),
            "email": f"{fn.lower()}.{ln.lower()}{random.randint(10,999)}@corp.com",
            "phone": f"+1 {random.randint(200, 999)}-{random.randint(100, 999)}-{random.randint(1000, 9999)}",
            "company_id": comp_id,
            "linkedin": f"linkedin.com/in/{fn.lower()}{ln.lower()}",
            "notes": "Premium account contact.",
            "birthday": datetime.now(timezone.utc) - timedelta(days=random.randint(25*365, 55*365)),
            "preferred_communication": random.choice(["Email", "Phone", "SMS", "LinkedIn"]),
            "relationship_strength": random.randint(1, 5),
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(10, 300)),
            "updated_at": datetime.now(timezone.utc)
        })
    res_contacts = await db["contacts"].insert_many(contacts_list)
    contact_ids = [str(cid) for cid in res_contacts.inserted_ids]
    print(f"Seeded {len(contact_ids)} contacts.")

    # Map primary contacts back to companies
    for cid in company_inserted_ids:
        # Match contacts for this company
        comp_contacts = [c for c in contacts_list if c["company_id"] == cid]
        if comp_contacts:
            # Pick one randomly
            idx = contacts_list.index(random.choice(comp_contacts))
            c_inserted_id = contact_ids[idx]
            await db["companies"].update_one({"_id": cid}, {"$set": {"primary_contact_id": c_inserted_id}})

    # 3. GENERATE LEADS (400 records)
    print("\n--- Seeding 400 Leads ---")
    leads_list = []
    for i in range(400):
        fn = random.choice(FIRST_NAMES)
        ln = random.choice(LAST_NAMES)
        leads_list.append({
            "first_name": fn,
            "last_name": ln,
            "email": f"{fn.lower()}{ln.lower()}{random.randint(1,99)}@gmail.com",
            "phone": f"+1 555-{random.randint(100,999)}-{random.randint(1000,9999)}",
            "company_name": f"{random.choice(COMPANY_NAMES)} Subsidiary",
            "source": random.choice(LEAD_SOURCES),
            "status": random.choice(LEADS_STATUSES),
            "priority": random.choice(PRIORITIES),
            "expected_revenue": float(random.randint(5000, 150000)),
            "ai_score": random.randint(20, 98),
            "owner_id": get_random_owner(),
            "probability": random.randint(10, 95),
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(1, 120)),
            "updated_at": datetime.now(timezone.utc)
        })
    res_leads = await db["leads"].insert_many(leads_list)
    lead_ids = [str(lid) for lid in res_leads.inserted_ids]
    print(f"Seeded {len(lead_ids)} leads.")

    # 4. GENERATE OPPORTUNITIES (250 records)
    print("\n--- Seeding 250 Opportunities ---")
    opps_list = []
    for i in range(250):
        comp_id = random.choice(company_inserted_ids)
        # Find contacts for this company
        c_links = [contact_ids[j] for j, c in enumerate(contacts_list) if c["company_id"] == comp_id]
        customer_id = random.choice(c_links) if c_links else random.choice(contact_ids)
        
        name = f"NovaERP Deal {random.choice(PRODUCT_NAMES)}"
        opps_list.append({
            "name": name,
            "customer_id": customer_id,
            "company_id": comp_id,
            "value": float(random.randint(10000, 250000)),
            "currency": "USD",
            "probability": random.randint(10, 90),
            "stage": random.choice(OPPORTUNITY_STAGES),
            "expected_closing_date": datetime.now(timezone.utc) + timedelta(days=random.randint(10, 180)),
            "assigned_salesperson_id": get_random_owner(),
            "competitors": [random.choice(["Salesforce", "Odoo", "Microsoft Dynamics"])],
            "notes": "High priority opportunity with potential expansions.",
            "attachments": [],
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(5, 90)),
            "updated_at": datetime.now(timezone.utc)
        })
    res_opps = await db["opportunities"].insert_many(opps_list)
    opp_ids = [str(oid) for oid in res_opps.inserted_ids]
    print(f"Seeded {len(opp_ids)} opportunities.")

    # 5. GENERATE MEETINGS (100 records)
    print("\n--- Seeding 100 Meetings ---")
    meetings_list = []
    for i in range(100):
        opp_id = random.choice(opp_ids)
        title = f"Introductory meeting - client review"
        m_owner = get_random_owner()
        meetings_list.append({
            "title": title,
            "start_time": datetime.now(timezone.utc) + timedelta(days=random.randint(-15, 30)),
            "duration_minutes": random.choice([30, 45, 60]),
            "attendees": [f"exec{random.randint(1,5)}@client.com"],
            "notes": "Discuss technical scopes.",
            "outcome": "Positive progress. Schedule demo.",
            "next_action": "Prep proposal materials.",
            "lead_id": None,
            "opportunity_id": opp_id,
            "company_id": random.choice(company_inserted_ids),
            "organizer_id": m_owner,
            "organizer_name": user_map.get(m_owner, "Sales Rep"),
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(1, 10))
        })
    await db["meetings"].insert_many(meetings_list)
    print("Seeded meetings.")

    # 6. GENERATE QUOTATIONS (300 records)
    print("\n--- Seeding 300 Quotations ---")
    quotes_list = []
    for i in range(300):
        comp_id = random.choice(company_inserted_ids)
        c_links = [contact_ids[j] for j, c in enumerate(contacts_list) if c["company_id"] == comp_id]
        customer_id = random.choice(c_links) if c_links else random.choice(contact_ids)
        
        products_qty = random.randint(1, 3)
        products = []
        for _ in range(products_qty):
            products.append({
                "name": random.choice(PRODUCT_NAMES),
                "quantity": random.randint(1, 10),
                "unit_price": float(random.randint(1000, 15000)),
                "tax_rate": 0.12
            })
            
        subtotal = sum(p["quantity"] * p["unit_price"] for p in products)
        discount = float(random.choice([0, 100, 500, 1000]))
        taxable = max(0.0, subtotal - discount)
        tax = sum(p["quantity"] * p["unit_price"] * p["tax_rate"] for p in products)
        grand = taxable + tax
        
        quotes_list.append({
            "quotation_number": f"QT-2026-{i+1000}",
            "customer_id": customer_id,
            "company_id": comp_id,
            "lead_id": None,
            "products": products,
            "discount": discount,
            "tax": tax,
            "grand_total": grand,
            "status": random.choice(["Draft", "Sent", "Accepted", "Rejected", "Expired"]),
            "notes": "Generated quotation for review.",
            "valid_until": datetime.now(timezone.utc) + timedelta(days=random.randint(30, 90)),
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(1, 120)),
            "updated_at": datetime.now(timezone.utc)
        })
    await db["quotations"].insert_many(quotes_list)
    print("Seeded quotations.")

    # 7. GENERATE CONTRACTS (150 records)
    print("\n--- Seeding 150 Contracts ---")
    contracts_list = []
    for i in range(150):
        comp_id = random.choice(company_inserted_ids)
        c_links = [contact_ids[j] for j, c in enumerate(contacts_list) if c["company_id"] == comp_id]
        customer_id = random.choice(c_links) if c_links else random.choice(contact_ids)
        
        start = datetime.now(timezone.utc) - timedelta(days=random.randint(30, 200))
        end = start + timedelta(days=365)
        contracts_list.append({
            "contract_number": f"CTR-2026-{i+200}",
            "customer_id": customer_id,
            "company_id": comp_id,
            "start_date": start,
            "end_date": end,
            "renewal_date": end - timedelta(days=30),
            "value": float(random.randint(25000, 500000)),
            "status": random.choice(["Active", "Active", "Renewed", "Expired"]),
            "description": "Standard SLA contract agreement for enterprise client.",
            "attachments": [],
            "is_deleted": False,
            "created_at": start,
            "updated_at": datetime.now(timezone.utc)
        })
    await db["contracts"].insert_many(contracts_list)
    print("Seeded contracts.")

    # 8. GENERATE CRM ACTIVITIES (5,000 logs)
    print("\n--- Seeding 5,000 Activities ---")
    activities_list = []
    
    # Generate bulk activities mapping to contacts/opportunities:
    for i in range(5000):
        act_type = random.choice(ACTIVITY_TYPES)
        desc = random.choice(ACTIVITY_DESC[act_type])
        
        # Link to customer (contact) or opportunity
        if random.random() > 0.4:
            entity_type = "Customer"
            entity_id = random.choice(contact_ids)
        else:
            entity_type = "Opportunity"
            entity_id = random.choice(opp_ids)
            
        creator = get_random_owner()
        activities_list.append({
            "entity_type": entity_type,
            "entity_id": entity_id,
            "activity_type": act_type,
            "description": desc,
            "details": {},
            "created_by_id": creator,
            "created_by_name": user_map.get(creator, "Sales Rep"),
            "created_at": datetime.now(timezone.utc) - timedelta(days=random.randint(1, 150)),
            "is_deleted": False
        })
        
    await db["activities"].insert_many(activities_list)
    print(f"Generated {len(activities_list)} activity touchpoints.")

    print("\nCRM module database seeding completed successfully!")

if __name__ == "__main__":
    asyncio.run(seed_crm())
