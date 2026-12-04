# Cross-Page Consistency Audit — All 16 Super Admin Pages

**Audit Scope:** All 16 routes in `src/pages/*.tsx`  
**Theme:** Light theme only

| # | Page | KPIs Populated | Tables / Lists Populated | Charts / Analytics | Detail Drawer / Actions | Filters & Search | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Main Dashboard (`/`) | Yes (6 Executive + Financial Position) | Yes (Orgs, Bookings, Txns, Refunds, Payouts) | Yes (Financial Series, Booking Breakdown) | Yes (Drilldowns) | Yes (`FilterDrawer`) | **Complete** |
| 2 | Live Activity (`/activity`) | Yes | Yes (Activity Feed) | — | Yes (Entity links) | Yes (`ModuleFilterBar`) | **Complete** |
| 3 | Alerts Center (`/alerts`) | Yes | Yes (Alerts Table) | — | Yes (Detail Drawer + Actions) | Yes (`ModuleFilterBar`) | **Complete** |
| 4 | Organizations (`/organizations`) | Yes | Yes (Org Directory + Events/Team/Bookings) | — | Yes (Detail Drawer) | Yes (`ModuleFilterBar`) | **Complete** |
| 5 | Events (`/events`) | Yes | Yes (Events, Zones, Categories) | — | Yes (Detail Drawer) | Yes (`ModuleFilterBar`) | **Complete** |
| 6 | Customers (`/customers`) | Yes | Yes (Customer Directory) | — | Yes (Detail Drawer) | Yes (`ModuleFilterBar`) | **Complete** |
| 7 | Bookings & Orders (`/bookings`) | Yes | Yes (Bookings Table) | — | Yes (Detail Drawer) | Yes (`ModuleFilterBar`) | **Complete** |
| 8 | Tickets & Inventory (`/tickets`) | Yes | Yes (Issued Tickets, Complimentary, Zones) | — | Yes (Detail Drawer) | Yes (`ModuleFilterBar`) | **Complete** |
| 9 | Financial Management (`/finance`) | Yes | Yes (Txns, Models, Rules, Balances, Refunds, Payouts, Settlements, Reconciliation) | — | Yes (Detail Drawer + Tabs) | Yes (`ModuleFilterBar`) | **Complete** |
| 10 | Platform Team (`/team`) | Yes | Yes (Team Members) | — | Yes (Invite Modal / Drawer) | Yes (`ModuleFilterBar`) | **Complete** |
| 11 | Gate Operations (`/gates`) | Yes | Yes (Gate Scans, Gate Staff) | — | Yes (Detail Drawer) | Yes (`ModuleFilterBar`) | **Complete** |
| 12 | Support & Chats (`/support`) | Yes | Yes (Conversations) | — | Yes (Thread Drawer) | Yes (`ModuleFilterBar`) | **Complete** |
| 13 | Notifications (`/notifications`) | Yes | Yes (Notification Log) | — | Yes (Detail Drawer) | Yes (`ModuleFilterBar`) | **Complete** |
| 14 | Platform Analytics (`/analytics`) | Yes | Yes (Top Events Breakdown) | Yes (7 Analytics Sections) | Yes (Section Tabs) | Yes (`ModuleFilterBar`) | **Complete** |
| 15 | Reports & Exports (`/reports`) | Yes | Yes (Report History) | — | Yes (Generate Report Modal) | Yes (`ModuleFilterBar`) | **Complete** |
| 16 | Roles & Permissions (`/roles`) | Yes | Yes (Roles & Permission Matrix) | — | Yes (Role Editor) | Yes (`ModuleFilterBar`) | **Complete** |
