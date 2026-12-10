# How to Preview — Ticketwale Super Admin Panel

This guide explains how to install, configure, run, and preview the complete **Ticketwale Super Admin Panel** (all 16 operational modules, COSS UI / Base UI controls, shadcn/Recharts analytics, and connected local sample data) on your machine without a live backend.

---

## 1. Project Prerequisites

Verify you have the following installed locally:

- **Node.js:** Node.js 20 LTS or newer (verified on Node `v26.13.1`; Vite `^6.3.5` and TypeScript `^5.8.3` are configured in `package.json`).
- **Package Manager:** `npm` (`package-lock.json` is committed in the repository root; verified with `npm` `11.20.0`).
- **Modern Browser:** Chromium/Chrome, Edge, Firefox, or Safari for viewing the local server.

Check your versions:

```bash
node -v
npm -v
```

---

## 2. Installation

Clone the repository and install dependencies cleanly using `npm` and the committed `package-lock.json`:

```bash
git clone https://github.com/ayushrokad/ticketwale-admin-panel.git
cd ticketwale-admin-panel
npm install
```

*Expected result:* `node_modules/` is populated with React `^19.1.0`, `@base-ui/react`, `recharts`, `lucide-react`, `react-router-dom`, and Vitest/Vite dev dependencies with zero peer errors.

---

## 3. Environment Configuration

For a connected backend OR offline dev login, copy `.env.example` to `.env.local` (never commit `.env.local`):

```env
# Public client environment configuration (DO NOT put secrets or private keys here)
VITE_APP_ENV=development
VITE_API_BASE_URL=
VITE_ORGANIZER_API_BASE_URL=
VITE_DEFAULT_CURRENCY=INR
VITE_ENABLE_DEV_AUTH=true

# Server-only local dev credentials (only read by vite.config.ts dev middleware)
DEV_AUTH_SUPER_ADMIN_EMAIL=
DEV_AUTH_SUPER_ADMIN_PASSWORD=
```

- **Local Preview Without a Backend (`npm run dev` only):** Leave `VITE_API_BASE_URL=` empty. Setting `VITE_ENABLE_DEV_AUTH=true` with server-only `DEV_AUTH_*_EMAIL` / `DEV_AUTH_*_PASSWORD` pairs in `.env.local` allows signing in at `/login` to explore local fixtures ([src/data/localPreviewDataset.ts](src/data/localPreviewDataset.ts) and [src/features/organizer/data/organizerDevFixtures.ts](src/features/organizer/data/organizerDevFixtures.ts)). Dev auth only works in `npm run dev` and is disabled in production builds and `npm run preview`.
- **Hosted / Production Deployment:** Configure `VITE_API_BASE_URL=https://your-api-host.example` in your hosting provider's **build environment** alongside a working backend (keep `VITE_ENABLE_DEV_AUTH=false`). Vite embeds `VITE_*` variables into static assets during `npm run build`.
- **Security Note:** Never prefix passwords or secrets with `VITE_`; Vite only excludes non-`VITE_` server variables from browser bundles. See [docs/ENVIRONMENT_SETUP.md](docs/ENVIRONMENT_SETUP.md) for details.

---

## 4. Start the Development Preview Server

From `package.json`, start the Vite dev server on port `3000`:

```bash
npm run dev
```

*(Executes `vite --port 3000` per [vite.config.ts](vite.config.ts). If port `3000` is occupied, Vite automatically increments to the next available port and prints the exact URL in your terminal.)*

Open your browser to:

```text
http://localhost:3000
```

*Expected result:* The application loads immediately in Light theme with a subtle `Sample Data` status pill in the top bar and populated KPIs, Recharts graphs, and tables across every screen.

---

## 5. Exploring the 16-Page Sample Data Preview

- **How Sample Mode Activates:** Automatically enabled for Super Admin & Organizer modules after signing in during `npm run dev` with `VITE_API_BASE_URL` unset.
- **Authentication:** Unauthenticated routes redirect to `/login`. Set `VITE_ENABLE_DEV_AUTH=true` and server-only `DEV_AUTH_*` credentials in `.env.local` to sign in offline during local development, or point `VITE_API_BASE_URL` at a live Ticketwale authentication backend. Even without `.env.local`, Vite starts cleanly with zero missing-module SSR errors.
- **Sample vs. Production Distinction:**
  - In local preview, a `Sample Data` badge is shown in the top bar ([src/components/layout/Topbar.tsx](src/components/layout/Topbar.tsx)).
  - In production builds (`npm run build`), `import.meta.env.DEV` is `false`, so [src/data/localPreviewDataset.ts](src/data/localPreviewDataset.ts) is tree-shaken out of `dist/` and unconfigured modules display honest `Unavailable` states rather than sample figures.
- **All 16 Populated Pages:**
  1. Main Dashboard (`/`) — Executive KPIs, GMV vs. Platform/Organizer Recharts trends, Collection Model Comparison, Top Organizations/Events, Operational Records.
  2. Live Activity (`/activity`) — Real-time-style event bus feed and category filters.
  3. Alerts Center (`/alerts`) — Severity KPIs, alerts table, and detail drawer.
  4. Organizations (`/organizations`) — Indian organizer directory with events, team, bookings, and activity tabs.
  5. Events (`/events`) — Live/upcoming/completed events with zones and ticket categories.
  6. Customers (`/customers`) — Customer directory, spend metrics, and booking history drawer.
  7. Bookings & Orders (`/bookings`) — Booking ledger with payment/refund statuses and detail drawer.
  8. Tickets & Inventory (`/tickets`) — Zone capacities, issued tickets, complimentary allocations, and low-inventory alerts.
  9. Financial Management (`/finance`) — Transactions, Collection Models (Model A/B + event overrides), Commission Rules, Organizer Balances, Refunds, Payouts, Settlements, Reconciliation.
  10. Platform Team (`/team`) — Internal admin directory, roles, and 2FA/status indicators.
  11. Gate Operations (`/gates`) — Check-in rates, event check-in breakdown, scan logs, and gate staff status.
  12. Support & Chats (`/support`) — Customer/organizer conversations, priorities, and detail drawer.
  13. Notifications (`/notifications`) — Multi-channel delivery stats and message log.
  14. Platform Analytics (`/analytics`) — 7 analytics sections (`business`, `financial`, `bookings`, `events`, `organizations`, `customers`, `gates`) with Recharts visualizations.
  15. Reports & Exports (`/reports`) — Report categories, export history, and report generator modal.
  16. Roles & Permissions (`/roles`) — RBAC role definitions and interactive permission matrix.
- **Interactive Controls to Try:** Press `Ctrl+K` / `⌘K` (or click the topbar search field) for Global Search, open the right-side **Filters** drawer on any module page, switch Chart/Data Table views, sort columns, and click table rows to open right-side detail drawers.

---

## 6. Production Build & Preview

To verify TypeScript compilation, automated tests, and the production bundle:

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

- `npm run build` outputs the production bundle to `dist/`.
- `npm run preview` serves `dist/` at `http://localhost:3000`. Note that because `npm run preview` runs the production bundle without `import.meta.env.DEV`, unconfigured API endpoints show clean `Unavailable` production states unless `VITE_API_BASE_URL` is configured at build time.

---

## 7. Troubleshooting

| Issue | Resolution |
| :--- | :--- |
| **`npm install` fails or locks** | Delete `node_modules` and retry `npm ci` or `npm install` with Node 20+. |
| **Port `3000` already in use** | Either stop the process holding port `3000` or let Vite auto-select the next open port shown in the terminal (e.g., `http://localhost:3001`), or run `npx vite --port 3005`. |
| **Blank/Unavailable cards in `npm run preview`** | Expected when running a production build (`dist/`) without `VITE_API_BASE_URL`. Run `npm run dev` to preview with connected sample data. |
| **Sample data not appearing in `npm run dev`** | Ensure `.env` / `.env.local` does not set an unreachable `VITE_API_BASE_URL`. Leave `VITE_API_BASE_URL=` empty for local sample preview. |
| **TypeScript or test errors** | Run `npm run typecheck` and `npm test` to pinpoint the failing file; ensure dependencies match `package-lock.json`. |
| **Browser console errors on stale cache** | Hard-refresh (`Ctrl+Shift+R`) after restarting `npm run dev`. |

---

## 8. Project Structure

```text
├── HOW_TO_PREVIEW.md          # Local installation & preview guide
├── .env.example               # Public environment variable template
├── package.json               # Scripts (dev, build, preview, typecheck, test) & deps
├── vite.config.ts             # Vite configuration (port 3000, manualChunks)
├── design-system/             # Master CSS tokens & base component styles (Light theme)
├── docs/                      # Architecture audits, UI research & migration reports
└── src/
    ├── auth/                  # Role presets, permissions & AuthContext
    ├── charts/                # Recharts financial, status & ranked comparison charts
    ├── components/
    │   ├── layout/            # AppShell, Sidebar, Topbar, Breadcrumbs
    │   └── ui/                # Base UI dialogs/drawers/controls & Recharts Chart wrapper
    ├── data/                  # localPreviewDataset.ts, dashboardAdapter.ts, derivation
    ├── hooks/                 # Shared async resource & filter state hooks
    ├── pages/                 # All 16 Super Admin route components
    ├── services/              # apiClient.ts & globalRecordIndex.ts
    ├── styles/                # Application layout & responsive CSS rules
    ├── tests/                 # Vitest + Testing Library unit/integration suites
    ├── types/                 # TypeScript contracts for entities, auth & dashboard
    └── utils/                 # Formatting, CSV export & status tone helpers
```
