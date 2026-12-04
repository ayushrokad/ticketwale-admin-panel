# Complete Cross-Page Status Inventory (Second-Pass Audit)

This inventory documents the root-cause findings across **all 16 pages**, detail drawers, tabs, and data adapters after inspecting screenshots showing `Ongoing` rendering **Blue** on Organization → Events and **Green** on Events.

## 1. Why the Previous Fix Missed Certain Locations
1. **`OrganizationsPage.tsx` (line 404 — `Organization -> Events` tab):** Hardcoded `<StatusBadge tone="info" label={r.status} />`, causing `Ongoing`, `Completed`, `Published`, `Cancelled`, and `Upcoming` events inside an organization profile to ALL render **Blue (`info`)** instead of using `resolveStatusTone(r.status, 'event')`. Additionally, `localPreviewDataset.ts` did not supply the `date` property on `/organizations/:orgId/events`, leaving the Date column empty.
2. **`EventsPage.tsx` (lines 343, 372, 394 — Event Detail View):**
   - Overview card used un-scoped `resolveStatusTone(selectedEvent.status)` instead of `'event'` (`Completed` rendered green instead of neutral grey).
   - Zone status (`z.status`) hardcoded `z.available < 0 ? 'danger' : 'info'` (`Sold Out` and `Low Inventory` rendered blue).
   - Ticket Category status (`c.status`) hardcoded `tone="info"` (`Sold Out` and `On Sale` both rendered blue).
   - Publication state (`Published` vs `Draft`) was not separated from lifecycle state (`Ongoing`/`Upcoming`) in Event Detail Overview.
3. **`GateOperationsPage.tsx` (lines 111–120, 261):** Used a separate local `scanTone()` helper and hardcoded `<StatusBadge tone="info" label={selectedStaff.accountStatus} />` in the Gate Staff detail drawer.
4. **`FinancialManagementPage.tsx` (lines 258–332):** Contained 7 inline status ternaries for transactions, collection models, commission rules, refunds (`Processing` rendered Amber instead of Blue), payouts, settlements, and reconciliation.

## 2. Full Entity & Module Status Mapping

Every location across all 16 modules now resolves exclusively through [src/config/statusRegistry.ts](../../src/config/statusRegistry.ts) via `resolveStatusTone(value, module)`:
- **Events (`event`):** `Upcoming` (`info`/Blue), `Ongoing` (`success`/Green), `Published` (`success`/Green), `Completed` (`neutral`/Grey), `Draft` (`neutral`/Grey), `Paused` (`warning`/Amber), `Cancelled` (`danger`/Red).
- **Tickets & Zones (`ticket`):** `Active` / `On Sale` / `Valid` / `Checked In` (`success`), `Low Inventory` / `Reserved` / `Paused` (`warning`), `Sold Out` / `* Anomaly` / `Cancelled` / `Refunded` (`danger`), `Closed` / `Not Checked In` / `Returned` (`neutral`).
- **Gate (`gate`):** `valid` / `Active` / `Assigned` (`success`), `used` (`warning`), `Unassigned` / `Inactive` (`neutral`), `invalid` / `cancelled` / `refunded` / `not-found` / `wrong-event` / `expired` / `Suspended` (`danger`).
- **Finance (`payment`, `refund`, `payout`, `settlement`):** `Verified Paid` / `Verified Captured` / `Completed` / `Approved` / `Settled` / `Matched` (`success`), `Processing` / `Scheduled` (`info`), `Pending` / `Pending Verification` / `Pending Gateway` / `Requested` / `In Review` (`warning`), `Failed` / `Rejected` / `Variance Flagged` (`danger`).
