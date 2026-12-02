# Ticketwale Admin Panel — Complete Product, Code & UX Audit

> **Current HEAD State Audited**: Branch `redesign/product-wide-ux-audit` (`2320c91`, functionally equivalent to `main` at `d42cbfc` — *Critical finding: commit `2320c91` inadvertently reverted `94fb6b7` docs and `41a4118` Phase 3 code back to `d42cbfc` and left 10 orphaned 0-byte files. All `src/` orphaned 0-byte files have now been cleaned up, while `41a4118` remains intact in git history for controlled Batch 0 restoration*).  
> **Primary Specification**: `Ticketwale_scaner_Figma_Screen_Specification.pdf` via [docs/ticketwale-flows.md](ticketwale-flows.md), [GEMINI.md](../GEMINI.md), and [docs/brand/BRAND_GUIDELINES_V1.md](brand/BRAND_GUIDELINES_V1.md).  
> **Customer App Boundary**: `Ticketwale_Screen_Wise_Module_Documentation.pdf` covers the separate customer booking application and is strictly excluded from admin routes and workflows.  
> **Prior Draft Audit Reference**: `origin/fix/image-upload-detail-rendering-audit` (PR #1).

---

## 1. Executive Summary

The codebase currently at `d42cbfc` provides the 21-screen route map, role-based navigation shell with the approved **v3.0 SVG Ticket Navigation Chip**, local dev scrypt auth middleware, and typed API client. A direct source-level audit reveals three systemic problems:

1. **Systemic UI Repetition ("Heading + Subtitle + KPI Row + White Card Table")**: Most operational views repeat the same stacked template (`DashboardPage`, `RoleDashboards`, `OrdersPage`, `AnalyticsPage`, `TicketsPage`, `ZoneDetailsPage`, `TeamPage`). Screens lack purpose-built compositions—no draft readiness checklist, no proportional sell-through bars, no visual analytics comparisons, no darkroom gate scanner HUD, and minimal use of event or zone imagery.
2. **Incomplete Data Lifecycles & Cross-Page State Bugs**:
   - **Image Upload & Display Regression**: `src/services/ticketwaleApi.ts` lacks multipart `events.uploadImage` and `zones.uploadImage` methods; `EventCreationPage.tsx` and `ZoneCreationPage.tsx` transmit browser `DataURL` strings instead of retained `File` objects with partial-failure recovery; `EventDetailsPage.tsx` renders `galleryImageUrl` without `mainImageUrl` or `zone.imageUrl`.
   - **Silent API Failures**: `AppSessionContext.tsx` uses `Promise.allSettled` and throws only on `eventsRes` rejection; failures on `teamRes`, `assignRes`, `orgRes`, `ticketsRes`, `analyticsRes`, `ordersRes`, `allocRes`, `historyRes`, `notifRes`, or `zoneResults` are silently ignored so failing domains masquerade as empty data.
   - **Analytics Ignored Live Endpoints**: `SecondaryPages.tsx` (`AnalyticsPage`) computes summary values locally from array subsets while ignoring `analyticsOverview` (`/organizer/analytics`) and `ticketwaleApi.analytics.getEventAnalytics(eventId)` (`/organizer/analyticsEvent/{eventId}`).
   - **Design Token Fragmentation**: `src/index.css` (`#F4F5F3`) and `design-system/tokens.css` (`#F7F8F2`) conflict on `--tw-color-canvas`; both files map `--font-mono`/`--tw-font-mono` to `'Google Sans Flex'` instead of a true monospace stack; `DialogContent` uses `bg-tw-canvas` and `90vh`; `Input` uses low-contrast `ring-tw-lime`; native `<select>` elements are duplicated across pages despite `@radix-ui/react-select` already being installed.
3. **Missing 13-State Resilience & Permission Leakage**: Only `DashboardPage.tsx` and `EventZonesPage.tsx` inspect `dashboardStatus` (`loading`/`error`). Eleven other pages flash empty or `"Not Found"` cards during cold loads or backend outages, and `canEditEvent` in `src/lib/permissions.ts:154` checks `events` instead of Organizer-only editing—exposing Edit links to `ADMIN` users that hit an access-denied message on `/events/:eventId/edit`.

---

## 2. Spec vs. Implementation Disagreements & Recorded Resolutions

| Topic | Documentation / Audit Source | Current Repository State (`HEAD`) | Resolution Recorded |
| :--- | :--- | :--- | :--- |
| **Admin zone creation** | `GEMINI.md` & `ticketwale-flows.md` grant `ADMIN` `zones: true` | `ZoneCreationPage.tsx` permits `['ORGANIZER', 'ADMIN']` | Preserved (`ADMIN` allowed on create & edit zones). |
| **Sub Admin staff assignment** | `ticketwale-flows.md` & Task 19 enable Gate Staff assignment | `permissions.ts:85` sets `SUB_ADMIN.assign_gate_staff = true` | Preserved per Figma spec & Task 19. |
| **Sub Admin Team list tabs** | `ticketwale-flows.md:134` specifies Gate Staff list only | `permissions.ts:124` returns `['GATE_STAFF']` | Preserved cleanly; role badge stays visible on mobile. |
| **Display headings** | Early docs described italic uppercase headings | `docs/brand/TYPOGRAPHY_SYSTEM.md` & `src/index.css:39` enforce Google Sans Title Case | Preserved Web Brand Guidelines (`Title Case`, `GEMINI.md` updated). |
| **Header account menu** | Prior user direction | `AppHeader.tsx` keeps identity header, `Change password`, and `Logout` only | Preserved intentionally minimal dropdown. |
| **Admin edit-event leakage** | Organizer-only event editing (`EventCreationPage.tsx`) | `permissions.ts:154` (`canEditEvent`) checks `'events'` (`true` for `ADMIN`) and `App.tsx:184,194` uses `events` | Fix in Batch 0/2: restrict `canEditEvent` and edit/location routes strictly to Organizer (`create_event`). |
| **Event & Zone upload endpoints** | `ticketwaleApi.ts` has `/upload/file/Organization` | `ticketwaleApi.ts` lacks multipart `events.uploadImage` & `zones.uploadImage` | Restore `/upload/file/Event` and `/upload/file/Zone` multipart helpers + partial-failure recovery in Batch 0. |
| **Delete Event / Delete Zone auth** | Team & Zone deletions require password confirmation | `ZoneDetailsPage.tsx` collects password; `ticketwaleApi.zones.delete(zoneId)` omits payload in live mode | Record backend dependency explicitly; add `hold > 0` check and clean modal reset on close. |
| **Profile / Settings Change Password** | `AppHeader.tsx` offers Change password to all roles | `ProfilePage.tsx` currently links Change Password only for `ORGANIZER` | Unify consistent password management access across roles on Settings/Profile. |

---

## 3. Page-by-Page Code, UX & Business-Logic Audit

### A. Global Entry, Shell & Guards
- **`SplashPage.tsx` & `AppSessionContext.tsx` (`verifyStoredSession`)**: Clear visual gradient, but `verifyStoredSession` includes `organization`/`isOnline` in dependencies, wipes stored JWT on transient `500` failures, treats failed `organizations.getOne()` as missing org (forcing Organizers to `/organizations/create`), adds an artificial 450ms delay, and hardcodes app version text.
- **`LoginPage.tsx`**: Working dual-mode login + Request Registration modal; needs cleaner desktop split framing, inline field-level error states, and cleaner DEV quick-account drawer isolation.
- **`AccessDeniedPage.tsx`**: Inconsistent usage—`App.tsx` creation routes render it outside `DashboardShell`, `EventsPage`/`EventZonesPage`/`ZoneDetailsPage`/`OrganizationPage` render separate inline `"Unauthorized Module"` banners, and long CTA labels can clip with `whitespace-nowrap` on `360px`.
- **`AppSidebar.tsx`, `AppHeader.tsx`, `DashboardShell.tsx`**: Signature v3.0 SVG Ticket Chip preserved. Bugs verified: bottom nav double-highlights `Scanner` + `History` on `/scanner/history`, mobile sidebar drawer lacks `role="dialog"`/`aria-modal`/`Escape` close, bottom bar omits `env(safe-area-inset-bottom)`, `localStorage` lacks `try/catch`, `DashboardShell` surfaces dev seeded-password phrasing, and header breadcrumbs lack narrow-screen truncation.

### B. Role Dashboards (`DashboardPage.tsx` & `RoleDashboards.tsx`)
- **`DashboardPage.tsx` (Organizer)**: Repeats two status filter controls (`All events | Published | Drafts` strip AND `<Tabs>`) + two `Create Event` CTAs above the fold; shows `"No API data"` dev strings in KPI hints; shows `₹0`/`0` behind API errors; lacks sell-through charts, artwork previews, and Draft launch checklists.
- **`RoleDashboards.tsx` (`Admin`, `SubAdmin`, `GateStaff`)**: All three ignore `dashboardStatus`/`dashboardError`/`retryFetch`. `AdminDashboardPage` mimics sidebar links instead of surfacing active zone/order operations + `Free Tickets`. `SubAdminDashboardPage` and `GateStaffDashboardPage` duplicate KPIs, expose dev `"Backend QR validation API pending"` copy, omit `assignedGateName`/assigned-event scoping, and lack high-contrast gate action panels.

### C. Organization (`OrganizationPage.tsx`)
- Live Edit calls `saveOrganization` -> `POST /organizer/create` (`AppSessionContext.tsx`) with no update endpoint distinction.
- Swallowed `organizations.getOne()` error triggers false onboarding state.
- Form bugs: hardcoded `45%`/`100%` upload progress, `Cancel` fails to reset edits, background sync clobbers active edits, `Capture Photo` accepts non-image types (`image/*`), `FileReader` omits `onerror`, and `supportEmail` lacks validation.

### D. Events, Location Picker & Zones
- **`EventsPage.tsx`**: No loading/error/retry handling; Publish/Delete lack `submitting` locks; Unpublish omits confirmation when bookings/sales exist; Search-empty nudges `"Create Event"` instead of `"Clear filters"`; shows Edit button to Admins (`canEditEvent` bug); cards omit sell-through bars, sorting, and pagination.
- **`EventCreationPage.tsx` + `OrganizerCreationLayout.tsx` + `CreationProgress.tsx`**: Passes `DataURL` previews instead of retained `File` multipart uploads with `createdEventId` recovery; omits `description` min length, `bookingStartsAt < eventStartsAt`, past-date check, 6-digit `pinCode`, HTTPS `locationLink`, and image MIME validations; footer Cancel bypasses unsaved-changes confirmation; mobile stepper is non-interactive.
- **`EventLocationPickerPage.tsx`**: Single stretched 256×256 tile (`object-cover`) with no search box, always defaults to Vadodara even in Edit mode, calls reverse-geocode on every pointer move without debounce/`AbortController`, lacks offline alert, and clips header text on mobile.
- **`EventDetailsPage.tsx`**: Renders `galleryImageUrl` only (`mainImageUrl` and `zone.imageUrl` omitted); lacks Draft Launch Checklist, Tickets/Analytics deep links, and Staff summary clarity.
- **`EventZonesPage.tsx`**: Evaluates `!event` before `dashboardStatus === 'loading'/'error'`, masking skeleton/retry states; lacks capacity sell-through meters and allocation warnings.
- **`ZoneDetailsPage.tsx`**: Uses `key={cat.name}` instead of `cat.id`; `!event || !zone` fires before `loading`/`error`; category status `<Switch>` stays active after booking starts (`AppSessionContext` also lacks `hasBookingStarted` guard); `deleteZone` ignores `hold > 0` and fails to reset `managerPassword`/`deleteError` on close; repeats identical `Layers` icon across KPIs and repeats inherited dates per category card.
- **`ZoneCreationPage.tsx` + `TicketCategoryForm.tsx`**: Uses `DataURL` instead of retained `File` upload/recovery; `TicketCategoryForm` keys on `idx`, risks undefined access if array empty, silently hides multiple categories on `'single'` toggle, and passes invalid dates to `formatDateRange`.

### E. Team, Tickets, Orders, Analytics & Free Tickets
- **`TeamPage.tsx` + `StaffAssignmentSheet.tsx`**: Ignores `dashboardStatus`/`dashboardError`; missing 10-digit Indian phone regex and 8-char password rules; DEV subordinate password change returns silent no-op; action buttons omit `submitting` locks; `Remove` assignment lacks confirmation; `StaffAssignmentSheet` leaks previous target search/page/feedback and lacks unassign action; mobile list hides role/event badges.
- **`TicketsPage` & `TicketDetailsPage.tsx`**: `TicketsPage` is table-only on mobile, ignores `dashboardStatus`/retry/filter-query sync (`?eventId=`), omits payment/status filters, and styles `REFUNDED` as blue `info`. `TicketDetailsPage` shows static `<QrCode>` icon, displays internal `ticket.id`/`eventId` in QR caption, skips `tickets.getOne(ticketId)` & loading skeleton, and leaves `setTimeout` uncleaned.
- **`OrdersPage.tsx` & `OrderDetailsPage.tsx`**: `OrdersPage` conflates empty `orders` with `ServiceUnavailableState`, omits `orderStatus` column, ignores filters in KPI metrics, drops key info in mobile cards, and lacks sort/pagination/query sync. `OrderDetailsPage` styles `'PENDING'` payment as red `'danger'`, links only `relatedTickets[0]`, ignores `refundSupported`, and flashes unavailable on cold load.
- **`AnalyticsPage` (`SecondaryPages.tsx`)**: Zero proportional visuals/charts; ignores live `/organizer/analytics` and `/organizer/analyticsEvent/:id`; breaks `< 640px` layouts with `grid-cols-5`; displays raw `"Negative Avail"` jargon; miscomputes net free inventory.
- **`FreeTicketsPage` (`SecondaryPages.tsx`)**: Selecting `"Any event zone"` passes `zoneId === ''` and skips deducting inventory in `AppSessionContext` (unlimited leak); `SUB_ADMIN` sees/can return Organizer -> Admin allocations; Organizer sees both Return & Revert on one row; `Revert` omits confirmation; missing integer/max validation and `submitting` locks.

### F. Gate Operations, Notifications & Account
- **`ScannerPage`**: **Critical camera bug** — `setCameraActive(true)` mounts `<video ref={videoRef}>` on the next render, so immediate `if (videoRef.current)` sees `null` and shows a blank viewfinder on first click. Missing live QR decoder (`BarcodeDetector` pipeline); uses bright card grid instead of darkroom gate HUD; re-fetches all 10 endpoints on confirm; `VerificationOutcomeCard` `-`/`+` buttons are `< 48px` (`34px`) and omit `0` clamp.
- **`ManualVerificationPage.tsx`**: `handleScanAnother` fails to reset `confirmSuccess`/`formError`; missing autofocus and mobile scroll-to-result; re-fetches all 10 endpoints on confirm.
- **`ScanHistoryPage`**: Treats empty demo/live history as `ServiceUnavailableState`; date filter compares UTC date prefix against IST locale rendering; omits `WRONG_EVENT`, `EXPIRED`, `REJECTED` filters; renders table without attendee column or mobile cards/pagination.
- **`NotificationsPage.tsx`**: Shows `ServiceUnavailableState` on empty live `[]`; `markAllNotificationsRead` marks unread notifications belonging to other roles; lacks unread/category chips and offline guards.
- **`ProfilePage.tsx` & `SettingsPage.tsx`**: Inconsistent role visibility on `Change Password`; missing Indian mobile validation on profile edits; local-only push toggle needs clearer device-local disclosure.
