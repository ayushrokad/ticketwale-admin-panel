# Routing & Permissions

## Router Composition
Routes are centralized in `src/app/router/AppRoutes.tsx`:
- **Public Auth Routes (outside `AppShell`):** `/login` (`LoginPage`), `/forgot-password` (`ForgotPasswordPage`). Authenticated users visiting `/login` redirect automatically to `/dashboard`.
- **Protected Application Routes (inside `AppShell`):** All 16 modules wrap `<ProtectedRoute resource="...">`. Unauthenticated sessions redirect to `/login` with return path preserved.

## Role-Based Access Control (RBAC)
Permissions are defined in `src/auth/permissions.ts`:
- `super_admin` (`Platform Owner`): Full view, create, edit, approve, export, reconcile, manage, and sensitive PII/financial visibility across all 16 modules.
- Delegated internal roles (`finance_manager`, `operations_manager`, `support_executive`, `event_moderator`, `read_only_analyst`) enforce strict least-privilege visibility via `can(resource, action)` and `canViewFinancialAmounts(role)`.
- **Strict Boundary:** Organizer-level roles (`Admin`, `Sub Admin`, `Gate Staff`) shown under `Organizations → Detail → Team → Member Roles` are organizer-scoped and never grant internal platform Super Admin permissions.
