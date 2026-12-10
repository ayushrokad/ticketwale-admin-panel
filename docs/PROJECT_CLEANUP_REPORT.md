# Project Cleanup Report

1. **Staff Dashboard Removal:** Removed `'dashboard'` permission for `gate_staff` in `src/features/organizer/auth/organizerPermissions.ts`. Updated `RoleResolver.ts`, `OrganizerRoutes.tsx`, `OrganizerShell.tsx`, and `LoginPage.tsx` so `gate_staff` lands directly on `/organizer/scanner` while retaining full QR scanner, manual ticket verification, tickets, notifications, and profile access.
2. **Login Page Cleanup:** Removed the `"Dev Role Shortcuts (prefills form)"` section and associated shortcut state/prefill code from `src/pages/LoginPage.tsx`, leaving only the production split-screen authentication experience. Legitimate local dev auth via `vite.config.ts` continues validating submitted credentials cleanly.
3. **Dead File Removal:** Removed verified unreferenced files (`src/features/organizer/auth/OrganizerLoginPage.tsx` and `src/config/devCredentials.ts`).
