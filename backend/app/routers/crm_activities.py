from fastapi import APIRouter, Depends, HTTPException, status
from app.core.database import get_db
from app.schemas.crm import ActivityCreate, ActivityResponse, MeetingCreate, MeetingUpdate, MeetingResponse
from app.services.crm_service import CRMService
from app.middleware.auth_middleware import get_current_user
from motor.motor_asyncio import AsyncIOMotorDatabase
from typing import List, Optional

router = APIRouter(prefix="", tags=["CRM Activities & Meetings"])

ALLOWED_CRM_ROLES = ["Admin", "Manager", "HR", "Employee"]

# --- ACTIVITIES ---
@router.get("/activities", response_model=List[ActivityResponse])
async def list_activities(
    entity_type: str,
    entity_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    acts = await CRMService.list_activities(db, entity_type=entity_type, entity_id=entity_id)
    return acts

@router.post("/activities", response_model=ActivityResponse, status_code=status.HTTP_201_CREATED)
async def create_activity(
    activity_data: ActivityCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    new_act = await CRMService.create_activity_direct(db, activity_data, user_id, user_name)
    return new_act


# --- MEETINGS ---
@router.get("/meetings", response_model=List[MeetingResponse])
async def list_meetings(
    lead_id: Optional[str] = None,
    opportunity_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    meetings = await CRMService.list_meetings(db, lead_id=lead_id, opportunity_id=opportunity_id)
    return meetings

@router.post("/meetings", response_model=MeetingResponse, status_code=status.HTTP_201_CREATED)
async def create_meeting(
    meeting_data: MeetingCreate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    new_meeting = await CRMService.create_meeting(db, meeting_data, user_id, user_name)
    return new_meeting

@router.put("/meetings/{meeting_id}", response_model=MeetingResponse)
async def update_meeting(
    meeting_id: str,
    update_data: MeetingUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user_id = str(current_user.get("_id"))
    user_name = f"{current_user.get('first_name')} {current_user.get('last_name')}"
    updated = await CRMService.update_meeting(db, meeting_id, update_data, user_id, user_name)
    if not updated:
        raise HTTPException(status_code=404, detail="Meeting not found")
    return updated
