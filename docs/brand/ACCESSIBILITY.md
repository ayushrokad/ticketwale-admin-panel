# Ticketwale Design System — Accessibility & Usability

## 1. Compliance Target: WCAG 2.2 Level AA
Ticketwale is designed for high-stress operational environments (indoor/outdoor gate check-in, bright sunlight, rapid attendee throughput). Interfaces must remain accessible and resilient.

---

## 2. Color Contrast Standards

| Interface Element | Minimum Contrast Ratio | Implementation in Ticketwale |
|---|---|---|
| **Normal Body Text (< 18px)** | `4.5:1` | Dark Graphite (`#11181C` / `#141715`) on `#F4F5F3` canvas reaches `13.5:1`. |
| **Large Headings (>= 18px / bold 14px)** | `3.0:1` | Page headings and KPI numbers reach `13.5:1`. |
| **UI Controls & Borders** | `3.0:1` | Active buttons, focus rings, and input boundaries meet >= 3:1. |
| **Active Navigation Icon on Dark** | `3.0:1` | Lime/Olive accent (`#A8C000`) on Dark Graphite (`#141715`) reaches `7.4:1`. |
| **Active Button Text** | `4.5:1` | Dark Graphite (`#141715`) text on Electric Lime (`#DFFF64`) background reaches `14.2:1`. |

> **Strict Rule:** Never render electric lime (`#DFFF64` / `#A3E635`) as text on white or light canvas backgrounds. Use `#556600` (Accessible Olive) or `#141715` (Graphite) for text on light surfaces.

---

## 3. Keyboard Navigation & Focus
- Every button, link, and interactive control possesses an unambiguous, high-visibility focus ring:
  ```css
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-charcoal
  ```
- No keyboard traps.
- Logical tab order following the visual and semantic reading order.
- Escape key dismisses modals, drawers, and popovers.

---

## 4. Touch Targets
- Mobile touch targets must meet a minimum size of **48px x 48px**.
- Mobile bottom navigation items are `52px` height.
- Inactive desktop sidebar click targets are minimum `48px` height with centered interaction targets.

---

## 5. Reduced Motion
- System animation durations default to 150ms–280ms.
- All animated components respect user motion preferences:
  ```tsx
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  ```
  When enabled, vector transitions and translations take effect instantaneously without motion blur.

---

## 6. Voice, Tone & Microcopy
Ticketwale speaks like an efficient, confident event operations assistant:
- **Direct & Action-Oriented:** "Create your first event" rather than "Would you like to initiate event creation?".
- **Clear Status Messages:** "Ticket validated successfully" or "Ticket already scanned at Gate 3 at 18:42".
- **Constructive Errors:** State the issue clearly and provide an immediate corrective action (e.g. "Publishing requires at least one zone. Add a zone to continue.").
- **No Mystery Buttons:** Icon-only buttons must provide explicit `aria-label` and descriptive tooltips.
