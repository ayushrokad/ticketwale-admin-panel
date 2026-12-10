# System Overview

Ticketwale Super Admin is a client-side React + TypeScript single-page application designed for dual-mode operation:
1. **Connected API Mode (`VITE_API_BASE_URL` configured):** Fetches live JSON resources and submits mutations to the Ticketwale backend.
2. **Local Preview Mode (`VITE_API_BASE_URL` empty in `DEV`):** Serves a consistent, populated `localPreviewDataset` with a clear `Sample Data` indicator in the topbar.

## High-Level Architecture
```mermaid
flowchart LR
  User["Super Admin User"] --> Auth["AuthContext & ProtectedRoute"]
  Auth --> Shell["AppShell (Dark Ticket Sidebar + Topbar)"]
  Shell --> Features["16 Feature Modules (src/features/* & src/pages/*)"]
  Features --> UI["Shared UI & Charts (src/components/ui, src/charts)"]
  Features --> Services["API Client (src/services/apiClient.ts)"]
  Services -->|"VITE_API_BASE_URL set"| Backend["Ticketwale Backend API"]
  Services -->|"DEV & empty baseUrl"| Preview["Local Preview Dataset (src/data/localPreviewDataset.ts)"]
  Preview --> Derivations["Data Derivations (src/data/dataDerivation.ts)"]
  Derivations --> Features
```

## Key Architectural Pillars
- **Authentication & RBAC:** `AuthProvider` manages session state, `login()`, and `logout()`. `ProtectedRoute` guards every module route by authentication status and `hasPermission(role, resource, action)`.
- **Navigation:** `Sidebar` uses `SidebarNavItem` with a dark charcoal (`#141715`) shell and `#F4F5F3` ticket-stub active indicator.
- **Shared UI & View Modes:** `DataTable` + `RecordCard` + `ViewModeToggle` + `useViewMode` provide consistent Table/Card switching across 31 record views.
- **Deployment:** Configured for Cloudflare Workers / static SPA hosting (`wrangler.jsonc`, `public/_redirects`, `public/_headers`).
