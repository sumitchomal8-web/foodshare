"""
app/schemas/user.py  — Person A
Pydantic models for auth and user/profile routes.
"""
from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator, model_validator


class UserRole(str, Enum):
    DONOR = "DONOR"
    NGO = "NGO"


class OrgType(str, Enum):
    NGO = "NGO"
    VOLUNTEER = "VOLUNTEER"


class AddressIn(BaseModel):
    street: str = Field(..., min_length=1)
    city:   str = Field(..., min_length=1)
    state:  str = Field(..., min_length=1)
    pincode: str = Field(..., min_length=4)


class NgoProfileIn(BaseModel):
    organization_name: str = Field(..., min_length=1)
    org_type: OrgType
    registration_number: Optional[str] = None
    fssai_registration_number: Optional[str] = Field(default=None, pattern=r"^\d{14}$")

    @field_validator("organization_name", mode="before")
    @classmethod
    def strip_organization_name(cls, v):
        return v.strip() if isinstance(v, str) else v

    @field_validator("registration_number", mode="before")
    @classmethod
    def empty_registration_to_none(cls, v):
        if isinstance(v, str):
            stripped = v.strip()
            return stripped if stripped else None
        return v

    @field_validator("fssai_registration_number", mode="before")
    @classmethod
    def empty_fssai_to_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v.strip() if isinstance(v, str) else v

    @model_validator(mode="after")
    def require_registration_for_ngo(self):
        if self.org_type == OrgType.NGO and not self.registration_number:
            raise ValueError("registration_number is required when org_type is NGO.")
        return self


class RegisterRequest(BaseModel):
    name:    str = Field(..., min_length=1)
    email:   EmailStr
    password: str = Field(..., min_length=8)
    phone:   str = Field(..., min_length=1)
    role:    UserRole
    address: AddressIn
    ngo_profile: Optional[NgoProfileIn] = None


class LoginRequest(BaseModel):
    email:    str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"


class UserResponse(BaseModel):
    id:         str
    name:       str
    email:      str
    role:       str
    phone:      str
    address:    AddressIn
    ngo_profile: Optional[dict] = None
    is_active:  bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
