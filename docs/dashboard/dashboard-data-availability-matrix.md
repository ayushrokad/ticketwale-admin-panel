# Dashboard Data Availability Matrix (`dashboard-data-availability-matrix.md`)

**Status:** Specification Audit — Maps All 39 Data Domains & 119 Checklist Metrics  
**Rule:** Zero endpoints or live data sources are fabricated. Unavailable data renders explicit `Source Unavailable` / `Pending Backend` states rather than `0` or synthetic numbers.

---

## 1. Classification Key (Part G)
- `CONFIRMED IN DOCUMENTATION` — Explicitly documented in existing Ticketwale specs.
- `API IMPLEMENTED` — Existing source identifies a working API-backed endpoint/screen.
- `PENDING BACKEND` — Existing documentation explicitly identifies API/logic as pending.
- `VERIFY` — Source exists, but schema, global aggregation, or RBAC scope needs technical inspection.
- `PROPOSED` — New Super Admin capability or cross-platform aggregation requirement.
- `BUSINESS DECISION REQUIRED` — Metric or workflow cannot be computed until financial/business policy rules are confirmed.

---

## 2. Master Data Availability Matrix

| Data Area | Existing Evidence | Super Admin Requirement | Status Classification | Dashboard Fallback Behavior |
| :--- | :--- | :--- | :--- | :--- |
| **Organizer dashboard metrics** | Revenue, tickets sold, active events, today's check-ins | Platform-wide aggregation | `API IMPLEMENTED`; aggregation `VERIFY` | Show `Pending Global Rollup` until verified |
| **Event directory** | Live event API | Global event listing | `API IMPLEMENTED`; scope `VERIFY` | Verify Super Admin cross-org scope |
| **Event details** | Live event detail API | Global event details | `API IMPLEMENTED`; permission scope `VERIFY` | Verify cross-org auth token |
| **Zones** | Live zone APIs | Global inventory | `API IMPLEMENTED`; aggregation `VERIFY` | Roll up per active event |
| **Ticket categories** | Zone/category docs | Global ticket category analytics | `CONFIRMED IN DOCUMENTATION` / `VERIFY` | Roll up by category name/tier |
| **Event analytics** | Events, zones, capacity, sold, available, reserved, free | Global event analytics | `CONFIRMED IN DOCUMENTATION`; aggregation `VERIFY` | Preserve raw negative availability w/ warning |
| **Organization directory** | Org creation & lookup | Global organization directory | `CONFIRMED IN DOCUMENTATION`; list API `VERIFY` | Paginated org search needed |
| **Organization performance** | Organizer analytics | Cross-organization comparison | `API IMPLEMENTED`; aggregation `VERIFY` | Sortable ranking endpoint needed |
| **Customers** | Customer booking & profile flows | Global customer directory & insights | `VERIFY` | Confirm customer account query API |
| **Orders** | Documented as API pending | Global orders & booking analytics | `PENDING BACKEND` | Render `Pending Backend` widget state |
| **Ticket list** | Existing all-ticket API | Global ticket directory & metrics | `API IMPLEMENTED`; data scope `VERIFY` | Confirm cross-org query access |
| **Ticket detail** | Final endpoint requirements pending | Global ticket investigation | `PENDING BACKEND` / `VERIFY` | Disable deep ticket inspect until wired |
| **Scanner** | Scanner interface exists | Global check-in dashboard | `CONFIRMED IN DOCUMENTATION`; validation `VERIFY` | Distinguish valid/used/invalid/wrong-event/expired |
| **Scan history** | API pending | Scan analytics & exceptions | `PENDING BACKEND` | Show `Scan History API Pending` state |
| **Complimentary tickets** | Local allocation workflow | Platform-wide complimentary reporting | Local workflow; backend sync `PENDING BACKEND` | Flag unsynchronized local counts |
| **Payment attempts** | Payment creation flow documented | Payment success/failure analytics | `VERIFY` | Do not show unverified callbacks as paid |
| **Payment verification** | Verification contract incomplete | Verified payment reporting | `PENDING BACKEND` / `VERIFY` | Keep orders in `Pending Verification` until confirmed |
| **Collection model** | Hybrid decision confirmed | Organizer/event config + inheritance | `PROPOSED` | Config schema required in backend |
| **Commission** | Not finalized in existing docs | Commission calculation & reporting | `BUSINESS DECISION REQUIRED` | Mark `Platform Revenue` pending commission rules |
| **Service fees** | Not finalized | Customer/organizer fee configuration | `BUSINESS DECISION REQUIRED` | Mark fees pending fee configuration |
| **Tax** | Not finalized | Tax calculation & reporting | `BUSINESS DECISION REQUIRED` | Mark `Tax Collected` pending tax rules |
| **Gateway fees** | Provider/account data unverified | Gateway charge reporting | `VERIFY` | Required for `Net Platform Revenue` |
| **Financial ledger** | Not confirmed | Immutable unified ledger (16 types) | `PROPOSED` | Required before audited finance metrics |
| **Organizer payable** | Not confirmed | Payable & available balances (Model A) | `PROPOSED` | Marked `Pending Ledger` |
| **Refunds** | Production refund API not established | Refund processing & analytics | `PENDING BACKEND` / `VERIFY` | Never mark initiated refund as completed |
| **Payouts** | Settlement contract not established | Payout execution & reporting | `PROPOSED` / `VERIFY` | Marked `Pending Payout Contract` |
| **Settlement reconciliation** | Not confirmed | Gateway & organizer reconciliation | `PROPOSED` | Required for variance detection |
| **Notifications** | API pending | Dashboard notifications & feed | `PENDING BACKEND` | Render unavailable state until active |
| **Support and chat** | Provider not finalized | Support activity & SLA analytics | `BUSINESS DECISION REQUIRED` | Confirm support platform/integration |
| **Platform team** | Existing member-management APIs | Internal Super Admin accounts | `VERIFY` / `PROPOSED` | Separate platform employees from org staff |
| **Custom RBAC** | Product roles documented; custom platform RBAC unconfirmed | Permission-controlled dashboard | `PROPOSED` | Enforce `resource + action + scope` server-side |
| **Audit logs** | Not confirmed centrally | Platform-wide admin audit trail | `PROPOSED` | Required for financial & role actions |
| **Risk monitoring** | No complete capability confirmed | Risk & fraud indicators | `PROPOSED` | Do not invent automated anomaly rules |
| **API monitoring** | Not confirmed | System health availability/latency | `PROPOSED` | Never simulate fake `99.9%` uptime |
| **Background-job monitoring** | Not confirmed | Failed job reporting | `PROPOSED` | Show `Unmonitored` until connected |
| **Database monitoring** | Not confirmed | Database health | `PROPOSED` | Show `Unmonitored` until connected |
| **Integration monitoring** | Not confirmed | Provider status | `PROPOSED` | Show `Unmonitored` until connected |
| **Geographic analytics** | Requires booking location data | City/state trends | `VERIFY` | Verify venue vs customer geo fields |
| **Customer retention** | Requires historical booking data | Cohort & repeat behavior | `VERIFY` / `BUSINESS DECISION REQUIRED` | Confirm retention & LTV window rules |

---

## 3. Mapping to the 119-Item Inventory Checklist
- **Executive KPIs (`8/8`):** `Active Events` (`API IMPLEMENTED`/`VERIFY`), `Tickets Sold` & `Today's Check-ins` (`CONFIRMED IN DOCS`/`VERIFY` + Scan History `PENDING`), `Organizations` & `Customers` (`VERIFY`), `GMV` & `Bookings` (`PENDING BACKEND`), `Platform Revenue` (`BUSINESS DECISION REQUIRED`).
- **Financial (`14/14`):** All `PROPOSED`, `PENDING BACKEND`, `VERIFY`, or `BUSINESS DECISION REQUIRED`.
- **Bookings & Sales (`12/12`):** `PENDING BACKEND` (Orders API) / `VERIFY`.
- **Tickets & Inventory (`14/14`):** `Capacity/Sold/Available/Reserved/Free` `CONFIRMED IN DOCS` (aggregation `VERIFY`); `Cancelled/Refunded/Sync` `PENDING BACKEND`.
- **Organizations & Events (`16/16`):** Event & Org core lists `API IMPLEMENTED` / `VERIFY`; GMV & revenue rankings `PROPOSED` / `PENDING BACKEND`.
- **Customers (`12/12`):** `VERIFY` + `BUSINESS DECISION REQUIRED` (LTV/Retention/Active definitions).
- **Gate Operations (`15/15`):** Scanner UI `CONFIRMED IN DOCS`; Scan History & Gate validation feeds `PENDING BACKEND`.
- **Payments & Settlement (`16/16`):** `PENDING BACKEND` / `VERIFY` / `PROPOSED`.
- **Monitoring & Alerts (`12/12`):** `PROPOSED` (must never render synthetic health metrics).
