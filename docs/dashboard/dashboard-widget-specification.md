# Dashboard Widget Specification (`dashboard-widget-specification.md`)

**Status:** Specification for Review (No UI/Code Drawn Yet)  
**Design System Compliance:** Uses `tokens.css` & `components.css` (`Google Sans Flex`, neutral stepped surfaces without default card borders, Option B CTA max 1/view, borderless status pills with distinct markers, `12px` text floor, `Chart / Data table` toggle).

---

## 1. Dashboard Section Order (12 IA Sections / 9 Layout Bands)

1. **Global Header & Filter Bar (Section 01):** Title (`Platform Overview`), short description, cascading filters ([dashboard-filter-specification.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/dashboard/dashboard-filter-specification.md)), applied-filter chips, `Refresh`, `Last updated`, RBAC-gated `Export` (single primary action if designated, or secondary neutral).
2. **Row 1 — Primary Executive KPIs (Section 02a):** `GMV` · `Platform Revenue` · `Total Bookings` · `Tickets Sold`.
3. **Row 2 — Platform Scale KPIs (Section 02b):** `Total Organizations` · `Active Events` · `Total Customers` · `Today's Check-ins`.
   - *Every KPI card includes:* current value (`tabular-nums`), previous equivalent period delta (absolute + `%`, suppressed if baseline = `0`), trend arrow/label, `(?)` calculation definition tooltip, freshness badge, and drill-down link (`→`).
4. **Row 3 — Financial Performance & Hybrid Views (Section 03):**
   - **Widget 3A — Financial Performance Trend Chart:** Multi-series non-stacked line chart (`GMV`, `Platform-Collected Cash`, `Organizer-Collected Value`, `Platform Revenue`) + `Data table` toggle.
   - **Widget 3B — Collection Model Comparison Card:** Side-by-side verified totals for `Platform Collection (Model A)` vs `Organizer Collection (Model B)` + event configuration distribution.
   - **Widget 3C — Platform Financial Position Card:** Four cleanly separated balances — `Recognized Platform Revenue`, `Commission Receivable`, `Organizer Net Payable`, `Outstanding Settlement` + drill-down links to Financial Ledger & Balances.
   - **Widget 3D — Financial Summary Strip:** `Commission Assessed`, `Commission Collected`, `Completed Refunds`, `Pending Refunds`, `Completed Payouts`, `Pending Payouts`, `Gateway Charges`, `Tax Collected`, `Discounts`, `Net Platform Revenue` (each respecting availability state).
5. **Row 4 — Booking & Ticket Performance (Sections 04 & 05):**
   - **Widget 4A — Booking Status & Volume Panel:** Status breakdown (`Confirmed`, `Pending`, `Failed`, `Cancelled`, `Refunded`, `Partial Refund`), `Conversion Rate`, `AOV`, `Tickets/Booking` + Booking Status Distribution chart.
   - **Widget 4B — Ticket & Inventory Health Panel:** `Total Capacity`, `Sold`, `Available`, `Reserved`, `Free (Complimentary)`, `Sell-through %` + Sold vs Available chart + **Inventory Anomaly Callouts** (`Low Inventory`, `Sold Out`, and explicit warning for **`Negative Available Inventory`** — never auto-zeroed).
6. **Row 5 — Business Performance: Top Organizations & Top Events (Section 06):**
   - **Widget 5A — Top Organizations Table:** `Organization`, `Events`, `Bookings`, `Tickets Sold`, `GMV`, `Platform Revenue` *(when defined)*, `Growth %` + link to Organization Directory *(no approval queue)*.
   - **Widget 5B — Top Events Table:** `Event`, `Organizer`, `Date`, `Status` (borderless pill: `Published`, `Upcoming`, `Ongoing`, `Draft`, `Completed`, `Cancelled`), `Tickets Sold`, `Capacity`, `Sell-Through %`, `Booking Value` + link to All Events.
7. **Row 6 — Customer & Geographic Insights (Section 07):**
   - **Widget 6A — Customer Growth & Mix:** `New Customers`, `First-time vs Returning Buyers`, `Repeat Customer Rate`, `Category Preferences`.
   - **Widget 6B — Geographic Distribution:** City/State booking distribution (links to detailed Geographic Analytics; cohort/LTV remain in Analytics module).
8. **Row 7 — Gate & Operational Performance (Section 08):**
   - **Widget 7A — Live Check-in & Scan Summary:** `Today's Check-ins`, `Check-in Rate`, `Remaining Eligible Attendees`, `Check-ins by Time`, `Check-ins by Event`, and `Scan Outcomes` (`Successful`, `Duplicate [used]`, `Invalid`, `Wrong-event`, `Expired`).
   - *Mandatory Fallback:* Displays clear `Scan History API Pending` state until scanner backend is wired.
9. **Row 8 — Payment/Refund/Settlement Monitoring + Recent Activity & Summary Tables (Sections 09 & 10):**
   - **Widget 8A — Payment, Refund & Settlement Exception Monitor:** Payment success/failure & gateway breakdown, Refund queue summary, Payout queue & Settlement variance/unreconciled records.
   - **Widget 8B — Tabbed Summary Tables (`Recent Bookings` | `Recent Transactions` | `Recent Refunds` | `Recent Payouts`):**
     - `Recent Bookings`: `Booking Ref` (mono), `Customer` *(masked)*, `Event`, `Qty`, `Value`, `Payment Status` (`Pending Verification` amber until backend verified), `Time`.
     - `Recent Transactions`: `TXN Ref`, `Booking Ref`, `Collection Model`, `Provider`, `Amount`, `Status`, `Time`.
     - `Recent Refunds`: `Refund Ref`, `Booking`, `Customer` *(masked)*, `Amount`, `Status`, `Timestamp`.
     - `Recent Payouts`: `Payout Ref`, `Organizer`, `Amount`, `Status`, `Settlement Date`.
     - *Security Rule:* Mask PII/payment tokens; **never expose internal database IDs**.
   - **Widget 8C — Recent Platform Activity Feed:** Chronological stream (`Org Created`, `Event Created/Published`, `Customer Registered`, `Booking Confirmed`, `Payment Completed/Failed`, `Refund Completed`, `Payout Completed`, `Ticket Allocation Changed`, `Staff/Role Changed`, `Admin Action`) showing timestamp, type, linked record, and actor (RBAC-filtered).
10. **Row 9 — Alerts, System Health & Quick Actions (Sections 11 & 12):**
    - **Widget 9A — Alerts & Exceptions Panel:** Severity badge (`Critical` diamond marker / `Warning` ring / `Info`), description, detection time, affected entity, suggested investigation link, current status (`Payment failure spike`, `Refund/Payout failure`, `Settlement mismatch`, `Negative inventory`, `Unusual scan rejection`, `API/Job/Integration/Security alerts` — zero invented automated alerts until rules exist).
    - **Widget 9B — System Health Indicators:** `API Availability`, `Error Rate`, `Response Time`, `Background Jobs`, `Integration Connectivity`, `DB Health`, `Last Sync` — **strictly shows `Monitoring Not Connected` instead of simulated uptime** when unimplemented.
    - **Widget 9C — Quick Actions Strip (RBAC-Scoped):** Shortcuts to `Organizations`, `Events`, `Customers`, `Bookings & Orders`, `Transactions`, `Refunds`, `Payouts`, `Team`, `Roles & Permissions`, `Support Inbox`, `Audit Logs`, `System Alerts` (**zero mandatory approval shortcuts**).

---

## 2. Out-of-Scope Items Kept in Dedicated Modules (Section 17)
Excluded from main overview to preserve clarity (accessible via drill-down): detailed organizer financial statements, full TXN-level reconciliation workspace, individual customer lifetime timelines, event-zone seat/tier breakdowns, individual gate staff scorecards, full gateway diagnostics, raw audit logs, risk case investigations, and custom report builder.

---

## 3. Mandatory 12 Widget & Page States (Part I)
Every widget operates independently (isolated error boundary — one widget failing never blanks the dashboard) and must define:
1. `Initial Loading` (skeleton shimmer matching card height)
2. `Loaded` (real backend verified data)
3. `Empty` (new platform with zero records + contextual guidance)
4. `No Matching Filters` (`0` records for current filters + `Clear all filters` CTA)
5. `Refreshing` (subtle non-blocking spinner + updated timestamp on completion)
6. `Partial Data` (some series/widgets ready while others show unavailable/pending badge)
7. `API Error` (non-blocking inline error message + `Retry widget` button)
8. `Offline` (top warning indicator + paused live refresh)
9. `Stale Data` (explicit `Data from HH:MM` warning when cache TTL exceeded)
10. `Permission Denied` (RBAC-masked `••••` or clean restricted notice without breaking grid)
11. `Source Unavailable` (`Pending Backend` / `Pending Financial Rule` badge — **never `0`**)
12. `Exporting` (progress state + audit-logged download completion/failure toast)
