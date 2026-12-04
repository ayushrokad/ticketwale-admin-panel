# Component Decision Matrix — Ticketwale Super Admin

| Component Category | Selected Solution | Alternative Considered | Reason for Selection | Implementation |
| :--- | :--- | :--- | :--- | :--- |
| **Buttons & CTAs** | Unified `Button` (`primary`, `secondary`, `ghost`, `danger`) | Multiple ad-hoc `<button>` styles | Enforces max 1 primary CTA per page, consistent height/radius/focus | `src/components/ui/Button.tsx` |
| **Search & Command** | Unified `SearchField` + Topbar Global Search | Browser `<input type="search">` | Consistent icon alignment, clear button, keyboard shortcut | `src/components/ui/controls/SearchField.tsx`, `Topbar.tsx` |
| **Form Controls** | Custom `controls/*` family | Native HTML inputs / MUI | Zero external runtime overhead, Apple-inspired states, Light theme tokens | `src/components/ui/controls/*` |
| **Filter System** | `FilterButton` + `FilterDrawer` + `AppliedFilterChip` | Always-visible filter panels | Saves vertical space, uniform Apply/Reset/Clear-all UX | `FilterButton.tsx`, `FilterDrawer.tsx`, `ModuleFilterBar.tsx` |
| **KPI & Chart Cards** | `KpiCard`, `SummaryKpiGrid`, `ChartCard` | Tremor / Recharts | Lightweight, zero-bloat, tabular numerals, consistent borders | `KpiCard.tsx`, `SummaryKpiGrid.tsx`, `ChartCard.tsx` |
| **Data Tables** | `DataTable` + `Pagination` | TanStack Table / AntD | Built-in sorting, selection, pagination, empty/loading states | `DataTable.tsx`, `Pagination.tsx` |
| **Drawers & Modals** | `DetailDrawer`, `FilterDrawer`, `Modal`, `ConfirmDialog` | Vaul / Radix Dialog | Consistent backdrop, Escape-to-close, scroll lock, footer actions | `DetailDrawer.tsx`, `Modal.tsx`, `ConfirmDialog.tsx` |
| **Status Indicators** | `StatusBadge` | Per-page badge styles | One semantic colour per business status across all 16 pages | `StatusBadge.tsx` |
| **Icons** | `lucide-react` | Iconify / Heroicons | Already installed (`^0.511.0`), uniform stroke weight | `lucide-react` |
| **Toasts** | `Toast` | Sonner | Lightweight, integrated with action handlers | `Toast.tsx` |
