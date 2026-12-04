from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional

from pydantic import BaseModel, ConfigDict


class UserRole(str, Enum):
    DONOR = "DONOR"
    NGO = "NGO"
    ADMIN = "ADMIN"


class VerificationStatus(str, Enum):
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"


class AddressOut(BaseModel):
    street: str
    city: str
    state: str
    pincode: str


class NgoProfileOut(BaseModel):
    organization_name: str
    org_type: str
    registration_number: Optional[str] = None
    fssai_registration_number: Optional[str] = None
    verification_status: VerificationStatus
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None


class UserAdminResponse(BaseModel):
    id: str
    name: str
    email: str
    role: UserRole
    phone: str
    address: AddressOut
    ngo_profile: Optional[NgoProfileOut] = None
    is_active: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class PaginatedUsersResponse(BaseModel):
    items: List[UserAdminResponse]
    total: int
    page: int
    limit: int


class UserStatusUpdate(BaseModel):
    is_active: bool


class NgoVerificationRequest(BaseModel):
    approve: bool


class DonationStats(BaseModel):
    total: int
    active: int = 0
    available: int
    accepted: int
    picked_up: int
    distributed: int
    completed: int
    cancelled: int
    expired: int
    completed_quantity: float = 0
    by_food_type: Dict[str, int] = {}
    by_city: Dict[str, dict] = {}


class PlatformStats(BaseModel):
    users: dict
    donations: DonationStats
    computed_at: datetime
