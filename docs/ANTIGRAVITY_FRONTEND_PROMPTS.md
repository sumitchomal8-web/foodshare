# FoodShare – Frontend Prompts for Antigravity

Use these in order. One prompt at a time. After each one: read the real `git --no-pager diff --stat`, open the pages in the browser (desktop width and phone width), run `npm run build` in `frontend/`, test the flows listed, commit by file name, then send the next prompt.

Before you start: all backend work committed, branch `feature/ui-redesign` created, `docs/FRONTEND_DESIGN_SPEC.md` saved in the repo, four photos in `frontend/public/images/` (`hero.jpg`, `donor.jpg`, `ngo.jpg`, `food-fallback.jpg`), the design reference image attached to the first message.

Run the app locally (two terminals):
- Backend, from `backend/`: `uv run uvicorn app.main:app --reload`
- Frontend, from `frontend/`: `npm install` (first time only), then `npm run dev` (opens on port 5173)
- `frontend/.env` (yours, never shared with the agent) needs `VITE_API_URL=http://127.0.0.1:8000`, and the backend `.env` needs `CORS_ORIGINS` to include `http://localhost:5173`.

---

## Prompt 0: API contract audit (read-only, before any design work)

```
Read-only task. Do not create, edit or delete any file. Do not run commands
except `git status` and `git --no-pager diff --stat` (with my approval). Do not
read .env files.

Goal: prove the frontend and backend agree before we redesign anything.

1. List every API call made in frontend/src (client.js and every page/component
   that calls the API). For each: file, HTTP method, path, request body fields
   it sends, response fields it reads.
2. Read the backend routers and schemas (backend/app/routers, backend/app/schemas,
   read-only) and for each call above state: does the route exist with the same
   method and path (under /api/v1)? Do the request fields match the backend
   schema (names, required fields, allowed values)? Does the frontend read only
   fields the backend actually returns?
3. Output a table: frontend call | backend route | method OK? | request OK? |
   response OK? | problem (if any).
4. List how errors are handled: which error codes the frontend checks
   (for example TOKEN_INVALID, ACCOUNT_DISABLED, NGO_NOT_VERIFIED) and whether
   they match the backend codes.
5. Check route protection: for every route in App.jsx, which role may open it,
   and whether a wrong-role user is redirected.
6. List every flow that would break today and why. Do not fix anything.

Finish with a short summary: mismatches count, most serious three. Then stop.
```

What to do with the result: bring me the table. Every mismatch is fixed first, in a separate commit, before the design starts.

---

## Prompt 1: Phase 1, foundation (approve the plan)

```
Phase 1 approved with these answers:
1. Yes: warn: { DEFAULT: '#FFF1D6', text: '#8A5300' }.
2. Use "Available" (the API name) in StatusJourney and StatusBadge. On the
   landing page, "How it works" step 01 is titled "Available" with a description
   saying a donor lists surplus food.
3. Yes: VERIFIED mint/forest, PENDING warn, REJECTED danger.
4. Yes: run git --no-pager diff --stat at the end, and run npm run build once
   in frontend/ (ask me first).
Rules: do not add or change any dependency (do not edit package.json or the
lockfile). If clsx is not already in package.json, tell me instead of using it.
Keep the old StatusBadge and old brand colours for now, but list them in your
report under "to remove in Phase 8". Export every new component from ui/index.js.
Frontend only, no logic changes. After Phase 1, stop and report files changed.
```

Check: `npm run build` succeeds; existing pages still look and work as before (nothing migrated yet).

---

## Prompt 2: Phase 2, layout

```
Phase 2: layout. Follow docs/FRONTEND_DESIGN_SPEC.md sections 2 to 4. Frontend
only. No routes, auth or API changes.

1. Restyle Navbar.jsx: sticky, paper background with blur, wordmark "FoodShare"
   with a Lucide leaf or heart icon, role-aware links exactly as today, one
   primary pill on the right (Login/Register when logged out, Profile/Logout when
   logged in). Mobile: hamburger opening a full-width drawer, 44px targets,
   closes on route change and on Escape. Keep the NGO verification indicator as a
   Pill.
2. Create Footer.jsx (dark ink, rounded top corners, about line, product links,
   "Built as a college project"; no fake contact details).
3. Create a page shell (layout component) used by App.jsx: Navbar, main with the
   standard container, Footer. Do not change the route list or guards.
4. Restyle the existing Toast notifications only (keep ToastContext API and
   behaviour). Use aria-live.
5. Use only the ui/ components from Phase 1.

Show git --no-pager diff --stat, list files changed, then stop.
```

Check: click through every nav link as each role; the drawer works on a phone-width window; logout still works.

---

## Prompt 3: Phase 3, landing page

```
Phase 3: the landing page at "/". Follow section 5 of
docs/FRONTEND_DESIGN_SPEC.md exactly. Frontend only.

Sections: Hero, Why FoodShare (3 cards), How it works (01 to 05 interactive
list, step 01 titled "Available"), For donors / For NGOs (dark and mint cards),
closing call to action. Footer comes from the shell.

Rules:
- Use my own copy from the spec. Do not copy any text from the reference.
- Images from /images/hero.jpg, /images/donor.jpg, /images/ngo.jpg with the
  fallbacks described in the spec. A missing image must never show as broken.
- Hero buttons: "Donate food" goes to /donor/create for a logged-in donor,
  otherwise /register; "I'm an NGO" goes to /register. Use the existing
  AuthContext to decide. Do not change AuthContext.
- No statistics, no testimonials, no logos. Leave ImpactStrip as a commented,
  unrendered placeholder.
- Responsive at 360, 768, 1280. One h1. Fade-up animation only, disabled under
  prefers-reduced-motion.

Show git --no-pager diff --stat, list files changed, then stop.
```

Check: the page looks right with and without the photos, and the buttons go to the right places for logged-out and logged-in users.

---

## Prompt 4: Phase 4, auth pages and profile

```
Phase 4: restyle Login, Register and Profile. Follow section 7 of
docs/FRONTEND_DESIGN_SPEC.md. Frontend only. Do not change any API call, request
body, validation rule, redirect target, token handling or error-code handling.

- Login and Register: two columns on desktop (form card left, mint reassurance
  panel right), single column on mobile. Register keeps the role toggle as two
  large selectable cards and keeps the NGO fields (organization name, org type,
  registration number, FSSAI number) exactly as they are now.
- Use FormField for every input, with errors under the field and the backend
  `detail` message shown on submit failure.
- Profile: Card sections for contact, address, and NGO verification status
  (StatusBadge). Keep the existing edit behaviour.
- Loading states with the Button loading prop. No new dependencies.

Show git --no-pager diff --stat, list files changed, then stop.
```

Check: register a donor and an NGO, log in and out, trigger a wrong password, edit the profile.

---

## Prompt 5: Phase 5, donor pages

```
Phase 5: restyle the donor pages (DonorDashboard, CreateDonation and anything
under pages/donor). Follow section 7 of docs/FRONTEND_DESIGN_SPEC.md. Frontend
only. Do not change any API call, request body, field name, validation or button
behaviour. Keep every feature that exists today: edit (AVAILABLE only), cancel,
repeat last donation, WhatsApp share, status timeline, food safety checklist,
photo upload.

- Dashboard: donation Cards (image or food-fallback, title, quantity, food type
  chip, time-left badge, StatusBadge, actions), status filter as pill tabs,
  Skeleton while loading, EmptyState with a "Create donation" button when empty.
- Each donation shows StatusJourney (current status, cancelled and expired as a
  single muted state).
- Create form as clear sections: Food details, Pickup and timing, Safety
  checklist, Photo. Same fields, same validation, errors under each field.

Show git --no-pager diff --stat, list files changed, then stop.
```

Check: create a donation (with and without a photo), edit it, cancel it, repeat it, open the WhatsApp share link.

---

## Prompt 6: Phase 6, NGO pages

```
Phase 6: restyle the NGO pages (NgoBrowse, NgoDeliveries and anything under
pages/ngo). Follow section 7 of docs/FRONTEND_DESIGN_SPEC.md. Frontend only. Do
not change any API call, filter parameter, sorting, button behaviour or the
verified-NGO check.

- Browse: responsive grid (1, 2, 3 columns) of donation Cards; keep the urgency
  badge and countdown that already exist; city and food-type filters in a top
  bar; unverified NGOs see a clear notice and a disabled Accept button, exactly
  as the logic works today. The hidden street address ("Hidden until accepted")
  must display as-is.
- Deliveries: StatusJourney per donation, show only the next valid action
  button, keep pickup condition, notes and proof photo upload exactly as now.
- Skeleton, EmptyState and error states with the backend detail message.

Show git --no-pager diff --stat, list files changed, then stop.
```

Check: as a verified NGO accept a donation and walk it to COMPLETED; as an unverified NGO confirm Accept is blocked.

---

## Prompt 7: Phase 7, admin pages

```
Phase 7: restyle the admin pages (AdminDashboard, AdminNgos, AdminUsers,
AdminDonations). Follow section 7 of docs/FRONTEND_DESIGN_SPEC.md. Frontend only.
Do not change any API call, filter, CSV export behaviour, or the self-
deactivation guard.

- Dashboard: KPI Cards (first one dark, the rest mint or plain), city and
  food-type breakdowns as simple Cards or bars built with plain divs and Tailwind
  (no chart library).
- Tables: sticky header, readable rows, StatusBadge, horizontal scroll inside
  its own container on mobile, flagged donations marked with the danger tone.
- Approve/reject as paired buttons; keep any confirmation that exists.
- Skeleton, EmptyState and error states.

Show git --no-pager diff --stat, list files changed, then stop.
```

Check: verify a pending NGO, deactivate and reactivate a user, filter flagged donations, export the CSV.

---

## Prompt 8: Phase 8, polish and cleanup

```
Phase 8: polish. Frontend only.
1. Remove dead code: the old StatusBadge, old brand colours and any unused
   component or import. Confirm nothing still imports them first.
2. Responsive pass: list any page where content overflows at 360px, 768px or
   1280px and fix it.
3. Accessibility pass: labels on all inputs, visible focus ring everywhere,
   alt text, heading order (one h1 per page), button vs link correctness,
   keyboard-operable menu.
4. Check every page has loading, empty and error states.
5. Confirm no new dependency was added (compare package.json with git).
6. Update frontend/README.md with: how to run, environment variable names
   (names only), folder structure, and the list of shared components.
7. Run npm run build (ask me first) and report warnings.
Report: files changed, anything you could not do, anything that looks wrong.
Then stop.
```

---

## Prompt 9: fix prompt (use whenever a test fails)

```
Fix task. Frontend only. Edit only these files: <list files>.
Problem: <what you did, what you expected, what happened, exact error text or
console message with no secrets>.
Rules: change as little as possible, no new dependencies, no backend changes.
Show the real git --no-pager diff, explain the cause and the fix in plain
language, then stop.
```

---

## End-to-end check (you do this yourself, with both servers running)

Use a local database only. If you use the demo seed script, run it only against your local development database.

1. Donor registers and logs in, creates a donation with a photo and safety checklist.
2. NGO registers (pending). Confirm it cannot accept: it sees the notice.
3. Admin logs in, approves the NGO.
4. NGO logs in, sees the donation (street hidden), accepts it.
5. NGO marks picked up (condition OK, proof photo), distributed, completed.
6. Donor sees every status change and the timeline.
7. Admin dashboard shows the new counts; try the CSV export.
8. Negative tests: wrong password; open a donor URL as an NGO (redirected); stop the backend and reload a page (friendly error, no blank screen); log out and press Back (no private data shown).
9. Repeat at phone width.
