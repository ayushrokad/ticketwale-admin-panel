# Ticketwale Organizer Panel — Phase 1 Repository Audit

## 1. Existing Super Admin Architecture
- **Stack:** React 19, TypeScript 5.8, Vite 6, React Router 7, Base UI (`@base-ui/react`), Lucide React, Recharts, Vitest + React Testing Library.
- **Routing:** `src/app/router/AppRoutes.tsx` handles `/login`, `/forgot-password`, and `/*` wrapped in `AppShell` + `ProtectedRoute`.
- **Auth & RBAC:** `src/auth/AuthContext.tsx` and `src/auth/permissions.ts` govern Super Admin sessions (`tw_super_admin_session_v1`) and platform-level `PlatformRole`s.
- **API Client:** `src/services/apiClient.ts` provides `fetchApiResource` / `mutateApiResource` for Super Admin endpoints.

## 2. Isolation & Integration Strategy
- **Separate Route Boundary:** Mount `/organizer/*` in `AppRoutes.tsx` before the Super Admin `/*` catch-all so Super Admin routes, auth, and `AppShell` remain 100% untouched.
- **Separate Auth Boundary:** `OrganizerAuthProvider` (`tw_organizer_session_v1`) manages Organizer-ecosystem roles (`organizer`, `admin`, `sub_admin`, `gate_staff`) independently from `AuthProvider`.
- **Separate API Client:** `src/services/organizer/organizerApiClient.ts` targets `https://ticketwale.live/api` (overridable via `VITE_ORGANIZER_API_BASE_URL`), sends the decrypted token in the `jwt` header, and AES-decrypts only the login response.
- **Shared Primitives Reused:** `Button`, `FormField`, `TextField`, `StatusBadge`, `Tooltip`, and `MotionConfig` (`motion/react`).
