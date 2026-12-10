# Organizer Navigation & Action Consolidation Audit

## Team Directory vs. Event Staff Roster (Retained Distinct Workflows)
- **Team Directory (`/organizer/staff/workspace`):** Manages organization member accounts (`Admin`, `Sub Admin`, `Gate Staff`), member creation, subordinate password resets, and account deletion.
- **Event Staff Roster (`/organizer/assignments`):** Schedules existing eligible `Gate Staff` onto specific events (`POST /event/assign/{staffId}`).
- Retained as two distinct sidebar destinations under **Team & Setup** with explicit naming (`Team Directory` vs `Event Staff Roster`) so their operational purposes never collide.

## Consolidated Redundant Actions
- Removed duplicate `Events`, `Analytics`, and `Tickets` quick-action buttons from the Dashboard's Quick Actions card because the 4 executive KPI cards directly above already navigate cleanly to those exact modules via their card footers. Replaced that card with **Team, Allocations & Orders** linking to distinct non-KPI workflows (`Team Directory`, `Event Staff Roster`, `Complimentary`, `Orders`).
