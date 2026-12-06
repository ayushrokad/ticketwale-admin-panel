# Environment Setup

| Variable | Exposure | Purpose |
| :--- | :--- | :--- |
| `VITE_APP_ENV` | Public client | Deployment environment label (`development` / `production`) |
| `VITE_API_BASE_URL` | Public client | Base URL of connected Super Admin REST backend (empty = local Sample Data preview in `DEV`) |
| `VITE_DEFAULT_CURRENCY` | Public client | Default display currency (`INR`) |
| `ADMIN_DEMO_EMAIL` | Node dev server only | Optional local dev demo login email (never bundled by Vite) |
| `ADMIN_DEMO_PASSWORD` | Node dev server only | Optional local dev demo login password (never bundled by Vite) |
