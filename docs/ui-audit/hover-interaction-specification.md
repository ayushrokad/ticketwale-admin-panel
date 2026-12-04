# Hover & Interaction Specification

All interaction rules live in `design-system/components.css` using master tokens from `design-system/tokens.css`:

1. **Table Row Interaction:**
   - Only rows with `onRowClick` receive `.tw-row-clickable` (`cursor: pointer`, `background-color: var(--bg-canvas)` on hover, `inset 3px 0 0 var(--accent-text)` left accent).
   - Non-clickable tables do not advertise clickability.
   - Selected rows receive `.tw-row-selected` (`background-color: var(--accent-tint)` + `inset 3px 0 0 var(--accent-text)`).
2. **Card Interaction:**
   - Interactive drill-down cards receive `.tw-card-interactive` (`border-color: var(--control-border)`, `box-shadow: var(--raised-shadow)`, subtle 2px arrow translate).
   - Static cards remain strictly non-interactive.
3. **Reduced Motion & Accessibility:**
   - Transform micro-interactions (`ArrowRight` slide and `.tw-btn:active` scale) are wrapped inside `@media (prefers-reduced-motion: no-preference)`.
   - Keyboard focus uses `outline: var(--focus-ring-width) solid var(--focus-ring)` (`:focus-visible`).
