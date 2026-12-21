from pydantic import BaseModel, EmailStr, ConfigDict, model_validator, field_validator


def validate_password_strength(value: str) -> str:
    password = value.strip()

    if len(password) < 8:
        raise ValueError("La password deve contenere almeno 8 caratteri")

    if len(password) > 128:
        raise ValueError("La password non può superare 128 caratteri")

    return value

"""CREATE"""
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    organization_name: str
    model_config = ConfigDict(extra="forbid")
    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        return validate_password_strength(value)

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    model_config = ConfigDict(extra="forbid")
    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        return validate_password_strength(value)

class EmployeeCreate(BaseModel):
    email: EmailStr
    password: str
    model_config = ConfigDict(extra="forbid")
    @field_validator("password")
    @classmethod
    def check_password(cls, value: str) -> str:
        return validate_password_strength(value)

"""UPDATE"""
class UserProfileUpdate(BaseModel):
    email: EmailStr | None = None
    password: str | None = None
    model_config = ConfigDict(extra="forbid")
    @model_validator(mode="after")
    def validate(self):
            if not self.email and not self.password:
                raise ValueError("Devi settare almeno o la mail o la password")
            return self
    @field_validator("password")
    @classmethod
    def check_password(cls, value: str | None) -> str | None:
        if value is not None:
            return validate_password_strength(value)
        return value

class EmployeeUpdate(BaseModel):
    email: EmailStr | None = None
    password: str | None = None
    model_config = ConfigDict(extra="forbid")
    @model_validator(mode="after")
    def validate(self):
        if not self.email and not self.password:
            raise ValueError("Devi settare almeno o la mail o la password")
        return self
    @field_validator("password")
    @classmethod
    def check_password(cls, value: str | None) -> str | None:
        if value is not None:
            return validate_password_strength(value)
        return value

"""RESPONSE"""
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    organization_id: int
    role: str
    model_config = ConfigDict(from_attributes=True)

