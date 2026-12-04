# Existing Features Inventory (`existing-features-inventory.md`)

**Milestone:** 1 — Project Audit and Discovery  
**Verification Note:** Because `Ticketwale_scaner_Figma_Screen_Specification.pdf`, `Ticketwale_Screen_Wise_Module_Documentation.pdf`, and `Ticket.pdf` are not yet in the workspace, existing product capabilities below reflect the supplied project brief only and are marked for direct PDF/backend verification.

---

## 1. Documented Existing Ticketwale Capabilities (From Brief)

| Domain | Documented Capability | Source Citation in Brief | Verification Status |
| :--- | :--- | :--- | :--- |
| **Authentication & Roles** | Login + RBAC covering `Admin`, `Sub Admin`, `Gate Staff`, and Organizer responsibilities | Mobile & Figma Spec (pp. 4–7) | Pending PDF / Repo check |
| **Organizations** | Organization creation and basic details | Existing mobile system table | Pending PDF / Repo check |
| **Events** | Create, edit, publish, and manage events | Existing mobile system table | Pending PDF / Repo check |
| **Zones & Categories** | Zone capacity and paid/complimentary ticket category management | Figma Spec (pp. 31–38) | Pending PDF / Repo check |
| **Team & Assignments** | Admin, Sub Admin, Gate Staff accounts and staff-to-event assignments | Existing system + Figma Spec | Pending PDF / Repo check |
| **QR Scanning & Entry** | QR ticket verification distinguishing `valid`, `used`, `invalid`, `cancelled`, `refunded`, `not-found` states | Scanner Figma Spec | Pending PDF / Repo check |
| **Customer Booking Flow** | `Event Details → Login → OTP → Zone Selection → Ticket Selection → Payment → Booking Confirmed` | Screen-Wise Module Doc | Pending PDF / Repo check |
| **Analytics** | Organizer-level and Event-level analytics | Existing system table | Pending PDF / Repo check |

---

## 2. Proposed New Super Admin Platform Capabilities (Section 8 — 20 Modules)

- **Platform-Wide Visibility & Operations:** Cross-organization Executive Dashboard, Live Activity, Alerts Center, Platform Health, Global Search (`⌘K`).
- **Expanded Business & Commerce:** Global Organization/Event/Customer/Order/Ticket directories, Invoices, Exceptions, Transfers, and **Risk Management** (Module 16).
- **Financial Architecture (Flexible until Rules Confirmed — C2):** Transactions, Commission/Fee configuration, Organizer Balances, Refunds, Payouts, Settlement Reconciliation, Financial Reports.
- **Enterprise Governance & Operations:** Platform Team (separated from organizer-owned accounts), Gate Operations monitoring, Support & Chats inbox, Notifications & Campaigns, Platform Analytics, Report Library & Custom Builder, Granular RBAC Matrix, Audit Logs & Active Sessions, Integrations, System Health, Platform Settings, and Help Center (Module 20).
