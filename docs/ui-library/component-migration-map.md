# Component Migration Map

| File | Migration Action | Library Primitive | Consumers Affected |
| :--- | :--- | :--- | :--- |
| `src/components/ui/chart.tsx` | **Created** | `recharts` (`ResponsiveContainer`, `Tooltip`, `Legend`) | All chart components |
| `src/charts/MultiLineFinancialChart.tsx` | **Migrated** | Recharts `LineChart` + `ChartContainer` | Dashboard, Analytics |
| `src/charts/BookingStatusBarChart.tsx` | **Migrated** | Recharts vertical `BarChart` + `ChartContainer` | Dashboard |
| `src/charts/RankedComparisonBars.tsx` | **Migrated** | Recharts vertical `BarChart` + `ChartContainer` | Dashboard, Inventory/Analytics |
| `src/components/ui/DetailDrawer.tsx` | **Upgraded** | `@base-ui/react/dialog` | All entity detail views across 16 pages |
| `src/components/ui/FilterDrawer.tsx` | **Upgraded** | `@base-ui/react/dialog` + unified `Button` | `FilterBar`, `ModuleFilterBar` (all 16 pages) |
| `src/components/ui/ConfirmDialog.tsx` | **Upgraded** | `@base-ui/react/alert-dialog` | Team, Roles, Finance, Orgs, Events |
| `src/components/ui/Modal.tsx` | **Upgraded** | `@base-ui/react/dialog` | `CommandPaletteModal` (`Topbar`) |
| `src/components/ui/controls/Checkbox.tsx` | **Upgraded** | `@base-ui/react/checkbox` | `MultiSelect`, `DataTable`, forms |
| `src/components/ui/controls/Switch.tsx` | **Upgraded** | `@base-ui/react/switch` | Roles, Support, Notifications |
| `src/components/ui/controls/RadioGroup.tsx` | **Upgraded** | `@base-ui/react/radio-group` + `radio` | Filters, Finance model selection |
| `src/components/ui/controls/SegmentedControl.tsx` | **Upgraded** | `@base-ui/react/tabs` | `ChartCard`, `SubNavTabs` |
| `src/components/ui/Accordion.tsx` | **Added** | `@base-ui/react/accordion` | Collapsible sections |
| `src/components/ui/Tooltip.tsx` | **Added** | `@base-ui/react/tooltip` | Icon buttons & KPI hints |
