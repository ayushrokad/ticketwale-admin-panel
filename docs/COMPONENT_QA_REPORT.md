# Component & Local Preview QA Report

**Date:** 2026-12-04  
**Scope:** Full 16-page local preview population, production bundle isolation, and cross-page consistency.

## 1. Automated Verification
- **`npm.cmd run typecheck`:** Passed (0 TypeScript errors).
- **`npm.cmd test`:** Passed (**7/7 test files, 27/27 tests**), including:
  - `src/tests/allPages.test.tsx`: Navigates across all 16 Super Admin routes, verifying rendered tables, headings, zero `Soon` labels, and max 1 primary button per page.
  - `src/tests/localPreviewDataset.test.ts`: Verifies financial reconciliation (`platformCollectedCash + organizerCollectedValue === gmvTotal`), non-null responses for all 15 module endpoints, and `unavailable` fallback in Vitest/production when `baseUrl` is empty.
  - `src/tests/controlsAndFilters.test.tsx`: Verifies custom form controls and filter drawer interactions.
- **`npm.cmd run build`:** Clean production build (`dist/`).
- **Production Bundle Isolation:** `Select-String -Path "dist\assets\*.js" -Pattern "Spacebound Live"` returned `0` matches, confirming `localPreviewDataset.ts` is completely tree-shaken out of production builds.
