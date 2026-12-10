# Organizer Tables, Cards, KPIs & Filter System Consistency Report

## Shared Component Adoption Across Organizer Modules
Rather than duplicating table, card, KPI, and filter primitives inside Organizer folders, every core record-list screen now renders Super Admin's enterprise primitives inside `<section className="tw-card">`:

1. **`PageHeader` & `Breadcrumbs`:** Unified page title hierarchy, subtitle copy, and breadcrumb navigation across `OrganizerDashboardPage`, `OrganizerEventsPage`, `OrganizerTicketsPage`, `TeamManagementPage`, `CreateEditEventPage`, `EventDetailsPage`, and `OrganizerAnalyticsPage`.
2. **`SummaryKpiGrid`:** Standardized 4-column executive metric strips in `OrganizerEventsPage` and `OrganizerTicketsPage`, matching `EventsPage` and `DashboardPage`.
3. **`ModuleFilterBar`:** Standardized collapsible/resettable filter controls with active result counts on Events and Tickets.
4. **`DataTable` Full Toolbar:** Enabled `enableColumnChooser`, `enablePagination` (with smart `Pagination` page-size selector), `searchQuery`/`onSearchChange`, `onRefresh`/`lastUpdated`, `onExport` (CSV), `sortValue` column sorting, and density toggles.
5. **`RecordCard`:** Card-view switcher (`viewId="organizer.events"`, `organizer.tickets`, `organizer.team`) renders Super Admin's structured `RecordCard` with status pill, balanced fields grid, and action footer.
6. **Structured Multi-Line Cells:** Reused `.tw-cell-primary`, `.tw-cell-meta`, `.tw-cell-nowrap`, and `.tabular` classes across all table cells.

## Remaining Limitations & Exclusions
- Super Admin-only financial governance columns (GMV split, Collection Model A/B, Platform Revenue) are intentionally omitted from Organizer tables per authorization boundary rules.
- `Orders`, `Notifications`, and `Scanner History` maintain honest unavailable / API-pending states in production.
