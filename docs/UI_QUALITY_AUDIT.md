# Ticketwale Admin Panel — UI Quality, Semantic Status & Navigation Audit

## 1. Executive Summary

This audit reviewed every shared UI primitive, CSS design token, status mapping, destructive trigger, navigation destination, and ticket/complimentary workflow across all four authenticated roles: **Super Admin**, **Organizer**, **Admin**, and **Sub Admin** (plus **Gate Staff** scanner/inventory views).

Three structural inconsistencies were identified and targeted for correction:
1. **Semantic Status Color Overlaps:** `Ongoing` (live events) shared `success` green with `Published` (publication state), and `Paused` / `Warning` / `Low Inventory` / `Partially Returned` shared `warning` amber with `Pending` awaiting-action states.
2. **Destructive Action Hierarchy Gaps:** Several secondary destructive triggers across tables and detail views used generic `tertiary` or solid `destructive` styling instead of clear red border/text differentiation reserved for irreversible intent vs confirmation modals.
3. **Fragmented Complimentary Tickets Navigation:** Organizer, Admin, and Sub Admin panels exposed a standalone `Complimentary` sidebar item and route (`/organizer/tickets/complimentary`) alongside `Tickets & Inventory`, duplicating ticket operations instead of integrating Complimentary Allocations directly inside `Tickets & Inventory` (matching Super Admin's unified pattern).

---

## 2. Semantic Status Color Audit & Corrections

### Audited Status Matrix

| Category | Status | Previous Tone | Updated Tone | Visual Shape Marker | Semantic Meaning |
| --- | --- | --- | --- | --- | --- |
| Events | `Upcoming` | `info` (Blue) | `info` (Blue `#1D4ED8`) | Filled Circle | Scheduled, not yet started |
| Events | `Ongoing` / `In Progress` | `success` (Green) | **`teal`** (`#0F766E`) | **Live Bullseye Ring** | Currently active/live; distinct from `Published` and `Upcoming` |
| Events | `Published` | `success` (Green) | `success` (Green `#16A34A`) | Filled Circle | Published and live to buyers |
| Events | `Draft` / `Completed` | `neutral` (Grey) | `neutral` (Grey `#525866`) | Horizontal Dash | Unpublished or finished historical state |
| Events | `Paused` | `warning` (Amber) | **`orange`** (`#C2410C`) | **Warning Triangle** | Temporarily halted; needs attention |
| Events | `Cancelled` | `danger` (Red) | `danger` (Red `#DC2626`) | Rotated Diamond | Permanently cancelled |
| Tickets / Inventory | `Low Inventory` / `Reserved` / `Partially Returned` | `warning` (Amber) | **`orange`** (`#C2410C`) | **Warning Triangle** | Inventory/allocation risk threshold or partial hold |
| Tickets / Gate | `Active` / `Valid` / `Checked In` | `success` (Green) | `success` (Green) | Filled Circle | Healthy active inventory or verified entry |
| Finance / Alerts | `Pending` / `Needs Config` | `warning` (Amber) | `warning` (Amber `#B45309`) | Open Ring | Awaiting verification/approval/action |
| Alerts / Ops | `Warning` | `warning` (Amber) | **`orange`** (`#C2410C`) | **Warning Triangle** | Operational warning below Critical severity |
| Finance / Orders | `Failed` / `Rejected` / `Disputed` / `Sold Out` | `danger` (Red) | `danger` (Red) | Rotated Diamond | Failure, rejection, critical block, or exhausted capacity |

**Single Source of Truth:**
- CSS tokens in `design-system/tokens.css` (`--status-teal-*`, `--status-orange-*`) & classes in `design-system/components.css` (`.tw-pill-teal`, `.tw-pill-orange`).
- Typed registry metadata in `src/constants/statusColors.ts` (`StatusTone`, `SEMANTIC_STATUS_COLORS`), `src/config/statusRegistry.ts` (`STATUS_REGISTRY`, `resolveModuleStatus`), and `src/components/ui/StatusBadge.tsx`.

---

## 3. Destructive Action & Button Hierarchy Audit

### Standard Enforced
1. **Primary Confirmation CTAs** inside `<ConfirmDialog>` and delete `<Modal>` dialogs (`Confirm Delete`, `Delete Event`, `Delete Zone`, `Delete Account`, `Remove Assignment`, `Revert Allocation`) remain **solid red** (`variant="destructive"` -> `.tw-btn-destructive`).
2. **Secondary / Table / Inline Destructive Triggers** (`Delete`, `Remove`, `Revoke Sessions`, `Revert Entire Remaining Balance`) use **red text + red border + subtle hover tint** (`variant="destructive-outline"` -> `.tw-btn-destructive-outline`).

### Audited Components Updated
- `src/components/ui/Button.tsx` + `design-system/components.css` (`.tw-btn-destructive-outline`, `DestructiveOutlineButton`)
- `src/pages/PlatformTeamPage.tsx` (`Revoke Sessions`)
- `src/pages/ReportsExportsPage.tsx` (table & card `Delete report` actions)
- `src/features/organizer/events/EventDetailsPage.tsx` (`Delete Event` header trigger)
- `src/features/organizer/zones/ZonesSection.tsx` (table & card `Delete` zone triggers)
- `src/features/organizer/zones/CreateEditZonePage.tsx` (`Remove` category trigger)
- `src/features/organizer/assignments/StaffAssignmentPage.tsx` (table & card `Remove` assignment triggers)
- `src/features/organizer/members/ManageTeamMemberPage.tsx` (`Delete Member Account` trigger)
- `src/features/organizer/free-tickets/CreateEditComplimentaryPage.tsx` (`Revert Entire Remaining Balance` trigger)

---

## 4. Complimentary Tickets Integration & Role Scoping Audit

| Role | Before | After |
| --- | --- | --- |
| **Organizer** | Separate sidebar `Complimentary` nav item + `/organizer/tickets/complimentary` page | Unified inside `Tickets & Inventory` (`Ticket Inventory`, `Zone Availability`, `Complimentary Allocations` via `?tab=complimentary`); dedicated `/organizer/tickets/allocations/create` & `/:allocationId/edit` pages |
| **Admin** | Same duplicate sidebar item & standalone page | Unified inside `Tickets & Inventory` with create (`Assign Free Tickets`) & partial return controls |
| **Sub Admin** | Separate `Complimentary` sidebar link | Single `Tickets & Inventory` sidebar link opening scoped `Complimentary Allocations` view showing **only** passes assigned to their email + `Return Balance` action; `Ticket Inventory`, `Zone Availability`, and `Assign Free Tickets` remain restricted |
| **Gate Staff** | Only `Ticket Inventory` | `Tickets & Inventory` with `Ticket Inventory` & `Zone Availability` (no Complimentary tab) |
| **Super Admin** | Already integrated tab in `TicketsInventoryPage.tsx` | Updated `syncScope` pill to use `resolveStatusTone(r.syncScope, 'ticket')` (`orange`) cleanly |
