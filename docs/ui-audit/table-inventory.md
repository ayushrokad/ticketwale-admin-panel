# Table Inventory — All 16 Super Admin Pages

| Page | Table(s) | Recommended & Applied Density | Key Column Improvements |
| :--- | :--- | :--- | :--- |
| **Events** | Events Directory, Zones, Categories | `standard` | `minWidth: 230px` 2-line Event identity cell, 2-line Venue+Location, readable IST `formatScheduleWindow` with ISO tooltip, `nowrap` Status & Collection Model |
| **Organizations** | Directory, Org Events, Org Team, Org Bookings | `standard` | Entity `minWidth`, populated `date` & consistent `'event'` status badge on Org Events |
| **Live Activity** | Activity Table | `compact` | High-density operational scan + row click detail drawer |
| **Gate Operations** | Scan History (`scans`), Gate Staff | `compact` / `standard` | High-density scan ledger + registry status tones |
| **Financial Management** | Transactions, Models, Commissions, Balances, Refunds, Payouts, Settlements, Reconciliation | `compact` / `standard` / `comfortable` | `comfortable` density for multi-column Balances & Settlements; aligned `.num` columns |
| **Dashboard, Customers, Bookings, Tickets, Alerts, Team, Notifications, Reports, Roles** | Summary & Module DataTables | `standard` | Shared `.tw-table` `.num` nowrap, sticky header, subtle row hover, column visibility & density toggle |
