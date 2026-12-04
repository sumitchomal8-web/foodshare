from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, Depends, Query

from app.database import db
from app.schemas.donation import (
    DonationCreate,
    DonationResponse,
    DonationStatus,
    DonationUpdate,
    PaginatedDonationsResponse,
)
from app.services.donation_service import (
    FoodShareAPIException,
    expire_stale_donations,
    serialize_donation,
    transition_donation_status,
)
from app.utils.dependencies import require_role

router = APIRouter(prefix="/api/v1/donations", tags=["Donor"])


@router.post("", response_model=DonationResponse, status_code=201)
async def create_donation(
    body: DonationCreate,
    current_user: dict = Depends(require_role("DONOR")),
):
    now = datetime.now(timezone.utc)
    exp = body.expires_at if body.expires_at.tzinfo else body.expires_at.replace(tzinfo=timezone.utc)
    avail = body.available_from if body.available_from.tzinfo else body.available_from.replace(tzinfo=timezone.utc)
    if exp <= avail:
        raise FoodShareAPIException(400, "VALIDATION_ERROR", "expires_at must be after available_from.")
    if exp <= now:
        raise FoodShareAPIException(400, "VALIDATION_ERROR", "expires_at must be in the future.")

    safety_data = body.safety_checklist.model_dump() if body.safety_checklist else None
    if safety_data and safety_data.get("safe_to_eat_declared") and not safety_data.get("declared_at"):
        safety_data["declared_at"] = now

    doc = {
        "donor_id":        current_user["_id"],
        "title":           body.title,
        "food_type":       body.food_type.value,
        "quantity":        body.quantity,
        "quantity_unit":   body.quantity_unit.value,
        "description":     body.description,
        "food_image_url":  body.food_image_url,
        "pickup_image_url": None,
        "delivery_image_url": None,
        "safety_checklist": safety_data,
        "pickup_condition": None,
        "pickup_notes":    None,
        "flagged_for_review": False,
        "pickup_address":  body.pickup_address.model_dump(),
        "available_from":  body.available_from,
        "expires_at":      body.expires_at,
        "status":          DonationStatus.AVAILABLE.value,
        "accepted_by":     None,
        "accepted_at":     None,
        "picked_up_at":    None,
        "distributed_at":  None,
        "completed_at":    None,
        "cancelled_at":    None,
        "status_history": [{
            "status":     DonationStatus.AVAILABLE.value,
            "changed_by": str(current_user["_id"]),
            "changed_at": now,
        }],
        "created_at": now,
        "updated_at": now,
    }
    result = await db.donations.insert_one(doc)
    created = await db.donations.find_one({"_id": result.inserted_id})
    return serialize_donation(created)


@router.get("/mine", response_model=PaginatedDonationsResponse)
async def my_donations(
    page:  int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(require_role("DONOR")),
):
    await expire_stale_donations(db)
    limit = min(max(1, limit), 100)
    skip  = (page - 1) * limit
    query = {"donor_id": current_user["_id"]}
    total  = await db.donations.count_documents(query)
    cursor = db.donations.find(query).sort("created_at", -1).skip(skip).limit(limit)
    items  = await cursor.to_list(length=limit)
    return {"items": [serialize_donation(d) for d in items], "total": total, "page": page, "limit": limit}


@router.put("/{donation_id}", response_model=DonationResponse)
async def update_donation(
    donation_id: str,
    body: DonationUpdate,
    current_user: dict = Depends(require_role("DONOR")),
):
    if not ObjectId.is_valid(donation_id):
        raise FoodShareAPIException(404, "NOT_FOUND", "Donation not found.")

    await expire_stale_donations(db)

    doc = await db.donations.find_one({
        "_id":      ObjectId(donation_id),
        "donor_id": current_user["_id"],
        "status":   DonationStatus.AVAILABLE.value,
    })
    if not doc:
        raise FoodShareAPIException(404, "NOT_FOUND", "Donation not found or not editable.")

    raw_updates = body.model_dump(exclude_unset=True)

    if raw_updates.get("available_from") is not None or raw_updates.get("expires_at") is not None:
        avail = raw_updates.get("available_from") or doc["available_from"]
        exp = raw_updates.get("expires_at") or doc["expires_at"]
        if isinstance(avail, str):
            avail = datetime.fromisoformat(avail.replace("Z", "+00:00"))
        if isinstance(exp, str):
            exp = datetime.fromisoformat(exp.replace("Z", "+00:00"))
        avail = avail if avail.tzinfo else avail.replace(tzinfo=timezone.utc)
        exp = exp if exp.tzinfo else exp.replace(tzinfo=timezone.utc)
        now = datetime.now(timezone.utc)
        if exp <= avail:
            raise FoodShareAPIException(400, "VALIDATION_ERROR", "expires_at must be after available_from.")
        if exp <= now:
            raise FoodShareAPIException(400, "VALIDATION_ERROR", "expires_at must be in the future.")

    clearable_fields = {"description", "food_image_url"}
    updates: dict = {"updated_at": datetime.now(timezone.utc)}
    for field, val in raw_updates.items():
        if val is None and field not in clearable_fields:
            continue
        updates[field] = val.value if hasattr(val, "value") else val

    updated = await db.donations.find_one_and_update(
        {"_id": ObjectId(donation_id)},
        {"$set": updates},
        return_document=True,
    )
    return serialize_donation(updated)


@router.post("/{donation_id}/cancel", response_model=DonationResponse)
async def cancel_donation(
    donation_id: str,
    current_user: dict = Depends(require_role("DONOR", "ADMIN")),
):
    return await transition_donation_status(
        donation_id=donation_id,
        target_status=DonationStatus.CANCELLED,
        actor=current_user,
        db=db,
    )
