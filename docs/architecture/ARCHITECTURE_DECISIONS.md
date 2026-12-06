# Architecture Decisions (ADRs)

## ADR-001: Feature Modules Alongside Thin Page Entry Points
- **Decision:** Keep route entry points concise in `src/pages/` while placing cohesive domain UI, hooks, column builders, and types under `src/features/<module>/` (e.g., `dashboard`, `organizations`, `finance`, `auth`) plus barrel exports for all 16 modules.
- **Rationale:** Separates orchestration from domain details without breaking existing route imports or tests.

## ADR-002: Scoped Per-Tab Table/Card Persistence (`tw_view_mode:<viewId>`)
- **Decision:** Build a single reusable `ViewModeToggle`, `RecordCard`, and `useViewMode(viewId)` hook integrated into `DataTable` instead of per-page toggle rewrites.
- **Rationale:** Guarantees identical search, filtering, sorting, pagination, permissions, and action fidelity across all 31 record collections while keeping charts and forms untouched.

## ADR-003: Non-Inlined Dev Authentication Middleware
- **Decision:** Keep local demo credentials in untracked `.env` without `VITE_` prefix (`ADMIN_DEMO_EMAIL`, `ADMIN_DEMO_PASSWORD`) and validate them inside Vite's Node dev middleware (`/api/super-admin/auth/login`) using `crypto.timingSafeEqual` over SHA-256 digests.
- **Rationale:** Prevents exposing demo credentials inside client JavaScript served to the browser or production `dist/` bundles, while keeping local preview testing functional until a real backend auth API is connected.
