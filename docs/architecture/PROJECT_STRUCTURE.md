# Project Structure

```text
ticketwale-super-admin/
├── design-system/          # Master CSS tokens (tokens.css) and base component styles (components.css)
├── docs/
│   ├── architecture/       # System overview, audit, structure, data flow, component architecture
│   └── modules/            # Documentation for all 16 Super Admin modules
├── public/                 # Static assets, Ticketwale brand PNGs, SPA _redirects/_headers
├── src/
│   ├── app/                # Application composition & router (AppRoutes.tsx)
│   ├── auth/               # AuthContext, ProtectedRoute, RBAC permissions
│   ├── charts/             # Recharts visualizations (PlatformTrendChart, BookingStatusBarChart, etc.)
│   ├── components/
│   │   ├── layout/         # AppShell, Sidebar, SidebarNavItem, Topbar
│   │   └── ui/             # Reusable DataTable, RecordCard, ViewModeToggle, KpiCard, controls/
│   ├── data/               # metricRegistry, dataDerivation, dashboardAdapter, localPreviewDataset
│   ├── features/           # Feature module entry points for all 16 modules + auth
│   ├── hooks/              # useAsyncResource, useViewMode
│   ├── pages/              # Route page components
│   ├── services/           # apiClient, globalRecordIndex
│   ├── styles/             # app.css
│   ├── tests/              # Vitest + React Testing Library suites
│   ├── types/              # Shared TypeScript contracts (auth, dashboard, entities, navigation)
│   └── utils/              # Formatters, CSV export, status tone mapping
├── .env.example            # Safe environment variable placeholders
├── tsconfig.json           # TypeScript config with @/* path alias
└── vite.config.ts          # Vite config with @ alias and manualChunks
```

## Where to Add New Code
- **New Page / Module:** Create page/components under `src/features/<module>/`, register route in `src/app/router/AppRoutes.tsx`, and add navigation metadata in `src/auth/permissions.ts`.
- **New Shared UI Component:** Add to `src/components/ui/` (or `src/components/ui/controls/` for form inputs).
- **New API Service:** Add typed fetch/mutation helpers in `src/services/`.
- **New Type:** Add shared business entities in `src/types/entities.ts` or dashboard types in `src/types/dashboard.ts`.
- **New Chart:** Add to `src/charts/`.
- **New Test:** Add `.test.ts` or `.test.tsx` in `src/tests/`.
