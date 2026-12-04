# Technology Stack (`technology-stack.md`)

**Milestone:** 1 — Project Audit and Discovery  
**Status:** Workspace Audit Verified · Production App Stack Pending Approval

---

## 1. Current Observed Stack in Workspace

| Layer | Current State | Notes |
| :--- | :--- | :--- |
| **Frontend Application Framework** | **None initialized** | No `package.json` or application build exists yet in `H:\Ayush Work\Ticketwale Super Admin v1`. |
| **Design Foundation Layer** | Pure CSS Custom Properties + Semantic HTML5 + Vanilla JS (`design-system/`) | `tokens.css` (3-layer token system), `components.css` (T2–T7 foundation controls), `01-foundations.html` (live contrast/token specimen). |
| **Typography & Icons** | `Google Sans Flex` (`OFL-1.1`, variable `400..600` + `tnum`), `JetBrains Mono`, inline Lucide SVG (`1.5px` stroke) | Verified via Google Fonts API (`fonts.googleapis.com/css2`) and `@fontsource-variable/google-sans-flex` self-hosting option. |
| **Browser Verification Tooling** | Headless Chrome + Node.js (`v26.13.1`) | Automated contrast checks (`47/47`), static token lint, `200%` zoom, `prefers-contrast: more`, grayscale & deuteranopia captures. |

---

## 2. Recommended Target Production Stack (For Approval Prior to Milestone 4)

Because Milestone 4 requires launching the **Application Shell** alongside **immediate hosting & preview URL setup** (Section 11), the target stack should be approved before Milestone 3/4 code generation begins:
- **Framework:** React + TypeScript (`Next.js App Router` or `Vite + React Router`) — supports strict route-level RBAC guards, SSR/static preview builds, and clean code-splitting across 20 modules.
- **Styling & Token Pipeline:** Directly import our CSS variable foundation (`tokens.css` + `components.css`) or bind Tailwind v4 utility classes directly to `--bg-*`, `--text-*`, `--accent-*`, and `--space-*` tokens (zero hard-coded hex values).
- **Font Hosting (Zero-CLS):** Self-host `@fontsource-variable/google-sans-flex` (`woff2`) + `font-display: swap` in the app bundle so font rendering never depends on third-party network latency or causes layout shifts.
- **Charts & Tables:** SVG/Canvas charting bound strictly to `--chart-*` semantic tokens + accessible HTML `<table>` fallback toggle; headless table state (sorting, filtering, pagination) mapped cleanly to API query parameters.
- **Hosting & Preview Pipeline (Section 11 Gate):** Provider (`Vercel`, `Cloudflare Pages`, `Netlify`, or organization-preferred cloud) + HTTPS + security headers + environment secret isolation to be confirmed prior to Milestone 4.
