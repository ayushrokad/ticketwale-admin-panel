# Removed Functionality & Files

| Removed Item | Path | Reason |
| :--- | :--- | :--- |
| Standalone Gate Staff Dashboard entry | `src/features/organizer/auth/organizerPermissions.ts`, `src/auth/RoleResolver.ts`, `src/app/organizer/OrganizerRoutes.tsx` | Consolidated Gate Staff directly onto its primary operational landing screen (`/organizer/scanner`) without removing scanner, tickets, notifications, or profile access. |
| Duplicate Organizer login screen | `src/features/organizer/auth/OrganizerLoginPage.tsx` | Zero imports remaining after unifying `/organizer/login` into `/login`. |
| Login UI Dev Role Shortcuts & type helper | `src/pages/LoginPage.tsx`, `src/config/devCredentials.ts` | Removed development-only shortcut buttons from `/login` for production readiness. |
