# Organizer Functional QA Report

- **Verification Commands:**
  - `npm.cmd run typecheck` (`tsc --noEmit`)
  - `npm.cmd test` (`vitest run`)
  - `npm.cmd run build` (`tsc -b && vite build`)
- **Verified Capabilities:**
  - 5-role unified authentication & route isolation (`Super Admin`, `Organizer`, `Admin`, `Sub Admin`, `Gate Staff`) + safe rejection of unknown backend roles.
  - Event prefill edit & publish guard, Zone create/edit/delete, Analytics negative inventory handling, Complimentary local allocations & revert/return, HTTP `401` translation, and Super Admin visual parity (`AppShell` / `SidebarNavItem` / `DataTable` / `Breadcrumbs`).
  - Zero Super Admin regressions across all 16 Super Admin modules.
