from pydantic import BaseModel, ConfigDict, field_validator


class OrganizationBase(BaseModel):
    name: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Il nome dell'organizzazione non può essere vuoto")

        return value
    
"""CREATE"""
class OrganizationCreate(OrganizationBase):
    model_config = ConfigDict(extra="forbid")

"""RESPONSE"""
class OrganizationResponse(OrganizationCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)

"""UPDATE"""
class OrganizationUpdate(OrganizationCreate):
    model_config = ConfigDict(extra="forbid")

