# Ticketwale Web Dashboard — Architecture & Design Brief

> **Single Source of Truth for Product Functionality**: [GEMINI.md](../GEMINI.md) and [docs/ticketwale-flows.md](ticketwale-flows.md).
> **UI/UX Reference Basis**: Desktop SaaS event-operations design system grounded in `shadcn/ui` + `Lucide`, guided by clean visual craft, subtle purposeful motion, strict accessibility, and Ticketwale's lime-green brand identity.

---

## 1. Confirmed Tech Stack & Boundaries

- **Frontend Stack**: Vite + React + TypeScript + Tailwind CSS + `shadcn/ui`-style accessible primitives + `lucide-react` icons.
- **Data & API Layer**:
  - Typed API service contracts (`src/services/api/`) mirroring Ticketwale's documented endpoints and pending backend boundaries.
  - Explicit **empty**, **loading**, **error**, **offline**, and **pending backend** states.
  - Clearly labeled **UI Preview Mode** (role switcher + non-production sample inspection toggle) so all four role experiences (`Organizer`, `Admin`, `Sub Admin`, `Gate Staff`) can be reviewed without claiming live backend validation or fabricating production confirmation.
  - **Strict Guardrail**: Never show QR ticket validation or payment confirmation as succeeded without real backend confirmation.

## 2. Design Philosophy & Visual Direction

- **Brand Identity Preserved**:
  - Clean light-neutral operational canvas (`#F5F6F4`) paired with crisp white cards (`#FFFFFF`), refined slate/zinc ink hierarchy, and Ticketwale signature lime-green accents (`#9EE42B` / `#84CC16` / deep readable lime `#4D7C0F` for accessible text badges and borders).
  - Distinctive bold italic uppercase display typography for section/page headers (`EVENTS`, `TEAM MEMBERS`, `ANALYTICS`, etc.) paired with crisp geometric UI sans-serif (`Plus Jakarta Sans` / `Inter` / `JetBrains Mono` for ticket IDs, metrics, and tabular numbers).
- **Anti-Slop / Editorial SaaS Craft**:
  - No excessive nested cards, no heavy purple/neon gradients, no emoji icons (functional `lucide-react` icons only), no gratuitous animations.
  - High information density with generous whitespace, tabular numerals (`tabular-nums`), clear visual hierarchy, keyboard accessibility, and responsive desktop sidebar + mobile/tablet drawer navigation.

## 3. Unified Shell & Initial 5 Core Screens

Starting with the shared role-aware dashboard shell and the five foundational screens:
1. **Login & Request Registration (`WELCOME BACK`)** — Role-agnostic entry, email/password + Remember me, `Request registration` dialog with `support@ticketwale.live` copy/email action.
2. **Organizer Dashboard** — Full capability overview (`Events`, `Analytics`, `Tickets`, `Team`), prominent `Create New Event` CTA, KPI metrics (`Revenue`, `Tickets sold`, `Active Events`, `Today's Check-ins`), recent events & quick-jump workflows.
3. **Admin Dashboard** — Operations overview (`Events`, `Tickets`, `Team`), strictly excluding Organizer-only `Analytics` and `Create New Event` actions.
4. **Team Management (`TEAM MEMBERS` + `ADD MEMBER`)** — Role-scoped tabs (`Organizer`: All/Admin/Sub-Admin/Gate Staff; `Admin`: All/Sub-Admin/Gate Staff; `Sub Admin`: Gate Staff only), search, role-filtered member creation, member details drawer/modal, password confirmation requirement on deletion, and bidirectional Gate Staff event assignment awareness.
5. **Events List (`EVENTS`)** — Searchable, filterable event directory with `PUBLISHED`/`DRAFT` states, dates, venue city/state, sales/zone pills, and role-appropriate actions (`Create Event` visible to `Organizer` only; `Admin` can inspect/manage permitted operations without `Create Event` or `Analytics`).

Plus clean role-guarded routes/placeholders for **Sub Admin Dashboard**, **Gate Staff Dashboard**, **Event Details / Zones**, **Analytics**, **Tickets**, **Scanner (Pending Backend Validation)**, and **Settings / Account Security** so the unified 4-role architecture works end-to-end without dead links or unauthorized route leaks.
