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

class EmployeeCreate(BaseModel):
    email: EmailStr
    password: str
    model_config = ConfigDict(extra="forbid")

class EmployeeUpdate(BaseModel):
    email: EmailStr | None = None
    password: str | None = None
    model_config = ConfigDict(extra="forbid")

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    organization_id: int
    role: str
    model_config = ConfigDict(from_attributes=True)
