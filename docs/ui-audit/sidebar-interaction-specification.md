# Sidebar Interaction & Global Table Row Hover Specification

## 1. Adaptive Sidebar Interaction Model
- **Three-Zone Flex Column:** Fixed top `.sidebar-header` (brand mark + collapse/expand button), independently scrollable middle `.sidebar-nav` with subtle thin scrollbar, fixed bottom `.sidebar-footer` (account identity card).
- **Hover vs Active Separation:** `.nav-item:hover` applies `--bg-surface-recessed`, whereas `.nav-item.active` AND `.nav-item.active:hover` keep `--accent-tint` + `--accent-text` so hover never visually overrides the active route.
- **Collapsed Icon Rail (`72px`):** Hides labels and group toggles cleanly while keeping every navigation route accessible via centered icons wrapped in Base UI `<Tooltip side="right">`.
- **Keyboard & Focus:** Every group toggle, nav link, collapse button, and profile trigger renders `:focus-visible` outlines using `--focus-ring`.

## 2. Global Table Row Hover Rule (`design-system/components.css` + `DataTable.tsx`)
- **All Data Rows (`.tw-table tbody tr:not(.tw-row-placeholder):hover td`):** Receive soft neutral `--bg-canvas` highlight with `var(--transition-fast)` regardless of whether `onRowClick` is present.
- **Placeholder & Header Exclusions:** `thead` rows and `.tw-row-placeholder` (empty/unavailable) rows do not highlight.
- **Clickable vs Non-Clickable Distinction:** Only `.tw-row-clickable` rows receive `cursor: pointer`, a `3px` left accent indicator (`--accent-text`), `tabIndex={0}`, and `Enter`/`Space` keyboard activation.
- **Selected Rows (`.tw-row-selected`):** Maintain `--accent-tint` background and left indicator cleanly on hover.
