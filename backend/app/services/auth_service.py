from motor.motor_asyncio import AsyncIOMotorDatabase
from app.schemas.user import UserCreate
from app.core.security import get_password_hash, verify_password
from datetime import datetime, timezone
from typing import Optional, Dict, Any

class AuthService:
    @staticmethod
    async def get_user_by_email(db: AsyncIOMotorDatabase, email: str) -> Optional[Dict[str, Any]]:
        user = await db["users"].find_one({"email": email.lower()})
        if user:
            user["_id"] = str(user["_id"])
        return user

    @staticmethod
    async def get_user_by_id(db: AsyncIOMotorDatabase, user_id: str) -> Optional[Dict[str, Any]]:
        from bson import ObjectId
        try:
            user = await db["users"].find_one({"_id": ObjectId(user_id)})
            if user:
                user["_id"] = str(user["_id"])
            return user
        except Exception:
            return None

    @staticmethod
    async def authenticate_user(db: AsyncIOMotorDatabase, email: str, password: str) -> Optional[Dict[str, Any]]:
        user = await AuthService.get_user_by_email(db, email)
        if not user:
            return None
        
        # Verify hash matches
        if not verify_password(password, user["password_hash"]):
            return None
            
        if not user.get("is_active", True):
            return None
            
        return user

    @staticmethod
    async def create_user(db: AsyncIOMotorDatabase, user_in: UserCreate) -> Dict[str, Any]:
        user_dict = user_in.model_dump()
        password = user_dict.pop("password")
        
        user_dict["email"] = user_dict["email"].lower()
        user_dict["password_hash"] = get_password_hash(password)
        user_dict["created_at"] = datetime.now(timezone.utc)
        user_dict["updated_at"] = datetime.now(timezone.utc)
        user_dict["is_active"] = True
        
        result = await db["users"].insert_one(user_dict)
        user_dict["_id"] = str(result.inserted_id)
        return user_dict
