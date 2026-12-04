# Cloudflare Hosting & Preview Deployment Guide

**Selected Provider:** Cloudflare Pages / Workers Static Assets  
**Configuration Files:** [wrangler.jsonc](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/wrangler.jsonc) · [_headers](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/public/_headers) · [_redirects](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/public/_redirects) · [deploy-cloudflare.yml](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/.github/workflows/deploy-cloudflare.yml)

---

## 1. Security & Transport Configuration
- **HTTPS:** Enforced automatically on Cloudflare edge (`*.workers.dev` / `*.pages.dev` + custom domain SSL/TLS Full Strict).
- **Security Headers (`public/_headers`):**
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - Strict `Content-Security-Policy` allowing only `'self'` scripts, `'self'` bundled fonts (`Google Sans Flex` & `JetBrains Mono` self-hosted via Fontsource — zero external font CDN calls needed in production!).
- **Secrets Hygiene:** `.env*` files are excluded via `.gitignore`. Only public `VITE_*` variables belong in `.env.example`; API secrets and `CLOUDFLARE_API_TOKEN` belong strictly in Cloudflare Dashboard / GitHub Actions Secrets.

---

## 2. Environments & Preview Workflow
1. **Preview Environment (`ticketwale-super-admin-preview`):**
   - Run `npx wrangler login` once (or configure `CLOUDFLARE_API_TOKEN` & `CLOUDFLARE_ACCOUNT_ID` in CI).
   - Deploy preview: `npm run deploy:preview` (runs `tsc -b && vite build && wrangler deploy --env preview`).
   - Alternately, connect the GitHub repo directly in Cloudflare Dashboard → Workers & Pages (`npm run build`, output directory `dist`).
2. **Production Environment (`ticketwale-super-admin`):**
   - Triggered via `main` branch CI workflow or `npm run deploy:production`.
   - Bind custom domain (e.g., `admin.ticketwale.<domain>`) with Cloudflare Zero Trust / Access IP or MFA policies recommended ahead of live API hookup.

---

## 3. Deployment Verification Checklist
1. `npm run typecheck` passes with `0` errors.
2. `npm test` passes all unit, RBAC, hybrid-model, and dashboard component tests.
3. `npm run build` outputs clean `dist/index.html` and self-hosted `Google Sans Flex` + `JetBrains Mono` `.woff2` assets.
4. Preview URL returns HTTP `200`, SPA deep routes resolve to `index.html`, response headers match `public/_headers`, and browser console reports zero CSP violations.
