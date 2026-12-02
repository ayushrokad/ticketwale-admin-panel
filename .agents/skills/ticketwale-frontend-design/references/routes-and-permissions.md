# Routes, Roles, Business Rules & API Boundaries Reference

> Verified directly from `src/App.tsx`, `src/lib/permissions.ts`, `src/services/ticketwaleApi.ts`, and `src/context/AppSessionContext.tsx`.

---

## 1. Complete Route Map (`src/App.tsx`)

### Public & Auth Entry
- `/` & `/splash` -> `SplashPage` (restores session & checks organization state)
- `/login` -> `LoginPage`

### Full-Page Distraction-Free Creation / Map Flows (`RequireAuth`)
- `/events/create` -> `EventCreationPage` (`RequireModule('create_event')`, Organizer only)
- `/events/create/location` -> `EventLocationPickerPage` (`RequireModule('create_event')`, Organizer only)
- `/events/:eventId/edit` -> `EventCreationPage` *(Audit note: currently wrapped in `RequireModule('events')`, should tighten to `create_event` so Admins aren't routed to a locked edit flow)*
- `/events/:eventId/edit/location` -> `EventLocationPickerPage` *(tighten to `create_event` alongside edit)*
- `/events/:eventId/zones/create` -> `ZoneCreationPage` (`RequireModule('zones')`)
- `/events/:eventId/zones/:zoneId/edit` -> `ZoneCreationPage` (`RequireModule('zones')`)

### Main Management Workspace (`DashboardShell`)
- `/dashboard` -> redirects to role home (`/organizer`, `/admin`, `/sub-admin`, `/gate-staff`)
- `/organizer` -> `DashboardPage` (`ORGANIZER`)
- `/admin` -> `AdminDashboardPage` (`ADMIN`)
- `/sub-admin` -> `SubAdminDashboardPage` (`SUB_ADMIN`)
- `/gate-staff` -> `GateStaffDashboardPage` (`GATE_STAFF`)
- `/organizations/create` (and `/organization` redirect) -> `OrganizationPage` (`organization_setup`, Organizer)
- `/events`, `/events/:eventId` -> `EventsPage`, `EventDetailsPage` (`events`)
- `/events/:eventId/zones`, `/events/:eventId/zones/:zoneId` -> `EventZonesPage`, `ZoneDetailsPage` (`zones`)
- `/analytics` -> `AnalyticsPage` (`analytics`, Organizer only)
- `/tickets`, `/tickets/:ticketId` -> `TicketsPage`, `TicketDetailsPage` (`tickets`)
- `/orders`, `/orders/:orderId` -> `OrdersPage`, `OrderDetailsPage` (`orders`)
- `/free-tickets` -> `FreeTicketsPage` (`free_tickets`; `SUB_ADMIN` scoped to history & returns)
- `/team` -> `TeamPage` (`team`; Organizer, Admin, Sub Admin)
- `/scanner`, `/scanner/manual` -> `ScannerPage`, `ManualVerificationPage` (`scanner`; Sub Admin, Gate Staff)
- `/scanner/history` (and `/scan-history` redirect) -> `ScanHistoryPage` (`scan_history`; Sub Admin, Gate Staff)
- `/notifications` -> `NotificationsPage` (`notifications`; all roles)
- `/profile` -> `ProfilePage` (`profile`; all roles)
- `/settings` -> `SettingsPage` (all roles)
- `/access-denied` -> `AccessDeniedPage`

---

## 2. Role Hierarchy & Critical Rules (`src/lib/permissions.ts`)

| Rule | Enforcement |
| :--- | :--- |
| **Team Tabs (`getAllowedTeamTabs`)** | `ORGANIZER`: `ALL, ADMIN, SUB_ADMIN, GATE_STAFF`<br>`ADMIN`: `ALL, SUB_ADMIN, GATE_STAFF`<br>`SUB_ADMIN`: `GATE_STAFF` only |
| **Create Member Scope (`getCreatableMemberRoles`)** | `ORGANIZER`: Admin, Sub Admin, Gate Staff<br>`ADMIN`: Sub Admin, Gate Staff<br>`SUB_ADMIN`: Gate Staff only |
| **Publish Event (`canPublishEvent`)** | Requires `event.zonesCount >= 1` |
| **Delete Event (`canDeleteEvent`)** | Strictly `ORGANIZER` role AND `event.zonesCount === 0` |
| **Booking-Start Lock (`hasBookingStarted`)** | When `now >= bookingStartsAt`, hide Event Edit and block creating/editing zones & toggling category status |
| **Zone Schedule Inheritance** | Zones always inherit parent event `bookingStartsAt` / `bookingEndsAt` |
| **Destructive Actions** | Require confirmation dialogs; Team deletion requires actor password confirmation |

---

## 3. API Surface & Guardrails (`src/services/ticketwaleApi.ts`)

Transport uses `VITE_API_BASE_URL` with custom `jwt` request header (and skips `Content-Type` automatically for `FormData`).

### Connected Management Endpoints
- Auth: `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `POST /auth/change-password`
- Profile: `GET /profile`, `PATCH /profile`, `POST /profile/deletion-request`
- Organization: `GET /organizer/getOne`, `POST /organizer/create`, `POST /upload/file/Organization`
- Events: `GET /event/getAll`, `GET /event/getOne/:id`, `POST /event/create`, `PUT /event/update/:id`, `DELETE /event/delete/:id`
- Zones: `GET /zone/getAll/:eventId`, `GET /zone/getOne/:zoneId`, `POST /zone/create`, `PUT /zone/update/:zoneId`, `DELETE /zone/delete/:zoneId`
- Analytics: `GET /organizer/analytics`, `GET /organizer/analyticsEvent/:eventId`
- Tickets list: `GET /organizer/allticket`
- Team & Assign: `GET /auth/getAllSub`, `GET /auth/getById/:id`, `POST /auth/createSub`, `POST /auth/changePassword/:id`, `POST /auth/deleteSub/:id`, `POST /event/assign/:staffId`, `GET /event/getAssign`, `POST /event/deleteAssign/:assignmentId`

### Pending / Local-Boundary Endpoints (Do NOT Fake Success)
- **Event & Zone Image Upload**: `ticketwaleApi.ts` on `HEAD` currently lacks multipart image upload methods (`events.uploadImage` / `zones.uploadImage` aligned to `/upload/file/Event` and `/upload/file/Zone` exist only in commit `41a4118` and must be restored carefully in Batch 0).
- **Scanner & Manual Verification**: `/scanner/validate`, `/scanner/verify-manual`, `/scanner/confirm` return explicit `SERVICE_UNAVAILABLE` when `VITE_API_BASE_URL` is unset — never simulate `VALID` locally.
- **Scan History, Orders, Single Ticket, Notifications, Free Tickets**: Show explicit unavailable/empty states (`ServiceUnavailableState` / `StateBanner`) when disconnected, and disclose local-only free-ticket storage.
