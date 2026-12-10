# Ticketwale Super Admin

**Ticketwale Super Admin** is the centralized operations, governance, and financial oversight console for the Ticketwale ticketing platform (covering Super Admin, Organizer, Admin, Sub Admin, and Gate Staff role workflows).

## Core Capabilities
- **Executive Overview:** Balanced KPI hierarchy (bookings, tickets sold, active events, GMV, and ecosystem health), trend visualizations, actionable alerts, and live check-in snapshots.
- **Hybrid Financial Governance:** Separates **Model A (Platform-Collected Cash)** and **Model B (Organizer-Collected Value)** across transactions, balances, refunds, payouts, settlements, and reconciliation.
- **Unified Role-Based Portal Login (`/login`):** Single minimal login entry point routing authenticated users cleanly based on their backend-verified role (`SUPER_ADMIN`, `ORGANIZER`, `ADMIN`, `SUB_ADMIN`, `GATE_STAFF`).
- **Consistent Record Exploration:** Application-wide **Table View / Card View** switching (`tw_view_mode:<viewId>`) across record collections with independent per-tab persistence.
- **Role-Based Access Control (RBAC):** Fine-grained permissions across all 16 Super Admin modules plus strict isolation from organization-scoped Organizer/Admin/Sub Admin/Gate Staff routes.

## Quick Setup (Fresh Machine / Client Checkout)

1. Install dependencies (Node.js 20 LTS or newer recommended):
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
3. Configure your target mode in `.env.local`:
   - **Connected Backend / Hosted Deployment:** Set `VITE_API_BASE_URL=https://your-backend-host` in `.env.local` or your hosting provider's **build environment** (must implement `POST /api/super-admin/auth/login`) and keep `VITE_ENABLE_DEV_AUTH=false`. Dev auth is automatically disabled in production builds and `npm run preview`.
   - **Offline Local Preview (`npm run dev` only):** Leave `VITE_API_BASE_URL=` empty, set `VITE_ENABLE_DEV_AUTH=true`, and enter local test values in server-only `DEV_AUTH_SUPER_ADMIN_EMAIL` / `DEV_AUTH_SUPER_ADMIN_PASSWORD` (and any other role `DEV_AUTH_*` pairs needed).
4. Start the local dev server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000/` in your browser. Even if `.env.local` is omitted completely, the Vite server starts without SSR module errors and `/login` displays explicit configuration status.

## Environment Variables Summary

| Variable | Required? | Public (`VITE_`)? | Purpose |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | **Required** for live backend / prod builds | Yes | Backend API base URL (`https://...`) serving Super Admin auth & dashboard APIs. |
| `VITE_ORGANIZER_API_BASE_URL` | Optional | Yes | Overrides Organizer backend URL (defaults to `https://ticketwale.live/api`). |
| `VITE_APP_ENV` | Optional | Yes | `development`, `staging`, or `production` (defaults to `development` in dev server, `production` in builds). |
| `VITE_DEFAULT_CURRENCY` | Optional | Yes | `INR`, `USD`, or `AED` (defaults to `INR`). |
| `VITE_ENABLE_DEV_AUTH` | Optional (`npm run dev` only) | Yes | Set `true` in `.env.local` to enable Vite dev-server-only auth middleware. Always disabled in production builds and `npm run preview`. |
| `DEV_AUTH_*_EMAIL` / `DEV_AUTH_*_PASSWORD` | Optional (dev only) | **No (Server-only)** | Credentials evaluated solely inside Vite's local dev server middleware; never bundled into client JavaScript. |

Full setup instructions, backend requirements, and troubleshooting are documented in:
- [Environment Setup Guide](docs/ENVIRONMENT_SETUP.md)
- [Authentication Configuration Guide](docs/AUTHENTICATION_CONFIGURATION.md)
- [Local Preview Walkthrough](HOW_TO_PREVIEW.md)

## Available Scripts
- `npm run dev` — Start local Vite dev server on port `3000`
- `npm run typecheck` — Run `tsc --noEmit`
- `npm test` — Run `vitest run`
- `npm run build` — Run `tsc -b && vite build`
- `npm run preview` — Preview built production bundle locally

## Role-Based Routing

| Authenticated Role | Destination Route |
| :--- | :--- |
| `SUPER_ADMIN` | `/dashboard` |
| `ORGANIZER` | `/organizer/dashboard` |
| `ADMIN` | `/organizer/dashboard` |
| `SUB_ADMIN` | `/organizer/dashboard` |
| `GATE_STAFF` | `/organizer/scanner` |

## Documentation
- [Environment Setup](docs/ENVIRONMENT_SETUP.md)
- [Authentication Configuration](docs/AUTHENTICATION_CONFIGURATION.md)
- [Login Page Implementation](docs/LOGIN_PAGE_IMPLEMENTATION.md)
- [System Overview](docs/architecture/SYSTEM_OVERVIEW.md)
- [Project Structure](docs/architecture/PROJECT_STRUCTURE.md)
- [Component Architecture](docs/architecture/COMPONENT_ARCHITECTURE.md)
