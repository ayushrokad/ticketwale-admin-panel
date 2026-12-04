# Dashboard Filter Specification (`dashboard-filter-specification.md`)

**Status:** Specification for Review  
**Scope:** Global Filter Bar + Cascading Rules + Widget Compatibility + Timezone & Export Policies

---

## 1. Complete Global Filter Set

| Filter | Options / Control Type | Default | Cascading / Dependency Behavior |
| :--- | :--- | :--- | :--- |
| **Date Range** | Presets (`Today`, `Yesterday`, `Last 7 days`, `Last 30 days`, `Last 90 days`) + `Custom range` | `Last 7 days` | Applies across time-windowed KPIs, charts, and tables; displays explicit TZ badge. |
| **Comparison Period** | `Previous equivalent period`, `Previous year`, `None` | `Previous period` | Disabled/suppressed `%` delta when baseline is `0` or data unavailable. |
| **Collection Model** | `All (Visibly Separated)`, `Platform Collection (Model A)`, `Organizer Collection (Model B)` | `All (Visibly Separated)` | Immediately scopes Collection Comparison, Financial Trend, Transactions, and Payouts. |
| **Organization** | All or searchable single/multi-select | `All organizations` | **Cascades → Event filter** (restricts Event list strictly to selected Organization(s)). |
| **Event** | All or searchable select | `All events` | Scoped by Organization; optionally restricts Ticket Categories & Zones. |
| **Event Category** | Available event categories | `All categories` | Scopes event/sales/ticket metrics. |
| **Event Status** | `Draft`, `Published`, `Upcoming`, `Ongoing`, `Completed`, `Cancelled` | `All active & historical` | Scopes event listings & inventory charts *(no approval status — Approval Model = None)*. |
| **Geography** | `Country` → `State` → `City` | `All locations` | **Cascades Country → State → City** (uses venue or customer geo clearly labeled). |
| **Booking Status** | `Confirmed`, `Pending`, `Failed`, `Cancelled`, `Refunded` | `Confirmed` (for GMV) / `All` (status dist) | Scopes booking tables & distributions; never forces unverified bookings into GMV. |
| **Payment Status** | `Verified Successful`, `Pending Verification`, `Failed`, `Refunded` | `All` | Scopes payment monitoring & transactions table. |
| **Ticket Category** | Available tier/category types | `All categories` | Scopes ticket/inventory sections. |
| **Payment Gateway** | Available configured gateways (Model A / Model B providers) | `All providers` | Scopes payment success, gateway fees, and transaction logs. |

---

## 2. Filter Bar UX Rules
1. **Applied Filter Chips:** Active non-default filters appear as removable chips (`Organization: Sunburn ×`) alongside a single **`Clear all filters`** action.
2. **Header Utilities:** Always display `Last updated timestamp`, `Refresh` button, and RBAC-gated `Export` action (respecting sensitive data masking).
3. **Drill-Down Preservation:** Clicking any KPI card, chart segment, or "View all" link passes active compatible filters (`dateRange`, `collectionModel`, `orgId`, `eventId`, `geography`) via URL query parameters to the target module.

---

## 3. Widget Filter Compatibility Matrix
*Explicitly prevents misleading users into thinking every filter modifies global snapshot counters.*

| Dashboard Section / Widget | Date Range | Collection Model | Org & Event | Geography | Booking / Payment Status |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Executive KPIs: GMV, Revenue, Bookings, Tickets Sold** | Yes | Yes | Yes | Yes | *Fixed to Qualifying Confirmed* |
| **Executive KPIs: Total Orgs, Active Events, Total Customers** | Snapshot / New-in-period | Partial (Orgs/Events by default model) | Org/Event scoped | Yes | No |
| **Executive KPI: Today's Check-ins** | *Fixed to Today (Event-Local)* | Yes (via event) | Yes | Yes | No |
| **Financial Performance & Hybrid Cards** | Yes | Yes | Yes | Yes | Yes (Transactions) |
| **Booking & Sales Analytics** | Yes | Yes | Yes | Yes | Yes |
| **Ticket & Inventory Analytics** | Snapshot / Sales in range | Yes | Yes | Yes | Partial (Ticket state) |
| **Gate & Check-in Performance** | Yes (Scan time) | Yes (via event) | Yes | Yes | No |
| **System Health & Alerts** | *Live / Recent window* | No | Partial (Entity alerts) | No | Partial (Payment alerts) |
