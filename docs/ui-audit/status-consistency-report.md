# Status Consistency Audit Report

## 1. Key Defects Discovered & Fixed
1. **Event Status Collision (`Upcoming` vs `Ongoing` vs `Completed`):**
   - `src/utils/statusTone.ts` previously placed both `Upcoming` and `Ongoing` in `INFO_TERMS` (both rendered Blue), and treated Event `Completed` as `success` (Green).
   - `DashboardPage.tsx` also hardcoded an inline ternary (`r.status === 'Ongoing' ? 'success' : ... : 'info'`) that rendered `Completed` events Blue instead of Neutral Grey.
   - **Resolution:** Created [src/config/statusRegistry.ts](src/config/statusRegistry.ts) where Event `Upcoming` = Blue (`info`), `Ongoing` & `Published` = Green (`success`), `Completed` & `Draft` = Neutral Grey (`neutral`), `Paused` = Amber (`warning`), and `Cancelled` = Red (`danger`).
2. **Hardcoded Inline Badge Overrides Removed:**
   - [DashboardPage.tsx](src/pages/DashboardPage.tsx), [EventsPage.tsx](src/pages/EventsPage.tsx), [OrganizationsPage.tsx](src/pages/OrganizationsPage.tsx), [TicketsInventoryPage.tsx](src/pages/TicketsInventoryPage.tsx), [ReportsExportsPage.tsx](src/pages/ReportsExportsPage.tsx), and [SupportChatsPage.tsx](src/pages/SupportChatsPage.tsx) now delegate through `resolveStatusTone(value, module)`.
   - Fixed `OrganizationsPage.tsx` bookings tab where `bookingStatus` was hardcoded to `'info'` (making Confirmed bookings Blue instead of Green) and failed payments fell back to `'warning'`.
   - Fixed `TicketsInventoryPage.tsx` inventory status where `Sold Out`, `Low Inventory`, and `Active` were hardcoded to `'info'`.
   - Fixed `ReportsExportsPage.tsx` report statuses so `Processing` = Blue (`info`) and `Expired` = Red (`danger`).

## 2. Verification Results
- Automated registry suite added at `src/tests/statusRegistry.test.ts`.
- Verified non-color shape markers in `StatusBadge.tsx` alongside readable labels across Light theme tokens.
