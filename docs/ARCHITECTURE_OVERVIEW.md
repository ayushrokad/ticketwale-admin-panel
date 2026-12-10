# Ticketwale Unified Application Architecture Overview

- **Single Entry Point (`/login`):** Unified authentication via `AuthContext.tsx` + `RoleResolver.ts`:
  - Super Admin / Platform roles (`super_admin`, `platform_admin`, `finance_admin`, `operations_manager`, `support_executive`, `read_only_auditor`) → `/dashboard` (`AppShell`).
  - Organizer / Admin / Sub Admin → `/organizer/dashboard` (`OrganizerShell`).
  - Gate Staff (`gate_staff`) → `/organizer/scanner` (`OrganizerShell` — preserves scanner, ticket verification, scan history states, tickets, notifications, and profile).
- **Shared Super Admin Design System:** Both workspaces reuse `SidebarNavItem`, `PageHeader`, `SummaryKpiGrid`, `ModuleFilterBar`, `DataTable`, `RecordCard`, `DetailDrawer`, `SmartPopover`, `StatusBadge` + `STATUS_REGISTRY`, and global `<MotionConfig reducedMotion="user">`.
