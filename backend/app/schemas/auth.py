from pydantic import BaseModel, EmailStr, Field

class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    refresh_token: str
    role: str
    email: str
    user_id: str
    user_name: str

class TokenRefreshRequest(BaseModel):
    refresh_token: str
