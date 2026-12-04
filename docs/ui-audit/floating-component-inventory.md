# Floating Component Inventory — Ticketwale Super Admin

| Component | Consumers Across 16 Pages | Previous Positioning | Migrated Positioning (`SmartPopover`) |
| :--- | :--- | :--- | :--- |
| **`SelectField`** | `Pagination` (`Rows` dropdown), `FilterBar`, `ModuleFilterBar`, all Edit/Create Drawers | Static CSS `position: absolute; top: calc(100% + 6px)` inside `.tw-ctrl-wrap` (clipped near bottom of viewport!) | Base UI `Popover.Portal` + `Popover.Positioner` (`@floating-ui/react-dom` auto-flip, shift, `--available-height`) |
| **`MultiSelect`** | `FilterBar`, `ModuleFilterBar`, Roles & Analytics filters | Static `position: absolute` inside `.tw-ctrl-wrap` | `SmartPopover` Portal with auto-flip, horizontal shift & constrained scroll |
| **`DatePicker`** | `ModuleFilterBar`, form date inputs | Static `position: absolute` | `SmartPopover` Portal (`minWidth: 280`, `maxHeight: min(390px, --available-height)`) |
| **`DateRangePicker`** | Dashboard & Analytics date pickers | Static `position: absolute` | `SmartPopover` Portal (`minWidth: 300`, `maxHeight: min(430px, --available-height)`) |
| **`DataTable` Columns Menu** | All `DataTable` instances with `enableColumnChooser` | Static `.popover-menu` clipped by `.tw-table-wrap` or card overflow | `SmartPopover` Portal anchored to Columns trigger (`align="right"`, flip + shift) |
| **`Tooltip`** | Sidebar collapsed rail icons, Topbar icon buttons | Base UI `Tooltip.Positioner` (`@floating-ui`) | Already Floating UI (`zIndex: 80`) |
| **`DetailDrawer`, `FilterDrawer`, `ConfirmDialog`, `CommandPaletteModal`** | All 16 pages | Base UI `Dialog.Portal` / `AlertDialog.Portal` (`zIndex: 60–61`) | Portal overlays with backdrop, focus trap & scroll lock |
