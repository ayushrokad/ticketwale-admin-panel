# Design System Specification — Ticketwale Super Admin

## 1. Theme & Surface Tokens
- **Theme:** Light theme exclusively (no dark or high-contrast theme toggles).
- **Typography:** `Google Sans Flex Variable` (`@fontsource-variable/google-sans-flex`) for UI & headings; `JetBrains Mono` (`@fontsource/jetbrains-mono`) for references, IDs, and tabular numerals (`font-variant-numeric: tabular-nums`).
- **Scrollbars:** Slim, subtle 6px/thin scrollbars across main viewport, sidebar, drawers, and table containers.

## 2. Component Standards
- **Buttons (`Button.tsx`):** `primary`, `secondary`, `ghost`, `danger` variants; max 1 primary CTA per page; consistent `36px` default height and `8px` radius.
- **Inputs (`controls/*`):** `TextField`, `SearchField`, `SelectField`, `MultiSelect`, `NumberField`, `CurrencyField`, `DatePicker`, `DateRangePicker`, `Checkbox`, `RadioGroup`, `Switch`, `TextArea`, `SegmentedControl`. Zero native `<select>` elements.
- **Cards (`KpiCard`, `ChartCard`):** Neutral-first white surfaces, `1px` subtle border, `12px` radius, consistent padding, and `tabular-nums` alignment.
- **Tables (`DataTable`, `Pagination`):** Sortable headers, row selection, pagination, and `StatusBadge` semantic pills.
- **Drawers & Modals (`FilterDrawer`, `DetailDrawer`, `Modal`, `ConfirmDialog`):** Right-side drawers with backdrop, Escape-to-close, and sticky footer actions.
