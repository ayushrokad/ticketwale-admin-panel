# Ticketwale — Product-Wide UX/UI Redesign & Controlled Batch Plan

> **Mandate**: Evolve the Ticketwale Admin Panel from repeated KPI+table CRUD cards into a cohesive, domain-specific **event operations platform**, governed by [GEMINI.md](../GEMINI.md), [.agents/skills/ticketwale-frontend-design/SKILL.md](../.agents/skills/ticketwale-frontend-design/SKILL.md), [product-audit.md](product-audit.md), and [reference-repository-analysis.md](reference-repository-analysis.md).

---

## 1. Design Direction & Anti-Repetition Architecture

### Brand Identity Anchors
- **Theme**: *Refined Operational Energy* — Dark Graphite shell (`#141715`), calm warm canvas (`#F4F5F3`), crisp white surfaces (`#FFFFFF`), accessible olive accents (`#556600` / `#A8C000`), and Electric Lime (`#DFFF64`) reserved strictly for the focal CTA per view (plus darkroom `#141715` HUD on `/scanner`).
- **Typography**: Clean **Google Sans / Google Sans Flex** Title Case (`.tw-heading` — never italic uppercase headings), `tabular-nums` (`.tw-tabular`) for all quantities/currency/percentages, and true monospace (`ui-monospace`) for ticket codes, order IDs, and scan timestamps.
- **Navigation Signature Preserved**: Keep the **v3.0 SVG Ticket Navigation Chip** (`AppSidebar.tsx`, `TicketNavChip.tsx`, `sidebarTicketGeometry.ts` — `48px` slot pitch, `44px` active chip height) and minimal header account dropdown.

### Screen Composition by Operational Purpose
- **Role Dashboards**: Distinct role-specific layouts (Organizer trajectory + launch readiness queue vs Admin live zone/order pulse vs Sub Admin gate supervisor console vs Gate Staff mobile door card).
- **Directories (`Events`, `Zones`)**: Artwork-led cards & capacity fill meters (`<CapacityBarList>`) instead of text-heavy rows.
- **Command Details (`EventDetails`, `TicketDetails`, `OrderDetails`, `ZoneDetails`)**: Asymmetric primary workspace (~65–70%) paired with a contextual metadata/staff/receipt side rail (~30–35%).
- **Analytics**: Organizer-only three-tier workspace (*Financial Health Strip -> Event Sell-Through Comparison + Negative Availability Alert -> Live Event Zone Drilldown Sheet*).
- **Gate Scanner (`/scanner`, `/scanner/manual`)**: High-contrast darkroom venue console built for low-light mobile touch (`>= 48px` targets) with non-deceptive server confirmation handling.

---

## 2. Controlled Implementation Batches (Avoid Unbounded Passes)

Per our engineering and Prompt 3 governance discipline, implementation runs in **small, verifiable batches**. Each batch must pass `npm run typecheck`, unit tests, `npm run build`, and rendered inspection (where browser tooling is available) before starting the next batch.

### Batch 0 — Foundation Recovery & Shell Hardening *(Ready to restore from verified commit `41a4118`)*
- **Note**: Commit `41a4118` already authored Phase 3 tokens, primitives, shared guards/charts, shell accessibility fixes, and upload/domain error layers before `2320c91` accidentally reverted the working tree. Batch 0 restores, reviews, and re-verifies that foundation cleanly on `HEAD`:
  - **Tokens**: Standardize `--tw-color-canvas: #F4F5F3`, true monospace `--font-mono`, semantic feedback CSS variables in `src/index.css`, `design-system/tokens.css`, `tokens.json`.
  - **Primitives (`src/components/ui/`)**: Add `Button` `loading` + `size="touch"`; Radix `<Select>` in `controls.tsx` + horizontal scroll on `TabsList`; `<DialogContent>` `bg-tw-surface`, `90dvh`, `<DialogFooter>`; `Input` `ring-tw-charcoal` + `error`/`aria-invalid` rings; `CardFooter`; consistent `Badge` casing.
  - **Shared Components (`src/components/shared/`, `src/lib/`)**: `<ResourceGuard>`, `<DataToolbar>`, `<CapacityBarList>`, `<PaginationBar>`, `<QrMatrixSvg>`, `useQueryFilterState`.
  - **Shell & Security Fixes**: Fix mobile bottom-nav `/scanner/history` active match; add `SkipToContent`, drawer `role="dialog"`/`Escape`, safe-area inset bottom padding, truncated breadcrumbs; tighten `canEditEvent` & `/events/:id/edit*` routes to Organizer-only; add `domainErrors` map + `uploadImage` multipart helpers + safe session lookup in `AppSessionContext` & `ticketwaleApi.ts`.

### Batch 1 — Entry, Role Dashboards & Organization
- `SplashPage.tsx`, `LoginPage.tsx`, `AccessDeniedPage.tsx` (unified shell handling + retry recovery + wrapped buttons).
- `DashboardPage.tsx` (Organizer: remove duplicate controls, add `<CapacityBarList>` sell-through pulse + Launch Readiness task queue + `<DataToolbar>`).
- `RoleDashboards.tsx` (`Admin`, `SubAdmin`, `GateStaff` bespoke dashboards wired to `ResourceGuard` & scoped data).
- `OrganizationPage.tsx` (business crest identity, email/phone validation, dirty-state protection, Cancel reset, real `File` logo upload).

### Batch 2 — Events Lifecycle, Location Picker & Zones
- `EventsPage.tsx` (artwork grid/table switcher, sell-through bars, unpublish guard when `ticketsSold > 0`, `<DataToolbar>` query sync).
- `EventCreationPage.tsx` (`File` upload + `createdEventId` partial recovery, interactive stepper, field/date/pin/HTTPS/MIME validations, live preview rail).
- `EventLocationPickerPage.tsx` (multi-tile OSM map, Nominatim search, Edit prefill, debounced abort-safe reverse geocode, offline banner).
- `EventDetailsPage.tsx` (dual `mainImage` + `galleryImage` hero, Draft Setup Checklist, zones `<CapacityBarList>`, quick links, staff rail).
- `EventZonesPage.tsx`, `ZoneDetailsPage.tsx`, `ZoneCreationPage.tsx`, `TicketCategoryForm.tsx` (cold-load `<ResourceGuard>`, stable `cat.id` keys, booking-start lock consistency across switches, `hold > 0` delete protection, real zone `File` upload + recovery, hidden-tier warning).

### Batch 3 — Team, Tickets & Orders
- `TeamPage.tsx` & `StaffAssignmentSheet.tsx` (`ResourceGuard`, 10-digit Indian phone & 8-char password rules, DEV password fix, action `submitting` locks, remove confirmations, sheet state reset & unassign).
- `TicketsPage` & `TicketDetailsPage.tsx` (`<DataToolbar>` + `?eventId=` query sync, mobile pass cards, two-part ticket stub with `<QrMatrixSvg>`, masked internals, `getOne` skeleton).
- `OrdersPage.tsx` & `OrderDetailsPage.tsx` (distinct empty vs unavailable state, `orderStatus` badge + mobile details, itemized pricing receipt, `PENDING` warning tone, all linked ticket links).

### Batch 4 — Analytics & Free-Ticket Allocation
- `AnalyticsPage` (Organizer-only 3-tier layout using live `analyticsOverview` + `getEventAnalytics(eventId)` drilldown sheet, negative availability operational banner, responsive 2-col cards).
- `FreeTicketsPage` (Quota pool strip, local-only disclosure, fix `"Any zone"` inventory leak, strict `SUB_ADMIN` own-pass scoping, confirmation on `Revert`, `<CapacityBarList>` ledger).

### Batch 5 — Gate Operations, Inbox & Account
- `ScannerPage` & `VerificationOutcomeCard.tsx` (fix first-click `videoRef === null` stream binding bug via `useEffect`, live `BarcodeDetector` frame loop with fallback tester, high-contrast `#141715` Gate HUD, `>= 48px` steppers/dock, explicit non-confirming backend boundary).
- `ManualVerificationPage.tsx` & `ScanHistoryPage.tsx` (autofocus pass input, complete reset on `Scan Another`, timezone-aligned local date filter, complete status filters, mobile cards & pagination).
- `NotificationsPage.tsx`, `ProfilePage.tsx`, `SettingsPage.tsx` (clean empty inbox, role-safe mark-all-read, consistent password settings, device-local alert labeling, Indian phone validation).

### Batch 6 — Cross-Viewport Visual & Functional Verification QA
- Exercise live routes across **`360 × 800`**, **`393 × 852`**, **`768 × 1024`**, and **`1440 × 1024`** viewports via headless browser screenshots, verify keyboard navigation & console cleanliness, run final `npm run typecheck`, unit tests, and `npm run build`, and log evidence before PR/merge review.
