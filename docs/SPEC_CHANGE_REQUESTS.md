# FoodShare – Spec Change Requests & Deviations Log

This document records all additions and deviations implemented beyond `docs/master_spec (1).md` so both team members and viva examiners have an accurate single log.

---

## Implemented Additions (Non-Breaking)

1. **Cloudinary 3 MB Proof Images (`POST /api/v1/uploads/image`)**
   - **What**: Added `routers/uploads.py` accepting `.jpg`, `.png`, `.webp` images up to 3 MB, storing them in Cloudinary and saving `food_image_url`, `pickup_image_url`, and `delivery_image_url` on `donations`.
   - **Why**: Ensures legitimate food quality on creation and visual proof at pickup and delivery/drop.

2. **FSSAI-Aligned Food Safety & Freshness Record (`safety_checklist`, `pickup_condition`, `flagged_for_review`)**
   - **What**: Added optional `safety_checklist` (`within_safe_window`, `hygienically_packed`, `stored_safely`, `safe_to_eat_declared`, `prepared_at`, `storage_type`, `declared_at`, `allergen_notes`) on donations, and `pickup_condition` (`OK` / `NOT_OK`) + `pickup_notes` + `flagged_for_review` on `POST /donations/{id}/pickup`.
   - **Why**: Aligns with India's FSSAI *Recovery and Distribution of Surplus Food Regulations, 2019* by maintaining traceability of food preparation time, storage conditions, donor declaration, and NGO inspection at pickup.

3. **Address Privacy Until Accepted**
   - **What**: `GET /api/v1/donations` and `GET /api/v1/donations/{id}` redact `pickup_address.street` (`"Hidden until accepted"`) for browsing NGOs while `status == "AVAILABLE"`. Full street address is shown only to the owner donor, the assigned NGO (`accepted_by`), and Admin.
   - **Why**: Privacy by design — prevents public exposure of donor street addresses to unverified or unassigned accounts.

4. **Urgency Sorting for NGOs**
   - **What**: `GET /api/v1/donations` sorts by `expires_at` ascending (soonest expiry first) when called by an `NGO`.
   - **Why**: Ensures time-critical surplus food is rescued before spoilage.

5. **Legacy Field Normalization (`serialize_donation`)**
   - **What**: Maps older test `food_type` (`COOKED_MEALS`, etc.) and `quantity_unit` (`servings`, etc.) values to the v1.0 enums on read.
   - **Why**: Prevents `ResponseValidationError` 500s when older documents exist in MongoDB Atlas.

6. **Optional FSSAI Registration Number on NGO Profiles (`fssai_registration_number`)**
   - **What**: Added optional 14-digit `fssai_registration_number` (`^\d{14}$`) to `NgoProfileIn` and displayed it on Admin NGO verification cards.
   - **Why**: Supports FSSAI registration transparency during admin verification.

7. **Impact Summary Metrics (`completed_quantity`, `by_city`)**
   - **What**: Extended `GET /api/v1/admin/stats` (`donations.completed_quantity`, `donations.by_city`) and displayed them on `AdminDashboard`.
   - **Why**: Quantifies total food units served and city-wise distribution impact.

---

## Proposed Future Spec Changes (Awaiting Team Sign-off)

1. **Claim Timer Auto-Release (`ACCEPTED -> AVAILABLE`, `pickup_by`, `no_show_count`)**
   - **Proposal**: Add `pickup_by` when an NGO accepts; automatically release unclaimed pickups back to `AVAILABLE` if `pickup_by` passes and increment `no_show_count` on the NGO's profile.
   - **Status**: Requires both team members to agree on modifying the frozen state machine.

2. **Partial Quantity Claims (`remaining_quantity`)**
   - **Proposal**: Allow NGOs to claim a subset of a large donation (e.g., 50 of 100 plates) by creating child pickup slices while decrementing `remaining_quantity`.
