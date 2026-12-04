# Table Readability & Visual QA Report

- **Events Table Verified:** All 11 columns preserved without truncation loss; Event ID + Category consolidated into 1 compact metadata line; Venue & Location split cleanly into Venue + City/State/Country; Schedule converted from raw UTC ISO strings to readable IST windows with full ISO tooltips; Status & Collection Model remain single-line.
- **Automated Checks (`interactionAffordance.test.tsx`):** Verified `formatScheduleWindow`, `minWidth` column enforcement (`230px`), `.tw-density-compact` -> `.tw-density-comfortable` live toolbar toggling, and global row hover styling.
- **Build & Suite Results:** `typecheck` (0 errors), `npm.cmd test`, and `npm.cmd run build` clean on `main`.
