# Environment Setup

| Variable | Exposure | Purpose |
| :--- | :--- | :--- |
| `VITE_APP_ENV` | Public client | Deployment environment label (`development` / `staging` / `production`) |
| `VITE_API_BASE_URL` | Public client (build time) | Base URL of connected Super Admin REST backend (required for hosted deployments; leave empty in `.env.local` for local `npm run dev` sample preview) |
| `VITE_ORGANIZER_API_BASE_URL` | Public client (build time) | Optional Organizer REST API base URL override (leave empty in local `npm run dev` preview) |
| `VITE_DEFAULT_CURRENCY` | Public client | Default display currency (`INR`, `USD`, or `AED`) |
| `VITE_ENABLE_DEV_AUTH` | Public client | Set `true` in `.env.local` ONLY for offline `npm run dev` login middleware; always disabled in production and `npm run preview` |
| `DEV_AUTH_*_EMAIL` / `DEV_AUTH_*_PASSWORD` | Node dev server only | Server-only local `npm run dev` credentials (e.g. `DEV_AUTH_SUPER_ADMIN_EMAIL`, `DEV_AUTH_SUPER_ADMIN_PASSWORD`; never bundled by Vite) |
