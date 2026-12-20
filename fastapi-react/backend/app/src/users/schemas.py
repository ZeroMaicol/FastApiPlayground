from pydantic import BaseModel, EmailStr, ConfigDict

"""CREATE"""
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    organization_name: str
    model_config = ConfigDict(extra="forbid")

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    model_config = ConfigDict(extra="forbid")

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    organization_id: int
    model_config = ConfigDict(from_attributes=True)
