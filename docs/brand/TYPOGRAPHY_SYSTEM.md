# Ticketwale Design System — Typography System

## 1. Typeface Stack
Ticketwale standardizes on **Google Sans / Google Sans Flex** across all product surfaces:

```css
font-family: 'Google Sans', 'Google Sans Flex', Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```

---

## 2. Type Scale & Hierarchy

| Role | Font Size | Weight | Line Height | Tracking | Usage |
|---|---|---|---|---|---|
| **Display** | 36px | 700 (Bold) | 44px | -0.02em | Hero analytics and revenue KPI highlights |
| **Page Heading** | 28px | 700 (Bold) | 36px | -0.015em | Top-level page titles (`Events`, `Team`, `Tickets`) |
| **Section Heading** | 20px | 600 (SemiBold) | 28px | -0.01em | Card and section headers |
| **Card Heading** | 16px | 600 (SemiBold) | 24px | 0 | Sub-cards and table section titles |
| **Body Large** | 16px | 400 (Regular) | 24px | 0 | Lead descriptions and modal intro text |
| **Body Default** | 14px | 400 (Regular) | 20px | 0 | Standard table text, input text, and form labels |
| **Navigation** | 14px | 500–600 | 20px | 0 | Sidebar nav items and tab labels |
| **Table Content** | 13px | 400–500 | 20px | 0 | Dense table cells and data rows |
| **Supporting** | 12px | 400 (Regular) | 16px | 0 | Timestamps, helper text, and secondary stats |
| **Metadata / Overline** | 10–11px | 600 (SemiBold) | 14px | +0.08em | Category pills, group labels, and status badges |

---

## 3. Numeric & Tabular Typography
All operational and financial figures must use tabular numerals to prevent layout jitter:
```css
font-variant-numeric: tabular-nums;
```
Used on:
- Ticket quantities (`1,828`)
- Revenue amounts (`₹14.82L`)
- Check-in counters (`180`)
- Capacities and percentages (`92%`)
