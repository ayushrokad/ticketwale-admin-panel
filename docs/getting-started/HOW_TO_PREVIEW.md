# How to Preview Locally

1. Copy `.env.example` to `.env.local`, set `VITE_ENABLE_DEV_AUTH=true`, leave `VITE_API_BASE_URL=` empty, and configure `DEV_AUTH_SUPER_ADMIN_EMAIL` / `DEV_AUTH_SUPER_ADMIN_PASSWORD` (only works with `npm run dev`; disabled in production builds and `npm run preview`).
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000/`.
4. On a fresh browser session, you will arrive at `/login`. Sign in with your server-only `DEV_AUTH_*` credentials in `.env.local` (for offline preview) or connect `VITE_API_BASE_URL` in the hosting provider's build environment for live/hosted deployments.
5. Once authenticated in offline `npm run dev`, the Topbar shows **Sample Data** when `VITE_API_BASE_URL` is empty.
