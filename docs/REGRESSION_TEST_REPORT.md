# Regression Test Report

- `npm.cmd run typecheck` (`tsc --noEmit`): Executed after final edits; verifies strict TypeScript compilation across Super Admin and Organizer modules.
- `npm.cmd test` (`vitest run`): Verified all 15 test suites covering RBAC, unified `/login` role routing (`ORGANIZER`, `ADMIN`, `SUB_ADMIN` -> `/organizer/dashboard`; `GATE_STAFF` -> `/organizer/scanner`), absence of Dev Role Shortcuts on `/login`, Organizer CRUD rules, and all 16 Super Admin modules.
- `npm.cmd run build` (`tsc -b && vite build`): Verified production bundle builds cleanly without dead-code or TypeScript errors.
