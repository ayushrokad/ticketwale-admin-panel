# Dashboard Chart Inventory (`dashboard-chart-inventory.md`)

**Status:** Specification for Review  
**Visual Authority:** `Ticketwale Super Admin Design Audit and Antigravity Task Plan.md` (F4, F14, T4)

---

## 1. Shared Chart Standards (Mandatory Across All 20 Charts)
- **Decoupled Palette:** Never use interactive brand lime `#A5C94B`. Use `--chart-gmv` (`#18201A`/`#F1F4F1` thick solid), `--chart-revenue` (`#5B7718`/`#9CBF3F` circle solid), `--chart-collected` (`#1D4ED8`/`#6EA0FF` square dashed), and `--chart-payable` (`#B45309`/`#F5A524` diamond dotted).
- **Non-Color Distinctions:** Every multi-series chart combines distinct line weight/dash style (`solid`, `dashed`, `dotted`), marker shapes (`none`, `circle`, `square`, `diamond`), direct end-of-line labels, muted `12px` axis ticks, and light `--chart-grid` lines.
- **Accessibility & Structure:** Every chart requires: (1) Clear title & time context, (2) 1-line summary sentence directly above the plot, (3) Currency/unit formatting, (4) Interactive `Chart` / `Data table` toggle, (5) Empty, Unavailable (`Pending Backend`), and Error states.
- **Data Honesty Rule:** Synthetic/illustrative figures are permitted ONLY in non-production design specs and must be explicitly labeled illustrative. Never stack unlike financial metrics (GMV + Cash + Revenue) on top of each other.

---

## 2. Main Dashboard Charts vs. Dedicated Analytics Charts

| # | Chart Name | Type | Placement | Purpose & Series / Notes | Availability Status |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | **GMV & Financial Performance Trend** *(Primary A)* | Multi-series Line | **Main Dashboard (Row 3)** | Plots `GMV`, `Platform-Collected Cash`, `Organizer-Collected Value`, and `Platform Revenue` over time (separate lines, never stacked). | `PENDING BACKEND` / `BUSINESS DECISION REQUIRED` |
| **2** | **Collection Model Comparison** | Grouped Bar / Split Summary | **Main Dashboard (Row 3)** | Compares `Model A (Platform)` vs `Model B (Organizer)` verified collections and event count split. | `PROPOSED` |
| **3** | **Booking Status Distribution** *(Primary B)* | Horizontal Bar / Donut | **Main Dashboard (Row 4)** | Shows `Confirmed`, `Pending`, `Failed`, `Cancelled`, `Refunded` distribution with exact counts + `%`. | `PENDING BACKEND` (Orders) |
| **4** | **Sold vs Available Inventory** *(Primary C)* | Grouped/Stacked Horizontal Bar | **Main Dashboard (Row 4)** | Top active events comparing `Sold`, `Reserved`, `Available`, `Free`. | `CONFIRMED IN DOCS` / `VERIFY` |
| **5** | **Organization Performance Ranking** *(Primary D)* | Horizontal Ranked Bar | **Main Dashboard (Row 5)** | Compares top organizations by `GMV` (and `Platform Revenue` when defined). | `PROPOSED` / `VERIFY` |
| **6** | **Platform Revenue Trend** | Line | Dedicated Finance / Analytics | Daily/weekly/monthly recognized revenue trend. | `BUSINESS DECISION REQUIRED` |
| **7** | **Booking Trend** | Line / Area | Dedicated Bookings / Analytics | Confirmed vs attempted booking volume over time. | `PENDING BACKEND` |
| **8** | **Ticket Sales Trend** | Line | Dedicated Events / Analytics | Paid vs complimentary ticket units over time. | `VERIFY` |
| **9** | **Ticket Category Contribution** | Horizontal Bar | Dedicated Events / Analytics | Volume & value split by ticket tier/category. | `CONFIRMED IN DOCS` / `VERIFY` |
| **10** | **Event Performance Ranking** | Horizontal Ranked Bar | Main Dashboard or Events Analytics | Top events by booking value and sell-through %. | `VERIFY` |
| **11** | **Customer Acquisition Trend** | Line | Main Dashboard (Row 6) / Customers | New customer registrations over selected window. | `VERIFY` |
| **12** | **First-time vs Returning Customers** | Split Bar / Donut | Main Dashboard (Row 6) / Customers | Ratio of first-time buyers to repeat/returning buyers. | `VERIFY` |
| **13** | **Geographic Booking Distribution** | Ranked City/State Bar / Map | Main Dashboard (Row 6) / Analytics | Top cities & states by bookings and GMV. | `VERIFY` |
| **14** | **Check-ins by Time** | Line / Bar | Main Dashboard (Row 7) / Gate Ops | Hourly entry throughput across active event days. | `PENDING BACKEND` (Scan History) |
| **15** | **Check-ins vs Sold by Event** | Paired Bar | Dedicated Gate Ops | Entry attendance % against eligible issued tickets. | `PENDING BACKEND` |
| **16** | **Payment Success & Failure Trend** | Grouped/Stacked Bar | Main Dashboard (Row 8) / Finance | Verified successful vs pending vs failed payment attempts over time. | `PENDING / VERIFY` |
| **17** | **Payment Provider Performance** | Grouped Bar | Dedicated Finance / Gateway Ops | Volume & success rate split by gateway provider. | `VERIFY` |
| **18** | **Refund Trend** | Line | Dedicated Finance / Refunds | Requested vs completed vs failed refund volume & value. | `PENDING / VERIFY` |
| **19** | **Payout & Settlement Trend** | Grouped Bar / Line | Dedicated Finance / Payouts | Disbursed payouts vs pending payables over time. | `PROPOSED / VERIFY` |
| **20** | **Booking Conversion Funnel** | Step Funnel Bar | Dedicated Platform Analytics | `Event View → Zone → Ticket Selection → Payment Attempt → Verified Confirmed`. | `PROPOSED` (Needs telemetry) |
