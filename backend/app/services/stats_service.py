import asyncio
from datetime import datetime, timezone
from typing import Any, Dict

from app.services.donation_service import FoodShareAPIException, expire_stale_donations


async def get_platform_stats(
    actor: Dict[str, Any],
    db=None,
) -> Dict[str, Any]:
    if actor.get("role") != "ADMIN":
        raise FoodShareAPIException(403, "FORBIDDEN", "Admins only.")

    await expire_stale_donations(db)
    now = datetime.now(timezone.utc)

    (
        total_users,
        total_donors,
        total_ngos,
        verified_ngos,
        pending_ngos,
        total_admins,
        donation_counts,
    ) = await asyncio.gather(
        db.users.count_documents({}),
        db.users.count_documents({"role": "DONOR"}),
        db.users.count_documents({"role": "NGO"}),
        db.users.count_documents({"role": "NGO", "ngo_profile.verification_status": "VERIFIED"}),
        db.users.count_documents({"role": "NGO", "ngo_profile.verification_status": "PENDING"}),
        db.users.count_documents({"role": "ADMIN"}),
        _aggregate_donation_counts(db),
    )

    return {
        "users": {
            "total":         total_users,
            "donors":        total_donors,
            "ngos":          total_ngos,
            "verified_ngos": verified_ngos,
            "pending_ngos":  pending_ngos,
            "admins":        total_admins,
        },
        "donations": donation_counts,
        "computed_at": now,
    }


async def _aggregate_donation_counts(db) -> Dict[str, Any]:
    rows = await db.donations.aggregate([
        {"$group": {"_id": "$status", "count": {"$sum": 1}}},
    ]).to_list(length=None)

    type_rows = await db.donations.aggregate([
        {"$group": {"_id": "$food_type", "count": {"$sum": 1}}},
    ]).to_list(length=None)

    city_rows = await db.donations.aggregate([
        {"$match": {"status": "COMPLETED"}},
        {
            "$group": {
                "_id": "$pickup_address.city",
                "count": {"$sum": 1},
                "quantity": {"$sum": "$quantity"},
            }
        },
    ]).to_list(length=None)

    completed_quantity = round(sum(r.get("quantity", 0) for r in city_rows), 2)
    by_city = {
        (r.get("_id") or "Unknown"): {
            "count": r.get("count", 0),
            "quantity": round(r.get("quantity", 0), 2),
        }
        for r in city_rows
    }

    by_status: Dict[str, int] = {r["_id"]: r["count"] for r in rows}
    total = sum(by_status.values())
    active = sum(
        by_status.get(s, 0)
        for s in ("AVAILABLE", "ACCEPTED", "PICKED_UP", "DISTRIBUTED")
    )

    statuses = ["AVAILABLE", "ACCEPTED", "PICKED_UP", "DISTRIBUTED", "COMPLETED", "CANCELLED", "EXPIRED"]
    return {
        "total":              total,
        "active":             active,
        "completed_quantity": completed_quantity,
        "by_food_type":       {r["_id"]: r["count"] for r in type_rows if r.get("_id")},
        "by_city":            by_city,
        **{s.lower(): by_status.get(s, 0) for s in statuses},
    }
