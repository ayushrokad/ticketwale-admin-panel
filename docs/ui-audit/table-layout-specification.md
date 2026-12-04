# Table Layout & Hierarchy Specification

- **Structured Two-Line Cells (`design-system/components.css`):**
  - `.tw-cell-primary`: Primary entity name (Event title, Organization name, Venue name) in bold `--text-primary` with clean `minWidth` on `<th>` headers.
  - `.tw-cell-meta`: Single-line secondary metadata (`eventRef · category`, `city, state, country`, `rangeLabel IST`) in `--text-secondary` `--type-footnote-size`.
- **Human-Readable Schedule (`src/utils/formatters.ts`):** `formatScheduleWindow(startIso, endIso, 'Asia/Kolkata')` converts UTC ISO timestamps accurately to IST (`18 Dec 2026` / `10:30 PM – 19 Dec, 5:00 AM IST`) while preserving raw ISO + timezone strings in `title` hover metadata and detail drawers.
- **No Forced Compression:** Numeric, Status badge, and Collection Model cells apply `.tw-cell-nowrap`, while wide tables retain clean horizontal scroll inside `.tw-table-wrap`.
