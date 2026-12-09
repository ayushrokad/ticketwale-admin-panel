# Organizer Functional Audit & Action Inventory

| Module | Interactive Control | Purpose | API / State Executed | Status |
| :--- | :--- | :--- | :--- | :--- |
| Login (`/login`) | Login Form + Dev Shortcuts | Unified 5-role auth | `POST /api/super-admin/auth/login` + `RoleResolver` | Implemented & tested |
| Dashboard | `Refresh` / `Create New Event` / `Organization Setup` | Metrics & onboarding | `GET /organizer/dashboard` | Implemented & tested |
| Dashboard | KPI Footers (`Analytics`, `Tickets`, `Events`, `Scanner`) | Direct metric drilldown | Role-scoped navigation | Implemented |
| Organization | Lookup + Create form + Square Logo Upload | Org setup | `GET /organizer/getOne`, `POST /upload/file/Organization`, `POST /organizer/create` | Implemented |
| Events | Search, Status Filter, Table/Card Toggle, Pagination | Event inventory | `GET /event/getAll` | Implemented |
| Create / Edit Event | Form + Prefill (`GET /event/getOne/{id}`) + Image Uploads | Create Draft / Edit Event | `POST /event/create`, `PUT /event/update/{id}` | Implemented |
| Event Details | Publish Toggle, Edit Event, Assign Staff, Delete Event | Publishing & deletion rules | Requires >=1 zone to publish; 0 zones + password to delete | Implemented & tested |
| Zones | Add Zone, Edit Zone, Delete Zone, Category Manager | Zone & category CRUD | `GET/POST/PUT/DELETE /zone/*` | Implemented |
| Team Directory | Role Tabs (`SegmentedControl`), Add Member, Detail Drawer, Pw Reset, Delete | Subordinate accounts | `GET /auth/getAllSub`, `POST /auth/createSub`, `POST /auth/changePassword/{id}`, `POST /auth/deleteSub/{id}` | Implemented |
| Event Staff Roster | Event Picker, Search, Assign Staff, Remove Assignment | Venue gate scheduling | `GET /event/getAssign`, `POST /event/assign/{id}`, `POST /event/deleteAssign/{id}` | Implemented |
| Analytics | Org Summary KPIs + Event Cards + Zone Drawer | Read-only inventory breakdown | `GET /organizer/analytics`, `GET /organizer/analyticsEvent/{id}` | Implemented & tested |
| Tickets | Search, Status Filter, Pagination, Detail Drawer | Ticket inspection | `GET /organizer/allticket` | Implemented |
| Complimentary Tickets | Assign / Return / Revert | Local device allocation balance | `localStorage` (`tw_complimentary_tickets_local_v1`) | Implemented & tested |
| Orders / Notifications / Scanner | Search / Manual Verify UI | Pending live API modules | Honest unavailable / pending states | Implemented (awaiting backend) |
