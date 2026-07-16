from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.user import UserResponse, UserCreate
from app.services.auth_service import AuthService
from app.middleware.auth_middleware import get_current_user, RoleChecker
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    """
    Returns the authenticated user details for the active session.
    """
    return current_user

@router.get("/", response_model=List[UserResponse], dependencies=[Depends(RoleChecker(["Admin", "Manager", "HR"]))])
async def list_users(db: AsyncIOMotorDatabase = Depends(get_db)):
    """
    Returns a list of all active enterprise directory profiles. Restricted to Admin, Manager, HR.
    """
    cursor = db["users"].find({"is_deleted": {"$ne": True}}).sort("created_at", -1)
    users_list = await cursor.to_list(length=200)
    for u in users_list:
        u["_id"] = str(u["_id"])
    return users_list

@router.post("/", response_model=UserResponse, status_code=status.HTTP_201_CREATED, dependencies=[Depends(RoleChecker(["Admin", "HR"]))])
async def create_new_user(
    user_data: UserCreate,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Registers a new user record. Restricted to Admin and HR roles.
    """
    existing_user = await AuthService.get_user_by_email(db, user_data.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user profile with this email address already exists"
        )
        
    inserted_user = await AuthService.create_user(db, user_data)
    return inserted_user
