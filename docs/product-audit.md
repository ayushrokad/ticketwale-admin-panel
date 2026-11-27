# Ticketwale Admin Panel — Complete Product, Code & UX Audit

> **Branch Audited**: `main` at commit `d42cbfc` (branching onto `redesign/product-wide-ux-audit`)  
> **Primary Specification**: `Ticketwale_scaner_Figma_Screen_Specification.pdf` via [docs/ticketwale-flows.md](ticketwale-flows.md), [GEMINI.md](../GEMINI.md), and [docs/brand/BRAND_GUIDELINES_V1.md](brand/BRAND_GUIDELINES_V1.md)  
> **Customer App Boundary**: `Ticketwale_Screen_Wise_Module_Documentation.pdf` covers the separate customer booking application and is intentionally excluded from admin routes and workflows.  
> **Prior Draft Audit Reference**: `origin/fix/image-upload-detail-rendering-audit` (PR #1, commits `e5c4a7f`–`f94295a`, branched off older `1aa726f`).

---

## 1. Executive Summary

The `main` branch (`d42cbfc`) contains the full 21-screen route map, role-based shell with the approved v3.0 SVG ticket-shaped active sidebar chip, local development scrypt auth middleware, and typed API contracts. However, a complete source-level audit reveals three overarching systemic issues:

1. **Systemic UI Repetition ("Heading + Subtitle + KPI Row + White Card Table")**: Almost every operational screen follows the same vertical stack of `KpiCard`s over a white rounded container (`DashboardPage`, `RoleDashboards`, `OrdersPage`, `AnalyticsPage`, `TicketsPage`, `ZoneDetailsPage`, `TeamPage`). Pages lack domain-specific compositions—no setup checklists, no proportional capacity bars, no sales trend charts, no mobile-first darkroom gate scanner, and minimal visual use of event/zone imagery.
2. **Incomplete Data Lifecycles & Cross-Page State Bugs**:
   - **Image Upload & Display Regression**: `src/services/ticketwaleApi.ts` on `main` (`d42cbfc`) omits multipart `events.uploadImage` and `zones.uploadImage` methods; `EventCreationPage.tsx` and `ZoneCreationPage.tsx` pass browser `DataURL` strings instead of retained `File` objects with partial-failure recovery; `EventDetailsPage.tsx` renders `galleryImageUrl` only (`src/pages/EventDetailsPage.tsx:188`), omitting `mainImageUrl` and `zone.imageUrl` (addressed for create/display on PR #1 `42bfa9b`–`6d271bd`, which is not merged into `main`).
   - **Silent API Failures**: `AppSessionContext.tsx:506–594` uses `Promise.allSettled` and only throws on `eventsRes` rejection. Failures on `teamRes`, `assignRes`, `orgRes`, `ticketsRes`, `analyticsRes`, `ordersRes`, `allocRes`, `historyRes`, `notifRes`, or `zoneResults` are silently ignored so failing modules render misleading empty states.
   - **Analytics Ignored Live Endpoints**: `SecondaryPages.tsx:58–225` derives KPIs and card numbers locally from `events`, `zones`, and `allocations` arrays while ignoring both `analyticsOverview` (`/organizer/analytics`) and `ticketwaleApi.analytics.getEventAnalytics(eventId)` (`/organizer/analyticsEvent/{eventId}`).
   - **Design Token Fragmentation**: `src/index.css:2–3` imports `design-system/tokens.css` and `semantic-tokens.css`, yet zero `src/` files consume `--tw-color-*` or `--tw-semantic-*` variables. Canvas (`#F7F8F2` vs `#F4F5F3`), borders (`#E0E4DF` vs `#E2E5DE`), feedback colors, and `--font-mono` (set to proportional `'Google Sans Flex'`) have drifted.
3. **13-State Coverage & Operational Edge Cases**: Only `DashboardPage.tsx` and `EventZonesPage.tsx` inspect `dashboardStatus` (`loading`/`error`). Eleven other pages flash `"Not Found"` or empty/`ServiceUnavailableState` cards during cold load or backend outages.

---

## 2. Spec vs. Implementation Disagreements & Recorded Resolutions

| Topic | Documentation / Audit Source | Current Repository State (`d42cbfc`) | Resolution Recorded |
|---|---|---|---|
| **Admin zone creation** | `GEMINI.md` & `ticketwale-flows.md` grant `ADMIN` `zones: true` | `ZoneCreationPage.tsx:116` already permits `['ORGANIZER', 'ADMIN']` | Preserved (`ADMIN` allowed on create & edit zones). |
| **Sub Admin staff assignment** | `GEMINI.md` table lists `—`; Figma spec & Task 19 enable Gate Staff assignment | `permissions.ts:85` sets `SUB_ADMIN.assign_gate_staff = true` | Preserved per Figma spec & user confirmation. |
| **Sub Admin Team list tabs** | `ticketwale-flows.md:134` states *No tabs — GATE STAFF list only*; PR #1 audit noted `All` + `Gate Staff` | `permissions.ts:124` returns `['GATE_STAFF']` | Flagged as product question before Phase 4 (defaulting to `ticketwale-flows.md:134` unless overridden). |
| **Display headings** | `ticketwale-flows.md:17` describes italic uppercase mobile headings | `docs/brand/TYPOGRAPHY_SYSTEM.md` & `index.css:39–44` standardize clean Google Sans Flex Title Case for web | Preserved Web Brand Guidelines (`Title Case`). |
| **Header account menu** | Prior user decision | `AppHeader.tsx:176–211` includes identity header, `Change password`, and `Logout` only (`/profile` & `/settings` live in sidebar/mobile nav) | Preserved intentionally minimal dropdown. |
| **Admin edit-event leakage** | Organizer-only event editing (`GEMINI.md`, `EventCreationPage.tsx:153`) | `permissions.ts:154` (`canEditEvent`) checks `canAccessModule(role, 'events')` (`true` for `ADMIN`), causing `EventsPage.tsx:201` & `EventDetailsPage.tsx:80` to link `ADMIN` to `/events/:id/edit` -> blocked by `EventCreationPage.tsx:153` | **Bug**: Fix `canEditEvent` and route guards to `ORGANIZER`-only (matching `create_event` or explicit Organizer ownership). |
| **Event & Zone upload endpoints** | `1aa726f` had `/events/:id/images` & `/events/:id/zones/:zoneId/image`; `d42cbfc` uses `/upload/file/Organization` | Currently removed in `d42cbfc` (`ticketwaleApi.ts:217–258`) | Documented unresolved backend contract ambiguity; restore configurable multipart upload with recovery, await user/backend path confirmation. |
| **Delete Event & Delete Zone password** | Team & Zone deletions require manager password (`ticketwale-flows.md:148`, `ZoneDetailsPage.tsx:335`) | `EventDetailsPage.tsx:425–449` has no password input; live `ticketwaleApi.zones.delete(zoneId)` (`ticketwaleApi.ts:254`) omits password in live mode | Record backend contract gap + confirm whether Delete Event modal should enforce password confirmation. |
| **Settings Profile link vs Profile page** | `ticketwale-flows.md:218` shows Settings (`Delete account`, `Change Password`, `App version`); `ProfilePage.tsx:174` links Organizer-only `Change Password` -> `/settings?action=change-password` | Admin/Sub Admin/Gate Staff cannot trigger `Change Password` from `/profile`, though `AppHeader.tsx` dropdown still shows `Change password` for all roles | Align Settings/Profile role rules cleanly without re-adding Profile/Account Settings to the header dropdown. |

---

## 3. Page-by-Page Code, UX & Business-Logic Audit

### A. Global Entry, Shell & Guards
- **`SplashPage.tsx` (114 lines)** & **`AppSessionContext.tsx:321–393` (`verifyStoredSession`)**:
  - Clean visual splash, **but**: (1) `verifyStoredSession` includes `organization` and `isOnline` in `useCallback` deps, risking re-runs when DEV recovery calls `setOrganization`; (2) `catch` in live mode destroys valid tokens on transient `500` server errors (`L351–353`); (3) `organizations.getOne().catch(() => null)` (`L342`) falsely treats transient lookup failures as missing organization and sends existing Organizers to `/organizations/create`; (4) artificial `450ms` delay (`L29–31`) and hardcoded `"v1.0.3 (14)"` (`L110`).
- **`LoginPage.tsx` (255 lines)**:
  - Functional dual-mode auth + demo quick credentials drawer/modal, **but** needs cleaner mobile visual separation and inline field error binding.
- **`AccessDeniedPage.tsx` (46 lines)**:
  - Clean card, **but** inconsistency across routes: `App.tsx:160–219` renders it bare outside `DashboardShell`, `EventsPage`/`EventZonesPage`/`ZoneDetailsPage`/`OrganizationPage` render custom inline `"Unauthorized Module"` banners instead, and at `360px` width the `whitespace-nowrap` button (`button.tsx:7`) can clip long labels like `"Return to Sub Admin Dashboard"`.
- **`AppSidebar.tsx` (341), `AppHeader.tsx` (217), `DashboardShell.tsx` (202), `TicketNavChip.tsx` (68)**:
  - Preserves approved v3.0 SVG ticket geometry (`48px` slot pitch, `44px` chip).
  - **Bugs found**:
    1. **Mobile bottom nav double-active highlight (`DashboardShell.tsx:174–176`)**: Lacks `AppSidebar.tsx:168`'s `/scanner/history` exclusion, so visiting `/scanner/history` lights up **both** `Scanner` and `History`.
    2. **Accessibility (`AppSidebar.tsx:328–338`)**: Mobile drawer lacks `role="dialog"`, `aria-modal="true"`, Escape dismiss, and focus trap.
    3. **Hardcoded hex values**: Sidebar & bottom nav hardcode `#141715`, `#F4F5F3`, `#A8C000`, `#7D867F`; `DashboardShell.tsx:132` exposes dev copy (`"initial seeded password. Change it from Settings before production deployment."`).
    4. **Safe-area & `localStorage`**: Bottom nav `h-[72px]` omits `env(safe-area-inset-bottom)`; `DashboardShell.tsx:27, 54` access `localStorage` without `try/catch`; `AppHeader.tsx:125–127` breadcrumb lacks `max-w-*` truncation on mobile.

### B. Dashboards (`DashboardPage.tsx` & `RoleDashboards.tsx`)
- **`DashboardPage.tsx` (Organizer, 640 lines)**:
  - Duplicate status controls (`All events | Published | Drafts` strip `L302–351` AND `<Tabs>` `L382–400`) + duplicate `Create Event` CTAs above the fold.
  - Zero charts, zero capacity sell-through visualization, zero event thumbnails, and zero launch-readiness guidance for drafts missing zones or staff.
  - Shows `"No API data"` dev copy in KPI hints (`L207–225`), renders `!organization` warning (`L161`) during initial load, and shows `₹0`/`0` + `"No events yet"` beneath the API error banner because `metrics` in `AppSessionContext.tsx:1784` only returns `null` when `!backendConfigured && events.length === 0`.
  - Mobile (`360px`): status summary strip (`L302–351`) lacks `flex-wrap`.
- **`RoleDashboards.tsx` (224 lines — `AdminDashboardPage`, `SubAdminDashboardPage`, `GateStaffDashboardPage`)**:
  - **Missing states across all 3 dashboards**: None read `dashboardStatus`, `dashboardError`, or `retryFetch`—showing blank/zero metrics on loading or API outages.
  - **`AdminDashboardPage` (`L23–109`)**: 4 KPIs + 4 generic link cards mimicking sidebar; omits live event activity, operational readiness, and `Free Tickets` module shortcut (`permissions.ts:68`).
  - **`SubAdminDashboardPage` (`L111–182`)** & **`GateStaffDashboardPage` (`L184–224`)**: Duplicate 4-KPI clone; lacks assigned event context cards, `currentUser.assignedGateName`, `Manual Verification` / `Scan History` operational triggers, and date-scoped check-in metrics (`AppSessionContext.tsx:1790–1806` aggregates workspace-wide scans rather than assigned-event & today-only stats). Uses dev jargon `"Backend QR validation API pending"` (`L177, 219`).

### C. Organization (`OrganizationPage.tsx`, 498 lines)
- **Critical Live Update Bug**: `"Edit Details"` calls `saveOrganization`, which in `AppSessionContext.tsx:894` unconditionally calls `ticketwaleApi.organizations.create` (`POST /organizer/create`) with no update endpoint branch.
- **Critical Silent Lookup Failure**: `AppSessionContext.tsx:871–873` swallows `organizations.getOne()` errors, causing existing Organizers hitting a 500/network error to fall into `"Set Up Your Organization"` (creating duplicate org risk).
- **Form & Image UX Bugs**: Hardcoded `45%`/`100%` upload progress (`L144, 163`), `"Cancel"` (`L479`) does not reset edited state, `useEffect` (`L73–83`) clobbers edits on background refresh, `Capture Photo` (`L388`) uses `accept="image/*"` instead of `.jpg,.png,.webp`, `FileReader` lacks `onerror`, `supportEmail` lacks format validation, and long names/emails overflow `lg:col-span-4` (`L248–249`).

### D. Events, Location Picker & Zones
- **`EventsPage.tsx` (365 lines)**:
  - **No initial loading / error / retry state** (ignores `dashboardStatus` & `dashboardError`); action buttons (`Publish`/`Delete`) lack `submitting` locks; unpublishing a live event with active bookings/sold inventory has no guard or confirmation; `"No matching events"` lacks `"Clear filters"` and wrongly prompts `"Create Event"` when filtering Draft/Published to 0; cards lack cover fallback art, sell-through progress, sorting, and pagination.
  - **Admin Edit dead-end**: Shows `"Edit"` for Admin via `canEditEvent`, leading to `"Organizer Access Only"` on `EventCreationPage`.
- **`EventCreationPage.tsx` (689 lines) + `OrganizerCreationLayout.tsx` (169 lines) + `CreationProgress.tsx` (104 lines)**:
  - **Image lifecycle gap**: Stores `DataURL` strings instead of retained `File` objects for multipart upload; zero create-then-upload partial-failure recovery (`createdEventId` tracking) to prevent duplicate events on retry.
  - **Missing form validations (`validateForm` `L229–252`)**: Missing `description` requirement/min-length, `bookingStartsAt < eventStartsAt` & `bookingEndsAt` bounds, past-date blocking on create, `pinCode` 6-digit validation, required `address`, HTTPS URL check on `locationLink`, and image MIME check (`JPG`/`PNG`/`WebP`).
  - **Layout & Navigation**: Long single-page scroll where `CreationProgress` step clicks on mobile are non-interactive (`CreationProgress.tsx:89–101`), `aria-current="step"` is missing, and footer `Cancel` bypasses `confirmExitTo`.
- **`EventLocationPickerPage.tsx` (336 lines)**:
  - **Map usability bug**: Renders one stretched `256×256` OSM raster tile (`object-cover`, `L238`) without tiled pan grid, has no venue/address search input, always starts in Vadodara even in Edit mode, calls Nominatim `reverseGeocode` on every pointer tap without debounce/`AbortController`, never resets `tileError`, allows confirming while `resolving` is `true`, lacks an offline banner (outside `DashboardShell`), and clips 2-line subtitle in `h-16` mobile header.
- **`EventDetailsPage.tsx` (452 lines)**:
  - **Artwork gap**: Renders `event.galleryImageUrl` only (`L188`), ignoring `event.mainImageUrl` and `zone.imageUrl` inside zone cards.
  - **Missing quick-links**: Does not link to `/tickets?eventId=${event.id}` or Organizer Analytics for that event; lacks Delete Event password confirmation if required by Organizer security rules.
- **`EventZonesPage.tsx` (312 lines)**:
  - **Critical state-ordering bug (`L71–85`)**: `!event` runs *before* `dashboardStatus === 'loading'` and `dashboardStatus === 'error'` (`L157`), hiding loading skeletons and the error Retry button on cold load failures.
  - Zone cards omit sold/available **progress bars** and category allocation mismatch warnings; pagination increments raw `page` instead of clamped `safePage`.
- **`ZoneDetailsPage.tsx` (362 lines)**:
  - **Critical bugs**: React `key={cat.name}` (`L244`) instead of `cat.id`; `!event || !zone` fires before checking `dashboardStatus`; `<Switch>` (`L266–270`) remains enabled to toggle categories even when `bookingStarted` shows `"Zone Configuration Read-Only"` (`AppSessionContext.tsx:1302` omits `hasBookingStarted` check); `handleToggleCategoryActive` lacks pending lock; `deleteZone` ignores `zone.hold > 0` and omits password payload in live `ticketwaleApi.zones.delete` (`L254`); Esc/backdrop close leaves stale `managerPassword`/`deleteError`; `<CardHeader className="flex flex-row ...">` (`L220`) crowds at `360px`; repeated identical `Layers` icon across all 4 KPIs and repeated booking string on every category card.
- **`ZoneCreationPage.tsx` (449 lines) + `TicketCategoryForm.tsx` (281 lines)**:
  - Retains `DataURL` instead of `File` upload + partial recovery on create & edit; missing image MIME check; `TicketCategoryForm.tsx` uses `key={idx}` (`L119`), risks `[undefined]` crash if `categories` is empty (`L54`), hides multi-tier drafts silently on `'single'` toggle, and passes unvalidated dates into `formatDateRange` (`RangeError` risk).

### E. Team, Tickets, Orders, Analytics & Free Tickets
- **`TeamPage.tsx` (668 lines) + `StaffAssignmentSheet.tsx` (234 lines)**:
  - Ignores `dashboardStatus`/`dashboardError`; missing 10-digit Indian phone regex (`+91` box accepts `"abc"` at `L145–148`), missing 8-char password complexity rules (`L149`), and missing client validation + toggle + live/dev persistence in `handleUpdateSubPassword` (`AppSessionContext.tsx:1418` returns a silent no-op `{ ok: true }` in dev mode!).
  - Member Details `Remove`/`Update`/`Delete Account` lack `disabled={submitting}` locks; `Remove` assignment lacks confirmation; `StaffAssignmentSheet` retains stale `search`/`page`/`feedback` across targets/opens and lacks unassign support.
  - Exposes `"Assignment ID synced across venue gates"` jargon (`L547`); hides role & event count badges on `< 640px` mobile.
- **`TicketsPage` (`SecondaryPages.tsx:330–493`) & `TicketDetailsPage.tsx` (277 lines)**:
  - **`TicketsPage`**: Table-only (no mobile cards unlike `OrdersPage`), no `dashboardStatus`/`Refresh`/`ServiceUnavailableState`, no pagination/sorting/URL query sync (`?eventId=`), no payment/ticket status filters, `REFUNDED` styled as blue `'info'` (`L455`).
  - **`TicketDetailsPage`**: Renders static `<QrCode>` icon (`L181–183`) rather than scannable QR matrix; contradicts `"internal database IDs hidden"` by exposing `ticket.id`, raw `qrPayload` containing `eventId`, and internal `orderId` URL; never calls `ticketwaleApi.tickets.getOne(ticketId)`; misses loading skeleton; lacks unmount cleanup on `setTimeout`.
- **`OrdersPage.tsx` (253 lines) & `OrderDetailsPage.tsx` (293 lines)**:
  - **`OrdersPage`**: Conflates live empty orders (`orders.length === 0`) with `ServiceUnavailableState` (`L126`); filters by `orderStatus` without showing an `orderStatus` column; KPIs ignore active filters and `"Cancelled / Refunded"` ignores `paymentStatus === 'REFUNDED'`; mobile cards omit email, zone, date, orderStatus, CTA, and keyboard/button semantics; no pagination, sorting, or URL query sync.
  - **`OrderDetailsPage`**: Styles `'PENDING'` payment as `'danger'` red (`L116–122`); `Open Ticket` links only `relatedTickets[0]`; `refundSupported` (`ticketwale.ts:200`) is unused; flashes `ServiceUnavailableState` during cold loading instead of skeleton + `orders.getOne(orderId)`.
- **`AnalyticsPage` (`SecondaryPages.tsx:58–328`)**:
  - Zero charts, sparklines, or occupancy ratios; ignores `analyticsOverview` and `ticketwaleApi.analytics.getEventAnalytics(eventId)`; breaks mobile `< 640px` layout via `grid-cols-5` (`L199`); `totalFree` sums raw allocated quantity rather than net unused/issued balance; `"Negative Avail"` badge jargon (`L183`); no search-empty distinction, sorting, or pagination.
- **`FreeTicketsPage` (`SecondaryPages.tsx:495–835`)**:
  - **Inventory leak**: Selecting `"Any event zone"` (`zoneId === ''`) checks sum of `zone.available` but `AppSessionContext.tsx:1649` skips deducting from any zone when `zone` is undefined—allowing unlimited issuance without depleting balance.
  - **Role scoping defect (`L747–752`)**: `SUB_ADMIN` sees/can trigger Return on Organizer -> Admin allocations, `ORGANIZER` gets both Return and Revert controls on the same row, `allocations` list is unfiltered by role, `Revert` (`L819`) lacks confirmation, quantity lacks `max` / integer guard, buttons lack `submitting` locks, and no visual balance allocation bar exists.

### F. Gate Operations, Notifications & Account
- **`ScannerPage` (`SecondaryPages.tsx:837–1179`), `ManualVerificationPage.tsx` (237), `ScanHistoryPage` (`1181–1378`), `VerificationOutcomeCard.tsx` (170)**:
  - **CRITICAL CAMERA BUG (`SecondaryPages.tsx:891–894`)**: `setCameraActive(true)` renders `<video ref={videoRef}>` on the *next* React commit, so `if (videoRef.current)` executes immediately when `videoRef.current === null`—resulting in a blank camera view on first click!
  - **NO LIVE QR DECODING PIPELINE**: Camera mode captures no frames (`BarcodeDetector` / decoder missing); verification only functions by pasting raw text into `#raw-qr-input` (`L1113`).
  - **UI & Flow Friction**: Generic bright-canvas 2-col card layout instead of darkroom mobile-first gate HUD; lacks `submitting` state during QR validation; `ManualVerificationPage.handleScanAnother` (`L225`) forgets to clear `confirmSuccess`/`formError`; both Scanner and Manual Verification re-fetch all 10 endpoints via `retryFetch()` on confirm and report confirmation failure if `retryFetch()` fails; `VerificationOutcomeCard` `-`/`+` stepper buttons use `34px` touch targets instead of `>= 48px`, omit `entriesRemaining === 0` clamp, and hardcode `#3FB950`/`#ECFDF3`.
  - **`ScanHistoryPage`**: Permanently shows `ServiceUnavailableState` whenever `scanHistory.length === 0` (`L1304`) even in empty/demo mode; date filter compares UTC string prefix against local IST display (`L1194` vs `L1345`); misses `WRONG_EVENT`, `EXPIRED`, `REJECTED` filters (`L1290–1295`); search checks `holderName` which isn't even rendered in table columns (`L1321–1328`); table-only on mobile with no pagination.
- **`NotificationsPage.tsx` (207 lines)**:
  - Shows `ServiceUnavailableState` (`"No Server Alerts Available"`) whenever `scoped.length === 0` in live backend mode (`L180–185`), hiding empty inbox state; `markAllNotificationsRead()` mutates unread state for notifications outside the user's `targetRoles`; lacks category filter chips, unread-only filter, search, and pagination; buttons stay enabled offline while `AppSessionContext.tsx:1759, 1766` swallow errors.
- **`ProfilePage.tsx` (304 lines) & `SettingsPage.tsx` (353 lines)**:
  - `ProfilePage` uses clean split card structure, **but**: `Change Password` only appears for `ORGANIZER` while `AppHeader.tsx` offers it to all roles; `SettingsPage.handleChangePw` (`L81–85`) does not clear session / redirect cleanly if policy demands re-auth; push preference (`PUSH_PREF_KEY`) is local-only without clear device-preference labeling; `ProfilePage` edits phone without Indian mobile format validation (`AppSessionContext.tsx:709–750`).

### G. Shared UI Primitives Discrepancies
- **`design-system/*` vs `src/index.css`**: Consolidate single canonical CSS custom properties and fix `--font-mono` so monospace renders actual tabular monospace fonts.
- **`controls.tsx`**: Replace duplicated raw `<select>` elements across 5 pages with a Radix `<Select>` primitive (`@radix-ui/react-select` is already in `package.json`); add horizontal overflow/wrap handling to `TabsList`.
- **`dialog.tsx`**: Switch `DialogContent` background from `bg-tw-canvas` (`#F4F5F3`) to crisp `bg-tw-surface` (`#FFFFFF` per `tokens.json:12`), change `90vh` to `90dvh`, remove unused `animate-in` classes (since `tailwindcss-animate` is absent), and add `DialogFooter`.
- **`input.tsx`**: Replace low-contrast `ring-tw-lime` focus ring with high-contrast `ring-tw-charcoal` and add `error` / `aria-invalid` visual support.
- **`button.tsx` / `badge.tsx` / `card.tsx`**: Add `loading` prop on `Button`; fix dark-surface focus contrast; standardize uppercase vs Title Case `Badge` variants; add `CardFooter`.
