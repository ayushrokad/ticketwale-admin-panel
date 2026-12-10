# Component Architecture

- **Application Layout (`src/components/layout/`):** `AppShell`, `Sidebar`, `SidebarNavItem`, and `Topbar` own the persistent navigation frame, responsive mobile drawer, global search trigger, and account menu.
- **Shared UI (`src/components/ui/`):** Feature-agnostic primitives (`Button`, `DataTable`, `RecordCard`, `ViewModeToggle`, `KpiCard`, `SummaryKpiGrid`, `ChartCard`, `DetailDrawer`, `ConfirmDialog`, `SmartPopover`, `StatusBadge`, `StateViews`, `controls/*`).
- **Charts (`src/charts/`):** Recharts wrappers (`PlatformTrendChart`, `BookingStatusBarChart`, `MultiLineFinancialChart`, `RankedComparisonBars`) that accept typed series props and handle empty/restricted states.
- **Feature Modules (`src/features/` & `src/pages/`):** Own domain-specific filters, column/card mappings, KPI selections, and mutation workflows without polluting shared UI.
- **Data & Business Logic (`src/data/`, `src/utils/`):** Pure, unit-tested derivation functions (`deriveOrganizationSummary`, `deriveCustomerSummary`, `deriveFinanceOverview`, `bucketFinancialSeries`) separated from React rendering.
