# API Readiness Inventory (`api-readiness-inventory.md`)

**Milestone:** 1 — Project Audit and Discovery  
**Rule Applied:** Zero backend APIs or endpoints are invented. All statuses reflect the supplied brief and workspace audit.

---

## 1. Documented Backend Integration Readiness

| Functional Area | Documented Status | Frontend Design & Security Guardrail |
| :--- | :--- | :--- |
| **Organizer Analytics** | Documented as **Live API** | Inspect actual endpoint schema before wiring Module 02 / Module 12. |
| **Event Analytics** | Documented as **Live API** | Inspect actual endpoint schema before wiring Module 01 / Module 03. |
| **Team Management** | Documented as **Live API** | Preserve existing Admin / Sub Admin / Gate Staff hierarchy; add platform role separation server-side. |
| **Orders Module** | **API Pending** | UI must support loading, empty, and unconfigured-endpoint states without mock totals. |
| **Ticket Details** | **API Pending** | Customer ticket records documented as sample data in mobile flow; verify production schema first. |
| **Scanner History** | **API Pending** | Preserve exact 6 scanner states (`valid`, `used`, `invalid`, `cancelled`, `refunded`, `not-found`). |
| **Notifications** | **API Pending** | Module defined in mobile docs with API integration pending. |
| **Payment Verification** | **Endpoint Not Configured** | **Mandatory Rule:** Never show green `Verified Paid` / confirmed booking from client gateway callback alone; use Amber `Pending Verification` until server verification exists. |
| **Refund Processing** | **Contract Unconfirmed** | Never show initiated refund as completed until gateway webhook/backend reconciliation confirms. |
| **Ticket Transfers** | **Production Contract Needed** | Keep transfer history/actions disabled or flagged pending contract confirmation. |
| **Super Admin Specific APIs** | **Not Yet Verified / New** | Platform-wide rollups, Financial Ledger/Settlements, Support Inbox, Audit Logs, Risk Cases, System Health, and RBAC Config require backend contract inspection/creation. |

---

## 2. Pre-Integration Protocol (Section 10)
Before connecting any module screen to live data:
1. Inspect actual API contract, parameters, and auth headers.
2. Verify server-side RBAC enforcement (`resource`, `action`, `scope`).
3. Define explicit loading, empty, error, pagination, and unverified-payment fallback states.
4. Keep illustrative preview data strictly isolated to non-production design prototypes.
