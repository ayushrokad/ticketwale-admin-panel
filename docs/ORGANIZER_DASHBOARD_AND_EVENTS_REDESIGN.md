# Ticketwale Organizer / Admin Panel — Dashboard, Events Page & 7-Item Sidebar Redesign

## 1. Overview & Visual Alignment

Redesigned the Organizer / Admin / Sub Admin workspace around the two reference layouts while keeping **Dashboard** as the operational summary + overview workspace and **Events** as the dedicated event lifecycle & publishing management workspace:

- **Strict 7-Item Sidebar (`OrganizerShell.tsx`):** Replaced expanded multi-group sidebar links with the exact ordered 7 top-level destinations across `WORKSPACE` and `ACCOUNT`, retaining role-based permission filtering and Ticketwale's signature ticket-cutout active item indicator (`SidebarNavItem`).
- **Dashboard (`OrganizerDashboardPage.tsx`):** Clean breadcrumb (`Ticketwale Operations / Dashboard`), concise subtitle, `+ Create New Event` CTA, 4 compact uniform KPI cards (`Revenue`, `Tickets Sold`, `Active Events`, `Today's Check-ins` with `Demo data` marker restricted to dev-local preview tokens), horizontal `Quick actions` strip, and searchable/tabbed `Events` overview table (plus `Gate & Allocation Operations` for `Sub Admin` roles without event CRUD).
- **Events Page (`OrganizerEventsPage.tsx`):** Clean breadcrumb (`Ticketwale Operations / Events`), `+ Create Event` CTA, live search by event/venue/city, `All (N)` / `Published (N)` / `Draft (N)` tabs, responsive 2-column Event Card grid with status/category/booking-active pills, sales/zones/sold-capacity summary pills, inline disabled/lock explanations (`Needs ≥ 1 zone to publish`, `Editing locked (booking started)`), red `destructive-outline` delete with password-confirmed modal + zone-existence protection, and `Details & Zones` navigation.

---

## 2. Sidebar Consolidation & Preserved Workflows

| # | Sidebar Item | Route | Underlying Permission(s) | Consolidated Sub-Workflows Preserved |
| --- | --- | --- | --- | --- |
| 1 | `Dashboard` | `/organizer/dashboard` | `dashboard` | KPIs, onboarding banner, Quick actions, Events summary table |
| 2 | `Events` | `/organizer/events` | `events` | Dedicated Create/Edit Event, Event Details, Zones & Ticket Categories (`/events/...`) |
| 3 | `Analytics` | `/organizer/analytics` | `analytics` | Organizer analytics charts, oversold warnings, CSV table view |
| 4 | `Tickets` | `/organizer/tickets` | `tickets` | `Ticket Inventory`, `Zone Availability`, embedded `Orders` tab (`can('orders')`), embedded `Complimentary Allocations` tab, plus direct `Open Gate Scanner` CTA for `can('scanner')` |
| 5 | `Team` | `/organizer/staff/workspace` | `team` or `assignments` | `Team Directory` tab + embedded `Staff Assignments` tab (`?tab=assignments`) + dedicated Create/Manage Member & Assignment pages |
| 6 | `Free Tickets` | `/organizer/free-tickets` | `free_tickets` | Dedicated Complimentary Allocations workspace (`/organizer/free-tickets` + `/organizer/tickets/allocations/create` & `/:id/edit`), strictly recipient-scoped for `Sub Admin` |
| 7 | `Settings` | `/organizer/profile` | `profile` or `organization_setup` | `Account & Security` (password management, sign out), embedded `Organization Profile` (`?tab=organization`, with interactive Logo Image Cropper), and embedded `Notifications` (`?tab=notifications`) |

All standalone legacy routes (`/organizer/assignments`, `/organizer/orders`, `/organizer/notifications`, `/organizer/organizations/create`, `/organizer/scanner`, `/organizer/tickets/complimentary*`) remain mounted and protected in [`OrganizerRoutes.tsx`](../src/app/organizer/OrganizerRoutes.tsx) so deep links and bookmarks continue to resolve cleanly.

---

## 3. Files Modified & Reused Components

- [`src/app/organizer/OrganizerShell.tsx`](../src/app/organizer/OrganizerShell.tsx): Exact 7-item navigation, `WORKSPACE` & `ACCOUNT` labels, `Ticketwale Operations › ...` topbar breadcrumb, compact account pill.
- [`src/app/organizer/OrganizerRoutes.tsx`](../src/app/organizer/OrganizerRoutes.tsx): Added `/organizer/free-tickets` route while preserving all CRUD & legacy routes.
- [`src/features/organizer/dashboard/OrganizerDashboardPage.tsx`](../src/features/organizer/dashboard/OrganizerDashboardPage.tsx): Compact 4-KPI row, `Quick actions` strip, searchable/tabbed `Events` `DataTable`, and Sub Admin operational shortcuts.
- [`src/features/organizer/events/OrganizerEventsPage.tsx`](../src/features/organizer/events/OrganizerEventsPage.tsx): Responsive 2-column Event Card grid (`MotionCard`), semantic status pills (`StatusBadge` + `resolveModuleStatus`), publish/draft toggle, inline booking lock & zone-requirement messaging, password-confirmed Delete modal (`AlertDialog` + `MotionModalContent`).
- [`src/features/organizer/tickets/OrganizerTicketsPage.tsx`](../src/features/organizer/tickets/OrganizerTicketsPage.tsx), [`OrganizerOrdersPage.tsx`](../src/features/organizer/orders/OrganizerOrdersPage.tsx), [`TeamManagementPage.tsx`](../src/features/organizer/members/TeamManagementPage.tsx), [`StaffAssignmentPage.tsx`](../src/features/organizer/assignments/StaffAssignmentPage.tsx), [`OrganizerProfilePage.tsx`](../src/features/organizer/profile/OrganizerProfilePage.tsx), [`OrganizationSetupPage.tsx`](../src/features/organizer/organization/OrganizationSetupPage.tsx), [`OrganizerNotificationsPage.tsx`](../src/features/organizer/notifications/OrganizerNotificationsPage.tsx): Added `embedded` integration tabs without duplicating shared UI primitives.
- [`src/features/organizer/data/organizerDevFixtures.ts`](../src/features/organizer/data/organizerDevFixtures.ts): Synced `ticketsSold` & `totalCapacity` aggregations on `GET /event/getAll` across configured zones.
- [`src/styles/app.css`](../src/styles/app.css): Added `.tw-dash-kpi-*`, `.tw-quick-actions-*`, `.tw-events-card-grid`, `.tw-event-mgmt-card`, and responsive breakpoints.

---

## 4. Verification Summary

- `npm.cmd run typecheck` (`tsc --noEmit`) — passed (`exit code 0`).
- `npm.cmd test` (`vitest run`) — `18` test files passed, `79` tests passed (`0` failures), verifying exact 7-item sidebar ordering, role restrictions, Dashboard KPIs/Quick Actions/Events table, and 2-column Events card workflows (`All`/`Published`/`Draft` counts, venue/city search, lock/zone messages, publish dispatch, consolidated Team/Settings tabs).
- `npm.cmd run build` (`tsc -b && vite build`) — production bundle built cleanly.
