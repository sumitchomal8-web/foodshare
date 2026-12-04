# FoodShare – Frontend Design Specification

Date: 2026-11-30. For the coding agent. Read fully before changing anything.

## 0. Scope and rules

- **Frontend only** (`frontend/**`). Do not touch `backend/**`, `docs/master_spec.md`, any `.env` file, `.gitignore`, git history or git state (no commit, push, checkout, reset). Do not read or create `.env` files.
- **This is a visual redesign.** Do not change routes, API calls, request/response handling, auth logic, role checks or business rules. If a page needs data the API does not provide, show nothing for it and tell me; do not invent data and do not add backend calls.
- **No new packages.** Use what is installed (React, React Router, Tailwind v3, Lucide). Animations are CSS/Tailwind only. Ask before installing anything.
- **No fabricated content:** no invented statistics, testimonials, partner logos or addresses.
- **Inspiration, not a clone.** The reference is a light, modern "sustainable food" landing page: a large rounded hero photo with an oversized headline over it, pill-shaped buttons, soft pale-green cards next to a dark card, numbered list navigation, generous whitespace, small pill labels. Use the structure and feel only. Write your own copy, do not use the reference's name, text, logo or images.
- Work in phases (section 9). After each phase: show a real `git --no-pager diff --stat`, list files changed, run `npm run build` (ask me first), then STOP and wait.

## 1. Design direction: "Warm editorial, light and trustworthy"

Light, calm and confident. Big type, soft rounded cards, one dark accent card per section for contrast, clear status colours. It must feel trustworthy and easy to use. Donating food must take as few steps as before, never more.

## 2. Design tokens (define once in `tailwind.config.js` under `theme.extend`)

Colours:

| Token | Value | Use |
|---|---|---|
| `paper` | `#F5F5F2` | Page background |
| `surface` | `#FFFFFF` | Cards, forms |
| `ink` | `#0C1110` | Text, primary buttons, dark cards |
| `ink-soft` | `#4A524F` | Secondary text |
| `line` | `#E4E4DF` | Borders, dividers |
| `mint` | `#D9F4C7` | Accent cards, secondary buttons, "available" |
| `forest` | `#2E5B3C` | Accent text on mint, links, focus ring |
| `danger` | `#B3261E` | Errors, flagged |
| `warn` | `#8A5300` on `#FFF1D6` | Warnings, "urgent" |

Status badge colours (one component, `StatusBadge`): AVAILABLE mint/forest; ACCEPTED `#E3EEFF`/`#1D4E89`; PICKED_UP `#FFF1D6`/`#8A5300`; DISTRIBUTED `#EADDFF`/`#4B2A8A`; COMPLETED ink/white; CANCELLED and EXPIRED `#ECECE8`/`#5C5C55`. Flagged-for-review uses `danger`.

Typography: one family, **Manrope** (weights 400, 500, 700, 800), loaded with a `<link>` in `index.html` and a system-font fallback stack (`ui-sans-serif, system-ui, Segoe UI, sans-serif`). Hero headline `clamp(2.75rem, 8vw, 6.5rem)`, weight 800, `tracking-tight`, `leading-[0.95]`. Section headings `text-3xl md:text-5xl` weight 700. Body `text-base`, `leading-relaxed`.

Shape and spacing: cards `rounded-3xl`, images `rounded-2xl`, buttons and badges `rounded-full`, section padding `py-16 md:py-24`, content width `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`. Soft shadow only on hover (`hover:shadow-lg`, `hover:-translate-y-0.5`, `transition`).

Motion: CSS only. A `fade-up` keyframe (opacity and 12px translate, 500ms) for hero text and cards; hover lift on cards; button press scale. Everything wrapped so it is disabled under `prefers-reduced-motion`.

## 3. Reusable components (`src/components/ui/`)

Build these first and use them everywhere:

- `Button`: variants `primary` (ink bg, white text), `secondary` (mint bg, ink text), `ghost` (border line), `danger`; sizes `md` and `lg`; always pill-shaped, min height 44px; `loading` state with a spinner and disabled; `as` prop so it can render a React Router `Link`.
- `Card`: white, `rounded-3xl`, `border border-line`, padding `p-5 md:p-6`; variants `plain`, `mint`, `dark`.
- `Pill`: small label chip (uppercase 11px tracking), used above section headings.
- `StatusBadge`: from the table above, text in readable form ("Picked up").
- `SectionHeader`: Pill + heading + optional short text.
- `StatusJourney`: horizontal stepper (vertical on mobile) for the five steps. Props: current status. Completed steps filled, current step highlighted, later steps muted. Cancelled and Expired show a single muted terminal state.
- `EmptyState`, `Skeleton` (animate-pulse blocks for loading), `Toast` styling (reuse existing ToastContext, only restyle).
- `FormField`: label, input, hint, error message under the field (red text, `aria-describedby`), all inputs `rounded-xl border-line focus:ring-2 focus:ring-forest`.

## 4. Layout

- `Navbar`: sticky, `paper` background with blur, logo (text wordmark "FoodShare" plus a small leaf or heart Lucide icon) on the left, role-aware links in the middle on desktop, one primary pill on the right (Login / Register when logged out, Profile / Logout when logged in). Mobile: hamburger opening a full-width drawer with the same links and 44px targets. Keep the existing verification indicator for NGOs, restyled as a Pill.
- `Footer`: dark (`ink`) rounded top corners, three short columns (about line, product links, contact placeholder), small print "Built as a college project". No fake contact details.
- Page shell: `paper` background, content in the standard width container, consistent page header (`SectionHeader`) on every dashboard page.

## 5. Landing page (`/`)

Public. Sections in this order:

1. **Hero**: a large rounded-3xl container (about 80vh desktop, auto on mobile) with a photo background (`/images/hero.jpg`) and a dark gradient overlay for text contrast. Over it, bottom-left: small Pill ("Surplus food rescue"), headline **"Good food deserves another chance."**, subtext **"FoodShare connects people with surplus food to verified NGOs who can get it to those who need it."**, two buttons: primary "Donate food" (to `/register` if logged out, `/donor/create` if a donor), secondary "I'm an NGO" (to `/register`). Bottom-right: a circular scroll-down button. If the image is missing, show a forest-green gradient; never a broken image.
2. **Why FoodShare**: three `Card`s: "Verified organisations only" (NGOs are approved by an admin and show their FSSAI registration number), "Your address stays private" (full address is shown only to the NGO that accepts), "Every step is tracked" (from listing to delivery, with a visible history).
3. **How it works**: left column a numbered list (01 to 05: Listed, Accepted, Picked up, Distributed, Completed) where clicking or hovering a step highlights it; right column a `Card` that shows that step's title, a two-line description and the matching `StatusBadge`. Default to step 01. Use the same step names as the app's statuses.
4. **For donors / For NGOs**: two large cards side by side, one `dark` and one `mint`, each with a Pill, a heading, three short bullet points and a button ("Start donating" and "Register your organisation").
5. **Closing call to action**: a mint card with a short line ("Surplus food should feed people, not bins.") and the primary button.
6. **Footer.**

Impact numbers: do **not** show any. The API has no public statistics endpoint. Leave a clearly marked, commented placeholder component (`ImpactStrip`) that is not rendered. It will be enabled later if the backend adds a public endpoint.

## 6. Images

I will add photos to `frontend/public/images/`: `hero.jpg` (landscape, at least 1600px wide), `donor.jpg`, `ngo.jpg` and `food-fallback.jpg`. Do not download or generate images. Use `<img>` with `loading="lazy"` (except the hero), explicit width and height or aspect-ratio classes, meaningful `alt` text, and `object-cover`. Every image slot needs a graceful fallback (tinted background plus a Lucide icon). Donation photos come from the API (`image_url` or the proof-image fields already used); keep using those exactly as now and use `food-fallback.jpg` when there is none.

## 7. Restyle the existing pages (no logic changes)

- **Auth pages (Login, Register):** two-column on desktop (form card left, a mint panel with a short reassurance line right), single column on mobile. Register keeps the role toggle as two large selectable cards.
- **Donor:** dashboard shows donation `Card`s (image on top, title, quantity, food type chip, time-left badge, `StatusBadge`, action buttons) with a status filter as pill tabs. Create-donation form as a clear stepped card layout: Food details, Pickup and timing, Safety checklist, Photo. Keep every existing field and validation. Edit and cancel stay available only where they are now. Show `StatusJourney` on each donation's detail or expanded view.
- **NGO:** browse page as a responsive grid (1, 2, 3 columns) of donation `Card`s sorted as the API returns them, with an "Urgent" `warn` badge and countdown text where the code already computes it, city and food-type filters as a top bar. Deliveries page shows `StatusJourney` and the next valid action button only.
- **Admin:** KPI `Card`s (use `dark` for the first, `mint` for others), tables restyled (sticky header, zebra rows, `StatusBadge`, horizontal scroll on mobile inside its own container), approve/reject as paired buttons with a confirm step if one exists now.
- **Profile:** `Card` sections for contact, address, and NGO verification status.

## 8. Quality requirements

- **Responsive:** design mobile first, check at 360px, 768px and 1280px. No horizontal page scroll. Tables scroll inside their own container.
- **Accessibility:** text contrast at least 4.5:1, visible focus ring on every interactive element, labels on all inputs, `alt` text on images, buttons and links are real `<button>` and `<a>` elements, keyboard operable menu, touch targets at least 44px, `aria-live` for toasts, headings in order (one `h1` per page).
- **States:** every data view has loading (Skeleton), empty (EmptyState with a next action) and error states that show the backend's `detail` message.
- **Performance:** no images over about 400 KB without asking me, lazy load below the fold, no layout shift.
- **Code:** functional components, props documented with short comments, no duplicated class strings (use the shared components), no inline styles except for values that cannot be Tailwind classes, no unused code.

## 9. Phases (stop after each)

1. **Foundation:** `tailwind.config.js` tokens and keyframes, `index.css`, font link in `index.html`, `components/ui/*` (Button, Card, Pill, StatusBadge, SectionHeader, FormField, Skeleton, EmptyState, StatusJourney).
2. **Layout:** Navbar, Footer, page shell, Toast styling.
3. **Landing page** (`/`) with all sections and graceful image fallbacks.
4. **Auth pages and Profile.**
5. **Donor pages.**
6. **NGO pages.**
7. **Admin pages.**
8. **Polish:** responsive pass, accessibility pass, remove dead code, list every file changed and anything you could not do.

Report after each phase: files changed, anything unclear, any place where logic had to change (should be none).

## 10. Definition of done

The whole app uses the same tokens and components; the landing page matches section 5; `npm run build` succeeds; every existing flow still works exactly as before (register, login, donate, browse, accept, pickup, distribute, complete, admin verify); no new dependencies; no fabricated content.

Start with Phase 1. Reply with your plan for it and wait for my approval.
