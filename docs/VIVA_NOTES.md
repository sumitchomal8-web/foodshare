# FoodShare – Viva & Architecture Notes

Quick examiner reference covering every module in the FoodShare codebase.

---

## 1. Tech Stack & Project Layout
- **Backend (`backend/app/`):** Python 3.12+/3.14, FastAPI, Motor (async MongoDB driver), Pydantic v2, `python-jose` (HS256 JWT), `passlib[bcrypt]`, Cloudinary SDK (`asyncio.to_thread` for non-blocking uploads). Managed with `uv` (`pyproject.toml` + `uv.lock`).
- **Frontend (`frontend/src/`):** React 18, Vite 5, React Router DOM v6, Tailwind CSS v3, Lucide React icons.
- **Database (`foodshare`):** Two main collections — `users` and `donations` — with indexes created on startup via `create_indexes()` in `backend/app/database.py`.

---

## 2. Module Breakdown

### Authentication & Users (`routers/auth.py`, `routers/users.py`, `utils/security.py`, `utils/dependencies.py`)
- **Flow:** `/api/v1/auth/register` validates role (`DONOR` or `NGO`), requires `ngo_profile` only for NGOs (with `registration_number` when `org_type == "NGO"` and optional 14-digit `fssai_registration_number`), hashes passwords via bcrypt, and creates NGOs with `verification_status = "PENDING"`.
- **RBAC:** `get_current_user` decodes the Bearer JWT, loads the user from MongoDB, and blocks disabled accounts (`403 ACCOUNT_DISABLED`). `require_role(*roles)` restricts routes by role.
- **Profile:** `GET` / `PUT /api/v1/users/me` updates contact info, address, and (for NGOs) `fssai_registration_number` without exposing `password_hash`.

### Donor Module (`routers/donor.py`, `schemas/donation.py`)
- **Routes:** `POST /api/v1/donations`, `GET /api/v1/donations/mine`, `PUT /api/v1/donations/{id}`, `POST /api/v1/donations/{id}/cancel`.
- **Safety & Validation:** Enforces `expires_at > available_from` and `expires_at > now`, stores optional `food_image_url` and structured `FoodSafetyChecklist` (hygiene, storage temperature type, allergen notes, declaration timestamp).
- **Route Ordering:** `donor.router` is registered before `donations.router` in `app/main.py` so `/donations/mine` is matched before `/donations/{donation_id}`.

### Donation Lifecycle & NGO Module (`services/donation_service.py`, `routers/donations.py`, `routers/ngo.py`, `services/ngo_service.py`)
- **State Machine:** `AVAILABLE -> ACCEPTED -> PICKED_UP -> DISTRIBUTED -> COMPLETED` (plus `CANCELLED` from `AVAILABLE` and automatic `EXPIRED` when `expires_at <= now`).
- **Concurrency ("First Accept Wins"):** `accept_donation` executes an atomic `find_one_and_update` matching `{"_id": ..., "status": "AVAILABLE", "expires_at": {"$gt": now}}`. If two verified NGOs accept concurrently, only one matches; the second receives `409 ALREADY_ACCEPTED` (or `409 INVALID_STATUS_TRANSITION` if expired).
- **Privacy & Urgency:** `_redact_address_if_unclaimed` masks `pickup_address.street` as `"Hidden until accepted"` for browsing NGOs on `AVAILABLE` listings. NGO browse sorts by `expires_at` ascending so urgent food is claimed first.
- **Proof & Inspection:** `/pickup`, `/distribute`, and `/complete` accept optional `TransitionProofBody` (`image_url`, `pickup_condition`, `pickup_notes`). Selecting `pickup_condition="NOT_OK"` sets `flagged_for_review=True` for Admin review.

### Image Uploads (`routers/uploads.py`)
- `POST /api/v1/uploads/image` requires authentication, checks Cloudinary config (`503` if unset), restricts MIME types to `image/jpeg`, `image/png`, `image/webp`, enforces a `3 MB` ceiling (`3 * 1024 * 1024`), and uploads via `asyncio.to_thread` to avoid blocking the FastAPI event loop.

### Admin & Analytics (`routers/admin.py`, `services/admin_service.py`, `services/stats_service.py`)
- Admin routes (`/admin/users`, `/admin/users/{id}/status`, `/admin/ngos/pending`, `/admin/ngos/{id}/verify`, `/admin/donations`, `/admin/stats`) require `ADMIN` role.
- `set_user_active` prevents admins from deactivating their own account (`400 CANNOT_DEACTIVATE_SELF`).
- `get_platform_stats` refreshes expired donations, then runs user counts and MongoDB aggregation pipelines (`$group` by status, food type, and completed city totals) concurrently with `asyncio.gather`.

### Frontend (`frontend/src/`)
- `AuthContext.jsx` manages JWT persistence (`localStorage`), loads `/users/me`, clears state on `401` events, and exposes `isVerifiedNgo`.
- Role-gated routes via `ProtectedRoute.jsx`: Donor (`/donor`, `/donor/create`), NGO (`/ngo`, `/ngo/deliveries`), Admin (`/admin`, `/admin/ngos`, `/admin/users`, `/admin/donations`), and shared `/profile`.

---

## 3. Common Viva Questions
1. **How do you prevent race conditions when two NGOs click Accept at the same instant?**
   Using MongoDB's atomic `find_one_and_update` conditioned on `status == "AVAILABLE"` and `expires_at > now` inside `accept_donation`; MongoDB serializes document writes so only one request matches and the second fails cleanly with `409`.
2. **Why is `donor.router` mounted before `donations.router` in `main.py`?**
   FastAPI evaluates routes in registration order; otherwise `/api/v1/donations/mine` would match `/api/v1/donations/{donation_id}` with `"mine"` as `donation_id` and return `404`.
3. **Why run Cloudinary uploads via `asyncio.to_thread`?**
   The official `cloudinary.uploader.upload` call is synchronous blocking I/O; offloading it to a worker thread keeps FastAPI's async event loop responsive for concurrent requests.
4. **How do you protect donor street addresses before a donation is claimed?**
   `_redact_address_if_unclaimed` strips the street line on `AVAILABLE` listings when the requester role is `NGO`, revealing only city, state, and pincode until an NGO accepts.
