from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, field_validator

from app.database import db
from app.routers.auth import _serialize_user
from app.schemas.user import AddressIn, UserResponse
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/v1/users", tags=["Users"])


class ProfileUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    phone: Optional[str] = Field(default=None, min_length=1, max_length=20)
    address: Optional[AddressIn] = None
    fssai_registration_number: Optional[str] = Field(default=None, pattern=r"^\d{14}$")

    @field_validator("fssai_registration_number", mode="before")
    @classmethod
    def empty_fssai_to_none(cls, v):
        if isinstance(v, str) and not v.strip():
            return None
        return v.strip() if isinstance(v, str) else v


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.put("/me", response_model=UserResponse)
async def update_me(body: ProfileUpdate, current_user: dict = Depends(get_current_user)):
    updates: dict = {"updated_at": datetime.now(timezone.utc)}
    if body.name is not None:
        updates["name"] = body.name.strip()
    if body.phone is not None:
        updates["phone"] = body.phone.strip()
    if body.address is not None:
        updates["address"] = body.address.model_dump()
    if (
        "fssai_registration_number" in body.model_fields_set
        and current_user.get("role") == "NGO"
    ):
        updates["ngo_profile.fssai_registration_number"] = body.fssai_registration_number

    updated = await db.users.find_one_and_update(
        {"_id": current_user["_id"]},
        {"$set": updates},
        return_document=True,
    )
    return _serialize_user(updated)
