# Global Intelligent Floating Positioning Specification

Built on **Base UI `Popover` (`@floating-ui/react-dom`)** via [SmartPopover.tsx](../../src/components/ui/SmartPopover.tsx):

1. **Vertical Flip:** Preferred placement is `bottom` (`sideOffset: 6px`). When insufficient viewport space exists below the trigger (e.g., `Financial Management → Transactions → Rows`), `collisionAvoidance={{ side: 'flip' }}` flips placement cleanly to `top`.
2. **Horizontal Shift & Alignment:** Preserves `start` / `end` alignment relative to the trigger while `align: 'shift'` keeps popups inside `collisionPadding: 10px` from viewport edges (`fallbackAxisSide: 'start'`).
3. **Viewport-Aware Sizing:** Binds `maxHeight: min(maxHeight, var(--available-height, 90vh))` and `overflowY: auto` with slim scrollbar styling so menus never exceed the visible screen and always scroll internally instead of forcing page scroll.
4. **Standardized Stacking Layers:**
   - Sticky sidebar / header: `z-index: 20–30`
   - Modal / Drawer Backdrops & Popups: `z-index: 60–61`
   - SmartPopover (Dropdowns, Selects, Date Pickers, Columns): `z-index: 75` (Portaled to `document.body` so overflow ancestors never clip menus)
   - Tooltips: `z-index: 80`
5. **Dynamic Recalculation:** `Popover.Positioner` (`sticky`) automatically tracks scroll containers, window resize, and dynamic content changes.
