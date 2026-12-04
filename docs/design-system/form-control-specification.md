# Form Control & Filter Drawer Design Specification

**Authority:** Ticketwale Super Admin Design Audit (`F1–F14`) + Apple HIG Input, Pop-up Button, Menu & Toggle Principles  
**Brand Assets:** `/assets/brand/ticketwale-icon.png`, `/assets/brand/ticketwale-logo-light.png`, `/assets/brand/ticketwale-logo-dark.png`

---

## 1. Filter UX Architecture
- **No permanent large filter walls above dashboards/tables.**
- Compact toolbar row displays:
  - Restrained `FilterButton` (neutral surface, soft border, Filter icon, active count badge *only* when filters active)
  - Concise active-filter summary / removable `AppliedFilterChip` items
  - `Clear all` control when filters are active
- Right-aligned `FilterDrawer`:
  - **Desktop:** `440px` right slide-over drawer with fixed header (`Reset` + close), scrollable grouped filter sections, sticky footer (`Cancel` + primary `Apply Filters`).
  - **Tablet:** adaptive width (`min(480px, 92vw)`).
  - **Mobile (`< 640px`):** full-screen filter sheet (`100vw × 100dvh`) with sticky `Apply Filters` & `Reset` controls.
  - **Draft Isolation:** Changes inside drawer modify local draft state only; closing without `Apply Filters` never mutates page state.
  - **Empty Select Policy:** Never append `(0)` counts to empty selectors; render clear empty state (`No options available`) or disabled hint cleanly.

---

## 2. Custom Shared Control System (Zero Native OS Select Chrome)
All pages must consume the custom control components built strictly with `tokens.css` variables (`12px` floor, `>= 3:1` control borders, subtle `--focus-ring`, zero raw hexes):
- `TextField`, `SearchField`, `NumberField`, `CurrencyField`, `TextArea`
- `SelectField` (accessible custom pop-up menu with checkmark, search for `> 6` options, keyboard Arrow/Enter/Escape)
- `MultiSelect` (searchable menu, custom `Checkbox`, selected count, Select All, Clear, Apply)
- `Checkbox` (rounded-square w/ checked + indeterminate states), `RadioGroup` (circular w/ inner dot & optional description), `Switch` (`role="switch"` compact track)
- `DatePicker` & `DateRangePicker` (custom calendar popover w/ month/year navigation, Today shortcut, Clear, preset ranges)
- `SegmentedControl` (mutually exclusive horizontal tabs/modes)
- `FormField`, `FieldError`, `FieldHint`
