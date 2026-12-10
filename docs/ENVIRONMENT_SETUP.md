# Environment Setup Guide — Ticketwale Admin Panel

This document explains how environment configuration works across fresh developer checkouts, client environments, staging, and production builds using the centralized resolver in [`src/config/envConfig.ts`](../src/config/envConfig.ts).

---

## 1. Architecture Overview

All runtime environment settings are parsed, normalized, and validated in one module:

- **`src/config/envConfig.ts`** (`resolveEnvironmentConfig`, `ENV_CONFIG`, `getAuthServiceDescriptor`)
- **`src/data/apiConfig.ts`** (consumes `ENV_CONFIG` cleanly for dashboard endpoints)
- **`src/services/organizer/organizerApiClient.ts`** (consumes `ENV_CONFIG.organizerApiBaseUrl`)
- **`vite.config.ts`** (reads server-only `DEV_AUTH_*` variables via Vite `loadEnv` in dev server mode only — no fragile `ssrLoadModule` calls on untracked local `.ts` files)

No component or service should crash at startup when `.env.local` or optional local credential files are missing.

---

## 2. Environment Variables Reference

Copy [`.env.example`](../.env.example) to `.env.local` for local configuration. Never commit `.env.local`.

### Required Variables (Connected Backend / Staging / Production)

| Variable | Prefix | Description | Validation |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Public (`VITE_`) | Base URL for Super Admin auth (`POST /api/super-admin/auth/login`) and Super Admin telemetry APIs (e.g. `https://api.ticketwale.example`). | Must be a valid `http://` or `https://` URL when set. Empty string is allowed in offline local development only. |

### Optional Variables

| Variable | Default | Prefix | Description |
| :--- | :--- | :--- | :--- |
| `VITE_APP_ENV` | `development` (in `npm run dev`) / `production` (in `npm run build`) | Public | Environment profile: `development`, `staging`, or `production`. |
| `VITE_ORGANIZER_API_BASE_URL` | Empty in `.env.example` (`https://ticketwale.live/api` internal fallback for live requests) | Public | REST API base URL for Organizer/Admin/Sub Admin/Gate Staff login and endpoints. In offline dev preview (`dev-local-*` tokens), requests stay isolated to local fixtures even if set. |
| `VITE_DEFAULT_CURRENCY` | `INR` | Public | Supported values: `INR`, `USD`, `AED`. |
| `VITE_ENABLE_DEV_AUTH` | `false` | Public | Set `true` in `.env.local` ONLY to activate Vite's offline dev login middleware when `VITE_API_BASE_URL` is empty. **Never active in `npm run build` / `npm run preview`.** |

### Server-Only Development Auth Credentials (Never `VITE_` Prefixed)

Used solely by `vite.config.ts` inside Vite's local Node dev middleware (`npm run dev`) when `VITE_ENABLE_DEV_AUTH=true` and `VITE_API_BASE_URL` is empty. Vite does **not** inject variables without the `VITE_` prefix into client JavaScript bundles.

- `DEV_AUTH_SUPER_ADMIN_EMAIL` / `DEV_AUTH_SUPER_ADMIN_PASSWORD` -> routes to `/dashboard` (`super_admin`)
- `DEV_AUTH_ORGANIZER_EMAIL` / `DEV_AUTH_ORGANIZER_PASSWORD` -> routes to `/organizer/dashboard` (`organizer`)
- `DEV_AUTH_ADMIN_EMAIL` / `DEV_AUTH_ADMIN_PASSWORD` -> routes to `/organizer/dashboard` (`admin`)
- `DEV_AUTH_SUB_ADMIN_EMAIL` / `DEV_AUTH_SUB_ADMIN_PASSWORD` -> routes to `/organizer/dashboard` (`sub_admin`)
- `DEV_AUTH_GATE_STAFF_EMAIL` / `DEV_AUTH_GATE_STAFF_PASSWORD` -> routes to `/organizer/scanner` (`gate_staff`)

---

## 3. Setup by Target Environment

### A. Fresh Developer / Client Machine (With Live Backend)
```bash
npm install
cp .env.example .env.local
```
Edit `.env.local`:
```env
VITE_APP_ENV=development
VITE_API_BASE_URL=https://your-super-admin-api.example
VITE_ENABLE_DEV_AUTH=false
```
Run `npm run dev`. Authentication and telemetry requests go directly to your backend.

### B. Live Organizer Backend Only (No Super Admin Backend)
```bash
npm install
cp .env.example .env.local
```
Edit `.env.local`:
```env
VITE_APP_ENV=development
VITE_API_BASE_URL=
VITE_ORGANIZER_API_BASE_URL=https://ticketwale.live/api
VITE_ENABLE_DEV_AUTH=false
```
Run `npm run dev`. `/login` operates in Live Organizer API mode (`POST ${VITE_ORGANIZER_API_BASE_URL}/auth/login`) for Organizer, Admin, Sub Admin, and Gate Staff accounts and never grants `super_admin` access from the Organizer endpoint.

### C. Fresh Developer / Client Machine (Offline UI Preview Without Backend)
```bash
npm install
cp .env.example .env.local
```
Edit `.env.local`:
```env
VITE_APP_ENV=development
VITE_API_BASE_URL=
VITE_ENABLE_DEV_AUTH=true

DEV_AUTH_SUPER_ADMIN_EMAIL=you@example.com
DEV_AUTH_SUPER_ADMIN_PASSWORD=your-local-dev-password
```
Run `npm run dev` and sign in with your configured test account on `/login`.

### D. Staging & Production Builds
Build with real environment variables provided by CI/CD or Cloudflare Workers/Pages build settings:
```env
VITE_APP_ENV=production
VITE_API_BASE_URL=https://api.ticketwale.example
VITE_ORGANIZER_API_BASE_URL=https://ticketwale.live/api
VITE_DEFAULT_CURRENCY=INR
```
Do **not** set `VITE_ENABLE_DEV_AUTH` or `DEV_AUTH_*` in production. Even if `VITE_ENABLE_DEV_AUTH=true` were accidentally left in a `.env` file during `npm run build`, `resolveEnvironmentConfig` hard-disables `devAuthEnabled` whenever `import.meta.env.DEV` is `false`.

---

## 4. Clean Checkout Behavior (Zero Configuration Files Present)

If someone clones the repository and runs `npm install && npm run dev` immediately without creating `.env.local`:
1. Vite starts cleanly with zero missing-module or SSR errors.
2. Navigating to `/login` renders the minimal light login screen cleanly.
3. Because neither `VITE_API_BASE_URL` nor `VITE_ENABLE_DEV_AUTH=true` is configured, the login page shows an explicit configuration notice instead of failing ambiguously or attempting a broken SSR import.
