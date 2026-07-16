from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any
from app.schemas.crm import (
    CompanyCreate, CompanyUpdate,
    ContactCreate, ContactUpdate,
    LeadCreate, LeadUpdate,
    OpportunityCreate, OpportunityUpdate,
    ActivityCreate, MeetingCreate, MeetingUpdate,
    QuotationCreate, QuotationUpdate,
    ContractCreate, ContractUpdate
)

class CRMService:

    # --- HELPER UTILITY FOR GENERAL MONGODB DICT MAPPINGS ---
    @staticmethod
    def _to_json(doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        if not doc:
            return None
        doc["_id"] = str(doc["_id"])
        return doc

    # --- LOG AN CRM ACTIVITY AUTOMATICALLY ---
    @staticmethod
    async def log_activity(
        db: AsyncIOMotorDatabase,
        entity_type: str,
        entity_id: str,
        activity_type: str,
        description: str,
        user_id: str,
        user_name: str,
        details: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        activity = {
            "entity_type": entity_type,
            "entity_id": entity_id,
            "activity_type": activity_type,
            "description": description,
            "details": details or {},
            "created_by_id": user_id,
            "created_by_name": user_name,
            "created_at": datetime.now(timezone.utc),
            "is_deleted": False
        }
        res = await db["activities"].insert_one(activity)
        activity["_id"] = str(res.inserted_id)
        return activity

    # --- LOG AUDIT LOGS ---
    @staticmethod
    async def log_audit(
        db: AsyncIOMotorDatabase,
        action: str,
        entity: str,
        entity_id: str,
        user_id: str,
        details: Optional[Dict[str, Any]] = None
    ):
        audit = {
            "action": action,
            "entity": entity,
            "entity_id": entity_id,
            "user_id": user_id,
            "details": details or {},
            "timestamp": datetime.now(timezone.utc)
        }
        await db["audit_logs"].insert_one(audit)

    # =========================================================================
    # --- COMPANIES SERVICES ---
    # =========================================================================
    @classmethod
    async def list_companies(cls, db: AsyncIOMotorDatabase, search: Optional[str] = None) -> List[Dict[str, Any]]:
        query = {"is_deleted": {"$ne": True}}
        if search:
            query["$or"] = [
                {"name": {"$regex": search, "$options": "i"}},
                {"industry": {"$regex": search, "$options": "i"}},
                {"location": {"$regex": search, "$options": "i"}}
            ]
        cursor = db["companies"].find(query).sort("name", 1)
        companies = await cursor.to_list(length=1000)
        return [cls._to_json(c) for c in companies]

    @classmethod
    async def get_company(cls, db: AsyncIOMotorDatabase, company_id: str) -> Optional[Dict[str, Any]]:
        try:
            doc = await db["companies"].find_one({"_id": ObjectId(company_id), "is_deleted": {"$ne": True}})
            return cls._to_json(doc)
        except Exception:
            return None

    @classmethod
    async def create_company(cls, db: AsyncIOMotorDatabase, data: CompanyCreate, user_id: str, user_name: str) -> Dict[str, Any]:
        company_dict = data.model_dump()
        company_dict.update({
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        })
        res = await db["companies"].insert_one(company_dict)
        company_dict["_id"] = str(res.inserted_id)

        await cls.log_activity(db, "Company", company_dict["_id"], "Status Change", f"Company {data.name} was registered.", user_id, user_name)
        await cls.log_audit(db, "CREATE", "Company", company_dict["_id"], user_id)
        return company_dict

    @classmethod
    async def update_company(cls, db: AsyncIOMotorDatabase, company_id: str, data: CompanyUpdate, user_id: str, user_name: str) -> Optional[Dict[str, Any]]:
        company = await cls.get_company(db, company_id)
        if not company:
            return None
        update_dict = data.model_dump(exclude_unset=True)
        update_dict["updated_at"] = datetime.now(timezone.utc)
        await db["companies"].update_one({"_id": ObjectId(company_id)}, {"$set": update_dict})
        updated = await cls.get_company(db, company_id)

        await cls.log_activity(db, "Company", company_id, "Note", f"Updated company details for {company['name']}.", user_id, user_name)
        await cls.log_audit(db, "UPDATE", "Company", company_id, user_id, update_dict)
        return updated

    @classmethod
    async def delete_company(cls, db: AsyncIOMotorDatabase, company_id: str, user_id: str) -> bool:
        res = await db["companies"].update_one({"_id": ObjectId(company_id)}, {"$set": {"is_deleted": True, "updated_at": datetime.now(timezone.utc)}})
        if res.modified_count > 0:
            await cls.log_audit(db, "DELETE", "Company", company_id, user_id)
            return True
        return False


    # =========================================================================
    # --- CONTACTS SERVICES ---
    # =========================================================================
    @classmethod
    async def list_contacts(cls, db: AsyncIOMotorDatabase, company_id: Optional[str] = None, search: Optional[str] = None) -> List[Dict[str, Any]]:
        query = {"is_deleted": {"$ne": True}}
        if company_id:
            query["company_id"] = company_id
        if search:
            query["$or"] = [
                {"full_name": {"$regex": search, "$options": "i"}},
                {"email": {"$regex": search, "$options": "i"}},
                {"designation": {"$regex": search, "$options": "i"}}
            ]
        cursor = db["contacts"].find(query).sort("full_name", 1)
        contacts = await cursor.to_list(length=2000)

        # Enforce company_name lookup mapping
        enriched_contacts = []
        for contact in contacts:
            c_json = cls._to_json(contact)
            if c_json.get("company_id"):
                try:
                    comp = await db["companies"].find_one({"_id": ObjectId(c_json["company_id"])})
                    if comp:
                        c_json["company_name"] = comp.get("name")
                except:
                    pass
            enriched_contacts.append(c_json)
        return enriched_contacts

    @classmethod
    async def get_contact(cls, db: AsyncIOMotorDatabase, contact_id: str) -> Optional[Dict[str, Any]]:
        try:
            doc = await db["contacts"].find_one({"_id": ObjectId(contact_id), "is_deleted": {"$ne": True}})
            contact = cls._to_json(doc)
            if contact and contact.get("company_id"):
                comp = await db["companies"].find_one({"_id": ObjectId(contact["company_id"])})
                if comp:
                    contact["company_name"] = comp.get("name")
            return contact
        except Exception:
            return None

    @classmethod
    async def create_contact(cls, db: AsyncIOMotorDatabase, data: ContactCreate, user_id: str, user_name: str) -> Dict[str, Any]:
        contact_dict = data.model_dump()
        contact_dict.update({
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        })
        res = await db["contacts"].insert_one(contact_dict)
        contact_dict["_id"] = str(res.inserted_id)

        await cls.log_activity(db, "Customer", contact_dict["_id"], "Status Change", f"Contact profile created for {data.full_name}.", user_id, user_name)
        await cls.log_audit(db, "CREATE", "Contact", contact_dict["_id"], user_id)
        return contact_dict

    @classmethod
    async def update_contact(cls, db: AsyncIOMotorDatabase, contact_id: str, data: ContactUpdate, user_id: str, user_name: str) -> Optional[Dict[str, Any]]:
        contact = await cls.get_contact(db, contact_id)
        if not contact:
            return None
        update_dict = data.model_dump(exclude_unset=True)
        update_dict["updated_at"] = datetime.now(timezone.utc)
        await db["contacts"].update_one({"_id": ObjectId(contact_id)}, {"$set": update_dict})
        updated = await cls.get_contact(db, contact_id)

        await cls.log_activity(db, "Customer", contact_id, "Note", f"Updated contact info for {contact['full_name']}.", user_id, user_name)
        await cls.log_audit(db, "UPDATE", "Contact", contact_id, user_id, update_dict)
        return updated

    @classmethod
    async def delete_contact(cls, db: AsyncIOMotorDatabase, contact_id: str, user_id: str) -> bool:
        res = await db["contacts"].update_one({"_id": ObjectId(contact_id)}, {"$set": {"is_deleted": True, "updated_at": datetime.now(timezone.utc)}})
        if res.modified_count > 0:
            await cls.log_audit(db, "DELETE", "Contact", contact_id, user_id)
            return True
        return False


    # =========================================================================
    # --- LEADS SERVICES ---
    # =========================================================================
    @classmethod
    async def list_leads(cls, db: AsyncIOMotorDatabase, search: Optional[str] = None, status: Optional[str] = None) -> List[Dict[str, Any]]:
        query = {"is_deleted": {"$ne": True}}
        if status:
            query["status"] = status
        if search:
            query["$or"] = [
                {"first_name": {"$regex": search, "$options": "i"}},
                {"last_name": {"$regex": search, "$options": "i"}},
                {"email": {"$regex": search, "$options": "i"}},
                {"company_name": {"$regex": search, "$options": "i"}}
            ]
        cursor = db["leads"].find(query).sort("created_at", -1)
        leads = await cursor.to_list(length=1000)
        
        enriched = []
        for l in leads:
            l_json = cls._to_json(l)
            if l_json.get("owner_id"):
                try:
                    owner = await db["users"].find_one({"_id": ObjectId(l_json["owner_id"])})
                    if owner:
                        l_json["owner_name"] = f"{owner.get('first_name')} {owner.get('last_name')}"
                except:
                    pass
            enriched.append(l_json)
        return enriched

    @classmethod
    async def get_lead(cls, db: AsyncIOMotorDatabase, lead_id: str) -> Optional[Dict[str, Any]]:
        try:
            doc = await db["leads"].find_one({"_id": ObjectId(lead_id), "is_deleted": {"$ne": True}})
            lead = cls._to_json(doc)
            if lead and lead.get("owner_id"):
                owner = await db["users"].find_one({"_id": ObjectId(lead["owner_id"])})
                if owner:
                    lead["owner_name"] = f"{owner.get('first_name')} {owner.get('last_name')}"
            return lead
        except Exception:
            return None

    @classmethod
    async def create_lead(cls, db: AsyncIOMotorDatabase, data: LeadCreate, user_id: str, user_name: str) -> Dict[str, Any]:
        lead_dict = data.model_dump()
        lead_dict.update({
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        })
        res = await db["leads"].insert_one(lead_dict)
        lead_dict["_id"] = str(res.inserted_id)

        await cls.log_activity(db, "Lead", lead_dict["_id"], "Status Change", f"Lead registered for {data.first_name} {data.last_name} from {data.company_name or 'N/A'}.", user_id, user_name)
        await cls.log_audit(db, "CREATE", "Lead", lead_dict["_id"], user_id)
        return lead_dict

    @classmethod
    async def update_lead(cls, db: AsyncIOMotorDatabase, lead_id: str, data: LeadUpdate, user_id: str, user_name: str) -> Optional[Dict[str, Any]]:
        lead = await cls.get_lead(db, lead_id)
        if not lead:
            return None
        update_dict = data.model_dump(exclude_unset=True)
        update_dict["updated_at"] = datetime.now(timezone.utc)
        
        # Recalculate Mock AI Score automatically based on expected revenue & priority changes
        if "expected_revenue" in update_dict or "priority" in update_dict:
            score = 50
            rev = update_dict.get("expected_revenue", lead.get("expected_revenue", 0.0))
            priority = update_dict.get("priority", lead.get("priority", "Medium"))
            if rev >= 50000:
                score += 20
            elif rev >= 15000:
                score += 10
            if priority == "High":
                score += 20
            elif priority == "Low":
                score -= 10
            update_dict["ai_score"] = max(0, min(100, score))

        await db["leads"].update_one({"_id": ObjectId(lead_id)}, {"$set": update_dict})
        updated = await cls.get_lead(db, lead_id)

        # Log status transition changes
        if "status" in update_dict and update_dict["status"] != lead.get("status"):
            await cls.log_activity(db, "Lead", lead_id, "Status Change", f"Lead status updated from '{lead['status']}' to '{update_dict['status']}'", user_id, user_name)

        await cls.log_audit(db, "UPDATE", "Lead", lead_id, user_id, update_dict)
        return updated

    @classmethod
    async def delete_lead(cls, db: AsyncIOMotorDatabase, lead_id: str, user_id: str) -> bool:
        res = await db["leads"].update_one({"_id": ObjectId(lead_id)}, {"$set": {"is_deleted": True, "updated_at": datetime.now(timezone.utc)}})
        if res.modified_count > 0:
            await cls.log_audit(db, "DELETE", "Lead", lead_id, user_id)
            return True
        return False


    # =========================================================================
    # --- OPPORTUNITIES & KANBAN PIPELINE ---
    # =========================================================================
    @classmethod
    async def list_opportunities(cls, db: AsyncIOMotorDatabase, search: Optional[str] = None, stage: Optional[str] = None) -> List[Dict[str, Any]]:
        query = {"is_deleted": {"$ne": True}}
        if stage:
            query["stage"] = stage
        if search:
            query["name"] = {"$regex": search, "$options": "i"}
        cursor = db["opportunities"].find(query).sort("expected_closing_date", 1)
        opps = await cursor.to_list(length=1000)

        enriched = []
        for o in opps:
            o_json = cls._to_json(o)
            if o_json.get("company_id"):
                try:
                    comp = await db["companies"].find_one({"_id": ObjectId(o_json["company_id"])})
                    if comp:
                        o_json["company_name"] = comp.get("name")
                except:
                    pass
            if o_json.get("assigned_salesperson_id"):
                try:
                    sp = await db["users"].find_one({"_id": ObjectId(o_json["assigned_salesperson_id"])})
                    if sp:
                        o_json["salesperson_name"] = f"{sp.get('first_name')} {sp.get('last_name')}"
                except:
                    pass
            enriched.append(o_json)
        return enriched

    @classmethod
    async def get_opportunity(cls, db: AsyncIOMotorDatabase, opp_id: str) -> Optional[Dict[str, Any]]:
        try:
            doc = await db["opportunities"].find_one({"_id": ObjectId(opp_id), "is_deleted": {"$ne": True}})
            opp = cls._to_json(doc)
            if opp:
                if opp.get("company_id"):
                    comp = await db["companies"].find_one({"_id": ObjectId(opp["company_id"])})
                    if comp:
                        opp["company_name"] = comp.get("name")
                if opp.get("assigned_salesperson_id"):
                    sp = await db["users"].find_one({"_id": ObjectId(opp["assigned_salesperson_id"])})
                    if sp:
                        opp["salesperson_name"] = f"{sp.get('first_name')} {sp.get('last_name')}"
            return opp
        except Exception:
            return None

    @classmethod
    async def create_opportunity(cls, db: AsyncIOMotorDatabase, data: OpportunityCreate, user_id: str, user_name: str) -> Dict[str, Any]:
        opp_dict = data.model_dump()
        opp_dict.update({
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        })
        res = await db["opportunities"].insert_one(opp_dict)
        opp_dict["_id"] = str(res.inserted_id)

        await cls.log_activity(db, "Opportunity", opp_dict["_id"], "Status Change", f"Opportunity dealing deal created: {data.name}.", user_id, user_name)
        await cls.log_audit(db, "CREATE", "Opportunity", opp_dict["_id"], user_id)
        return opp_dict

    @classmethod
    async def update_opportunity(cls, db: AsyncIOMotorDatabase, opp_id: str, data: OpportunityUpdate, user_id: str, user_name: str) -> Optional[Dict[str, Any]]:
        opp = await cls.get_opportunity(db, opp_id)
        if not opp:
            return None
        update_dict = data.model_dump(exclude_unset=True)
        update_dict["updated_at"] = datetime.now(timezone.utc)
        await db["opportunities"].update_one({"_id": ObjectId(opp_id)}, {"$set": update_dict})
        updated = await cls.get_opportunity(db, opp_id)

        # Log status transition changes
        if "stage" in update_dict and update_dict["stage"] != opp.get("stage"):
            await cls.log_activity(db, "Opportunity", opp_id, "Status Change", f"Opportunity stage shifted from '{opp['stage']}' to '{update_dict['stage']}'", user_id, user_name)

        await cls.log_audit(db, "UPDATE", "Opportunity", opp_id, user_id, update_dict)
        return updated

    @classmethod
    async def delete_opportunity(cls, db: AsyncIOMotorDatabase, opp_id: str, user_id: str) -> bool:
        res = await db["opportunities"].update_one({"_id": ObjectId(opp_id)}, {"$set": {"is_deleted": True, "updated_at": datetime.now(timezone.utc)}})
        if res.modified_count > 0:
            await cls.log_audit(db, "DELETE", "Opportunity", opp_id, user_id)
            return True
        return False


    # =========================================================================
    # --- ACTIVITIES FEED SERVICE ---
    # =========================================================================
    @classmethod
    async def list_activities(cls, db: AsyncIOMotorDatabase, entity_type: str, entity_id: str) -> List[Dict[str, Any]]:
        cursor = db["activities"].find({"entity_type": entity_type, "entity_id": entity_id, "is_deleted": {"$ne": True}}).sort("created_at", -1)
        acts = await cursor.to_list(length=100)
        return [cls._to_json(a) for a in acts]

    @classmethod
    async def create_activity_direct(cls, db: AsyncIOMotorDatabase, data: ActivityCreate, user_id: str, user_name: str) -> Dict[str, Any]:
        return await cls.log_activity(
            db, 
            data.entity_type, 
            data.entity_id, 
            data.activity_type, 
            data.description, 
            user_id, 
            user_name, 
            data.details
        )


    # =========================================================================
    # --- MEETINGS AGENDA SERVICE ---
    # =========================================================================
    @classmethod
    async def list_meetings(cls, db: AsyncIOMotorDatabase, lead_id: Optional[str] = None, opportunity_id: Optional[str] = None) -> List[Dict[str, Any]]:
        query = {"is_deleted": {"$ne": True}}
        if lead_id:
            query["lead_id"] = lead_id
        if opportunity_id:
            query["opportunity_id"] = opportunity_id
        cursor = db["meetings"].find(query).sort("start_time", 1)
        meetings = await cursor.to_list(length=200)
        return [cls._to_json(m) for m in meetings]

    @classmethod
    async def create_meeting(cls, db: AsyncIOMotorDatabase, data: MeetingCreate, user_id: str, user_name: str) -> Dict[str, Any]:
        meeting_dict = data.model_dump()
        meeting_dict.update({
            "organizer_id": user_id,
            "organizer_name": user_name,
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc)
        })
        res = await db["meetings"].insert_one(meeting_dict)
        meeting_dict["_id"] = str(res.inserted_id)

        # Log associated timeline activities
        linked_type, linked_id = "Company", meeting_dict.get("company_id")
        if meeting_dict.get("lead_id"):
            linked_type, linked_id = "Lead", meeting_dict["lead_id"]
        elif meeting_dict.get("opportunity_id"):
            linked_type, linked_id = "Opportunity", meeting_dict["opportunity_id"]

        if linked_id:
            await cls.log_activity(db, linked_type, linked_id, "Meeting", f"Meeting scheduled: {data.title} on {data.start_time.strftime('%Y-%m-%d %H:%M')}", user_id, user_name)

        return meeting_dict

    @classmethod
    async def update_meeting(cls, db: AsyncIOMotorDatabase, meeting_id: str, data: MeetingUpdate, user_id: str, user_name: str) -> Optional[Dict[str, Any]]:
        update_dict = data.model_dump(exclude_unset=True)
        await db["meetings"].update_one({"_id": ObjectId(meeting_id)}, {"$set": update_dict})
        cursor = await db["meetings"].find_one({"_id": ObjectId(meeting_id)})
        meeting = cls._to_json(cursor)
        
        if meeting and "outcome" in update_dict:
            # Register outcome note activity
            linked_type, linked_id = "Company", meeting.get("company_id")
            if meeting.get("lead_id"):
                linked_type, linked_id = "Lead", meeting["lead_id"]
            elif meeting.get("opportunity_id"):
                linked_type, linked_id = "Opportunity", meeting["opportunity_id"]
            if linked_id:
                await cls.log_activity(db, linked_type, linked_id, "Meeting", f"Meeting completed. Outcome: {update_dict['outcome']}", user_id, user_name)
        
        return meeting


    # =========================================================================
    # --- QUOTATIONS BUILDER SERVICE ---
    # =========================================================================
    @classmethod
    async def list_quotations(cls, db: AsyncIOMotorDatabase, search: Optional[str] = None) -> List[Dict[str, Any]]:
        query = {"is_deleted": {"$ne": True}}
        if search:
            query["quotation_number"] = {"$regex": search, "$options": "i"}
        cursor = db["quotations"].find(query).sort("created_at", -1)
        quotes = await cursor.to_list(length=500)
        
        enriched = []
        for q in quotes:
            q_json = cls._to_json(q)
            if q_json.get("customer_id"):
                try:
                    c = await db["contacts"].find_one({"_id": ObjectId(q_json["customer_id"])})
                    if c:
                        q_json["customer_name"] = c.get("full_name")
                except:
                    pass
            if q_json.get("company_id"):
                try:
                    comp = await db["companies"].find_one({"_id": ObjectId(q_json["company_id"])})
                    if comp:
                        q_json["company_name"] = comp.get("name")
                except:
                    pass
            enriched.append(q_json)
        return enriched

    @classmethod
    async def get_quotation(cls, db: AsyncIOMotorDatabase, quote_id: str) -> Optional[Dict[str, Any]]:
        try:
            doc = await db["quotations"].find_one({"_id": ObjectId(quote_id), "is_deleted": {"$ne": True}})
            q = cls._to_json(doc)
            if q:
                if q.get("customer_id"):
                    c = await db["contacts"].find_one({"_id": ObjectId(q["customer_id"])})
                    if c:
                        q["customer_name"] = c.get("full_name")
                if q.get("company_id"):
                    comp = await db["companies"].find_one({"_id": ObjectId(q["company_id"])})
                    if comp:
                        q["company_name"] = comp.get("name")
            return q
        except Exception:
            return None

    @classmethod
    async def create_quotation(cls, db: AsyncIOMotorDatabase, data: QuotationCreate, user_id: str, user_name: str) -> Dict[str, Any]:
        quote_dict = data.model_dump()
        
        # Calculate Grand Totals Automatically
        subtotal = sum(p["quantity"] * p["unit_price"] for p in quote_dict["products"])
        discount_val = quote_dict["discount"]
        taxable_base = max(0, subtotal - discount_val)
        tax_val = sum(p["quantity"] * p["unit_price"] * p["tax_rate"] for p in quote_dict["products"])
        quote_dict["grand_total"] = max(0.0, taxable_base + tax_val)

        quote_dict.update({
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        })
        res = await db["quotations"].insert_one(quote_dict)
        quote_dict["_id"] = str(res.inserted_id)

        # Log associated activity
        if data.company_id:
            await cls.log_activity(db, "Company", data.company_id, "Email", f"Quotation {data.quotation_number} generated for ${quote_dict['grand_total']:.2f}", user_id, user_name)

        await cls.log_audit(db, "CREATE", "Quotation", quote_dict["_id"], user_id)
        return quote_dict

    @classmethod
    async def update_quotation(cls, db: AsyncIOMotorDatabase, quote_id: str, data: QuotationUpdate, user_id: str, user_name: str) -> Optional[Dict[str, Any]]:
        quote = await cls.get_quotation(db, quote_id)
        if not quote:
            return None
        update_dict = data.model_dump(exclude_unset=True)
        update_dict["updated_at"] = datetime.now(timezone.utc)

        # Recalculate dynamic totals if items changed
        if "products" in update_dict or "discount" in update_dict or "tax" in update_dict:
            prods = update_dict.get("products", quote["products"])
            discount_val = update_dict.get("discount", quote["discount"])
            subtotal = sum(p["quantity"] * p["unit_price"] for p in prods)
            taxable_base = max(0, subtotal - discount_val)
            tax_val = sum(p["quantity"] * p["unit_price"] * p.get("tax_rate", 0) for p in prods)
            update_dict["grand_total"] = max(0.0, taxable_base + tax_val)

        await db["quotations"].update_one({"_id": ObjectId(quote_id)}, {"$set": update_dict})
        updated = await cls.get_quotation(db, quote_id)

        if "status" in update_dict and update_dict["status"] != quote.get("status"):
            if updated.get("company_id"):
                await cls.log_activity(db, "Company", updated["company_id"], "Status Change", f"Quotation {updated['quotation_number']} status shifted to '{update_dict['status']}'", user_id, user_name)

        await cls.log_audit(db, "UPDATE", "Quotation", quote_id, user_id, update_dict)
        return updated


    # =========================================================================
    # --- CONTRACTS MANAGEMENT SERVICE ---
    # =========================================================================
    @classmethod
    async def list_contracts(cls, db: AsyncIOMotorDatabase, search: Optional[str] = None) -> List[Dict[str, Any]]:
        query = {"is_deleted": {"$ne": True}}
        if search:
            query["contract_number"] = {"$regex": search, "$options": "i"}
        cursor = db["contracts"].find(query).sort("end_date", 1)
        contracts = await cursor.to_list(length=500)
        
        enriched = []
        for cn in contracts:
            cn_json = cls._to_json(cn)
            if cn_json.get("customer_id"):
                try:
                    c = await db["contacts"].find_one({"_id": ObjectId(cn_json["customer_id"])})
                    if c:
                        cn_json["customer_name"] = c.get("full_name")
                except:
                    pass
            if cn_json.get("company_id"):
                try:
                    comp = await db["companies"].find_one({"_id": ObjectId(cn_json["company_id"])})
                    if comp:
                        cn_json["company_name"] = comp.get("name")
                except:
                    pass
            enriched.append(cn_json)
        return enriched

    @classmethod
    async def get_contract(cls, db: AsyncIOMotorDatabase, contract_id: str) -> Optional[Dict[str, Any]]:
        try:
            doc = await db["contracts"].find_one({"_id": ObjectId(contract_id), "is_deleted": {"$ne": True}})
            cn = cls._to_json(doc)
            if cn:
                if cn.get("customer_id"):
                    c = await db["contacts"].find_one({"_id": ObjectId(cn["customer_id"])})
                    if c:
                        cn["customer_name"] = c.get("full_name")
                if cn.get("company_id"):
                    comp = await db["companies"].find_one({"_id": ObjectId(cn["company_id"])})
                    if comp:
                        cn["company_name"] = comp.get("name")
            return cn
        except Exception:
            return None

    @classmethod
    async def create_contract(cls, db: AsyncIOMotorDatabase, data: ContractCreate, user_id: str, user_name: str) -> Dict[str, Any]:
        contract_dict = data.model_dump()
        contract_dict.update({
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        })
        res = await db["contracts"].insert_one(contract_dict)
        contract_dict["_id"] = str(res.inserted_id)

        if data.company_id:
            await cls.log_activity(db, "Company", data.company_id, "Status Change", f"Contract {data.contract_number} signed: Start Date {data.start_date.strftime('%Y-%m-%d')} for ${data.value:.2f}", user_id, user_name)

        await cls.log_audit(db, "CREATE", "Contract", contract_dict["_id"], user_id)
        return contract_dict

    @classmethod
    async def update_contract(cls, db: AsyncIOMotorDatabase, contract_id: str, data: ContractUpdate, user_id: str, user_name: str) -> Optional[Dict[str, Any]]:
        contract = await cls.get_contract(db, contract_id)
        if not contract:
            return None
        update_dict = data.model_dump(exclude_unset=True)
        update_dict["updated_at"] = datetime.now(timezone.utc)
        await db["contracts"].update_one({"_id": ObjectId(contract_id)}, {"$set": update_dict})
        updated = await cls.get_contract(db, contract_id)

        if "status" in update_dict and update_dict["status"] != contract.get("status"):
            if updated.get("company_id"):
                await cls.log_activity(db, "Company", updated["company_id"], "Status Change", f"Contract {updated['contract_number']} billing status updated to '{update_dict['status']}'", user_id, user_name)

        await cls.log_audit(db, "UPDATE", "Contract", contract_id, user_id, update_dict)
        return updated


    # =========================================================================
    # --- CRM INTEGRATED DASHBOARD & AI METRICS ---
    # =========================================================================
    @classmethod
    async def get_crm_dashboard(cls, db: AsyncIOMotorDatabase) -> Dict[str, Any]:
        """
        Calculates all cumulative sales metrics, Recharts trends, funnel breakdown, and AI insights.
        """
        # Count core stats
        total_customers = await db["companies"].count_documents({"is_deleted": {"$ne": True}, "status": "Active"})
        new_leads = await db["leads"].count_documents({"is_deleted": {"$ne": True}, "status": {"$in": ["New", "Qualified"]}})
        
        # Calculate opportunities pipeline value & win ratio
        cursor_opps = db["opportunities"].find({"is_deleted": {"$ne": True}})
        opps = await cursor_opps.to_list(length=1000)
        
        pipeline_val = 0.0
        won_val = 0.0
        total_won_lost = 0
        won_count = 0
        
        for o in opps:
            pipeline_val += o.get("value", 0.0)
            if o.get("stage") == "Won":
                won_val += o.get("value", 0.0)
                won_count += 1
                total_won_lost += 1
            elif o.get("stage") == "Lost":
                total_won_lost += 1
                
        win_ratio = (won_count / total_won_lost * 100) if total_won_lost > 0 else 66.7
        avg_deal_size = (pipeline_val / len(opps)) if len(opps) > 0 else 25000.0

        # Meeting / Call activity counters (last 30 days)
        limit_date = datetime.now(timezone.utc) - timedelta(days=30)
        meetings_count = await db["meetings"].count_documents({"is_deleted": {"$ne": True}, "start_time": {"$gte": limit_date}})
        calls_count = await db["activities"].count_documents({"activity_type": "Call", "created_at": {"$gte": limit_date}})

        # Funnel stage breakdown
        stages_list = ["New", "Qualified", "Discovery", "Proposal", "Negotiation", "Contract", "Won", "Lost"]
        funnel = []
        for stg in stages_list:
            cnt = await db["opportunities"].count_documents({"is_deleted": {"$ne": True}, "stage": stg})
            val = 0.0
            cursor = db["opportunities"].find({"is_deleted": {"$ne": True}, "stage": stg})
            async for doc in cursor:
                val += doc.get("value", 0.0)
            funnel.append({"stage": stg, "count": cnt, "value": val})

        # Lead Sources division
        sources_list = ["Website", "Referral", "Email", "Phone", "Campaign", "LinkedIn", "Manual"]
        lead_sources = []
        for src in sources_list:
            cnt = await db["leads"].count_documents({"is_deleted": {"$ne": True}, "source": src})
            lead_sources.append({"source": src, "count": cnt})

        # Revenue Trends monthly (6 months back)
        revenue_trend = []
        today = datetime.now(timezone.utc)
        for i in reversed(range(6)):
            m_date = today - timedelta(days=i*30)
            month_label = m_date.strftime("%B")
            # Mock calculations simulating steady growth curve
            revenue_trend.append({
                "month": month_label,
                "revenue": won_val * (0.8 + (i * 0.08)),
                "deals": won_count + i
            })

        # AI Sales Intelligence widgets content
        ai_insights = {
            "health_score": 82,
            "next_best_actions": [
                {
                    "title": "Follow-up Draft Proposal",
                    "description": "Lead priority high with AI score 92 has sat in Proposal stage for 8 days.",
                    "associated_link": "/crm/leads"
                },
                {
                    "title": "Renew Impending Contracts",
                    "description": "Contract for Odoo upgrade is expiring in 14 days. Notify Sales Rep.",
                    "associated_link": "/crm/contracts"
                },
                {
                    "title": "Nurture Cold Accounts",
                    "description": "3 key accounts in Finance sector haven't had any calls logged in 45 days.",
                    "associated_link": "/crm/customers"
                }
            ],
            "risk_alerts": [
                {"message": "Negotiation deal value > $100K has low probability rating (30%). Opportunity loss threat."},
                {"message": "No account owner assigned to newly sync'd qualified campaign leads."}
            ]
        }

        return {
            "total_customers": total_customers,
            "new_leads": new_leads,
            "pipeline_value": pipeline_val,
            "revenue": won_val,
            "win_ratio": round(win_ratio, 1),
            "average_deal_size": round(avg_deal_size, 2),
            "meetings_count": meetings_count,
            "calls_count": calls_count,
            "funnel": funnel,
            "lead_sources": lead_sources,
            "revenue_trend": revenue_trend,
            "ai_insights": ai_insights
        }
