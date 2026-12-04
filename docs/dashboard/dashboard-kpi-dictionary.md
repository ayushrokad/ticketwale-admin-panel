# Dashboard KPI Dictionary (`dashboard-kpi-dictionary.md`)

**Status:** Master Specification for Review (Pending C-level Rule Finalization & Backend Verification)  
**Inventory Coverage:** Covers **all 119 dashboard review checklist items** across 9 domains (Part B1–B9 + Part H 16-attribute standard).  
**Rule:** Do not display an unavailable KPI as `0`. Mark unavailable/unverified metrics as `Pending Backend` or `Pending Rule` states.

---

## Standard Metric Schema (Applied to Every KPI Below)
Every metric specification conforms to the 16 Part H governance attributes:
1. `Metric Name` · 2. `Business Definition` · 3. `Formula` · 4. `Currency / Unit` · 5. `Source Entity` · 6. `Source API / Aggregation` · 7. `Date Basis` · 8. `Timezone` · 9. `Collection Model` · 10. `Org/Event Scope` · 11. `Exclusions` · 12. `Refund/Cancel Treatment` · 13. `Update Frequency` · 14. `Freshness Indicator` · 15. `RBAC Permission` · 16. `Known Limitations / Status`.

### Global Dictionary Rules (Must Be Locked Before Production Implementation)
- **Date Basis:** Financial/booking KPIs filter by `payment_verified_at` (or `booking_confirmed_at` where specified); check-ins use `event_local_date` (`scanned_at` in venue timezone); event counts use `event_start_at` / lifecycle state.
- **Timezone:** Support venue/event-local timezone for check-ins; explicit configurable platform/admin timezone (with TZ indicator) for financial & booking rollups.
- **Currency:** Multi-currency safe (`currency`-grouped; never assume INR-only).
- **Exclusions:** Exclude test/internal/sandbox accounts when flagged; exclude unverified gateway callbacks (`Payment Initiated`/`Authorized` without server verification); complimentary (`₹0`) tickets are **excluded** from paid `Tickets Sold` and `GMV` and tracked separately under `Free Tickets Allocated`.
- **Comparison Rule:** Suppress `%` change whenever baseline period value is `0` or unavailable; show absolute delta alongside `%` for count metrics.

---

## B1. Executive KPIs (8 Primary Cards + 2 Extended Metrics)

| # | KPI | Definition & Formula | Currency / Unit | Date Basis | Collection Model | Exclusions / Refund Rule | Availability & RBAC |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Gross Merchandise Value (GMV)** | `Σ (ticket_unit_price × confirmed_qty)` across qualifying confirmed bookings | Currency (grouped) | Booking confirmed date | Consolidated (`Model A + Model B` if same item-value basis) | Excludes fees, taxes, discounts, free tickets, unverified payments. Policy on post-refund deduction must be finalized before live calc. | `PROPOSED` / `PENDING BACKEND` (Orders) · Super Admin, Finance, Ops |
| 2 | **Platform Revenue** | Recognized Ticketwale earnings (`Commission + Customer/Org Fees` per active rule version) | Currency (grouped) | Recognized revenue date | Separated & summed from Model A + Model B `rule_version_id` | Excludes organizer share and pass-through taxes | `BUSINESS DECISION REQUIRED` + `PROPOSED` · Super Admin, Finance |
| 3 | **Total Bookings** | `COUNT(DISTINCT booking_id)` where status = `Confirmed` | Integer count | Booking confirmed date | `All` (filterable A/B) | Excludes pending, failed, abandoned attempts | `PENDING BACKEND` (Orders API) · All authorized roles |
| 4 | **Tickets Sold** | `SUM(ticket_qty)` on confirmed paid bookings | Integer count | Booking confirmed date | `All` (filterable A/B) | Excludes complimentary (`free`) tickets and unconfirmed holds | `CONFIRMED IN DOCS` (Org/Event Analytics); global rollup `VERIFY` |
| 5 | **Total Organizations** *(+ Active Orgs)* | `COUNT(DISTINCT org_id)` registered *(Active = activity rule defined in B5)* | Integer count | Registration date / snapshot | N/A | Excludes deleted/test orgs | `VERIFY` (Org directory list API) |
| 6 | **Active Events** | `COUNT(DISTINCT event_id)` in active lifecycle (`Published` / `Upcoming` / `Ongoing`) | Integer count | Snapshot / event dates | `All` (filterable A/B) | Excludes `Draft`, `Completed`, `Cancelled` | `API IMPLEMENTED` (Event API); global rollup `VERIFY` |
| 7 | **Total Customers** *(+ New Customers)* | `COUNT(DISTINCT customer_id)` registered *(New = created in period)* | Integer count | Account created date | N/A | Excludes internal staff/test accounts | `VERIFY` (Customer API) |
| 8 | **Today's Check-ins** | `COUNT(DISTINCT ticket_id)` successfully validated today | Integer count | Event-local current day | `All` | Excludes failed/duplicate/wrong-event/expired attempts; backend-verified only | `CONFIRMED IN DOCS`; **Scan History `PENDING BACKEND`** |

---

## B2. Financial KPIs (26 Metrics — Strict Hybrid Separation)

*All financial KPIs retain `collection_model`, `rule_version_id`, gross/net flags, tax/commission/refund/settlement rules, and currency grouping.*

| Metric | Formula / Definition | Model Scope | Status |
| :--- | :--- | :--- | :--- |
| **Gross Booking Value** | Total qualifying booking value (`Item Value + Fees + Taxes`) before discount/refund deductions | Model A + B | `PROPOSED` / `PENDING BACKEND` |
| **GMV** | Qualifying confirmed booking item face value (`Σ price × qty`) | Model A + B | `PROPOSED` / `PENDING BACKEND` |
| **Platform-Collected Cash** | `SUM(captured_verified_amount)` processed via Ticketwale payment arrangement | **Model A Only** | `PENDING / VERIFY` (Payment Verif) |
| **Organizer-Collected Value** | `SUM(verified_organizer_collected_amount)` via organizer payment arrangement | **Model B Only** | `PROPOSED` / `VERIFY` |
| **Total Verified Collections** | `Platform-Collected Cash + Organizer-Collected Value` *(always displayed with A/B breakdown)* | Model A + B | `PROPOSED` |
| **Platform Revenue (Gross)** | Recognized earnings (`Commission Assessed + Applicable Service Fees`) | Model A + B | `BUSINESS DECISION REQUIRED` |
| **Commission Assessed** | Total Ticketwale commission calculated under active `rule_version_id` | Model A + B | `BUSINESS DECISION REQUIRED` |
| **Commission Collected** | Commission actually received/retained (`Model A retained + Model B settled`) | Model A + B | `PROPOSED` / `PENDING LEDGER` |
| **Commission Receivable** | `Commission Assessed - Commission Collected` owed by Model B organizers | **Model B** | `PROPOSED` / `PENDING LEDGER` |
| **Customer Service Fees** | Convenience/service fees charged to customers | Model A + B | `BUSINESS DECISION REQUIRED` |
| **Organizer Service Fees** | Platform fees billed to organizers | Model A + B | `BUSINESS DECISION REQUIRED` |
| **Gateway Charges** | Actual payment processor fees + tax on gateway charges | Model A (or shared B) | `VERIFY` (Gateway account data) |
| **Tax Collected** | Verified tax amounts (`GST/VAT`) categorized under active tax rule | Model A + B | `BUSINESS DECISION REQUIRED` |
| **Discounts** | `SUM(discount_amount)` applied via promo/coupon rules | Model A + B | `PROPOSED` / `PENDING BACKEND` |
| **Organizer Gross Payable** | Model A `GMV` share before commission/fees/withholding/refund deductions | **Model A** | `PROPOSED` / `PENDING LEDGER` |
| **Organizer Net Payable** | `Gross Payable - Commission - Org Fees - Taxes/TDS - Refund Deductions` | **Model A** | `PROPOSED` / `PENDING LEDGER` |
| **Organizer Balance (Available)** | `Organizer Net Payable - Holds/Reserves - Completed Payouts` (or net ledger balance) | Model A / Ledger | `PROPOSED` / `PENDING LEDGER` |
| **Refund Requests** | Count & value of customer/organizer refund requests submitted | Model A + B | `PENDING / VERIFY` |
| **Completed Refunds** | Count & value where gateway/reconciliation confirmed refund settled | Model A + B | `PENDING / VERIFY` |
| **Pending Refunds** | Refund requests awaiting approval or gateway confirmation | Model A + B | `PENDING / VERIFY` |
| **Failed Refunds** | Refund executions rejected by gateway/bank | Model A + B | `PENDING / VERIFY` |
| **Refund Rate** | `(Completed Refunded Value / Eligible Base Booking Value) × 100` *(or by count)* | Model A + B | `BUSINESS DECISION REQUIRED` |
| **Completed Payouts** | Count & value of disbursed, confirmed organizer bank payouts | **Model A** | `PROPOSED / VERIFY` |
| **Pending Payouts** | Payout batches approved/queued awaiting bank confirmation | **Model A** | `PROPOSED / VERIFY` |
| **Failed Payouts** | Payout executions failed/reversed by banking rail | **Model A** | `PROPOSED / VERIFY` |
| **Settlement Variance** | `Expected Settlement - Verified Gateway/Bank Settlement` | Model A + B | `PROPOSED` |
| **Net Platform Revenue** | `Platform Revenue - Gateway Charges - Ticketwale-absorbed Refunds/Promos` | Model A + B | `BUSINESS DECISION REQUIRED` |
| **Payment Success Rate** | `(Backend-Verified Captured Payments / Eligible Payment Attempts) × 100` | Model A + B | `PENDING / VERIFY` |
| **Average Order Value (AOV)** | `Qualifying Booking Value / Qualifying Confirmed Booking Count` | Model A + B | `PROPOSED` / `PENDING BACKEND` |

---

## B3. Booking & Sales KPIs (19 Metrics)
All booking KPIs are currently `PENDING BACKEND` (Orders API pending):
- **Status Counts:** `Booking Attempts` (all recorded attempts), `Confirmed Bookings`, `Pending Bookings` (awaiting payment verification), `Failed Bookings`, `Cancelled Bookings`, `Refunded Bookings` (full), `Partially Refunded Bookings`.
- **Rates & Unit Metrics:**
  - `Booking Growth (%)` = `((Current - Previous) / Previous) × 100` *(hidden if Previous = 0)*
  - `Booking Conversion Rate (%)` = `(Confirmed Qualifying Bookings / Eligible Booking Attempts) × 100`
  - `Payment Abandonment Rate (%)` = `(Uncompleted Expired Payment Attempts / Eligible Payment Attempts) × 100` *(expiry window must be documented)*
  - `Average Order Value (AOV)` & `Tickets per Booking` (`Confirmed Paid Tickets / Confirmed Bookings`)
- **Breakdowns:** `Sales by Event`, `Sales by Organizer`, `Sales by Ticket Category`, `Sales by Geography` (city/state), `Sales by Date` (daily/weekly/monthly), `Sales by Channel` *(only if reliable attribution exists)*, `Booking Value Distribution`, `Booking Status Distribution`.

---

## B4. Ticket & Inventory KPIs (17 Metrics)
*Existing Event Analytics covers Capacity, Sold, Available, Reserved, Free at event/zone level (`CONFIRMED IN DOCS`; global aggregation `VERIFY`).*
- **Counts:** `Total Ticket Capacity`, `Tickets Sold` (paid confirmed), `Tickets Reserved` (held in checkout locks), `Tickets Available` (authoritative backend figure), `Free Tickets Allocated` (complimentary; synchronized status `PENDING`), `Tickets Issued` (QR generated), `Tickets Cancelled`, `Tickets Refunded`.
- **Ratios & Value:** `Sell-Through Rate (%)` (`Sold / Applicable Saleable Capacity`), `Inventory Utilization (%)` (`(Sold + Reserved + Free if applicable) / Total Capacity`), `Average Ticket Price` (`Ticket Sales Value / Tickets Sold`), `Sales by Ticket Category`.
- **Risk / Anomaly Counters:** `Sold-Out Events` (remaining saleable = `0`), `Low-Inventory Events` (below configurable threshold, e.g., `< 10%` or `< N` tickets), **`Negative Available Inventory`** (must display raw backend value + Anomaly Warning — never auto-zeroed!), `Allocation Anomalies` (`Sold + Reserved + Free > Capacity`), `Complimentary Allocation & Return Activity`.

---

## B5. Organization & Event KPIs (30 Metrics — Zero Manual Approval Queues)
*Note: Approval Model is **None** — no draft/published approval queues or pending-approval counters.*
- **Organizations (12):** `Total Organizations`, `Active Organizations` *(activity rule to document: e.g., >=1 active event or booking in 90d)*, `New Organizations`, `Organizations with Active Events`, `Organizations without Events`, `Events per Organization`, `Organization Booking Value (GMV)`, `Organization Platform Revenue` (when rules confirmed), `Organization Ticket Sales`, `Organization Booking Growth`, `Organization Ranking`, `Organization Geographic Distribution` & `Category Distribution`, `Exceptional Activity / Inactivity Flags`.
- **Events (18):** `Total Events`, `Draft Events`, `Published Events`, `Upcoming Events`, `Ongoing Events`, `Completed Events`, `Cancelled Events`, `Events Created in Period`, `Events by Category`, `Events by Location (City/State)`, `Events by Organizer`, `Tickets Sold per Event`, `Event GMV`, `Event Booking Count`, `Event Capacity Utilization`, `Event Sell-Through`, `Events Approaching Capacity`, `Sold-Out Events`, `Events with Low Sales`.

---

## B6. Customer KPIs (14 Metrics)
*Status: `VERIFY` / `BUSINESS DECISION REQUIRED` for active, repeat, LTV, and retention cohort definitions.*
- `Registered Customers`, `New Customers`, `Active Customers` *(rule needed, e.g. login or booking within N days)*, `First-Time Buyers`, `Returning Buyers`, `Repeat Customers` (`>= 2` confirmed bookings), `Repeat Customer Rate` (`Repeat Customers / Qualifying Customers`), `Average Bookings per Customer`, `Average Customer Spend`, `Customer Lifetime Value (LTV)` *(window & gross/net definition required)*, `Customer Growth`, `Customer Geographic Distribution`, `Customer Event Category Preferences`, `Customer Retention / Cohorts`.

---

## B7. Gate & Operational KPIs (17 Metrics)
*Scanner states (`valid`, `invalid`, `used`, `wrong-event`, `expired`) confirmed in Scanner Figma Spec; **Scan History API is `PENDING BACKEND`**.*
- **Entry Counts:** `Total Check-ins`, `Today's Check-ins`, `Check-in Rate` (`Unique Successful Check-ins / Eligible Issued Tickets`), `Remaining Eligible Attendees` (`Issued - Checked-in`).
- **Breakdowns:** `Check-ins by Event`, `Check-ins by Zone`, `Check-ins by Time (Hourly)`, `Check-ins by Gate` *(if gate metadata exists)*.
- **Scan Integrity:** `Total Scan Attempts`, `Successful Scans`, `Duplicate Scans` (`used`), `Invalid Scans` (`invalid`), `Wrong-Event Scans` (`wrong-event`), `Expired Ticket Scans` (`expired`), `Offline Scans` *(if supported)*, `Gate Staff Activity`, `Gate Assignment Coverage`. *(Mandatory: never count raw scan attempts as successful check-ins.)*

---

## B8. Payment, Refund & Settlement KPIs (28 Metrics)
- **Payment Monitoring (10):** `Successful Payments` (count & value), `Failed Payments` (count & value), `Pending Payments` (awaiting verification), `Payment Success Rate`, `Payment Failure Rate`, `Payment Method Distribution` (UPI/Card/Netbanking/Wallet), `Payment Provider Distribution`, `Gateway-wise Success Rate`, `Payment Processing Exceptions`, `Unreconciled Transactions`.
- **Refund Monitoring (9):** `Refund Requests`, `Pending Refunds`, `Completed Refunds`, `Failed Refunds`, `Refund Value Pending`, `Refund Value Completed`, `Average Refund Processing Time`, `Refund Rate`, `Refund Exceptions`.
- **Settlement Monitoring (9):** `Organizer Net Payable`, `Outstanding Commission Receivable`, `Payouts Pending`, `Payouts Completed`, `Payouts Failed`, `Settlement Mismatches`, `Unreconciled Ledger Records`, `Gateway-to-Ledger Variance`, `Organizer Outstanding Balances`.

---

## B9. System & Security KPIs (12 Metrics)
*Status: `PROPOSED` — must never display simulated healthy uptime or fake response times when unmonitored.*
- `API Availability (%)`, `API Error Rate (%)`, `API Response Time (p50/p95)`, `Failed Background Jobs`, `Integration Status` (Gateway / Email / SMS / Push), `Database Health` *(where monitored)*, `Security Alerts`, `Suspicious Payment Alerts`, `Inventory Anomalies`, `Unusual Scan Activity`, `Failed Payout Alerts`, `Failed Refund Alerts`.
