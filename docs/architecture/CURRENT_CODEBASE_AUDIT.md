# Ticketwale Super Admin — Current Codebase Audit

## 1. Executive Summary
Ticketwale Super Admin is a React 19 + TypeScript + Vite 6 single-page application with 16 operational modules, RBAC permissions, hybrid financial governance (Platform Collection Model A vs Organizer Collection Model B), Table/Card view switching, Recharts visualizations, and a local preview dataset.

While the UI, tests (13 files, 53 tests), and production build are healthy, the `src/` directory is currently organized by technical layer (`pages/`, `components/`, `data/`, `services/`, `hooks/`, `types/`) rather than by business feature. Several page components have grown large (670–1,050+ lines) because they combine data fetching, filtering, KPI derivation, column/card definitions, drawers, and mutations in a single file.

## 2. Project & Dependency Inventory
- **Runtime Dependencies:** `react` (^19.1.0), `react-dom` (^19.1.0), `react-router-dom` (^7.5.0), `recharts` (^3.11.3), `lucide-react` (^0.511.0), `@base-ui/react` (^1.9.0), `@fontsource-variable/google-sans-flex`, `@fontsource/jetbrains-mono`.
- **Tooling & Test Dependencies:** `typescript` (~5.8.3), `vite` (^6.3.5), `@vitejs/plugin-react` (^4.4.1), `vitest` (^3.1.3), `@testing-library/react` (^16.3.0), `@testing-library/jest-dom` (^6.6.3), `jsdom` (^26.1.0).
- **Root Configs:** `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `wrangler.jsonc`, `.env.example`, `.gitignore`.
- **Design System:** `design-system/tokens.css`, `design-system/components.css`, `src/styles/app.css`.

## 3. Identified Architectural & Code-Quality Issues
1. **Flat `src/pages/` Coupling:** All 18 page files (`16` modules + `LoginPage` + `ForgotPasswordPage`) live in a single flat folder. Large pages (`FinancialManagementPage.tsx` at 1,052 lines, `OrganizationsPage.tsx` at 902 lines, `DashboardPage.tsx` at 787 lines, `EventsPage.tsx` at 674 lines) mix UI layout, filter definitions, KPI derivations, and drawer forms.
2. **Large Monolithic Preview Dataset:** `src/data/localPreviewDataset.ts` (~1,600+ lines) holds all entity fixtures and the mock API router in one file.
3. **App Entry & Routing Mix:** `src/App.tsx` and `src/main.tsx` sit directly under `src/` instead of a dedicated `src/app/` composition layer.
4. **Inconsistent Import Paths:** Pages import across `../components/...`, `../data/...`, `../services/...`, `../utils/...` without a clean path alias (`@/`).
5. **Authentication Boundary:** Demo credentials are now isolated to untracked `.env` (`VITE_DEMO_ADMIN_EMAIL` / `VITE_DEMO_ADMIN_PASSWORD`) for local dev preview only; production requires connecting `POST /api/super-admin/auth/login` and `POST /api/super-admin/auth/forgot-password`.
6. **Client & Developer Documentation Gap:** Existing `docs/` files are design/QA audit trackers rather than client-friendly system overviews, data-flow guides, and per-module references.

## 4. Recommended Improvements
1. Introduce `@/` path alias in `tsconfig.json` and `vite.config.ts` for clean, predictable imports.
2. Create `src/app/` for `App.tsx`, `main.tsx`, and route/provider composition.
3. Establish `src/features/<module>/` homes for all 16 business modules (plus `auth/`), extracting cohesive sub-components/hooks from the largest pages (`dashboard`, `organizations`, `finance`, `events`) while keeping thin route re-exports if needed.
4. Keep `src/components/ui/` and `src/components/layout/` strictly feature-agnostic.
5. Add comprehensive client & developer documentation (`README.md`, `docs/architecture/*`, `docs/modules/*`).
