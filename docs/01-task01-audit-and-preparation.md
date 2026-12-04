# Task 01 — Ticketwale Super Admin: Project Audit & Design Preparation Report

**Status:** Completed — Pending Review & Approval  
**Workspace Audited:** `H:\Ayush Work\Ticketwale Super Admin v1`  
**Restrictions Honored:** No dashboard UI built, no product pages created, no existing functionality modified, no backend APIs invented, no application development started.

---

## Deliverable 1 — Part A: Existing Project Audit (Ground Truth)

Inspection of `H:\Ayush Work\Ticketwale Super Admin v1` confirms that **no existing Ticketwale source-code repository, backend code, or PDF/brand files are present in this workspace yet**. The only files currently on disk are the planning and DS-01 foundation documents created earlier in this session.

| Audit Area | Current Observed State in Workspace | Gap / Action Needed |
| :--- | :--- | :--- |
| **Framework & Tech Stack** | **None found** (no `package.json`, `tsconfig`, Vite/Next/React/Flutter config, or source directory). | Confirm whether this is a **new standalone greenfield web app** or whether an existing Ticketwale codebase will be added/linked here. |
| **Folder Structure & Entry Points** | Only `docs/` and `design-system/` exist from this session. | Establish target project structure only after approval of Task 01 & Design System. |
| **Routing, Auth & Components** | No existing router, auth provider, or UI components present in workspace. | Design Super Admin routing, MFA-gated auth wrapper, and shared components from scratch (or integrate once existing repo is supplied). |
| **Brand Assets (Logos, Icons, Fonts)** | No logo SVG/PNG, official brand guide, custom font files, or icon set files in workspace. | Supply Ticketwale logo assets & `Ticket.pdf` to verify exact brand green, **yellow** accent hex, and typography (currently proposed: `Inter` + Olive-Lime `#A5C94B` / `#A3D934`). |
| **Reference PDFs** | `Ticketwale_scaner_Figma_Screen_Specification.pdf`, `Ticketwale_Screen_Wise_Module_Documentation.pdf`, and `Ticket.pdf` are **not present** in workspace. | Copy these 3 PDFs into `docs/reference/` (or attach them) to verify exact endpoints, payloads, screen specs, and brand rules. |
| **Reference UI Screenshots** | 4 screenshots inspected in session (`Unity Cloud` ×3, `Plain` ×1). `Google Admin` and `Eventbrite` referenced in text only. | Visual direction synthesized cleanly into neutral-first enterprise spec. |
| **Existing API Integrations** | Cannot inspect actual API clients/contracts in code yet. Known integration status comes solely from your written brief (Section 10). | Do not invent endpoints; inspect existing code or PDFs once supplied. |

---

## Deliverable 2 — Part B: Product Understanding (Confirmed vs. Proposed)

### A. Documented Existing Ticketwale Capabilities *(from project brief — pending direct verification against the 3 PDFs)*
- **Authentication & Role Hierarchy:** Existing mobile/admin specs cover login, role-based access, and Admin / Sub Admin / Gate Staff responsibilities (cited as pages 4–7 of Figma spec).
- **Organizations & Events:** Organization creation/details; event create/edit/publish/manage.
- **Zones, Tickets & Team:** Zone capacity, ticket categories (paid & complimentary), team management, staff-to-event assignments (cited as pages 31–38 of Figma spec).
- **QR Verification & Entry States:** Ticket verification distinguishing `valid`, `used`, `invalid`, `cancelled`, `refunded`, and `not-found` states.
- **Customer Booking Flow (Customer Doc):** `Event Details → Login → OTP → Zone Selection → Ticket Selection → Payment → Booking Confirmed`.
- **Live vs. Pending Backend Status (Documented):**
  - *Documented as Live APIs:* Organizer analytics, Event analytics, Team management.
  - *Documented as Pending / Unconfigured:* Orders API, Ticket details API, Scanner history API, Notifications API, Payment verification endpoint (unresolved dependency), Refund processing contract, Ticket transfer production contract, and sample-only customer ticket records.

### B. Proposed Super Admin Platform Capabilities *(to be designed & built cleanly)*
- **Confirmed Product Direction:** Web-first responsive SaaS (**Desktop-optimized** + Tablet/Mobile), **Marketplace payment model** (Ticketwale collects funds and settles organizers), **Dual Manual Approval** (new Organizations + submitted Events), **Departmental RBAC** (`Super Admin`, `Platform Admin`, `Finance Manager`, `Operations Manager`, `Support Executive`, `Event Moderator`, cleanly separated from organizer-owned `Org Admin` / `Sub Admin` / `Gate Staff`).
- **18 Proposed Modules across 6 Categories:**
  - *Overview:* Main Dashboard, Live Activity, Alerts Center, Platform Health.
  - *Business:* Organizations, Events, Customers, Bookings & Orders, Tickets & Inventory.
  - *Finance:* Financial Overview, Transactions & Reconciliation, Commissions & Fees, Refunds & Disputes, Payouts & Settlements.
  - *Operations:* Team & Access Management, Gate & Check-in Monitoring, Support & Conversations, Notifications & Campaigns.
  - *Insights:* Platform Analytics, Reports & Exports.
  - *Administration:* Roles & Permissions, Audit Logs & Security, Integrations & System Health, Platform Settings.
- **Marketplace Financial Separation Rule:** `GMV` (face value), `Collected Cash` (customer paid after fees/taxes/discounts), `Platform Revenue` (commission + fees), `Net Platform Revenue` (after gateway fees), `Organizer Payable`, and `Pending Settlements` must always remain distinct concepts.

---

## Deliverable 3 & 4 — Master Design System, Color & Typography Tokens (Part C)

**Neutral-First Enterprise Principle:** Surfaces remain calm white and light grey; typography uses charcoal neutrals; Ticketwale green/olive-lime and yellow are used **selectively** (active states, primary indicators, chart emphasis, warning/highlight accents) — never turning the interface entirely green.

- **Full Specification:** [01-foundations.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/design-system/01-foundations.md)
- **Visual Specimen Preview:** [01-foundations.html](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/design-system/01-foundations.html)

### Key Token Summary
- **Surfaces (Light Primary / Dark Ready):** Canvas `#F6F7F8` (`#111512` dark), Cards `#FFFFFF` (`#181D19` dark), Hairline Borders `#E4E7E9` (`#2A332C` dark).
- **Text Hierarchy:** Display `#18201A`, Primary `#28332B`, Secondary `#556158`, Muted `#68756B` (all WCAG AA readable).
- **Selective Brand Accents:**
  - Olive-Lime primary accent `#A5C94B` (vivid `#A3D934` for dark/live accents), paired strictly with `#18201A` ink (`9.2:1` contrast); accessible text/link green `--brand-800` `#3F540F` (`8.2:1` on white).
  - **Ticketwale Yellow Accent:** Pending `Ticket.pdf` / brand asset inspection to lock exact hex (temporarily aligned with controlled Amber/Yellow semantic token `#D97706` / `#EAB308` scale).
- **Semantic Colors:** Success `#16A34A`, Info `#2563EB`, Warning / Pending Verification `#D97706`, Danger / Failed `#DC2626`, Neutral `#6B7280`.
- **Typography:** `Inter` UI sans + `JetBrains Mono` for IDs (`#TW-...`, TXN refs, keycaps), mandatory `font-variant-numeric: tabular-nums` on all numeric/financial columns, weights capped at `400` / `500` / `600`, scale `28–32px` titles/KPIs → `18–20px` section headings → `15px` card headers → `14px` body → `13px` tables → `12px` supporting text.

---

## Deliverable 5 — Spacing & Responsive Standards

- **8-Point Scale (`4px` micro-steps):** `4px` (`XS`), `8px` (`SM`), `12px` (table/compact padding), `16px` (`MD`), `20px` (standard card padding), `24px` (`LG`), `32px` (`XL`), `48px` (`2XL`).
- **Nested Border Radii:** Tags/Keycaps `4px`, Pills/Nav items `6px`, Buttons/Inputs `8px`, Cards/Tables `12px`, Drawers/Modals `16px`.
- **Elevation:** Flat `1px` hairline borders at rest; soft neutral shadows strictly on floating tooltips, popovers, and slide-over drawers.
- **Breakpoints & Grid:**
  - **Desktop (`≥ 1280px`):** `12-column` fluid grid (`max-width: 1480px`, `24px–32px` padding), persistent collapsible sidebar (`240px` / `68px` rail).
  - **Tablet (`768px – 1279px`):** `8-column` grid (`20px` padding), collapsed `68px` icon rail or drawer, 2-up KPI rows.
  - **Mobile (`< 768px`):** `4-column` grid (`16px` padding), hamburger slide-over drawer, tables transform into mobile summary cards, drawers become full-screen bottom/push sheets.

---

## Deliverable 6 — Reusable Component Inventory (Architecture Plan)

All 40 pages will compose from these shared master components (to be formally designed & reviewed in **DS-02** after Task 01 approval):

| Component | Variants & States | Primary Usage |
| :--- | :--- | :--- |
| `AppShell` | Desktop expanded/collapsed, Tablet rail, Mobile drawer | Shared wrapper for all 40 pages |
| `Sidebar` | Expanded, Icon-only rail, Mobile sheet, Role-filtered nav + pinned `Shortcuts` | 6-category global navigation |
| `Topbar` | Default, Search active, Mobile compact | `⌘K` search, health pill, alerts bell, theme toggle, MFA profile |
| `PageHeader` | Standard, With tabs, With primary/secondary CTA & breadcrumbs | Module titles and top-level actions |
| `KpiCard` | Default, With comparison delta, Role-masked (`••••`), Pending API (`—`), Loading, Error | Executive metrics & module summaries (Unity Cloud clarity) |
| `ChartCard` | Line/Area, Donut, Stacked/Horizontal Bar, Empty (`No data`), Loading, Error | Financial & operational analytics (Plain restraint + dashed average) |
| `DataTable` | Standard, Compact dense, Selectable rows, Sortable, Empty, Loading, Mobile-card view | Organizations, Events, Customers, Orders, Tickets, Finance |
| `FilterBar` | Inline desktop bar, Collapsible tablet wrap, Mobile `Filters (N)` sheet | Multi-criteria search & scoped filtering |
| `SearchInput` | Inline table search, Global `⌘K` Command Palette | Instant grouped entity lookup |
| `StatusBadge` | Success, Info, Warning (`Pending Verification`), Danger, Neutral + `dot` indicator | Uniform event, order, payment, ticket, refund, and org statuses |
| `DateRangePicker` | Presets (`Today`..`This Year`), Custom range, Period comparison toggle | Dashboard, Finance, Analytics, Reports |
| `DetailDrawer` | `480px` / `560px` right slide-over, Mobile full sheet, With tabs & internal notes | Zero-context-loss review for Org/Event approvals, Orders, Customers |
| `ConfirmDialog` | Standard confirm, Destructive confirm, Mandatory reason input, MFA re-auth prompt | Rejections, suspensions, refunds, payout releases |
| `EmptyState` | No records yet, No filter results (`Reset`), Integration pending, Permission restricted | Clean contextual guidance |
| `LoadingSkeleton` | Card, Chart, Table rows, Drawer skeleton | Layout-shift-free loading |
| `ActivityTimeline` | Live feed item, Audit trail entry, Filterable stream | Live Activity, Audit Logs, Org/Event/Customer history |

---

## Deliverable 7 — Global Application Shell Specification

Synthesizing **Plain** (dual-clarity sidebar + restrained chrome), **Unity Cloud** (top utility icons + customizable sidebar shortcuts), and **Google Admin** (structured enterprise hierarchy):

- **Left Sidebar (`240px` expanded / `68px` rail):**
  - Top Brand Lockup (`Ticketwale` + `Super Admin` subtle tag) + Collapse Rail toggle.
  - **6 Collapsible Categories (18 Modules):** Overview, Business, Finance, Operations, Insights, Administration — dynamically filtered by RBAC permissions, showing quiet numeric counters on pending approval/support queues.
  - **Pinned `Shortcuts` Section (Unity Cloud pattern):** Allows the admin to pin frequent queues (`Org Approvals`, `Refund Queue`, `Live Gate Monitor`).
- **Top Utility Bar (`56px` fixed height):**
  - Left: Mobile drawer toggle / Breadcrumb context.
  - Center-left: Global Search trigger (`Search orders, events, orgs...` + `⌘K` keycap).
  - Right: `System Health` dot pill, `Alerts Bell` (unread count), `Light/Dark Theme` toggle, `Admin Profile` menu (Role badge, MFA status, Session timeout / Logout).
- **Content Workspace:** `max-width: 1480px`, fluid inside shell, standardized `PageHeader` → `FilterBar` → `Module Body`, with right-edge `DetailDrawer` slot.

---

## Deliverable 8 — Page-by-Page Project Roadmap

Detailed 40-page tracker maintained in [00-master-roadmap-and-tracker.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/00-master-roadmap-and-tracker.md):
1. **Stage 1 (Now):** Task 01 Project Audit & Design Preparation → **Review & Approval**
2. **Stage 2:** Central Design System (`DS-01 Foundations` → `DS-02 Core Components` → `DS-03 Global App Shell`) → **Review & Approval**
3. **Stage 3 (Page-by-Page):** Dashboard (`01–04`) → Events (`05–11`) → Organizations (`12–15`) → Customers (`16–18`) → Orders & Tickets (`19–22`) → Finance (`23–27`) → Operations (`28–33`) → Insights & Administration (`34–40`), applying the 10-point checklist one page at a time.
4. **Stage 4:** Complete System Review & Final Handoff.

---

## Deliverable 9 — Technical & Business Dependencies + Unresolved Decisions

### Technical & Data Dependencies
1. **Missing Source Codebase:** Confirm whether to initialize a new Super Admin frontend stack (e.g., Next.js / React + TypeScript + Tailwind) or attach an existing repo.
2. **Missing Reference PDFs:** `Ticketwale_scaner_Figma_Screen_Specification.pdf`, `Ticketwale_Screen_Wise_Module_Documentation.pdf`, and `Ticket.pdf` are not yet in the workspace.
3. **Unresolved Backend APIs (Must Not Be Fabricated):** Orders API, Ticket details API, Scanner history API, Notifications API, Authoritative Payment Verification endpoint, Refund processing contract, Ticket Transfer contract, Dual Org/Event Approval state endpoints, and Marketplace Settlement/Commission ledger endpoints.

### Unresolved Decisions Requiring Confirmation Before Proceeding
1. **Existing Source Code vs. New Project:** Are we starting a **brand-new Super Admin project** here, or should you open/add an existing Ticketwale codebase first?
2. **Reference PDFs & Brand Assets:** Can you drop the 3 PDFs (`Ticketwale_scaner_Figma_Screen_Specification.pdf`, `Ticketwale_Screen_Wise_Module_Documentation.pdf`, `Ticket.pdf`) and Ticketwale logo/asset files into this workspace so Part A & B can verify exact brand colors (especially **green + yellow**), fonts, and screen/API specs?
3. **Primary CTA Color Choice (from DS-01):** Charcoal (`#28332B`) primary buttons with selective olive-lime accents vs. Olive-Lime (`#A5C94B`) primary buttons with dark ink?
4. **Target Frontend Stack (for when implementation begins later):** Confirm future framework preference (e.g., React / Next.js + TypeScript) so component specs and tokens match cleanly.
