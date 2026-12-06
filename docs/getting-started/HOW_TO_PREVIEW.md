# How to Preview Locally

1. Start the development server:
   ```bash
   npm run dev
   ```
2. Open `http://localhost:3000/`.
3. On a fresh browser session, you will arrive at `/login`. Sign in with the local dev demo credentials configured in your untracked `.env` (`ADMIN_DEMO_EMAIL` / `ADMIN_DEMO_PASSWORD`) or your backend credentials if `VITE_API_BASE_URL` is connected.
4. Once authenticated, the Topbar shows **Sample Data** when `VITE_API_BASE_URL` is empty in development mode.
