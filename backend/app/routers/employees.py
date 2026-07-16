from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from app.core.database import get_db
from app.schemas.user import UserResponse, UserAdminResponse, UserCreate, UserUpdate
from app.services.auth_service import AuthService
from app.services.storage_service import StorageService
from app.middleware.auth_middleware import get_current_user, RoleChecker
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from typing import List, Optional
from datetime import datetime, timezone

router = APIRouter(prefix="/employees", tags=["Employees"])

# Helper function to generate unique sequence IDs
async def generate_emp_id(db: AsyncIOMotorDatabase) -> str:
    count = await db["users"].count_documents({})
    # Return formatted sequential ID
    return f"EMP-{datetime.now().year}-{1000 + count}"

@router.get("/", response_model=List[UserResponse])
async def list_employees(
    search: Optional[str] = None,
    department: Optional[str] = None,
    status_filter: Optional[str] = None,
    role: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Paginated search and retrieval of employee records. 
    Salary fields are automatically protected based on roles.
    """
    query = {"is_deleted": {"$ne": True}}
    
    # Apply dynamic queries
    if search:
        query["$or"] = [
            {"first_name": {"$regex": search, "$options": "i"}},
            {"last_name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"designation": {"$regex": search, "$options": "i"}}
        ]
    if department:
        query["department"] = department
    if status_filter:
        query["employee_status"] = status_filter
    if role:
        query["role"] = role

    skip = (page - 1) * limit
    cursor = db["users"].find(query).skip(skip).limit(limit).sort("created_at", -1)
    employees = await cursor.to_list(length=limit)
    
    is_authorized = current_user.get("role") in ["Admin", "HR"]
    
    for emp in employees:
        emp["_id"] = str(emp["_id"])
        # Protect salary
        if not is_authorized:
            emp["salary"] = None
            
    return employees

@router.get("/{employee_id}", response_model=UserAdminResponse)
async def get_employee_details(
    employee_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Get detailed profile indices for a single user ObjectID.
    """
    try:
        user = await db["users"].find_one({"_id": ObjectId(employee_id), "is_deleted": {"$ne": True}})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid employee identifier.")
        
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found.")
        
    user["_id"] = str(user["_id"])
    
    # Guard salary
    is_admin = current_user.get("role") in ["Admin", "HR"]
    is_self = current_user.get("_id") == employee_id
    if not (is_admin or is_self):
        user["salary"] = None
        
    return user

@router.post("/", response_model=UserAdminResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(RoleChecker(["Admin", "HR"]))])
async def create_employee(
    emp_data: UserCreate,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Enrolls a new employee record and hashes initial credentials. Restricted to Admin and HR.
    """
    # Check duplicate
    exists = await AuthService.get_user_by_email(db, emp_data.email)
    if exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user profile with this email address already exists."
        )
        
    # Generate employee_id and build insert payload
    generated_id = await generate_emp_id(db)
    inserted = await AuthService.create_user(db, emp_data)
    
    # Append P2 HR extra details to seeded schema
    now = datetime.now(timezone.utc)
    updated = await db["users"].find_one_and_update(
        {"_id": ObjectId(inserted["_id"])},
        {
            "$set": {
                "designation": emp_data.designation or "Associate",
                "phone": emp_data.phone or "",
                "joining_date": emp_data.joining_date or now,
                "employee_status": emp_data.employee_status or "Full-Time",
                "manager_id": emp_data.manager_id,
                "skills": emp_data.skills,
                "experience": [e.model_dump() for e in emp_data.experience],
                "education": [ed.model_dump() for ed in emp_data.education],
                "emergency_contact": emp_data.emergency_contact.model_dump() if emp_data.emergency_contact else None,
                "documents": []
            }
        },
        return_document=True
    )
    
    updated["_id"] = str(updated["_id"])
    return updated

@router.put("/{employee_id}", response_model=UserAdminResponse, dependencies=[Depends(RoleChecker(["Admin", "HR"]))])
async def update_employee(
    employee_id: str,
    emp_data: UserUpdate,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Updates designated profile fields for an employee. Restricted to Admin and HR.
    """
    try:
        exists = await db["users"].find_one({"_id": ObjectId(employee_id), "is_deleted": {"$ne": True}})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid identifier.")
        
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found.")
        
    update_dict = {k: v for k, v in emp_data.model_dump().items() if v is not None}
    
    # Process nested models
    if "experience" in update_dict and update_dict["experience"]:
        update_dict["experience"] = [e.model_dump() if hasattr(e, "model_dump") else e for e in update_dict["experience"]]
        
    if "education" in update_dict and update_dict["education"]:
        update_dict["education"] = [e.model_dump() if hasattr(e, "model_dump") else e for e in update_dict["education"]]
        
    if "emergency_contact" in update_dict and update_dict["emergency_contact"]:
        contact = update_dict["emergency_contact"]
        update_dict["emergency_contact"] = contact.model_dump() if hasattr(contact, "model_dump") else contact
        
    if not update_dict:
        exists["_id"] = str(exists["_id"])
        return exists
        
    update_dict["updated_at"] = datetime.now(timezone.utc)
    
    # If password, hash it!
    if "password" in update_dict:
        from app.core.security import get_password_hash
        update_dict["password_hash"] = get_password_hash(update_dict.pop("password"))

    updated = await db["users"].find_one_and_update(
        {"_id": ObjectId(employee_id)},
        {"$set": update_dict},
        return_document=True
    )
    
    # Activity Log
    await db["activities"].insert_one({
        "user_name": f"{exists['first_name']} {exists['last_name']}",
        "action": "EMPLOYEE_UPDATED",
        "description": "Employee profile details modified.",
        "timestamp": datetime.now(timezone.utc)
    })
    
    updated["_id"] = str(updated["_id"])
    return updated

@router.delete("/{employee_id}", status_code=status.HTTP_200_OK, dependencies=[Depends(RoleChecker(["Admin", "HR"]))])
async def delete_employee(
    employee_id: str,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Performs a soft delete on an employee profile.
    """
    try:
        exists = await db["users"].find_one({"_id": ObjectId(employee_id), "is_deleted": {"$ne": True}})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid identifier.")
        
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found.")
        
    await db["users"].find_one_and_update(
        {"_id": ObjectId(employee_id)},
        {"$set": {"is_deleted": True, "employee_status": "Terminated", "is_active": False, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Audit log
    await db["activities"].insert_one({
        "user_name": f"{exists['first_name']} {exists['last_name']}",
        "action": "EMPLOYEE_UPDATED",
        "description": "Employee profile soft-deleted from system directory.",
        "timestamp": datetime.now(timezone.utc)
    })
    
    return {"message": "Employee profile successfully de-activated."}

@router.post("/{employee_id}/upload", status_code=status.HTTP_201_CREATED)
async def upload_employee_document(
    employee_id: str,
    file: UploadFile = File(...),
    db: AsyncIOMotorDatabase = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    """
    Guards and saves file upload for audits.
    """
    is_admin = current_user.get("role") in ["Admin", "HR"]
    is_self = current_user.get("_id") == employee_id
    if not (is_admin or is_self):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unauthorized upload attempt.")
        
    try:
        exists = await db["users"].find_one({"_id": ObjectId(employee_id), "is_deleted": {"$ne": True}})
    except Exception:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid identifier.")
        
    if not exists:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found.")
        
    # Save file locally using uploads folder helper
    file_url = await StorageService.save_file(file, subfolder=employee_id)
    doc_node = {
        "name": file.filename or "uploaded_attachment",
        "url": file_url,
        "uploaded_at": datetime.now(timezone.utc)
    }
    
    await db["users"].update_one(
        {"_id": ObjectId(employee_id)},
        {"$push": {"documents": doc_node}}
    )
    
    return doc_node
