# Authentication Configuration & Initialization Guide

This document describes how Ticketwale's unified authentication system initializes across environments, distinguishes configuration vs network failures, and protects production builds from development fallbacks.

---

## 1. Initialization Lifecycle States (`AuthServiceMode`)

Evaluated synchronously via `getAuthServiceDescriptor()` in [`src/config/envConfig.ts`](../src/config/envConfig.ts) and used by [`src/auth/authHelpers.ts`](../src/auth/authHelpers.ts) and [`src/pages/LoginPage.tsx`](../src/pages/LoginPage.tsx):

| State | Condition | Login Behavior & User Feedback |
| :--- | :--- | :--- |
| **`backend_configured`** | Valid `http(s)://` URL in `VITE_API_BASE_URL` (or `apiBaseUrlOverride`) | Sends `POST ${apiBaseUrl}/api/super-admin/auth/login` and persists the returned session token so Super Admin API reads, dashboard snapshot fetches, and mutations attach `Authorization: Bearer <token>`. Takes precedence over all dev-auth flags. |
| **`dev_auth_enabled`** | `import.meta.env.DEV === true`, `!VITEST`, empty `VITE_API_BASE_URL`, and `VITE_ENABLE_DEV_AUTH=true` | Sends `POST /api/super-admin/auth/login` to Vite dev middleware. Probes `GET /api/super-admin/auth/config-status` to warn immediately if zero `DEV_AUTH_*` accounts exist in `.env.local`. Issued `dev-local-*` tokens remain strictly isolated to local fixtures. |
| **`organizer_backend_configured`** | Empty `VITE_API_BASE_URL`, dev auth disabled (or production), and valid `VITE_ORGANIZER_API_BASE_URL` (e.g. `https://ticketwale.live/api`) | Authenticates Organizer, Admin, Sub Admin, and Gate Staff accounts via `POST ${organizerApiBaseUrl}/auth/login` (supporting encrypted/plain payloads), stores the Organizer JWT token (`tw_organizer_session_v1`), and blocks `super_admin` escalation. |
| **`not_configured`** | Empty `VITE_API_BASE_URL`, empty `VITE_ORGANIZER_API_BASE_URL`, and (`!DEV` or `VITE_ENABLE_DEV_AUTH !== 'true'`) | Displays clear **Authentication service unavailable** guidance explaining whether `VITE_API_BASE_URL` / `VITE_ORGANIZER_API_BASE_URL` or `VITE_ENABLE_DEV_AUTH=true` must be configured. |
| **`misconfigured`** | Non-empty `VITE_API_BASE_URL` with invalid URL format (e.g. missing `https://`) | Surfaces an explicit **Authentication configuration error** naming `VITE_API_BASE_URL` before any request is attempted. |

---

## 2. Error Differentiation During Sign-In

| Failure Scenario | Status / Trigger | Title Displayed | Backend vs Config Diagnosis |
| :--- | :--- | :--- | :--- |
| Missing `VITE_API_BASE_URL` (and dev auth off) | `mode === 'not_configured'` | `Authentication service unavailable` | Configuration missing on client machine. |
| Invalid `VITE_API_BASE_URL` syntax | `mode === 'misconfigured'` | `Authentication configuration error` | Malformed environment variable value. |
| Dev auth enabled with 0 `.env.local` accounts | HTTP `501` (`DEV_AUTH_NO_ACCOUNTS`) | `Development credentials not set` | Local `.env.local` missing `DEV_AUTH_*` values. |
| Configured backend unreachable / network drop | `fetch` rejection / timeout | `Authentication service unavailable` | Network/DNS/host down — never blames `.env`. |
| Configured backend temporary gateway outage | HTTP `502`, `503`, `504` | `Authentication service temporarily unavailable` | Upstream backend downtime. |
| Configured backend missing login route | HTTP `404`, `501` when `backend_configured` | `Authentication endpoint unavailable` | Verifies endpoint `/api/super-admin/auth/login` on configured `VITE_API_BASE_URL`. |
| Wrong credentials | HTTP `401` | `Sign-in failed` | Generic anti-enumeration message (`Invalid email or password.`). |
| Suspended / disabled account | HTTP `403` / `423` / status text | `Account unavailable` | Fails closed with administrator guidance. |

---

## 3. Removal of Fragile SSR File Loading

Previously, `vite.config.ts` executed:
```ts
await server.ssrLoadModule('/src/config/devCredentials.local.ts');
```
Because `src/config/devCredentials.local.ts` was `.gitignore`d, any fresh developer or client checkout failed with Vite terminal errors (`Failed to load url /src/config/devCredentials.local.ts`).

**Resolution:**
- Removed `ssrLoadModule` and `src/config/devCredentials.example.ts` entirely.
- Vite dev auth now reads **only** server-side Node env variables via `loadEnv(...)` (`DEV_AUTH_*`), with zero SSR transforms and zero runtime errors when optional files are absent.

---

## 4. Production Safety Guarantees

1. **No Dev Fallback in Production:** `resolveEnvironmentConfig` sets `devAuthEnabled = isDev && !isTest && !apiUrl && isTruthy(VITE_ENABLE_DEV_AUTH)`. In `npm run build` and `npm run preview`, `import.meta.env.DEV` is `false`, guaranteeing `devAuthEnabled === false`.
2. **Token & Request Isolation:** Live Super Admin requests (`apiClient.ts`, `dashboardAdapter.ts`) and live Organizer requests (`organizerApiClient.ts`) attach `Authorization: Bearer <token>` and reject any stale `dev-local-*` token immediately with HTTP 401 before hitting a network endpoint.
3. **Dev Plugin Exclusion:** `localDevDemoAuthPlugin` in `vite.config.ts` attaches exclusively to `configureServer` (dev server) and never to `configurePreviewServer`.
4. **Zero Bundled Secrets:** `DEV_AUTH_*` variables lack the `VITE_` prefix and are never referenced in client runtime code, so Rollup/Vite never writes any test password into `dist/`.

---

## 5. Remaining Backend Dependencies

This repository is a frontend Vite + React application (`package.json`, `wrangler.jsonc`). It does not contain a backend database or authentication API server:
- **Super Admin / Unified Auth Login:** Requires an external backend at `${VITE_API_BASE_URL}` implementing `POST /api/super-admin/auth/login` returning `{ role, token?, name? }`.
- **Organizer / Staff Workspace Data:** Uses `${VITE_ORGANIZER_API_BASE_URL}` (defaulting to `https://ticketwale.live/api`) for live organizer CRUD endpoints unless signed in via a `dev-local-*` dev-mode preview token.
