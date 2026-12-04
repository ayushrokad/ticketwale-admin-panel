# Dashboard Acceptance Criteria & 119-Metric Review Checklist (`dashboard-acceptance-criteria.md`)

**Status:** Review Gate Checklist (Must Be Approved Before Designing Dashboard UI)

---

## 1. Part K Master Acceptance Criteria (14 Mandatory Gates)
Dashboard specification is complete and ready for UI design ONLY when every item below holds:
1. Every important business metric has a documented definition ([dashboard-kpi-dictionary.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/dashboard/dashboard-kpi-dictionary.md)).
2. Financial metrics clearly distinguish **Platform Collection (Model A)** and **Organizer Collection (Model B)** ([hybrid-financial-model-specification.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/dashboard/hybrid-financial-model-specification.md)).
3. `GMV`, `Platform-Collected Cash`, `Organizer-Collected Value`, `Platform Revenue`, `Commission Receivable`, `Organizer Net Payable`, `Completed Refunds`, and `Completed Payouts` remain strictly separate concepts.
4. Zero double counting occurs across collection models.
5. Every dashboard section, card, table, and alert has a complete information and interaction spec ([dashboard-widget-specification.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/dashboard/dashboard-widget-specification.md)).
6. Every metric carries an explicit data availability classification ([dashboard-data-availability-matrix.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/dashboard/dashboard-data-availability-matrix.md)).
7. Every chart has a documented purpose, palette assignment, non-color distinctions, and source ([dashboard-chart-inventory.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/dashboard/dashboard-chart-inventory.md)).
8. All 11 global filters, cascading behavior, compatibility rules, and period comparisons are documented ([dashboard-filter-specification.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/dashboard/dashboard-filter-specification.md)).
9. Unavailable metrics are flagged as `Pending Backend` / `Business Decision Required` (never `0`).
10. All backend dependencies (`Orders`, `Scan History`, `Payment Verification`, `Notifications`, `Refunds`, `Ledger/Settlements`) are explicitly surfaced.
11. RBAC permission scoping, PII masking, zero internal ID exposure, and audit logging are specified.
12. Responsive layouts (`1280/1440/1480/720px`) and WCAG AA accessibility strictly follow the approved Master Design System (`tokens.css`, `components.css`, `Google Sans Flex`).
13. All illustrative figures in specs/previews are explicitly labeled synthetic.
14. Owner signs off on the **3 Review Gates** below before Dashboard UI design begins.

---

## 2. Three-Gate Dashboard Specification Review

| Gate | Review Focus | Checklist Verification | Owner Status |
| :---: | :--- | :--- | :---: |
| **Gate A** | **KPI Review** | Are all 119 metrics accounted for, accurately defined, and strictly separated across Hybrid Model A & B? | Pending Owner Review |
| **Gate B** | **Widget Review** | Do the 12 sections, 9 layout bands, 6 summary tables, 20 charts, filters, and zero-approval rules match operations? | Pending Owner Review |
| **Gate C** | **Data Review** | Does every metric have a verified source or honest `Pending Backend` / `Business Decision Required` tag? | Pending Owner Review |

---

## 3. Complete 119-Item Dashboard Metric Inventory Verification (`119/119` Mapped in KPI Dictionary)

*Note: Checkboxes represent specification inclusion for Owner Review — NOT backend availability.*

1. **Executive KPIs (`8/8` specified):** `[x]` GMV · `[x]` Platform revenue · `[x]` Bookings · `[x]` Tickets sold · `[x]` Organizations · `[x]` Active events · `[x]` Customers · `[x]` Today's check-ins
2. **Financial (`14/14` specified):** `[x]` Gross booking value · `[x]` Collected cash (Model A & B) · `[x]` Commission · `[x]` Fees · `[x]` Gateway charges · `[x]` Tax · `[x]` Discounts · `[x]` Organizer payable · `[x]` Organizer balance · `[x]` Payouts · `[x]` Refunds · `[x]` Net revenue · `[x]` AOV · `[x]` Payment success rate
3. **Bookings & Sales (`12/12` specified):** `[x]` Booking attempts · `[x]` Confirmed bookings · `[x]` Pending bookings · `[x]` Failed bookings · `[x]` Cancelled bookings · `[x]` Refunded bookings · `[x]` Partial refunds · `[x]` Conversion rate · `[x]` Payment abandonment · `[x]` Sales by event · `[x]` Sales by category · `[x]` Sales by geography
4. **Tickets & Inventory (`14/14` specified):** `[x]` Capacity · `[x]` Sold · `[x]` Available · `[x]` Reserved · `[x]` Free tickets · `[x]` Issued tickets · `[x]` Cancelled tickets · `[x]` Refunded tickets · `[x]` Sell-through · `[x]` Inventory utilization · `[x]` Average ticket price · `[x]` Low inventory · `[x]` Sold out · `[x]` Inventory anomalies (incl. negative availability warning)
5. **Organizations & Events (`16/16` specified):** `[x]` Total organizations · `[x]` Active organizations · `[x]` New organizations · `[x]` Organizations with no events · `[x]` Events per organization · `[x]` Organization GMV · `[x]` Organization ranking · `[x]` Total events · `[x]` Published events · `[x]` Draft events · `[x]` Upcoming events · `[x]` Completed events · `[x]` Cancelled events · `[x]` Events by category · `[x]` Event performance · `[x]` Event capacity
6. **Customers (`12/12` specified):** `[x]` Total customers · `[x]` New customers · `[x]` Active customers · `[x]` Repeat customers · `[x]` First-time buyers · `[x]` Returning buyers · `[x]` Customer growth · `[x]` Repeat rate · `[x]` Lifetime value · `[x]` Average customer spend · `[x]` Customer geography · `[x]` Customer retention
7. **Gate Operations (`15/15` specified):** `[x]` Total check-ins · `[x]` Check-in rate · `[x]` Remaining attendees · `[x]` Check-ins by event · `[x]` Check-ins by zone · `[x]` Check-ins by time · `[x]` Check-ins by gate · `[x]` Scan attempts · `[x]` Successful scans · `[x]` Duplicate scans · `[x]` Invalid scans · `[x]` Wrong-event scans · `[x]` Expired scans · `[x]` Offline scans · `[x]` Gate staff activity
8. **Payments & Settlement (`16/16` specified):** `[x]` Successful payments · `[x]` Failed payments · `[x]` Pending payments · `[x]` Payment method mix · `[x]` Gateway success rate · `[x]` Payment exceptions · `[x]` Unreconciled transactions · `[x]` Refund requests · `[x]` Pending refunds · `[x]` Completed refunds · `[x]` Failed refunds · `[x]` Refund processing time · `[x]` Pending payouts · `[x]` Completed payouts · `[x]` Failed payouts · `[x]` Settlement mismatches
9. **Monitoring & Alerts (`12/12` specified):** `[x]` API availability · `[x]` API error rate · `[x]` Response time · `[x]` Failed background jobs · `[x]` Integration status · `[x]` Database health · `[x]` Security alerts · `[x]` Inventory alerts · `[x]` Payment alerts · `[x]` Refund alerts · `[x]` Payout alerts · `[x]` Unusual scan activity
