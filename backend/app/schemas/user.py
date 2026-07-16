from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class ExperienceSchema(BaseModel):
    company: str
    designation: str
    duration_months: int

class EducationSchema(BaseModel):
    institution: str
    degree: str
    year: int

class EmergencyContactSchema(BaseModel):
    name: str
    relation: str
    phone: str

class DocumentSchema(BaseModel):
    name: str
    url: str
    uploaded_at: datetime

class UserBase(BaseModel):
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=50)
    last_name: str = Field(..., min_length=1, max_length=50)
    role: str = Field("Employee", description="Admin, HR, Manager, Employee")
    department: str = Field("Technical", description="Technical, Sales, HR, Procurement, Finance, QA, Admin")
    is_active: bool = True

    # P2 Extended Fields
    designation: Optional[str] = None
    phone: Optional[str] = None
    joining_date: Optional[datetime] = None
    employee_status: Optional[str] = Field("Full-Time", description="Full-Time, Part-Time, Contractor, On-Leave, Terminated")
    manager_id: Optional[str] = None
    skills: List[str] = []
    experience: List[ExperienceSchema] = []
    education: List[EducationSchema] = []
    emergency_contact: Optional[EmergencyContactSchema] = None
    documents: List[DocumentSchema] = []

class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=100)
    salary: Optional[float] = None

class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=50)
    last_name: Optional[str] = Field(None, min_length=1, max_length=50)
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    department: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = Field(None, min_length=6, max_length=100)

    # P2 updates
    designation: Optional[str] = None
    phone: Optional[str] = None
    employee_status: Optional[str] = None
    manager_id: Optional[str] = None
    skills: Optional[List[str]] = None
    experience: Optional[List[ExperienceSchema]] = None
    education: Optional[List[EducationSchema]] = None
    emergency_contact: Optional[EmergencyContactSchema] = None
    salary: Optional[float] = None

class UserResponse(UserBase):
    id: str = Field(..., alias="_id")
    created_at: datetime
    updated_at: datetime

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "id": "603d21f8a846c927f8a9e6eb",
                "email": "employee@novaerp.com",
                "first_name": "Vijay",
                "last_name": "Kumar",
                "role": "Employee",
                "department": "Technical",
                "designation": "Software Developer",
                "is_active": True,
                "created_at": "2026-07-15T23:24:28Z",
                "updated_at": "2026-07-15T23:24:28Z"
            }
        }

# Protected Response including Salary fields in Admin/HR views
class UserAdminResponse(UserResponse):
    salary: Optional[float] = None
