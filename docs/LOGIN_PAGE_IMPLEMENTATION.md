# Ticketwale — Minimal Centered Portal Login Implementation

## 1. Visual & Structural Design

The Ticketwale portal login page (`/login`) uses a minimal, vertically and horizontally centered light-theme layout built directly on the Ticketwale Design System (`Google Sans Flex`, soft neutral canvas `--bg-canvas`, crisp white form surface `--bg-surface`, subtle neutral border `--separator`, and restrained Ticketwale lime `--accent-fill`). All split-screen branding panels, skeleton illustrations, and operational preview elements were removed.

### Modular Component Architecture
- [`src/auth/authHelpers.ts`](../src/auth/authHelpers.ts): Handles `performLoginRequest()`, `fetchDevAuthConfigStatus()`, and detailed failure mapping (`mapHttpAuthFailure`) distinguishing missing config, temporary backend outages (`502`/`503`/`504`), endpoint mismatch (`404`/`501`), and invalid credentials (`401`).
- [`src/auth/AuthContext.tsx`](../src/auth/AuthContext.tsx): Delegates login execution to `performLoginRequest()`, writes scoped session storage (`localStorage` when `rememberMe` is checked, `sessionStorage` when unchecked — never storing plaintext passwords), clears cross-ecosystem state cleanly, and returns role-resolved destinations.
- [`src/features/auth/components/LoginForm.tsx`](../src/features/auth/components/LoginForm.tsx): Single narrow `400px` column featuring the centered Ticketwale dark mark (`/assets/brand/ticketwale-logo-dark.png`), `"Welcome back"` heading, supporting text `"Sign in to continue to your Ticketwale workspace."`, white minimal form card (`<MotionCard>`) with `"Email address"` input (`type="email"` + `Mail` icon), `"Password"` input (`Lock` icon + `Show`/`Hide password` visibility toggle), left-aligned `"Remember me"` checkbox, lime-green full-width `"Sign in"` primary CTA, white bordered `"Request access"` secondary CTA, and `"Authorized Ticketwale organizers and staff"` footer caption.
- [`src/features/auth/components/AuthenticationFeedback.tsx`](../src/features/auth/components/AuthenticationFeedback.tsx): Animated (`MotionFeedback`) alert surface handling invalid credentials, suspended/disabled accounts, service-unavailable/network failures, and expired sessions.
- [`src/features/auth/components/RequestAccessDialog.tsx`](../src/features/auth/components/RequestAccessDialog.tsx): Accessible Base UI dialog (`MotionModalContent`) explaining authorized account provisioning without exposing fake public self-registration.
- [`src/components/motion/MotionPage.tsx`](../src/components/motion/MotionPage.tsx): Moves wrapper layout rules to `.tw-motion-page` CSS so `.auth-minimal-shell` can center viewport content without inline style conflicts.
- [`src/pages/LoginPage.tsx`](../src/pages/LoginPage.tsx): Orchestrates route protection redirects, expired-session query/state detection, email & password validation, and centered minimal rendering inside `<MotionPage routeKey="/login" className="auth-minimal-shell">`.
- [`src/pages/ForgotPasswordPage.tsx`](../src/pages/ForgotPasswordPage.tsx): Updated to share `.auth-minimal-shell` and `.auth-minimal-card` light centered styling for deep-link navigation to `/forgot-password`.
- [`src/styles/app.css`](../src/styles/app.css): Defines `.auth-minimal-shell`, `.auth-minimal-column` (`400px` max width), subtle white card surface (`28px` desktop / `20px` small mobile padding), `42px` fields/buttons, accessible green focus accents (`--accent-text`), and short-screen safe centering (`margin: auto 0`).

---

## 2. Authentication Flow & Role-Based Redirects

All roles authenticate exclusively with **Email address + Password** (`POST /api/super-admin/auth/login` against `VITE_API_BASE_URL` or Vite's dev-only middleware when `VITE_ENABLE_DEV_AUTH=true` with server-only `DEV_AUTH_*` credentials in `.env.local`; see [Environment Setup](ENVIRONMENT_SETUP.md) and [Authentication Configuration](AUTHENTICATION_CONFIGURATION.md)). There is **no role selector** and **no role-switching UI**; roles are resolved solely from the trusted server payload via [`src/auth/RoleResolver.ts`](../src/auth/RoleResolver.ts):

| Trusted Backend Role | Normalized Ecosystem | Redirect Destination | Session Storage Key |
| --- | --- | --- | --- |
| `SUPER_ADMIN` / `super_admin` (+ `platform_admin`, `finance_manager`, `operations_manager`, `support_executive`, `event_moderator`) | `super_admin` | `/dashboard` (or intended protected route) | `tw_super_admin_session_v1` |
| `ORGANIZER` / `organizer` | `organizer` | `/organizer/dashboard` | `tw_organizer_session_v1` |
| `ADMIN` / `admin` | `organizer` | `/organizer/dashboard` | `tw_organizer_session_v1` |
| `SUB_ADMIN` / `sub_admin` | `organizer` | `/organizer/dashboard` | `tw_organizer_session_v1` |
| `GATE_STAFF` / `gate_staff` | `organizer` | `/organizer/scanner` | `tw_organizer_session_v1` |
| Missing / Unknown role | `unsupported` | Fails closed on `/login` | Cleared |

---

## 3. Security & Error-Handling Safeguards

- **Anti-Account Enumeration:** HTTP `401` responses always display `"Invalid email or password."` regardless of backend wording referencing whether an email exists.
- **Suspended / Disabled Accounts:** HTTP `403` / `423` responses or payload statuses indicating `suspended`, `disabled`, `deactivated`, `locked`, or `blocked` fail closed with `"This account is suspended or disabled. Contact your Ticketwale administrator."` and create zero session tokens.
- **No Plaintext Password Persistence:** Neither `AuthContext` nor `OrganizerAuthContext` stores passwords in `localStorage`, `sessionStorage`, or cookies; `Remember me` toggles persistence of session metadata/JWT between `localStorage` and `sessionStorage`.
- **Network / Unavailable / Malformed JSON:** Gracefully surfaces calm `Authentication service unavailable` or `unexpected response format` feedback and restores the `Sign in` button immediately for retry.
- **Expired Sessions:** Navigating to `/login?session=expired` or with `{ state: { reason: 'expired' } }` renders a clear `Session expired` notice.

---

## 4. Documented Missing Backend Capabilities

1. **Unauthenticated Password Recovery (`Forgot password`):** The Vite dev middleware (`vite.config.ts`) and documented Organizer API contracts (`/auth/changePassword` for authenticated changes only) do not implement an active unauthenticated forgot-password email/OTP backend flow (`POST /api/super-admin/auth/forgot-password` returns `501`/unavailable). Per strict honesty rules, no `"Forgot password?"` link is shown on `/login`, while `/forgot-password` remains intact with an honest `UnavailableState` message.
2. **Self-Service Access Request / Registration API:** No unauthenticated access-request submission endpoint exists. Portal accounts are provisioned internally by Platform Owners (`Platform Team`) or Organization Admins (`Team Directory` / `POST /auth/createSub`), so clicking `Request access` opens an informational modal rather than faking public signup or ticket submission.

---

## 5. Verification

Verified locally with:
- `npm.cmd run typecheck` (`tsc --noEmit`) — exit code `0`
- `npm.cmd test` (`vitest run`) — `18` test files passed, `79` tests passed (`loginPage.test.tsx` includes `7` tests covering abstract skeleton visual isolation and grid layout compliance)
- `npm.cmd run build` (`tsc -b && vite build`) — production bundle built cleanly
