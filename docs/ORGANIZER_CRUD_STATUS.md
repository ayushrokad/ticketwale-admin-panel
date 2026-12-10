# Organizer CRUD Status Matrix

| Entity | Create | Read / List | Update | Delete | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Organization | Implemented | Implemented | Partial (backend read-only check) | N/A | Square 1:1 logo upload via `POST /upload/file/Organization` |
| Event | Implemented (`draft`) | Implemented + filter/search | Implemented + prefill | Implemented (0 zones + password) | Edit hidden/locked after `bookingStartDate` |
| Zone & Categories | Implemented | Implemented + search | Implemented (`PUT /zone/update/{id}`) | Implemented (password confirm) | Sum of category quantities <= capacity |
| Team Members | Implemented (role-scoped) | Implemented (role tabs + `getById`) | Password change (`changePassword/{id}`) | Implemented (password confirm) | Role complexity enforced (10-digit phone, 8+ char symbol pw) |
| Staff Assignments | Implemented (`assign/{staffId}`) | Implemented (`getAssign`) | N/A | Implemented (`deleteAssign/{id}`) | Duplicate staff+event assignment blocked client-side |
| Complimentary Tickets | Implemented (local) | Implemented (local) | Return / Revert | N/A | Device-local only (`localStorage`) |
