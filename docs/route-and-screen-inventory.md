# Ticketwale Admin Panel — Complete Route, Screen & 13-State Inventory

> **Scope**: Role-based Organizer / Admin / Sub Admin / Gate Staff operational portal (`src/App.tsx`, `src/lib/permissions.ts`).  
> **Excluded Customer Surface**: Customer booking routes (`Home`, `City Selection`, `Booking Confirmation`, `My Tickets`, `Ticket Transfer`) remain strictly outside this admin codebase.

---

## 1. Master Route & Permission Matrix (`src/App.tsx`)

| Route Path | Component | Shell / Layout | Current Guard | Target / Fixed Guard |
|---|---|---|---|---|
| `/` & `/splash` | `SplashPage` | Full-screen gradient | Public | Public (restores session + checks org) |
| `/login` | `LoginPage` | Standalone Auth | Public | Public |
| `/dashboard` | `RoleRedirect` | `RequireAuth` | Authenticated | Authenticated -> role home route |
| `/organizer` | `DashboardPage` | `DashboardShell` | `RequireRole('ORGANIZER')` | `RequireRole('ORGANIZER')` + page check |
| `/admin` | `AdminDashboardPage` | `DashboardShell` | `RequireRole('ADMIN')` | `RequireRole('ADMIN')` + page check |
| `/sub-admin` | `SubAdminDashboardPage` | `DashboardShell` | `RequireRole('SUB_ADMIN')` | `RequireRole('SUB_ADMIN')` + page check |
| `/gate-staff` | `GateStaffDashboardPage` | `DashboardShell` | `RequireRole('GATE_STAFF')` | `RequireRole('GATE_STAFF')` + page check |
| `/organizations/create` | `OrganizationPage` | `DashboardShell` | `RequireModule('organization_setup')` | `RequireRole('ORGANIZER')` |
| `/organization` | Redirect | `DashboardShell` | `<Navigate>` | Redirect -> `/organizations/create` |
| `/events` | `EventsPage` | `DashboardShell` | `RequireModule('events')` | `ORGANIZER`, `ADMIN` |
| `/events/create` | `EventCreationPage` | `OrganizerCreationLayout` | `RequireModule('create_event')` | `ORGANIZER` only |
| `/events/create/location` | `EventLocationPickerPage` | Full-screen Map | `RequireModule('create_event')` | `ORGANIZER` only |
| `/events/:eventId/edit` | `EventCreationPage` | `OrganizerCreationLayout` | `RequireModule('events')` *(Bug: lets Admin in)* | **Fix -> `RequireModule('create_event')` (`ORGANIZER`)** |
| `/events/:eventId/edit/location` | `EventLocationPickerPage` | Full-screen Map | `RequireModule('events')` *(Bug: lets Admin in)* | **Fix -> `RequireModule('create_event')` (`ORGANIZER`)** |
| `/events/:eventId` | `EventDetailsPage` | `DashboardShell` | `RequireModule('events')` | `ORGANIZER`, `ADMIN` |
| `/events/:eventId/zones` | `EventZonesPage` | `DashboardShell` | `RequireModule('zones')` | `ORGANIZER`, `ADMIN` |
| `/events/:eventId/zones/create` | `ZoneCreationPage` | `OrganizerCreationLayout` | `RequireModule('zones')` | `ORGANIZER`, `ADMIN` (until booking starts) |
| `/events/:eventId/zones/:zoneId` | `ZoneDetailsPage` | `DashboardShell` | `RequireModule('zones')` | `ORGANIZER`, `ADMIN` |
| `/events/:eventId/zones/:zoneId/edit` | `ZoneCreationPage` | `OrganizerCreationLayout` | `RequireModule('zones')` | `ORGANIZER`, `ADMIN` (until booking starts) |
| `/analytics` | `AnalyticsPage` | `DashboardShell` | `RequireModule('analytics')` | `ORGANIZER` only (hidden for `ADMIN`) |
| `/tickets` | `TicketsPage` | `DashboardShell` | `RequireModule('tickets')` | `ORGANIZER`, `ADMIN` |
| `/tickets/:ticketId` | `TicketDetailsPage` | `DashboardShell` | `RequireAuth` only *(Gap)* | **Fix -> `RequireModule('tickets')` (`ORGANIZER`, `ADMIN`)** |
| `/orders` | `OrdersPage` | `DashboardShell` | `RequireModule('orders')` | `ORGANIZER`, `ADMIN` |
| `/orders/:orderId` | `OrderDetailsPage` | `DashboardShell` | `RequireModule('orders')` | `ORGANIZER`, `ADMIN` |
| `/free-tickets` | `FreeTicketsPage` | `DashboardShell` | `RequireModule('free_tickets')` | `ORGANIZER`, `ADMIN`, `SUB_ADMIN` (history/return) |
| `/team` | `TeamPage` | `DashboardShell` | `RequireModule('team')` | `ORGANIZER`, `ADMIN`, `SUB_ADMIN` |
| `/scanner` | `ScannerPage` | `DashboardShell` | `RequireModule('scanner')` | `SUB_ADMIN`, `GATE_STAFF` (redesigned full-focus mode) |
| `/scanner/manual` | `ManualVerificationPage` | `DashboardShell` | `RequireModule('scanner')` | `SUB_ADMIN`, `GATE_STAFF` |
| `/scanner/history` | `ScanHistoryPage` | `DashboardShell` | `RequireModule('scan_history')` | `SUB_ADMIN`, `GATE_STAFF` |
| `/scan-history` | Redirect | `DashboardShell` | `<Navigate>` | Redirect -> `/scanner/history` |
| `/notifications` | `NotificationsPage` | `DashboardShell` | `RequireModule('notifications')` | All 4 Roles |
| `/profile` | `ProfilePage` | `DashboardShell` | `RequireModule('profile')` | All 4 Roles |
| `/settings` | `SettingsPage` | `DashboardShell` | `RequireAuth` | Add explicit `RequireModule('settings')` (All 4 Roles) |
| `/access-denied` | `AccessDeniedPage` | `DashboardShell` | `RequireAuth` | All 4 Roles |
| `*` | Redirect | Root | Public | Redirect -> `/` |

---

## 2. Role Capabilities Summary (`src/lib/permissions.ts`)

| Module Key | Organizer | Admin | Sub Admin | Gate Staff | Notes |
|---|---|---|---|---|---|
| `dashboard` | Yes | Yes | Yes | Yes | Distinct role-tuned compositions |
| `organization_setup` | Yes | — | — | — | Required onboarding check for Organizer |
| `create_event` | Yes | — | — | — | Includes `/events/:id/edit` & location picker |
| `events` | Yes | Yes | — | — | Admin views & operates zones/staff without creating/deleting events |
| `zones` | Yes | Yes | — | — | Disabled once `hasBookingStarted(event)` |
| `tickets` | Yes | Yes | — | — | Supports `?eventId=` filter from Event Details |
| `orders` | Yes | Yes | — | — | Independent transaction ledger |
| `analytics` | Yes | Hidden | — | — | Strict Organizer-only isolation |
| `team` | Yes | Yes | Yes | — | Role-scoped directory & subordinate management |
| `assign_gate_staff` | Yes | Yes | Yes | — | Reconciled per Figma Task 19; removes via `assignmentId` |
| `free_tickets` | Yes | Yes | History/Return | — | Local-only allocation history disclosure preserved |
| `scanner` | — | — | Yes | Yes | Strict backend confirmation required (`SERVICE_UNAVAILABLE` otherwise) |
| `scan_history` | — | — | Yes | Yes | Audit log of backend-recorded scans |
| `notifications` | Yes | Yes | Yes | Yes | Filtered by `targetRoles` |
| `profile` / `settings` | Yes | Yes | Yes | Yes | Change Password / Account Security / Logout |

---

## 3. Secondary Overlays, Drawers & Modals Inventory

| Component / Host Screen | Overlay Purpose | Key Audit Findings |
|---|---|---|
| `LoginPage` -> Request Registration Modal | Onboarding inquiry via `support@ticketwale.live` | Clean copy/email actions; ensure mobile button wrapping. |
| `EventDetailsPage` -> Delete Event Modal | Organizer-only draft zero-zone removal | Check if Organizer password verification should be added to match Zone/Team delete modals. |
| `ZoneDetailsPage` -> Delete Zone Modal | Password-confirmed zone deletion | Fix live API contract to transmit password cleanly + block if `hold > 0`; clear `managerPassword` & `deleteError` on close. |
| `StaffAssignmentSheet` (`EventDetailsPage` & `TeamPage`) | Bidirectional Gate Staff <-> Event assignment | Reset `search`, `page`, and `feedback` when opened/target changes; add unassign toggle & loading/offline states. |
| `TeamPage` -> Add Member Dialog | Create Admin / Sub Admin / Gate Staff | Add 10-digit Indian phone regex, 8-char password complexity check, reset `showPass` toggles on reopen. |
| `TeamPage` -> Member Details Dialog | Inspect details, change subordinate password, assign/remove events, delete with password | Fix DEV no-op `updateMemberPassword`, add confirmation on `Remove`, disable actions while `submitting`. |
| `AnalyticsPage` -> Zone Analytics Sheet (`Dialog`) | Per-event `/organizer/analyticsEvent/{id}` zone breakdown | Wire real `getEventAnalytics(eventId)` call with skeleton/error/retry and visual `BarList`/stacked bars. |
| `ScannerPage` / `ManualVerificationPage` -> `VerificationOutcomeCard` | Authoritative QR / manual ticket verification + `Confirm Entry` stepper | Upgrade `-`/`+` stepper to `>= 48px` mobile touch target; clamp at `0`; remove hardcoded hexes. |
| `SettingsPage` -> Change Password / Edit Profile / Deletion Request Modals | Own password update, profile phone/name edit, deletion email | Unify password rules; handle phone validation cleanly; handle post-password-change policy clearly. |
| `ProfilePage` -> Logout Confirmation Dialog | Safe session clear -> `/login` | Works cleanly; ensure consistent accessible Dialog styles. |

---

## 4. Current 13-State Audit Matrix

Legend: **Y** = Implemented properly | **P** = Partial / buggy | **M** = Missing | **—** = Not applicable to screen

| Screen | Load | Loaded | Empty | Search Empty | Val Error | API Error | Offline | Retry | Saving | Success | Denied | Long Text | Mobile `360/393` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **SplashPage** | Y | Y | — | — | — | P | P | Y | — | Y | Y | — | Y |
| **LoginPage** | — | Y | — | — | Y | Y | P | — | Y | Y | — | Y | Y |
| **DashboardPage (Organizer)** | P | Y | P | Y | — | P | P | Y | — | — | P | P | P |
| **Admin / SubAdmin / GateStaff Dashboards** | M | Y | M | — | — | M | P | M | — | — | P | P | P |
| **OrganizationPage** | Y | Y | Y | — | P | P | M | P | P | Y | Y | P | Y |
| **EventsPage** | M | Y | P | P | — | P | M | M | M | Y | Y | P | P |
| **EventCreationPage** | M | Y | — | — | P | P | P | M | Y | P | Y | P | P |
| **EventLocationPickerPage** | M | Y | — | — | — | P | M | M | M | Y | P | P | P |
| **EventDetailsPage** | M | Y | — | — | — | P | M | M | P | Y | P | P | Y |
| **EventZonesPage** | M | Y | Y | P | — | P | M | P | — | — | Y | P | Y |
| **ZoneDetailsPage** | M | Y | M | — | P | P | M | M | P | M | Y | P | P |
| **ZoneCreationPage** | M | Y | — | — | P | Y | M | — | Y | Y | Y | P | P |
| **TeamPage** | M | Y | P | P | P | Y | M | M | P | Y | Y | P | P |
| **TicketsPage** | M | Y | P | M | — | M | M | M | — | — | Y | M | M |
| **TicketDetailsPage** | M | Y | — | — | — | M | M | P | — | — | Y | P | P |
| **OrdersPage** | M | Y | P | P | — | M | M | P | — | — | Y | P | P |
| **OrderDetailsPage** | M | Y | P | — | — | M | M | P | — | — | Y | P | P |
| **AnalyticsPage** | M | Y | P | M | — | M | M | P | — | — | Y | P | M |
| **FreeTicketsPage** | M | Y | Y | — | P | Y | M | M | M | Y | Y | P | P |
| **ScannerPage** | — | P | — | — | P | Y | P | — | M | Y | Y | P | P |
| **ManualVerificationPage** | P | Y | — | — | P | Y | P | — | Y | P | Y | P | P |
| **ScanHistoryPage** | M | Y | P | P | — | M | M | P | — | — | Y | P | M |
| **NotificationsPage** | M | Y | M | — | — | M | M | P | M | M | — | P | Y |
| **ProfilePage & SettingsPage** | M | Y | — | — | P | Y | M | — | Y | Y | — | P | Y |

---

## 5. Pending / External Backend Dependencies (`ticketwaleApi.ts`)

1. **Multipart Image Upload Recovery (`events` & `zones`)**: Backend path confirmation needed between legacy `/events/{id}/images` + `/events/{id}/zones/{zoneId}/image` vs `/upload/file/Organization`-style `/upload/file/Event` + `/upload/file/Zone` routes, plus Organization update (`PUT`/`PATCH`) endpoint alongside `/organizer/create`.
2. **Zone Deletion Authorization**: Live `DELETE /zone/delete/{zoneId}` does not currently consume the manager password payload verified locally in `ZoneDetailsPage`.
3. **Venue Validation & Telemetry Endpoints**: `POST /scanner/validate`, `POST /scanner/verify-manual`, `POST /scanner/confirm`, `GET /scanner/history`, `GET /orders*`, `GET /tickets/{id}`, `GET /notifications*`, and live `/free-tickets/allocations*` remain isolated behind non-confirming `SERVICE_UNAVAILABLE` / explicit local-only boundaries when `VITE_API_BASE_URL` is absent.
