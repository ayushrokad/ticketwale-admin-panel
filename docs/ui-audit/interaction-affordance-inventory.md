# Interaction Affordance Inventory — Ticketwale Super Admin

| Component / Element | Category | Cursor | Hover / Focus / Selected Affordance | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Clickable `DataTable` Row** (`onRowClick`) | Navigate / Open Drawer | `pointer` | Soft light tint (`--bg-canvas`), subtle 3px left accent bar (`--accent-text`), `tabIndex=0`, `Enter`/`Space` support, `:focus-visible` ring | **Implemented** |
| **Non-clickable `DataTable` Row** | Informational only | `default` | Strictly flat; no hover tint or cursor change | **Implemented** |
| **Selected `DataTable` Row** | Active selection | `pointer` / Checkbox | Persistent `--accent-tint` highlight + left accent bar preserved on hover | **Implemented** |
| **Sortable Table Column Header** | Interactive Sort | `pointer` | `.tw-sort-btn` subtle background tint & `:focus-visible` ring | **Implemented** |
| **Drill-down `KpiCard`** (`drilldownPath`) | Navigate to Module | `pointer` | `.tw-card-interactive` border emphasis, `--raised-shadow` elevation, `ArrowRight` slide (`prefers-reduced-motion` aware) | **Implemented** |
| **Informational Card** (`.tw-card`) | Informational only | `default` | Static flat surface; no pointer cursor or lift | **Implemented** |
| **Buttons (`Button.tsx`)** | Perform Action | `pointer` / `not-allowed` | Hover surface shift, active press scale (`0.985` when reduced-motion off), `0.48` disabled opacity | **Implemented** |
| **Sidebar Navigation & Controls** | Navigate / State Change | `pointer` | Persistent active route indicator distinct from hover, clear `:focus-visible` outlines | **Verified** |
