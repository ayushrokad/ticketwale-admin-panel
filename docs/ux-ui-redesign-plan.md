# Ticketwale — Product-Wide UX/UI Redesign & Engineering Plan (Phase 2)

> **Mandate**: Transform Ticketwale from a uniform set of CRUD cards and generic tables into a cohesive, purpose-built **event operations platform**, grounded in [BRAND_GUIDELINES_V1.md](brand/BRAND_GUIDELINES_V1.md), our inspection of 13 reference systems ([reference-repository-analysis.md](reference-repository-analysis.md)), and the strict product & role boundaries in [product-audit.md](product-audit.md).

---

## 1. Design Direction & Anti-Repetition Architecture

### Brand Identity Preserved
- **Theme**: *Refined Operational Energy* — Graphite structural chrome (`#141715`), calm warm canvas (`#F4F5F3`), high-clarity white surfaces (`#FFFFFF`), accessible Olive/Green semantics (`#556600`, `#A8C000`, `#15803D`), Electric Lime `#DFFF64` strictly reserved for the single focal CTA per surface (plus `#141715` darkroom canvas on live venue gate Scanner).
- **Approved Navigation Identity**: Keep the **v3.0 SVG Ticket Navigation Chip** (`AppSidebar.tsx`, `TicketNavChip.tsx`, `sidebarTicketGeometry.ts` — `48px` pitch, `44px` height, notches, perforation seam), official Ticketwale lockup without subtitle clutter, and minimal header dropdown (`User Identity`, `Change password`, `Logout`).
- **Core Rule Against Uniform Layouts**: Never start a screen with *"Title + Description + 4 Equal KPI Cards + Bordered Table."* Every module gets an architectural composition dictated by its operational job:
  - **Overview Dashboards** -> Role-tailored command grids (chart + readiness queue for Organizer; live event operations + order/ticket feed for Admin; gate shift readiness for Sub Admin & Gate Staff).
  - **Directories (`Events`, `Zones`)** -> Visual artwork-led cards & capacity fill meters rather than text walls.
  - **Command Details (`Event Details`, `Ticket Details`, `Order Details`, `Zone Details`)** -> Asymmetric Workspace (`70%` primary operational view + `30%` contextual metadata/staff/pricing rail), inspired by `react-admin` `aside` and `Hi.Events` `SetupChecklist`.
  - **Analytics** -> Three-tier visualization (`Macro KPI Ribbon` -> `Event Capacity & Sales BarList` + anomaly alerts -> `Zone/Category Waterfall Sheet`), using Tremor-style inline proportion bars and crisp SVG time/inventory charts cleanly (zero fake numbers).
  - **Gate Scanner (`Scanner`, `Manual Verification`)** -> High-contrast darkroom venue mode (`#141715`) built for one-handed mobile speed under low venue light (inspired by `Attendize` Check-In console), paired with slide-up `VerificationOutcomeCard`.

---

## 2. Foundation Upgrades (Phase 3 Design System & Shell)

### 2.1 Token Unification (`design-system/tokens.css`, `semantic-tokens.css`, `src/index.css`)
- **Single Source of Truth**: Standardize `--tw-color-canvas: #F4F5F3` across `tokens.css`, `semantic-tokens.css`, and `index.css` (fixing `#F7F8F2` mismatch), align borders (`#E0E4DF` / `#E9ECE8` / `#CBD0C5`) and muted ink (`#5A625E` secondary, `#7D867F` muted), and wire semantic feedback variables (`--color-tw-success`, `--color-tw-warning`, `--color-tw-error`, `--color-tw-info`) directly into Tailwind `@theme`.
- **Fix Monospace Stack**: Replace `'Google Sans Flex'` in `--font-mono` / `--tw-font-mono` with `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace` so ticket codes (`TWT_...`), order numbers, timestamps, and tabular IDs read crisply.
- **No Un-tokenized Hexes in Components**: Remove ad-hoc hex colors across `AppSidebar.tsx`, `DashboardShell.tsx`, `NotificationsPage.tsx`, `VerificationOutcomeCard.tsx`, and `TicketCategoryForm.tsx`.

### 2.2 Primitive & Shared Component Overhaul
- **`src/components/ui/`**:
  - `Button`: Add `loading?: boolean`, improve contrast ring handling on dark surfaces, enforce `>= 44px`/`48px` mobile touch targets for operational buttons (`-` / `+`, `Scan again`), remove unintended clipping with `whitespace-normal` option on small mobile widths (`360px`).
  - `Input` / `Textarea` / `Select`: Replace low-contrast `ring-tw-lime` with `ring-tw-charcoal`; add `error` visual ring + helper slot; implement proper accessible `<Select>` wrapping installed `@radix-ui/react-select` to eliminate raw `<select>` tags across pages.
  - `Dialog`: Switch surface from `bg-tw-canvas` to `bg-tw-surface` (`#FFFFFF`), use `max-h-[90dvh]`, add `<DialogFooter>`, remove broken `animate-in` classes.
  - `TabsList` & `Badge`: Add horizontal scroll/wrap resilience on narrow phones; standardize casing across Badge variants.
- **`src/components/shared/` & `layout/`**:
  - **`<ResourceGuard>`**: Reusable 13-state coordinator handling `loading` (context-aware skeleton) -> `error` (friendly `StateBanner` + `"Retry"` button calling `retryFetch`) -> `offline` notice -> `permission denied` (`<AccessDeniedPage />`) -> `empty` onboarding card (`welcome-wizard` style) BEFORE pages render `"Not Found"`.
  - **`<DataToolbar>`** (inspired by `shadcn-admin`): Single compact filter bar (debounced search with clear `X`, Radix facet dropdowns, active count, single `"Reset"` trigger when filtered), backed by **`useQueryFilterState`** (`URLSearchParams` sync so Details -> Back retains filters!).
  - **`<CapacityBarList>`** (inspired by Tremor `BarList`): Inline horizontal proportional fill bars + tabular counts + negative-availability highlight (`< 0`), replacing text-heavy 5-col metric grids.
  - **`<PaginationBar>`**: Accessible paginated bar clamping `safePage` automatically when filter sets shrink.
  - **`<QrMatrixSvg>`**: Clean zero-dependency SVG QR encoder (or deterministic matrix visualizer / canvas QR scanner integration via `BarcodeDetector` + manual camera snapshot fallback!) so `TicketDetailsPage` shows a real scannable QR pass instead of a generic icon.
  - **Shell Fixes**: Fix `DashboardShell.tsx` mobile bottom-nav active match on `/scanner/history`; add `env(safe-area-inset-bottom)` padding; add `SkipToContent` link; add `role="dialog"`, `aria-modal`, focus management, and `Escape` dismissal to `AppSidebar` mobile drawer; remove dev password copy from user-facing banners.

---

## 3. Data Layer & API Resilience Fixes (Pre-requisite to Phase 4)

- **Per-Domain Fetch Status (`AppSessionContext.tsx`)**: Replace silent `Promise.allSettled` ignoring with a structured `domainErrors: Partial<Record<DomainKey, string>>` + `domainLoading` map so failing `/orders`, `/tickets`, `/organizer/analytics`, `/auth/getAllSub`, `/event/getAssign`, `/notifications`, or `/scanner/history` displays an actionable inline error + retry banner rather than pretending the list is empty.
- **Image File Upload & Partial-Failure Recovery**: Retain real `File` objects in `EventCreationPage`, `ZoneCreationPage` (create & edit), and `OrganizationPage`; persist created `eventId`/`zoneId` in state if record creation succeeds and image upload fails so retry uploads the missing media and links it without duplicating the event or zone.
- **Splash & Org Lookup Safety**: Keep tokens intact on transient `500` errors during `verifyStoredSession` (show retry screen instead of forced logout), fix `useCallback` dependencies, and never redirect an existing Organizer to `/organizations/create` when `organizations.getOne()` fails due to network/server error.

---

## 4. Screen-by-Screen UX/UI Redesign Specification (Phase 4)

### 4.1 Entry, Auth & Access Control
1. **Splash (`/` & `/splash`)**
   - *User / Purpose*: Authenticated or returning operator restoring session and onboarding status.
   - *Primary Action*: Automatic transition (or `Retry Validation` / `Go to Login` on failure).
   - *Layout*: Full-screen graphite-to-deep-olive canvas, subtle shimmer progress bar without arbitrary 450ms delay, dynamic step feedback (`Checking session`, `Checking workspace`).
   - *States*: Loading, Slow network, Offline/Server Error with Retry, Session Expired redirect, Reduced motion.
2. **Login (`/login`)**
   - *User / Purpose*: All 4 roles signing in cleanly on desktop & mobile.
   - *Primary Action*: `Sign In` (Electric Lime).
   - *Layout*: Split asymmetric editorial frame on desktop (`38%` dark graphite brand panel highlighting venue readiness & role workspace clarity, `62%` crisp white form panel) -> focused centered card on mobile. Isolates DEV Demo Accounts behind an optional bottom collapsible tray when `import.meta.env.DEV` is active.
   - *States*: Default, validation errors per field, invalid credentials banner, offline lock, submitting spinner, expired session alert, Request Registration modal.
3. **Access Denied (`/access-denied`) & Unauthorized Route Guard**
   - *User / Purpose*: Any user attempting an unauthorized module or edit URL.
   - *Primary Action*: `Return to <Role> Dashboard`.
   - *Layout*: Unified full-shell fallback (replacing scattered inline `"Unauthorized Module"` banners) with wrapped mobile-safe action CTA (`whitespace-normal` on `360px`).

### 4.2 Role-Specific Dashboards (Distinct Visual Compositions!)
4. **Organizer Dashboard (`/organizer`)**
   - *Primary User / Purpose*: Business owner gauging revenue velocity, upcoming event launch readiness, and operational alerts.
   - *Primary Action*: `Create New Event`.
   - *Most Important Information*: Live revenue & ticket pace, Draft events blocked from publishing (missing zones/artwork/staff), active event capacity fill.
   - *Proposed Layout (Zero duplicate controls)*:
     - Top **Compact 4-Metric Financial & Throughput Ribbon** (Revenue, Tickets Sold, Active Events, Today's Check-ins — zero `"No API data"` dev strings; cleanly shows `"—"` + error notice if metrics fail).
     - Middle **Asymmetric 12-Col Command Workspace**:
       - `Left (7 cols)`: **Event Capacity & Sales Trajectory** — Interactive `<CapacityBarList>` ranking active/published events by sell-through % alongside an event revenue sparkline built strictly from live records.
       - `Right (5 cols)`: **Launch Readiness & Action Queue** — Surface draft events missing zones, upcoming published events with zero Gate Staff, or incomplete Org setup as single-click task items (`Add First Zone`, `Assign Gate Staff`, `Complete Org Setup`).
     - Bottom **Clean Upcoming / Active Events Directory** (single status filter tab strip + search, artwork thumbnail + venue/date + zone pill + sell-through mini bar, no duplicate top button or double status strips).
   - *States*: Skeleton loading, Empty onboarding wizard (`Set Up Org -> Create Event`), Search-empty, Domain API Error + Retry, Offline, 360px mobile stack.
5. **Admin Dashboard (`/admin`)**
   - *Primary User / Purpose*: Event operations manager overseeing live zones, ticket inventory, orders, complimentary quotas, and Gate Staff readiness (NO Analytics, NO Create Event).
   - *Primary Action*: `Inspect Events & Zones` / `Allocate Free Tickets`.
   - *Proposed Layout*:
     - **3-Tile Operational Pulse Strip** (Managed Events, Tickets Issued, Active Gate Staff Coverage — omitting Analyzer figures if hidden per rule; clearly showing operational readiness rather than generic KPI clones).
     - **2-Column Ops Split**: `Live Event Operations Schedule` (events + quick jumps to `/events/:id/zones`, `/tickets?eventId=...`, `/team`) paired with `Recent Ticket & Order Activity + Complimentary Quota Snapshot` linking directly to `/orders` and `/free-tickets`.
6. **Sub Admin Dashboard (`/sub-admin`)**
   - *Primary User / Purpose*: Gate supervisor coordinating Gate Staff shifts, checking live scan throughput, and jumping straight to scanner or manual verification.
   - *Primary Action*: Hero **Lime-Bordered Venue Scanner Launchpad** (following `docs/ticketwale-flows.md:50`).
   - *Proposed Layout*:
     - **Split Hero Banner**: Dark `#141715` high-contrast `"Launch Gate Scanner"` launch card (`Start Camera Scan` + `Manual Ticket Verification` buttons) beside today's **Gate Entry Meter** (`Checked In vs Total Valid Passes`).
     - **Bottom 2-Col Roster & Activity**: `Assigned Events & Gate Coverage` (listing events where Sub Admin's team is active, linking to `/team` staff assignments) + `Recent Gate Scans` (last 5 authoritative scan logs linking to `/scanner/history`, plus `Free Tickets Return` shortcut).
     - Replaces dev `"Backend QR validation API pending"` copy with friendly `"Live gate verification connects when venue sync is online"` status pill.
7. **Gate Staff Dashboard (`/gate-staff`)**
   - *Primary User / Purpose*: Frontline venue door operator checking into an assigned gate fast, especially on `360×800` / `393×852` mobile phones.
   - *Primary Action*: Full-width **Launch QR Scanner** CTA (`>= 52px` touch height).
   - *Proposed Layout (Mobile-First Gate Console)*:
     - **Assigned Event & Gate Card** (showing `assignedGateName`, assigned event name/date/venue filtered strictly to `assignedGateStaffIds`).
     - **Primary Split Gate Actions**: Oversized `Scan QR Pass` + `Verify Ticket Code` + `My Recent Scans` touch cards.
     - **Scoped Check-In Pulse**: `Checked In Today`, `Pending Entry`, `Flagged / Duplicate` scoped strictly to assigned gates.

### 4.3 Organization, Events, Location Picker & Zones
8. **Organization Setup & Workspace Identity (`/organizations/create`)**
   - *User / Purpose*: Organizer establishing business identity and inspecting live org profile.
   - *Proposed Layout*: Business-profile header with square brand crest, verified status badge, workspace pulse counters (Events created, Team seats, Logo status), separated `Organization Profile` vs `Terms & Operational Notes` cards, and clean Edit mode with live validation, reset-on-cancel, and deferred logo upload retry.
9. **Events Directory (`/events`)**
   - *User / Purpose*: Organizer & Admin browsing, filtering, sorting, publishing, and inspecting events.
   - *Proposed Layout*: Compact header + Organizer-only `Create Event` + `<DataToolbar>` (Search with Clear button, Status tabs `All/Published/Draft`, Sort selector, View Switcher `Visual Grid` / `Compact List`). Each Event Card displays crisp `16:9` artwork (or intentional venue monogram pattern fallback), overlay status pill (`PUBLISHED` / `DRAFT` / `BOOKING LIVE`), title + venue + schedule timeline strip, **Ticket Sell-Through Progress Bar** (`Sold / Capacity`), and clean overflow `ActionMenu` instead of 6 cluttered badges & buttons. Includes URL-synced filters + pagination + unpublish confirmation if `ticketsSold > 0`.
10. **Event Details Command Center (`/events/:eventId`)**
    - *User / Purpose*: Organizer / Admin managing an event's entire lifecycle.
    - *Proposed Layout*:
      - **Visual Hero Banner**: Dual display of `Gallery Banner` + `Main Poster` thumbnail, event identity, live status toggle (`Publish`/`Unpublish`), Organizer-only `Edit`/`Delete`.
      - **Conditional Setup Checklist** (when `DRAFT`, inspired by `Hi.Events`): 1. Artwork uploaded -> 2. At least 1 zone created -> 3. Gate Staff assigned -> 4. Ready to Publish!
      - **Asymmetric Command Body**: `Left (8 cols)` Interactive **Zones Visual Strip** (`zone.imageUrl` thumbnail + `CapacityBarList` fill bar + quick `"Manage Zone"` & `"View All Zones"` links); `Right (4 cols)` **Schedule, Venue & Quick Links Rail** (`View Event Tickets -> /tickets?eventId=...`, `Zone Analytics -> /analytics` for Organizer, `Assigned Gate Staff` summary + `<StaffAssignmentSheet>` trigger).
11. **Create / Edit Event (`/events/create`, `/events/:eventId/edit`)**
    - *User / Purpose*: Organizer building complete, validated event configurations cleanly.
    - *Proposed Layout*: Preserve dedicated full-page `OrganizerCreationLayout`, upgrade `<CreationProgress>` to interactive desktop + mobile step navigation highlighting **1. Basics & Media -> 2. Dates & Booking Window -> 3. Venue & Map Location -> 4. Refund Policy**, live inline validation (`description` min length, `bookingStartsAt < eventStartsAt`, past-date check, 6-digit `pinCode`, HTTPS `locationLink`, MIME check, right-rail Live Event Card Preview!), and **Resumable Upload Recovery** (`createdEventId` tracked if metadata succeeds and image upload fails).
12. **Location Picker (`/events/*/location`)**
    - *User / Purpose*: Organizer pinning exact latitude/longitude and street address.
    - *Proposed Layout*: Interactive **multi-tile pan/zoom OpenStreetMap viewport** (3×3 tile canvas or lightweight seamless tile renderer) + **Nominatim Venue/City Search Bar** + debounced abort-safe reverse geocode + Edit-mode coordinate prefill + offline banner + responsive wrap header + loading lock on `"Use This Location"`.
13. **Event Zones Directory (`/events/:eventId/zones`) & Zone Details (`/events/:eventId/zones/:zoneId`)**
    - *Directories*: Fix cold-load `loading`/`error` ordering before `!event`; render visual zone cards with zone image thumbnails, **Zone Sell-Through Progress Bar**, starting price, allocation health (`Allocated vs Capacity`), and clean pagination.
    - *Zone Details*: Fix React key (`cat.id`), booking-start lock consistency across `<Switch>` category toggles, live password transmission & `hold > 0` guard on Delete Zone, clean 2-col layout (`Left`: Category inventory table/cards with per-tier progress bars & inline toggle status; `Right`: Zone image, capacity allocation breakdown bar comparing `sum(categories.totalQuantity)` vs `zone.capacity`, inherited window strip).
14. **Zone Create / Edit (`/events/:eventId/zones/create`, `/events/:eventId/zones/:zoneId/edit`)**
    - *Layout*: Full-page `OrganizerCreationLayout` retaining `File` object for upload & partial recovery, stable `cat.id` keys, warning dialog if toggling `'multiple'` -> `'single'` would hide configured tiers, and real-time **Remaining Unallocated Zone Capacity Counter**.

### 4.4 Team, Ticketing, Orders, Analytics & Free Tickets
15. **Team Directory (`/team`) & `<StaffAssignmentSheet>`**
    - *Layout*: Role-segmented directory displaying Member Avatar, Role pill (visible on mobile too!), Contact phone (`+91`), **Assigned Event Chips**, and contextual action drawer (`MemberDetails`). Fix 10-digit phone & 8-char complexity validation, fix DEV subordinate password change persistence, reset `StaffAssignmentSheet` filters/feedback per open, allow unassign inside sheet, confirmation on remove assignment.
16. **Tickets Inventory (`/tickets`) & Ticket Details (`/tickets/:ticketId`)**
    - *Tickets List*: `<DataToolbar>` synced with `?eventId=` query param + pagination + KPI summary pills (`Total Passes`, `Checked In`, `Pending`), **responsive Dual View** (dense table on desktop, pass cards on mobile), fixed `REFUNDED` badge tone (`danger`/`warning`), error/retry & empty states.
    - *Ticket Details*: Physical-inspired **Two-Part Pass Header & Ticket Stub** (`Ticket Summary + Real <QrMatrixSvg>` on right rail + vertical **Admission Timeline** below), masking internal DB IDs (`ticket.id`, raw `eventId` in QR caption) cleanly and fetching via `getOne(ticketId)` with skeleton states.
17. **Orders Ledger (`/orders`) & Order Details (`/orders/:orderId`)**
    - *Orders List*: Fix live empty vs `ServiceUnavailableState`, add `OrderStatus` badge + consistent mobile card metadata + sorting/pagination/URL query sync + filtered totals (`Cancelled / Refunded`).
    - *Order Details*: Asymmetric split (`Left`: Line-item Pricing Receipt `Subtotal + Fees + Taxes - Discounts = Total` + Refund Eligibility indicator (`refundSupported`) + Timeline with empty fallback; `Right`: Masked Buyer Card + Linked Tickets list linking each ticket `/tickets/:id` rather than only `[0]`). Fix `'PENDING'` badge tone (`warning` amber instead of `danger` red).
18. **Analytics Hub (`/analytics`, Organizer Only)**
    - *Layout (Anti-Clutter Redesign)*:
      - Top **Concise 4-Metric Financial Health Strip** + Refresh.
      - Operational **Negative Availability Audit Callout** whenever any zone reports `< 0` available seats (rendered directly, zero jargon).
      - Middle **2-Column Analytical Grid**:
        - `Left`: **Event Sell-Through Comparison (`<CapacityBarList>`)** consuming live `analyticsOverview` when connected.
        - `Right`: **Allocation Composition Meter (`Sold / Hold / Complimentary / Remaining`)** across active events.
      - Bottom **Event Performance Cards** (2-col responsive grid replacing broken `grid-cols-5` on mobile) opening an **Interactive Event Zone Drilldown Sheet** fetched via `ticketwaleApi.analytics.getEventAnalytics(eventId)` with stacked zone/category bars, skeleton loading, and retry.
19. **Free-Ticket Allocation (`/free-tickets`)**
    - *Layout*: Top **Quota Balance Visual Strip** (`Available Pool`, `Issued Active`, `Returned`, `Net Active Hold`) + **Local-Only Ledger Disclosure Badge**, Split 2-Col Workspace (`Left 5 cols`: Issue Form enforcing specific zone selection or deterministic proportional deduction—closing `"Any event zone"` inventory leak—with integer/max validation; `Right 7 cols`: Role-scoped Allocation Ledger showing per-item progress bar, `SUB_ADMIN` scoped strictly to own received passes for Return, confirmation dialog on Organizer `Revert`).

### 4.5 Venue Gate Operations, Inbox & Account
20. **QR Scanner (`/scanner`), Manual Verification (`/scanner/manual`) & Scan History (`/scanner/history`)**
    - **`ScannerPage`**: Full-focus **Darkroom Gate Console** (`#141715` background inside shell or dedicated focused frame matching mobile venue usage): fixes critical first-click `videoRef.current === null` bug via `useEffect` stream binding; adds live **`BarcodeDetector` QR frame loop** (with graceful fallback message + raw payload tester when browser API is unsupported); giant `>= 48px` Flash/Camera-Flip/Manual-Code dock; high-contrast `VerificationOutcomeCard` slide-up sheet with `48px` `-` / `+` quantity buttons; avoids re-fetching all 10 endpoints on confirm!
    - **`ManualVerificationPage`**: Autofocus uppercase pass code input, live lookup spinner on outcome pane, clean reset of `confirmSuccess` & `formError` on `Scan Another`, automatic scroll-to-result on mobile.
    - **`ScanHistoryPage`**: Distinct empty vs unavailable (`SERVICE_UNAVAILABLE`) states, local timezone date filtering aligned with `toLocaleString('en-IN')`, complete outcome filters (`VALID`, `ALREADY_USED`, `WRONG_EVENT`, `EXPIRED`, `REJECTED`), consistent attendee & count columns + mobile scan log cards + pagination.
21. **Notifications (`/notifications`), Profile (`/profile`) & Settings (`/settings`)**
    - **`NotificationsPage`**: Clean empty `"All caught up"` inbox state when live backend returns `[]` (no false `ServiceUnavailableState`), category filter chips, unread-only toggle, role-safe `markAllNotificationsRead`, and offline mutation guards.
    - **`ProfilePage` & `SettingsPage`**: Unified role account experience respecting policy rules (`Profile` identity card + role capability summary + push alert toggle clearly marked device-local + Account Security / Password update + Logout Confirmation).

---

## 5. Recommended Phased Execution Roadmap (Awaiting User Approval)

Following the recommended checkpoint cadence:
1. **Checkpoint NOW (Phase 1 & 2 Complete)**: User reviews `docs/product-audit.md`, `docs/reference-repository-analysis.md`, `docs/route-and-screen-inventory.md`, and this `docs/ux-ui-redesign-plan.md` on branch `redesign/product-wide-ux-audit` and answers the open product/API clarifications.
2. **Phase 3 (Foundation & Shell)**: Unify design tokens + monospace stack, build `<ResourceGuard>`, `<DataToolbar>`, `<CapacityBarList>`, accessible `<Select>`, `<QrMatrixSvg>`, fix `AppSidebar`/`DashboardShell` bugs & `AppSessionContext` per-domain error states + image File upload recovery.
3. **Phase 4A (Dashboards, Org, Events, Map Picker & Zones)**: Ship redesigned Role Dashboards, Organization Workspace, Artwork-led Events & Setup Checklist Event Details, Multi-tile Location Picker, Visual Zones & Category Guards.
4. **Phase 4B (Team, Tickets, Orders, Analytics, Free Tickets, Scanner & Account)**: Ship Darkroom QR Scanner (`BarcodeDetector` + camera fix), Analytics Visualizations, Two-Part Ticket Pass, Order Receipt Breakdown, Free-Ticket Quota Ledger, Notifications & Profile/Settings fixes.
5. **Phase 5 & 6 (QA, Responsive Matrix & Final Review)**: Verify `360×800`, `393×852`, `768×1024`, and `1440×1024` via headless browser screenshots + `typecheck`, unit tests, and `vite build` before PR/merge review.
