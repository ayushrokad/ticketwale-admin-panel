# Ticketwale Super Admin

**Ticketwale Super Admin** is the centralized operations, governance, and financial oversight console for the Ticketwale ticketing platform. It enables platform administrators to monitor live platform health, onboard and govern event organizers, manage events and ticket inventory, reconcile hybrid payment collections, operate gate check-ins, and administer role-based access control.

## Core Capabilities
- **Executive Overview:** Balanced KPI hierarchy (bookings, tickets sold, active events, GMV, and ecosystem health), trend visualizations, actionable alerts, and live check-in snapshots.
- **Hybrid Financial Governance:** Separates **Model A (Platform-Collected Cash)** and **Model B (Organizer-Collected Value)** across transactions, balances, refunds, payouts, settlements, and reconciliation.
- **Consistent Record Exploration:** Application-wide **Table View / Card View** switching (`tw_view_mode:<viewId>`) across all 31 record-collection views with independent per-tab persistence.
- **Role-Based Access Control (RBAC):** Fine-grained permissions across all 16 modules, plus strict separation between internal Super Admin roles and organization-scoped roles (`Admin`, `Sub Admin`, `Gate Staff`).

## The 16 Application Modules
1. **Main Dashboard** (`/dashboard`) — Executive KPIs, trend chart, needs attention, today's check-ins, top events, recent activity.
2. **Live Activity** (`/live-activity`) — Chronological platform event stream with Table/Card and Timeline views.
3. **Alerts Center** (`/alerts`) — Operational & financial alerts, triage workflow, and System Health monitoring.
4. **Organizations** (`/organizations`) — Organizer directory, 4-KPI health summary, and detail tabs (Events, Financials, Team Member Roles, Bookings).
5. **Events** (`/events`) — Platform-wide event catalog, zones, ticket categories, and sell-through tracking.
6. **Customers** (`/customers`) — Customer directory, masked PII, 7-day IST acquisition, and mutually exclusive Repeat Customer Rate.
7. **Bookings & Orders** (`/bookings`) — Order lifecycle, payment verification, and collection-model tagging.
8. **Tickets & Inventory** (`/tickets`) — Capacity inventory, issued tickets, and complimentary allocations.
9. **Financial Management** (`/financial-management`) — Overview, Transactions, Collection Models, Commissions, Balances, Refunds, Payouts, Settlements, Reconciliation, Settings.
10. **Platform Team** (`/platform-team`) — Internal Ticketwale staff directory and invitations.
11. **Gate Operations** (`/gate-operations`) — QR scan outcomes, check-in rates, and gate staff assignments.
12. **Support & Chats** (`/support`) — Customer/organizer support inbox, internal notes, and escalation.
13. **Notifications** (`/notifications`) — Multi-channel notification delivery logs and dispatch.
14. **Platform Analytics** (`/platform-analytics`) — Business, financial, booking status distribution, and organizer analytics.
15. **Reports & Exports** (`/reports`) — Scheduled/on-demand CSV/PDF report history and builder.
16. **Roles & Permissions** (`/roles-permissions`) — Platform RBAC matrix and custom role management.

## Technology Stack
- **Frontend:** React 19, TypeScript 5.8, React Router 7
- **UI & Charts:** `@base-ui/react`, `lucide-react`, `recharts`, Google Sans Flex & JetBrains Mono
- **Build & Test:** Vite 6, Vitest 3, React Testing Library, `jsdom`

## Installation & Local Preview
```bash
npm install
npm run dev
```
Open `http://localhost:3000/` in your browser.

## Environment Configuration
Copy `.env.example` to `.env` (never commit `.env`):
- `VITE_API_BASE_URL` — Backend API base URL. Leave empty in local development to use the built-in Sample Data preview.
- `VITE_DEFAULT_CURRENCY` — Default display currency (`INR`).
- `VITE_DEMO_ADMIN_EMAIL` / `VITE_DEMO_ADMIN_PASSWORD` — Optional local dev preview login credentials when `VITE_API_BASE_URL` is empty.

## Available Scripts
- `npm run dev` — Start local Vite dev server on port `3000`
- `npm run typecheck` — Run `tsc --noEmit`
- `npm test` — Run `vitest run`
- `npm run build` — Run `tsc -b && vite build`

## Documentation
- [System Overview](docs/architecture/SYSTEM_OVERVIEW.md)
- [Project Structure](docs/architecture/PROJECT_STRUCTURE.md)
- [Data Flow](docs/architecture/DATA_FLOW.md)
- [Component Architecture](docs/architecture/COMPONENT_ARCHITECTURE.md)
- [Current Codebase Audit](docs/architecture/CURRENT_CODEBASE_AUDIT.md)
- [Refactor Completion Report](docs/architecture/REFACTOR_COMPLETION_REPORT.md)
- [Module Documentation](docs/modules/)

---

## Development Login & Role Test Credentials

Ticketwale uses **one unified login screen** (`/login`) for all five roles. After authentication, the backend-returned role determines the destination dashboard:

| Role | Dashboard Route |
| :--- | :--- |
| `SUPER_ADMIN` | `/dashboard` |
| `ORGANIZER` | `/organizer/dashboard` |
| `ADMIN` | `/organizer/dashboard` |
| `SUB_ADMIN` | `/organizer/dashboard` |
| `GATE_STAFF` | `/organizer/scanner` |

### Local Dev Authentication Configuration
1. Copy `src/config/devCredentials.example.ts` to `src/config/devCredentials.local.ts` (gitignored) or configure `ADMIN_DEMO_EMAIL` / `ADMIN_DEMO_PASSWORD` in `.env.local` (also gitignored).
2. Vite's dev middleware (`vite.config.ts`) validates credentials submitted through `/login` without exposing secrets or dev shortcut buttons in the UI or production bundles.
