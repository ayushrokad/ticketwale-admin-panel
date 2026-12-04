# Typography Guidelines (`typography-guidelines.md`)

**Decision Authority:** Master Execution Plan Section 2 (**`Google Sans Flex` override**) + Design Audit F5 & F11

---

## 1. Typefaces & Loading Strategy

| Role | Font Stack | License & Loading |
| :--- | :--- | :--- |
| **Primary Interface Font** | `'Google Sans Flex', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` | **SIL Open Font License 1.1 (`OFL-1.1`)**. Variable weights `400..600` (with native OpenType `tnum` support). Production bundle must self-host `@fontsource-variable/google-sans-flex` (`woff2`) with `font-display: swap` to eliminate third-party latency and layout shift (`CLS = 0`). |
| **Monospace / IDs Font** | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | Used strictly for Order IDs (`#TW-20481`), QR ticket hashes, Gateway TXN references, and keyboard shortcuts (`⌘K`). |

---

## 2. Semantic Text-Style Aliases & Scale (12px Floor)

Every visible UI text node MUST measure **`>= 12px`**. Hierarchy relies on size and text color (`primary`, `secondary`, `tertiary`), keeping weights between `400` and `600` (no `700–900` heavy weights; no light `<400` weights; no italics for emphasis).

| Apple-Style Alias | Token | Size | Weight | Line Height | Tracking | Usage |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Large Title** | `--type-large-title-*` | `28px` | `600` | `1.2` | `-0.02em` | Top-level page titles |
| **KPI Value** | `--type-kpi-*` | `30px` | `600` | `1.15` | `-0.025em` | Hero KPI numbers (`tabular-nums` + `tnum`) |
| **Title** | `--type-title-*` | `19px` | `600` | `1.3` | `-0.015em` | Section headings |
| **Headline** | `--type-headline-*` | `15px` | `600` | `1.35` | `-0.01em` | Card titles, drawer titles, sub-headers |
| **Body** | `--type-body-*` | `14px` | `400` | `1.5` | `0` | Standard UI copy and inputs |
| **Callout** | `--type-callout-*` | `13px` | `500` | `1.4` | `0` | Buttons, table cells, form labels |
| **Footnote** | `--type-footnote-*` | `12px` | `400` | `1.4` | `0` | Supporting text, timestamps, chart axes |
| **Caption** | `--type-caption-*` | `12px` | `500` | `1.35` | `0` | Status pills, table column headers, badges |

---

## 3. Numeric Formatting Rule
All monetary figures (`₹42,84,250`), counts, percentages, and table numeric columns MUST apply `.tabular` (`font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1;`) and use one consistent decimal/currency format within a table or card row.
