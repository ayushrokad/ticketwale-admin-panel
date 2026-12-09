# Ticketwale Admin Panel — User Access & Authentication Reference

> **Security Notice:** Never commit plaintext passwords, API keys, or `.env` / `.env.local` files to Git. Treat any password shown in screenshots or shared chats as exposed and rotate it immediately before production use.

## 1. Panel Inventory

This repository contains **one** administrative application: the **Ticketwale Super Admin Panel**. There are no separate Organizer, Sub-Admin, or Gate Staff login panels or routes in this codebase.

| Field | Details |
| :--- | :--- |
| **Panel Name** | Ticketwale Super Admin Panel |
| **Login URL / Route** | `/login` (with `/forgot-password` for password-reset requests) |
| **User Email** | Configured per environment (`ADMIN_DEMO_EMAIL` in local `.env`/`.env.local`, or backend user account when `VITE_API_BASE_URL` is set) |
| **User Role** | `super_admin` (local dev auth returns `super_admin`; production backend returns the user's assigned `PlatformRole` such as `super_admin` or `platform_admin`) |
| **Access Scope** | All 16 Super Admin modules (`/dashboard`, `/live-activity`, `/alerts`, `/organizations`, `/events`, `/customers`, `/bookings`, `/tickets`, `/financial-management`, `/platform-team`, `/gate-operations`, `/support`, `/notifications`, `/analytics`, `/reports`, `/roles-permissions`) |
| **Authentication Type** | 1. **Production Backend:** `POST {VITE_API_BASE_URL}/api/super-admin/auth/login`<br>2. **Local Dev Demo:** Vite dev middleware (`localDevDemoAuthPlugin` in `vite.config.ts`) at `POST /api/super-admin/auth/login` |
| **Password Status** | **Not configured in repository** (intentionally omitted; must be set in untracked `.env` / `.env.local` for local dev or managed in the backend auth service) |
| **Credential Reference** | Local dev: `.env` or `.env.local` (`ADMIN_DEMO_EMAIL`, `ADMIN_DEMO_PASSWORD`)<br>Production: Organization password manager / backend identity store |
| **Setup Instructions** | See Section 2 below |

---

## 2. How to Configure Login Access

### Option A: Local Development Authentication (No Backend Required)

The Vite dev server includes `localDevDemoAuthPlugin()` in [vite.config.ts](../vite.config.ts), which reads **server-only** environment variables (no `VITE_` prefix, so they are never bundled into browser JavaScript).

1. Copy `.env.example` to `.env.local` (or `.env`) in the project root. Both are ignored by `.gitignore`.
2. Set your local development credentials:
   ```env
   ADMIN_DEMO_EMAIL=admin@ticketwale.com
   ADMIN_DEMO_PASSWORD=<your-local-dev-password>
   ```
3. Restart `npm run dev` and sign in at `/login`.

> **Why the "Authentication service unavailable" error occurs:** If neither `VITE_API_BASE_URL` nor `.env`/`.env.local` (`ADMIN_DEMO_EMAIL` + `ADMIN_DEMO_PASSWORD`) is configured, `localDevDemoAuthPlugin()` returns HTTP `501`, and the login page displays `"Authentication service is not configured. Configure VITE_API_BASE_URL or local.env dev credentials."`

### Option B: Production / Staging Backend Authentication

1. Set `VITE_API_BASE_URL` in your deployment environment (or `.env.local` for local testing against a backend):
   ```env
   VITE_API_BASE_URL=https://api.your-domain.com
   ```
2. Ensure the backend implements `POST /api/super-admin/auth/login` accepting `{ email, password, rememberMe }` and returning `{ role: PlatformRole }`.
3. Create the Super Admin account in your backend identity store.

---

## 3. Credential Security Rules

- `.gitignore` excludes `.env` and `.env.*` (except `.env.example`).
- Never prefix secret credentials with `VITE_` (Vite exposes `VITE_*` variables to client-side browser bundles).
- Never store real or production passwords in `docs/USER_ACCESS.md` or any tracked file.
