"""Interactive script to provision a platform ADMIN user without hardcoded credentials.

Usage (from backend/):
  uv run python scripts/seed_admin.py
"""
import asyncio
import sys
from datetime import datetime, timezone
from getpass import getpass
from pathlib import Path

# Ensure `backend/` is on sys.path when invoked as `python scripts/seed_admin.py`
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from bson import ObjectId

from app.database import client, create_indexes, db
from app.utils.security import hash_password


async def seed_admin() -> None:
    await create_indexes()

    email = input("Admin email: ").strip().lower()
    if not email or "@" not in email:
        print("Aborted: valid email is required.")
        return

    existing = await db.users.find_one({"email": email})
    if existing:
        print(f"Account already exists for {email} (role={existing.get('role')}).")
        return

    name = input("Admin full name [Platform Administrator]: ").strip() or "Platform Administrator"
    password = getpass("Admin password (min 8 chars, max 72 bytes): ")
    if len(password) < 8 or len(password.encode("utf-8")) > 72:
        print("Aborted: password must be 8-72 characters.")
        return

    confirm = getpass("Confirm password: ")
    if password != confirm:
        print("Aborted: passwords do not match.")
        return

    now = datetime.now(timezone.utc)
    await db.users.insert_one({
        "_id": ObjectId(),
        "name": name,
        "email": email,
        "password_hash": hash_password(password),
        "role": "ADMIN",
        "phone": "9990000000",
        "address": {
            "street": "Admin Office",
            "city": "Bengaluru",
            "state": "Karnataka",
            "pincode": "560001",
        },
        "ngo_profile": None,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    })
    print(f"Created ADMIN user: {email}")


if __name__ == "__main__":
    try:
        asyncio.run(seed_admin())
    finally:
        client.close()
