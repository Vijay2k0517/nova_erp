from fastapi import APIRouter, Depends, HTTPException, status, Response, Cookie
from app.core.database import get_db
from app.core.security import create_access_token, create_refresh_token, verify_token, settings
from app.schemas.auth import LoginRequest, TokenResponse, TokenRefreshRequest
from app.services.auth_service import AuthService
from motor.motor_asyncio import AsyncIOMotorDatabase
from datetime import timedelta
from typing import Optional

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
async def login(
    login_data: LoginRequest,
    response: Response,
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Submits user qualifications, verifies credentials, and issues access & refresh tokens.
    """
    user = await AuthService.authenticate_user(db, email=login_data.email, password=login_data.password)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password credential matches"
        )
        
    # Generate tokens
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    refresh_token_expires = timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    
    access_token = create_access_token(
        data={"sub": user["email"], "role": user["role"]},
        expires_delta=access_token_expires
    )
    
    refresh_token = create_refresh_token(
        data={"sub": user["email"], "type": "refresh"},
        expires_delta=refresh_token_expires
    )
    
    # Store refresh token in secure HTTPOnly cookie
    response.set_cookie(
        key="refresh_token",
        value=refresh_token,
        httponly=True,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        expires=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        samesite="lax",
        secure=False  # Make true in Production over HTTPS
    )
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        role=user["role"],
        email=user["email"],
        user_id=user["_id"],
        user_name=f"{user['first_name']} {user['last_name']}"
    )

@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(
    response: Response,
    refresh_token_request: Optional[TokenRefreshRequest] = None,
    refresh_token: Optional[str] = Cookie(None),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Rotates authentication access tokens using valid secure refresh tokens.
    """
    token_str = None
    if refresh_token:
        token_str = refresh_token
    elif refresh_token_request:
        token_str = refresh_token_request.refresh_token
        
    if not token_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired, missing refresh token cookie"
        )
        
    payload = verify_token(token_str, settings.JWT_REFRESH_SECRET_KEY)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token credentials"
        )
        
    email = payload.get("sub")
    user = await AuthService.get_user_by_email(db, email=email)
    
    if not user or not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Expired or inactive login session"
        )
        
    # Rotate token pair
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    refresh_token_expires = timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    
    new_access_token = create_access_token(
        data={"sub": user["email"], "role": user["role"]},
        expires_delta=access_token_expires
    )
    
    new_refresh_token = create_refresh_token(
        data={"sub": user["email"], "type": "refresh"},
        expires_delta=refresh_token_expires
    )
    
    response.set_cookie(
        key="refresh_token",
        value=new_refresh_token,
        httponly=True,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        expires=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 3600,
        samesite="lax",
        secure=False
    )
    
    return TokenResponse(
        access_token=new_access_token,
        refresh_token=new_refresh_token,
        role=user["role"],
        email=user["email"],
        user_id=user["_id"],
        user_name=f"{user['first_name']} {user['last_name']}"
    )

@router.post("/logout")
async def logout(response: Response):
    """
    Clears the HttpOnly refresh token cookie on session exit.
    """
    response.delete_cookie(key="refresh_token")
    return {"success": True, "message": "Successfully logged out validation session"}
