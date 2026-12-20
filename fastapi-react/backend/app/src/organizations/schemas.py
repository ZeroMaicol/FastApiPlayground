from pydantic import BaseModel, ConfigDict

"""CREATE"""
class OrganizationCreate(BaseModel):
    name: str
    model_config = ConfigDict(extra="forbid")

"""RESPONSE"""
class OrganizationResponse(OrganizationCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)

"""UPDATE"""
class OrganizationUpdate(OrganizationCreate):
    name: str
