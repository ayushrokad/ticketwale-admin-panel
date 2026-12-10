# Motion — React Animation Integration

## Installation & Import Convention
- **Package:** `motion` (installed in `package.json`)
- **Import Convention:** `import { motion, MotionConfig } from 'motion/react';` (never use legacy `framer-motion` imports).

## Centralized Motion Architecture
All timing tokens and variants live under `src/lib/motion/`:
- [`src/lib/motion/transitions.ts`](../src/lib/motion/transitions.ts): `MOTION_EASE` (`[0.22, 1, 0.36, 1]`) and `motionTransitions` (`fast`, `standard`, `gentle`, `drawer`, `popover`).
- [`src/lib/motion/variants.ts`](../src/lib/motion/variants.ts): `pageEntranceVariants`, `cardEntranceVariants`, `popoverVariants`, `drawerRightVariants`, and `interactiveTap`.
- [`src/lib/motion/index.ts`](../src/lib/motion/index.ts): Barrel export.

## Reduced-Motion Support
[`src/App.tsx`](../src/App.tsx) wraps the entire router and application tree in:
```tsx
<MotionConfig reducedMotion="user">
```
This automatically respects the operating system's `prefers-reduced-motion` setting across all Motion components.

## Current Integration Points
- [`src/components/ui/KpiCard.tsx`](../src/components/ui/KpiCard.tsx): Subtle `cardEntranceVariants` and `interactiveTap` feedback on clickable KPI cards.
- [`src/components/ui/SmartPopover.tsx`](../src/components/ui/SmartPopover.tsx): `popoverVariants` entrance inside `Popover.Popup` (preserves Floating UI positioning coordinates).
- [`src/components/ui/DetailDrawer.tsx`](../src/components/ui/DetailDrawer.tsx): `drawerRightVariants` slide/fade entrance inside `Dialog.Popup`.

## Adding New Animations
1. Import tokens or variants from `@/lib/motion` (or `../../lib/motion`).
2. Keep animations subtle, opacity/transform-based, and under `0.26s`.
3. Never animate large data tables row-by-row or introduce fake metric counting.
