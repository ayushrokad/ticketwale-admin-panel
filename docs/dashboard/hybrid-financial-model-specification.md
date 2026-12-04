# Hybrid Financial Model Specification (`hybrid-financial-model-specification.md`)

**Status:** Product Specification for Review (No UI/Backend Implementation Yet)  
**Confirmed Financial Model:** **Hybrid** (Platform Collection OR Organizer Collection, configurable per organizer or event)  
**Default Dashboard View:** Show all collection models together, **visibly separated**, with a Collection Model filter (`All [Separated]` · `Platform Collection` · `Organizer Collection`).

---

## 1. Two Collection Models (Never Double Count)

### Model A — Platform Collection (Ticketwale Collects)
Customer pays through Ticketwale's configured payment arrangement.
- **Tracked Lifecycle States:** `Payment Initiated` → `Authorized` → `Captured` → `Backend Verified` → (`Refund Requested` → `Completed Refund` | `Failed Refund`) → (`Payable Accrued` → `Payout Pending` → `Payout Completed` | `Payout Failed`) → `Settlement Reconciled`.
- **Mandatory Financial Measures:**
  - `Booking Value (GMV)` & `Gross Booking Value`
  - `Platform-Collected Cash` *(strictly backend-verified captured funds; gateway callback alone is insufficient)*
  - `Payment Gateway` & `Gateway Charges`
  - `Taxes` & `Discounts`
  - `Ticketwale Commission` & `Customer/Organizer Service Fees` (where configured)
  - `Organizer Gross Payable` & `Organizer Net Payable`
  - `Refund Liability` & `Completed Refunds`
  - `Completed Payouts`, `Pending Payouts`, `Settlement Reconciliation`, `Net Platform Revenue`

### Model B — Organizer Collection (Organizer Collects Directly)
Customer pays through the organizer's configured payment arrangement.
- **Tracked Measures:**
  - `Booking Value (GMV)`
  - `Organizer-Collected Value` *(verified amount collected via organizer provider, where evidence exists)*
  - `Payment Provider & Account Reference` (masked in standard views; never expose secrets)
  - `Applicable Ticketwale Commission` & `Applicable Service Fees`
  - `Tax Treatment`
  - `Commission Assessed` → `Commission Receivable` (due from organizer) → `Commission Collected` (received by Ticketwale)
  - `Refund Responsibility` (Organizer-handled vs platform-assisted) & `Refund Status`
  - `Settlement / Reconciliation Evidence`

### Non-Conflation & Anti-Double-Counting Rules (Mandatory)
1. **Never represent `Organizer-Collected Value` as `Platform-Collected Cash`.**
2. **Never represent `Commission Receivable` as `Commission Collected` or settled cash.**
3. **Never represent an amount owed by an organizer as a `Completed Payout`.**
4. **Never sum `GMV`, `Collected Cash`, `Platform Revenue`, `Commission Receivable`, `Organizer Payable`, `Refunds`, and `Payouts` into one combined "Revenue" figure.**
5. Consolidated `GMV` across Model A + Model B is permitted **only** when both models use the same qualifying confirmed-booking item-value definition and same currency grouping.

---

## 2. Configuration Hierarchy & Immutability

Every organizer and event must resolve an explicit financial configuration with version tracking:

1. **Platform Defaults** (fallback rules)
2. **Organizer-Level Configuration** (inherits or overrides platform defaults)
3. **Event-Level Override** (inherits organizer configuration by default; explicit event override takes precedence and displays inheritance/override status in UI)

| Configuration Field | Requirement |
| :--- | :--- |
| `collection_model` | `PLATFORM` or `ORGANIZER` |
| `scope` | `ORGANIZER` or `EVENT` (with inheritance flag) |
| `payment_provider` | Configured provider + masked account identifier |
| `commission_rule` | Fixed per ticket, percentage, tiered, or custom (`BUSINESS DECISION REQUIRED` for defaults) |
| `service_fees` | Customer-paid and/or organizer-paid fee rules |
| `tax_configuration` | Applicable tax calculation & withholding treatment |
| `settlement_arrangement` | Settlement cycle (`T+N`), hold/reserve policy |
| `refund_responsibility` | Party responsible for initiating/absorbing gateway & refund costs |
| `effective_period` | `effective_from` timestamp + optional `effective_to` + `rule_version_id` |

**Immutability Rule:** Changing an organizer or event financial configuration creates a **new effective version** and **must never retroactively reclassify historical transactions**. Every ledger record permanently pins its `collection_model` and `rule_version_id`.

---

## 3. Unified Auditable Ledger & Currency Rules

### Logical Ledger Record Types
`Booking Financial Record` · `Payment Attempt` · `Captured Payment` · `Gateway Fee` · `Commission Assessment` · `Service Fee` · `Tax Component` · `Discount` · `Organizer Payable` · `Commission Receivable` · `Refund Request` · `Completed Refund` · `Payout` · `Settlement` · `Reconciliation Adjustment` · `Ledger Entry`.

### Mandatory Record Attributes
Every financial entry must retain: `currency`, `original_amount`, `applicable_fees_and_deductions`, `collection_model`, `organizer_id`, `event_id`, `booking_id`, `payment_provider_ref` (masked in UI), `transaction_timestamp`, `settlement_timestamp` (where applicable), and `financial_status`.

### Multi-Currency Rule
- **Never assume all transactions are `INR`.** Read configured transaction currency dynamically.
- When multiple currencies exist in a filtered view, **group totals by currency** (or display explicit currency-conversion policy with rate timestamp if FX reporting is enabled; never sum mixed currencies blindly).

---

## 4. Required Hybrid Dashboard Views
1. **Collection Model Comparison Card:** Side-by-side verified totals for `Platform Collection` vs `Organizer Collection` (plus event-count split).
2. **Platform Financial Position Card:** Four cleanly separated figures — `Recognized Platform Revenue`, `Commission Receivable`, `Organizer Net Payable`, and `Outstanding Settlement`.
3. **Unified Financial Trend Chart:** Separate non-stacked series for `GMV`, `Platform-Collected Cash`, `Organizer-Collected Value`, and `Platform Revenue`.
