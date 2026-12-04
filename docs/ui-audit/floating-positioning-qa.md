# Floating Positioning QA Report

- **Root Cause Reproduced & Fixed:** `Pagination.tsx` (`Rows` dropdown in Financial Management → Transactions) uses `SelectField`, which previously rendered a static `position: absolute; top: calc(100% + 6px)` div inside `.tw-ctrl-wrap`. Migrating `SelectField`, `MultiSelect`, `DatePicker`, `DateRangePicker`, and `DataTable` Columns chooser to `SmartPopover` (`@base-ui/react/popover` -> `@floating-ui/react-dom`) enables Portal rendering, automatic `bottom ↔ top` flipping near bottom edges, horizontal edge shifting, and `--available-height` internal scrolling.
- **Automated Verification (`floatingPositioning.test.tsx`):**
  - Confirmed `Pagination` `Rows per page` renders inside a Portal in `document.body` outside `overflow: hidden` ancestors and updates `pageSize` cleanly.
  - Confirmed `SelectField`, `DatePicker`, and `DataTable` Columns menu mount inside `.tw-floating-popup` Portals and dismiss on `Escape`.
  - `npm.cmd run typecheck`: Passed (0 errors).
  - `npm.cmd test`: Passed (`10/10` test files, `38/38` tests).
  - `npm.cmd run build`: Clean production build (`dist/`).
