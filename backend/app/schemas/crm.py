from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

# --- COMPANY SCHEMAS ---
class CompanyBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    industry: Optional[str] = None
    website: Optional[str] = None
    location: Optional[str] = None
    employees: Optional[int] = Field(None, ge=0)
    annual_revenue: Optional[float] = Field(None, ge=0.0)
    primary_contact_id: Optional[str] = None
    assigned_manager_id: Optional[str] = None
    status: str = Field("Active", description="Active, Inactive, Lead")
    description: Optional[str] = None
    business_category: Optional[str] = None
    timezone: Optional[str] = None

class CompanyCreate(CompanyBase):
    pass

class CompanyUpdate(BaseModel):
    name: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    location: Optional[str] = None
    employees: Optional[int] = None
    annual_revenue: Optional[float] = None
    primary_contact_id: Optional[str] = None
    assigned_manager_id: Optional[str] = None
    status: Optional[str] = None
    description: Optional[str] = None
    business_category: Optional[str] = None
    timezone: Optional[str] = None

class CompanyResponse(CompanyBase):
    id: str = Field(..., alias="_id")
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


# --- CONTACT SCHEMAS ---
class ContactBase(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100)
    designation: Optional[str] = None
    department: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company_id: Optional[str] = None
    linkedin: Optional[str] = None
    notes: Optional[str] = None
    birthday: Optional[datetime] = None
    preferred_communication: str = Field("Email", description="Email, Phone, SMS, LinkedIn")
    relationship_strength: int = Field(3, ge=1, le=5)

class ContactCreate(ContactBase):
    pass

class ContactUpdate(BaseModel):
    full_name: Optional[str] = None
    designation: Optional[str] = None
    department: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company_id: Optional[str] = None
    linkedin: Optional[str] = None
    notes: Optional[str] = None
    birthday: Optional[datetime] = None
    preferred_communication: Optional[str] = None
    relationship_strength: Optional[int] = None

class ContactResponse(ContactBase):
    id: str = Field(..., alias="_id")
    company_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


# --- LEAD SCHEMAS ---
class LeadBase(BaseModel):
    first_name: str = Field(...)
    last_name: str = Field(...)
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company_name: Optional[str] = None
    source: str = Field("Website", description="Website, Referral, Email, Phone, Campaign, LinkedIn, Manual")
    status: str = Field("New", description="New, Qualified, Contacted, Proposal Sent, Negotiation, Won, Lost, Cold")
    priority: str = Field("Medium", description="Low, Medium, High")
    expected_revenue: Optional[float] = Field(0.0, ge=0.0)
    ai_score: int = Field(50, ge=0, le=100)
    owner_id: Optional[str] = None
    probability: int = Field(50, ge=0, le=100)

class LeadCreate(LeadBase):
    pass

class LeadUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    company_name: Optional[str] = None
    source: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    expected_revenue: Optional[float] = None
    ai_score: Optional[int] = None
    owner_id: Optional[str] = None
    probability: Optional[int] = None

class LeadResponse(LeadBase):
    id: str = Field(..., alias="_id")
    owner_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


# --- OPPORTUNITY SCHEMAS ---
class OpportunityBase(BaseModel):
    name: str = Field(...)
    customer_id: Optional[str] = None
    company_id: Optional[str] = None
    value: float = Field(..., ge=0.0)
    currency: str = Field("USD")
    probability: int = Field(50, ge=0, le=100)
    stage: str = Field("New", description="New, Qualified, Discovery, Proposal, Negotiation, Contract, Won, Lost")
    expected_closing_date: Optional[datetime] = None
    assigned_salesperson_id: Optional[str] = None
    competitors: List[str] = []
    notes: Optional[str] = None
    attachments: List[str] = []

class OpportunityCreate(OpportunityBase):
    pass

class OpportunityUpdate(BaseModel):
    name: Optional[str] = None
    customer_id: Optional[str] = None
    company_id: Optional[str] = None
    value: Optional[float] = None
    currency: Optional[str] = None
    probability: Optional[int] = None
    stage: Optional[str] = None
    expected_closing_date: Optional[datetime] = None
    assigned_salesperson_id: Optional[str] = None
    competitors: Optional[List[str]] = None
    notes: Optional[str] = None
    attachments: Optional[List[str]] = None

class OpportunityResponse(OpportunityBase):
    id: str = Field(..., alias="_id")
    company_name: Optional[str] = None
    salesperson_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


# --- ACTIVITY SCHEMAS ---
class ActivityBase(BaseModel):
    entity_type: str = Field(..., description="Customer, Company, Lead, Opportunity")
    entity_id: str = Field(...)
    activity_type: str = Field(..., description="Call, Email, Meeting, Task, Note, Status Change")
    description: str = Field(...)
    details: Optional[Dict[str, Any]] = None

class ActivityCreate(ActivityBase):
    pass

class ActivityResponse(ActivityBase):
    id: str = Field(..., alias="_id")
    created_by_name: Optional[str] = None
    created_by_id: str = Field(...)
    created_at: datetime

    class Config:
        populate_by_name = True


# --- MEETING SCHEMAS ---
class MeetingBase(BaseModel):
    title: str = Field(...)
    start_time: datetime
    duration_minutes: int = Field(30, ge=5)
    attendees: List[str] = []
    notes: Optional[str] = None
    outcome: Optional[str] = None
    next_action: Optional[str] = None
    lead_id: Optional[str] = None
    opportunity_id: Optional[str] = None
    company_id: Optional[str] = None

class MeetingCreate(MeetingBase):
    pass

class MeetingUpdate(BaseModel):
    title: Optional[str] = None
    start_time: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    attendees: Optional[List[str]] = None
    notes: Optional[str] = None
    outcome: Optional[str] = None
    next_action: Optional[str] = None

class MeetingResponse(MeetingBase):
    id: str = Field(..., alias="_id")
    organizer_id: str
    organizer_name: str
    created_at: datetime

    class Config:
        populate_by_name = True


# --- QUOTATION SCHEMAS ---
class QuoteProduct(BaseModel):
    name: str
    quantity: int = Field(1, ge=1)
    unit_price: float = Field(..., ge=0.0)
    tax_rate: float = Field(0.0, ge=0.0)

class QuotationBase(BaseModel):
    quotation_number: str = Field(...)
    customer_id: Optional[str] = None
    company_id: Optional[str] = None
    lead_id: Optional[str] = None
    products: List[QuoteProduct] = []
    discount: float = Field(0.0, ge=0.0)
    tax: float = Field(0.0, ge=0.0)
    grand_total: float = Field(0.0, ge=0.0)
    status: str = Field("Draft", description="Draft, Sent, Accepted, Rejected, Expired")
    notes: Optional[str] = None
    valid_until: Optional[datetime] = None

class QuotationCreate(QuotationBase):
    pass

class QuotationUpdate(BaseModel):
    products: Optional[List[QuoteProduct]] = None
    discount: Optional[float] = None
    tax: Optional[float] = None
    grand_total: Optional[float] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    valid_until: Optional[datetime] = None

class QuotationResponse(QuotationBase):
    id: str = Field(..., alias="_id")
    customer_name: Optional[str] = None
    company_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True


# --- CONTRACT SCHEMAS ---
class ContractBase(BaseModel):
    contract_number: str = Field(...)
    customer_id: Optional[str] = None
    company_id: Optional[str] = None
    start_date: datetime
    end_date: datetime
    renewal_date: Optional[datetime] = None
    value: float = Field(..., ge=0.0)
    status: str = Field("Active", description="Draft, Active, Renewed, Terminated, Expired")
    description: Optional[str] = None
    attachments: List[str] = []

class ContractCreate(ContractBase):
    pass

class ContractUpdate(BaseModel):
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    renewal_date: Optional[datetime] = None
    value: Optional[float] = None
    status: Optional[str] = None
    description: Optional[str] = None
    attachments: Optional[List[str]] = None

class ContractResponse(ContractBase):
    id: str = Field(..., alias="_id")
    customer_name: Optional[str] = None
    company_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
