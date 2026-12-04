import asyncio
from datetime import datetime, timezone, timedelta
from unittest.mock import AsyncMock, MagicMock
import pytest
from bson import ObjectId
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.main import app
from app.routers import admin as admin_router
from app.routers import donor as donor_router
from app.routers import users as users_router
from app.routers import uploads as uploads_router
from app.schemas.admin import DonationStats, NgoProfileOut, VerificationStatus
from app.schemas.donation import DonationStatus, FoodSafetyChecklist
from app.schemas.user import NgoProfileIn
from app.services.admin_service import set_user_active
from app.services.donation_service import (
    FoodShareAPIException,
    _redact_address_if_unclaimed,
    expire_stale_donations,
    list_donations,
    transition_donation_status,
)
from app.utils.dependencies import get_current_user, require_role

client = TestClient(app)


def run_async(coro):
    return asyncio.run(coro)


def _mock_db():
    db = MagicMock()
    db.donations = MagicMock()
    db.donations.find_one = AsyncMock()
    db.donations.find_one_and_update = AsyncMock()
    db.donations.count_documents = AsyncMock(return_value=0)
    db.donations.update_many = AsyncMock()

    cursor = MagicMock()
    cursor.sort.return_value = cursor
    cursor.skip.return_value = cursor
    cursor.limit.return_value = cursor
    cursor.to_list = AsyncMock(return_value=[])
    db.donations.find.return_value = cursor
    return db


# ---------------------------------------------------------------------------
# Upload endpoint tests (/api/v1/uploads/image)
# ---------------------------------------------------------------------------

def test_upload_image_unconfigured_returns_503(monkeypatch):
    async def _user():
        return {"_id": str(ObjectId()), "role": "DONOR", "is_active": True}

    app.dependency_overrides[get_current_user] = _user
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_CLOUD_NAME", "")
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_API_KEY", "")
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_API_SECRET", "")

    try:
        res = client.post(
            "/api/v1/uploads/image",
            files={"file": ("food.jpg", b"fake-jpeg-bytes", "image/jpeg")},
        )
        assert res.status_code == 503
        assert res.json()["code"] == "CLOUDINARY_NOT_CONFIGURED"
    finally:
        app.dependency_overrides = {}


def test_upload_image_invalid_mime_type_returns_400(monkeypatch):
    async def _user():
        return {"_id": str(ObjectId()), "role": "DONOR", "is_active": True}

    app.dependency_overrides[get_current_user] = _user
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_CLOUD_NAME", "demo")
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_API_KEY", "key")
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_API_SECRET", "secret")

    try:
        res = client.post(
            "/api/v1/uploads/image",
            files={"file": ("notes.txt", b"hello", "text/plain")},
        )
        assert res.status_code == 400
        assert res.json()["code"] == "INVALID_FILE_TYPE"
    finally:
        app.dependency_overrides = {}


def test_upload_image_over_3mb_returns_400(monkeypatch):
    async def _user():
        return {"_id": str(ObjectId()), "role": "DONOR", "is_active": True}

    app.dependency_overrides[get_current_user] = _user
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_CLOUD_NAME", "demo")
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_API_KEY", "key")
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_API_SECRET", "secret")

    oversized = b"a" * (3 * 1024 * 1024 + 1)
    try:
        res = client.post(
            "/api/v1/uploads/image",
            files={"file": ("huge.jpg", oversized, "image/jpeg")},
        )
        assert res.status_code == 400
        assert res.json()["code"] == "FILE_TOO_LARGE"
    finally:
        app.dependency_overrides = {}


def test_upload_image_success_returns_url_and_public_id(monkeypatch):
    async def _user():
        return {"_id": str(ObjectId()), "role": "NGO", "is_active": True}

    app.dependency_overrides[get_current_user] = _user
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_CLOUD_NAME", "demo")
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_API_KEY", "key")
    monkeypatch.setattr(uploads_router.settings, "CLOUDINARY_API_SECRET", "secret")
    monkeypatch.setattr(
        uploads_router,
        "_upload_to_cloudinary",
        lambda contents: {
            "secure_url": "https://res.cloudinary.com/demo/image/upload/v1/foodshare/proof.jpg",
            "public_id": "foodshare/proof",
        },
    )

    try:
        res = client.post(
            "/api/v1/uploads/image",
            files={"file": ("proof.webp", b"valid-webp", "image/webp")},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["url"].startswith("https://res.cloudinary.com/")
        assert data["public_id"] == "foodshare/proof"
    finally:
        app.dependency_overrides = {}


# ---------------------------------------------------------------------------
# Address privacy, expiry, sorting, and proof transition tests
# ---------------------------------------------------------------------------

def test_redact_address_for_unclaimed_ngo_only():
    base = {
        "status": DonationStatus.AVAILABLE.value,
        "pickup_address": {
            "street": "42 MG Road",
            "city": "Bengaluru",
            "state": "KA",
            "pincode": "560001",
        },
    }

    ngo_view = _redact_address_if_unclaimed(dict(base), {"role": "NGO"})
    assert ngo_view["pickup_address"]["street"] == "Hidden until accepted"
    assert ngo_view["pickup_address"]["city"] == "Bengaluru"

    donor_view = _redact_address_if_unclaimed(dict(base), {"role": "DONOR"})
    assert donor_view["pickup_address"]["street"] == "42 MG Road"

    admin_view = _redact_address_if_unclaimed(dict(base), {"role": "ADMIN"})
    assert admin_view["pickup_address"]["street"] == "42 MG Road"

    accepted_base = dict(base, status=DonationStatus.ACCEPTED.value)
    accepted_ngo_view = _redact_address_if_unclaimed(accepted_base, {"role": "NGO"})
    assert accepted_ngo_view["pickup_address"]["street"] == "42 MG Road"


def test_expire_stale_donations_marks_expired():
    db = _mock_db()
    run_async(expire_stale_donations(db))

    db.donations.update_many.assert_called_once()
    query_arg, update_arg = db.donations.update_many.call_args[0]
    assert query_arg["status"] == DonationStatus.AVAILABLE.value
    assert "$lte" in query_arg["expires_at"]
    assert update_arg["$set"]["status"] == DonationStatus.EXPIRED.value
    assert update_arg["$push"]["status_history"]["changed_by"] == "system"


def test_list_donations_sorts_by_expiry_for_ngo_and_created_at_for_admin():
    db = _mock_db()
    ngo = {"_id": str(ObjectId()), "role": "NGO", "is_active": True}
    admin = {"_id": str(ObjectId()), "role": "ADMIN", "is_active": True}

    run_async(list_donations(actor=ngo, db=db))
    db.donations.find.return_value.sort.assert_called_with("expires_at", 1)

    run_async(list_donations(actor=admin, db=db))
    db.donations.find.return_value.sort.assert_called_with("created_at", -1)


def test_transition_pickup_not_ok_flags_for_review():
    db = _mock_db()
    donation_id = str(ObjectId())
    ngo_id = str(ObjectId())
    ngo = {
        "_id": ngo_id,
        "role": "NGO",
        "is_active": True,
        "ngo_profile": {"verification_status": "VERIFIED"},
    }
    current_doc = {
        "_id": ObjectId(donation_id),
        "donor_id": ObjectId(),
        "status": DonationStatus.ACCEPTED.value,
        "accepted_by": ObjectId(ngo_id),
        "expires_at": datetime.now(timezone.utc) + timedelta(hours=3),
    }
    updated_doc = dict(current_doc)
    updated_doc["status"] = DonationStatus.PICKED_UP.value
    updated_doc["pickup_image_url"] = "https://res.cloudinary.com/demo/pickup.jpg"
    updated_doc["pickup_condition"] = "NOT_OK"
    updated_doc["pickup_notes"] = "Packaging torn"
    updated_doc["flagged_for_review"] = True

    db.donations.find_one.return_value = current_doc
    db.donations.find_one_and_update.return_value = updated_doc

    res = run_async(
        transition_donation_status(
            donation_id,
            DonationStatus.PICKED_UP,
            ngo,
            db=db,
            image_url="https://res.cloudinary.com/demo/pickup.jpg",
            pickup_condition="NOT_OK",
            pickup_notes="Packaging torn",
        )
    )

    update_payload = db.donations.find_one_and_update.call_args[0][1]["$set"]
    assert update_payload["pickup_image_url"] == "https://res.cloudinary.com/demo/pickup.jpg"
    assert update_payload["pickup_condition"] == "NOT_OK"
    assert update_payload["pickup_notes"] == "Packaging torn"
    assert update_payload["flagged_for_review"] is True
    assert res["flagged_for_review"] is True


def test_transition_distributed_stores_delivery_image_url():
    db = _mock_db()
    donation_id = str(ObjectId())
    ngo_id = str(ObjectId())
    ngo = {
        "_id": ngo_id,
        "role": "NGO",
        "is_active": True,
        "ngo_profile": {"verification_status": "VERIFIED"},
    }
    current_doc = {
        "_id": ObjectId(donation_id),
        "donor_id": ObjectId(),
        "status": DonationStatus.PICKED_UP.value,
        "accepted_by": ObjectId(ngo_id),
    }
    updated_doc = dict(current_doc)
    updated_doc["status"] = DonationStatus.DISTRIBUTED.value
    updated_doc["delivery_image_url"] = "https://res.cloudinary.com/demo/delivery.jpg"

    db.donations.find_one.return_value = current_doc
    db.donations.find_one_and_update.return_value = updated_doc

    res = run_async(
        transition_donation_status(
            donation_id,
            DonationStatus.DISTRIBUTED,
            ngo,
            db=db,
            image_url="https://res.cloudinary.com/demo/delivery.jpg",
        )
    )

    update_payload = db.donations.find_one_and_update.call_args[0][1]["$set"]
    assert update_payload["delivery_image_url"] == "https://res.cloudinary.com/demo/delivery.jpg"
    assert res["delivery_image_url"] == "https://res.cloudinary.com/demo/delivery.jpg"


# ---------------------------------------------------------------------------
# Schema & validation handler tests (FSSAI, checklist, stats, 422 format)
# ---------------------------------------------------------------------------

def test_ngo_fssai_registration_number_validation():
    valid = NgoProfileIn(
        organization_name="Care Kitchen",
        org_type="NGO",
        registration_number="KA-NGO-2024",
        fssai_registration_number="12345678901234",
    )
    assert valid.fssai_registration_number == "12345678901234"

    blank = NgoProfileIn(
        organization_name="Care Kitchen",
        org_type="NGO",
        registration_number="KA-NGO-2024",
        fssai_registration_number="   ",
    )
    assert blank.fssai_registration_number is None

    with pytest.raises(ValidationError):
        NgoProfileIn(
            organization_name="Care Kitchen",
            org_type="NGO",
            registration_number="KA-NGO-2024",
            fssai_registration_number="12345",
        )

    out = NgoProfileOut(
        organization_name="Care Kitchen",
        org_type="NGO",
        fssai_registration_number="12345678901234",
        verification_status=VerificationStatus.PENDING,
    )
    assert out.fssai_registration_number == "12345678901234"


def test_ngo_registration_number_required_for_ngo_org_type():
    with pytest.raises(ValidationError):
        NgoProfileIn(
            organization_name="Care Kitchen",
            org_type="NGO",
            registration_number=None,
        )

    with pytest.raises(ValidationError):
        NgoProfileIn(
            organization_name="Care Kitchen",
            org_type="NGO",
            registration_number="   ",
        )

    with pytest.raises(ValidationError):
        NgoProfileIn(
            organization_name="   ",
            org_type="NGO",
            registration_number="KA-NGO-2024",
        )

    volunteer = NgoProfileIn(
        organization_name="Vol",
        org_type="VOLUNTEER",
        registration_number=None,
    )
    assert volunteer.registration_number is None

    for reg_val in (None, "   "):
        payload = {
            "name": "NGO User",
            "email": "ngo@example.org",
            "password": "Password123!",
            "phone": "9880001111",
            "role": "NGO",
            "address": {
                "street": "1 Main",
                "city": "Bengaluru",
                "state": "KA",
                "pincode": "560001",
            },
            "ngo_profile": {
                "organization_name": "Care Kitchen",
                "org_type": "NGO",
                "registration_number": reg_val,
            },
        }
        res = client.post("/api/v1/auth/register", json=payload)
        assert res.status_code == 422
        body = res.json()
        assert body["code"] == "VALIDATION_ERROR"
        assert isinstance(body["detail"], str)
        assert len(body["detail"]) > 0


def test_missing_bearer_token_returns_401_token_invalid():
    app.dependency_overrides = {}

    res_me = client.get("/api/v1/users/me")
    assert res_me.status_code == 401
    body_me = res_me.json()
    assert body_me["code"] == "TOKEN_INVALID"
    assert body_me["detail"] == "Missing authentication token."

    res_upload = client.post(
        "/api/v1/uploads/image",
        files={"file": ("food.jpg", b"fake-jpeg-bytes", "image/jpeg")},
    )
    assert res_upload.status_code == 401
    body_upload = res_upload.json()
    assert body_upload["code"] == "TOKEN_INVALID"
    assert body_upload["detail"] == "Missing authentication token."


def test_food_safety_checklist_and_donation_stats_schemas():
    checklist = FoodSafetyChecklist(
        hygienically_packed=True,
        stored_safely=True,
        within_safe_window=True,
        safe_to_eat_declared=True,
        storage_type="HOT",
        allergen_notes="Contains dairy",
    )
    assert checklist.storage_type == "HOT"

    stats = DonationStats(
        total=10,
        available=2,
        accepted=1,
        picked_up=1,
        distributed=1,
        completed=4,
        cancelled=1,
        expired=0,
        active=3,
        completed_quantity=120.0,
        by_food_type={"COOKED": 6, "BAKERY": 4},
        by_city={"Bengaluru": {"total": 10, "completed": 4}},
    )
    assert stats.active == 3
    assert stats.completed_quantity == 120.0


def test_request_validation_error_returns_standard_422_shape():
    async def _donor():
        return {"_id": str(ObjectId()), "role": "DONOR", "is_active": True}

    app.dependency_overrides[get_current_user] = _donor

    try:
        res = client.post("/api/v1/donations", json={"title": "x"})
        assert res.status_code == 422
        body = res.json()
        assert body["code"] == "VALIDATION_ERROR"
        assert isinstance(body["detail"], str)
        assert len(body["detail"]) > 0
        assert ":" in body["detail"]
        assert isinstance(body["errors"], list)
    finally:
        app.dependency_overrides = {}


def test_admin_cannot_deactivate_self():
    db = _mock_db()
    admin_id = str(ObjectId())
    admin_actor = {"_id": admin_id, "role": "ADMIN", "is_active": True}

    with pytest.raises(FoodShareAPIException) as exc_info:
        run_async(set_user_active(admin_actor, admin_id, False, db=db))

    assert exc_info.value.status_code == 400
    assert exc_info.value.code == "CANNOT_DEACTIVATE_SELF"


def test_update_me_ngo_fssai_and_validation(monkeypatch):
    ngo_oid = ObjectId()
    ngo_user = {
        "_id": ngo_oid,
        "name": "Care Kitchen",
        "email": "care@ngo.org",
        "role": "NGO",
        "phone": "9880001111",
        "address": {"street": "1 Main", "city": "Bengaluru", "state": "KA", "pincode": "560001"},
        "ngo_profile": {
            "organization_name": "Care Kitchen",
            "org_type": "NGO",
            "verification_status": "VERIFIED",
        },
        "is_active": True,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }

    async def _ngo():
        return ngo_user

    mock_users = MagicMock()
    updated_doc = dict(ngo_user)
    updated_doc["ngo_profile"] = dict(ngo_user["ngo_profile"], fssai_registration_number="12345678901234")
    mock_users.find_one_and_update = AsyncMock(return_value=updated_doc)
    mock_db = MagicMock()
    mock_db.users = mock_users

    app.dependency_overrides[get_current_user] = _ngo
    monkeypatch.setattr(users_router, "db", mock_db)

    try:
        bad = client.put("/api/v1/users/me", json={"name": ""})
        assert bad.status_code == 422
        assert bad.json()["code"] == "VALIDATION_ERROR"

        ok = client.put("/api/v1/users/me", json={"fssai_registration_number": "12345678901234"})
        assert ok.status_code == 200
        assert ok.json()["ngo_profile"]["fssai_registration_number"] == "12345678901234"
    finally:
        app.dependency_overrides = {}


def test_donor_update_donation_clears_null_fields(monkeypatch):
    donor_oid = ObjectId()
    donation_oid = ObjectId()
    now = datetime.now(timezone.utc)
    avail = now - timedelta(hours=1)
    exp = now + timedelta(hours=4)

    existing_doc = {
        "_id": donation_oid,
        "donor_id": donor_oid,
        "title": "Cooked Rice",
        "food_type": "COOKED",
        "quantity": 10.0,
        "quantity_unit": "PLATES",
        "description": "Freshly cooked",
        "food_image_url": "https://res.cloudinary.com/demo/food.jpg",
        "pickup_image_url": None,
        "delivery_image_url": None,
        "safety_checklist": None,
        "pickup_condition": None,
        "pickup_notes": None,
        "flagged_for_review": False,
        "pickup_address": {
            "street": "10 MG Road",
            "city": "Bengaluru",
            "state": "KA",
            "pincode": "560001",
        },
        "available_from": avail,
        "expires_at": exp,
        "status": DonationStatus.AVAILABLE.value,
        "accepted_by": None,
        "accepted_at": None,
        "picked_up_at": None,
        "distributed_at": None,
        "completed_at": None,
        "cancelled_at": None,
        "status_history": [
            {
                "status": DonationStatus.AVAILABLE.value,
                "changed_by": str(donor_oid),
                "changed_at": now,
            }
        ],
        "created_at": now,
        "updated_at": now,
    }

    updated_doc = dict(existing_doc, description=None, food_image_url=None)
    mock_db = _mock_db()
    mock_db.donations.find_one.return_value = existing_doc
    mock_db.donations.find_one_and_update.return_value = updated_doc

    async def _donor():
        return {"_id": donor_oid, "role": "DONOR", "is_active": True}

    app.dependency_overrides[get_current_user] = _donor
    monkeypatch.setattr(donor_router, "db", mock_db)

    try:
        res = client.put(
            f"/api/v1/donations/{donation_oid}",
            json={"description": None, "food_image_url": None},
        )
        assert res.status_code == 200
        set_payload = mock_db.donations.find_one_and_update.call_args[0][1]["$set"]
        assert "description" in set_payload and set_payload["description"] is None
        assert "food_image_url" in set_payload and set_payload["food_image_url"] is None
        body = res.json()
        assert body["description"] is None
        assert body["food_image_url"] is None

        # Past expires_at rejected with 400 VALIDATION_ERROR
        past_res = client.put(
            f"/api/v1/donations/{donation_oid}",
            json={"expires_at": (now - timedelta(minutes=10)).isoformat()},
        )
        assert past_res.status_code == 400
        assert past_res.json()["code"] == "VALIDATION_ERROR"

        # expires_at <= available_from rejected with 400 VALIDATION_ERROR
        before_avail_res = client.put(
            f"/api/v1/donations/{donation_oid}",
            json={
                "available_from": (now + timedelta(hours=3)).isoformat(),
                "expires_at": (now + timedelta(hours=2)).isoformat(),
            },
        )
        assert before_avail_res.status_code == 400
        assert before_avail_res.json()["code"] == "VALIDATION_ERROR"

        # ADMIN can cancel an AVAILABLE donation via /cancel
        admin_oid = ObjectId()

        async def _admin():
            return {"_id": admin_oid, "role": "ADMIN", "is_active": True}

        cancelled_doc = dict(existing_doc, status=DonationStatus.CANCELLED.value, cancelled_at=now)
        mock_db.donations.find_one_and_update.return_value = cancelled_doc
        app.dependency_overrides[get_current_user] = _admin

        cancel_res = client.post(f"/api/v1/donations/{donation_oid}/cancel")
        assert cancel_res.status_code == 200
        assert cancel_res.json()["status"] == DonationStatus.CANCELLED.value
    finally:
        app.dependency_overrides = {}


def test_admin_list_users_handles_legacy_user_missing_updated_at(monkeypatch):
    admin_oid = ObjectId()
    legacy_donor_oid = ObjectId()
    created_at = datetime(2026, 10, 1, 10, 0, 0, tzinfo=timezone.utc)

    legacy_user_doc = {
        "_id": legacy_donor_oid,
        "name": "Legacy Donor",
        "email": "legacy@donor.org",
        "role": "DONOR",
        "phone": "9876501234",
        "address": {
            "street": "12 Old St",
            "city": "Bengaluru",
            "state": "KA",
            "pincode": "560001",
        },
        "ngo_profile": None,
        "is_active": True,
        "created_at": created_at,
    }

    mock_db = MagicMock()
    mock_db.users = MagicMock()
    mock_db.users.count_documents = AsyncMock(return_value=1)

    cursor = MagicMock()
    cursor.sort.return_value = cursor
    cursor.skip.return_value = cursor
    cursor.limit.return_value = cursor
    cursor.to_list = AsyncMock(return_value=[legacy_user_doc])
    mock_db.users.find.return_value = cursor

    async def _admin():
        return {"_id": admin_oid, "role": "ADMIN", "is_active": True}

    app.dependency_overrides[get_current_user] = _admin
    monkeypatch.setattr(admin_router, "db", mock_db)

    try:
        res = client.get("/api/v1/admin/users")
        assert res.status_code == 200
        body = res.json()
        assert len(body["items"]) == 1
        item = body["items"][0]
        assert item["updated_at"] is not None
        assert item["updated_at"] == item["created_at"]
    finally:
        app.dependency_overrides = {}



