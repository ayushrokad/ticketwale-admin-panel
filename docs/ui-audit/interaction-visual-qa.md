# Interaction Design & Affordance QA Report

- **Automated Verification:**
  - `src/tests/interactionAffordance.test.tsx`: Verifies clickable vs non-clickable `DataTable` rows (`.tw-row-clickable`, `.tw-row-selected`, `tabIndex="0"`, `Enter` activation) and interactive vs informational `KpiCard`s (`.tw-card-interactive`).
  - `npm.cmd run typecheck`: Passed (0 errors).
  - `npm.cmd test`: Passed across all test suites (`9/9` test files, `34/34` tests).
  - `npm.cmd run build`: Clean production build (`dist/`).
- **16-Page Scope:** All shared tables (`DataTable`), drill-down cards (`KpiCard`), buttons (`Button`), and controls across all 16 pages inherit these interaction tokens automatically without per-page overrides.
