# Ticketwale Super Admin: Design Audit and Antigravity Task Plan

Audit of "01: Foundations and Design Tokens" (dark and light screenshots), checked against Apple's Human Interface Guidelines. December 4, 2026.

## 1. Summary

The foundation is solid: a clear type scale, a real 8-point spacing system, tabular numerals, and a brand color with a sensible dark-text pairing. It looks "odd" for a few specific, fixable reasons, not because the direction is wrong.

1. **Almost no surface separation, so outlines do all the work.** Canvas and card differ by only 1.07:1 in light and 1.08:1 in dark. Every card, swatch, pill and box therefore gets a 1px border, and borders nest three levels deep. That stack of outlines is the main reason it feels busy.
2. **Lime is doing five jobs.** Logo, primary button, chart series, decoration (spacing bars, grid columns) and status. There are also two near-identical limes (#A5C94B and #A3D934).
3. **Dark mode is missing real dark variants.** The label "Required: tabular-nums" is brand-800 (#3F540F) on a dark card: 2.0:1, effectively unreadable. Light-mode tokens were reused.
4. **Chart colors drift from the brand scale and lean on color alone.** The chart green (#6B941B) is not on the scale, the swatch labeled "Chart" (brand-600, #7FA326) is only 2.9:1 on white, and the blue/amber pair is a known color-blindness problem.
5. **Layout has dead space and orphans.** A lone "Secondary" swatch wraps onto its own row, cards have empty bottoms, and the brand swatch row stops at about 90% of the container width.

## 2. Scope and honesty notes

- **What I read.** From developer.apple.com/design: the HIG index plus Color, Dark Mode, Typography, Layout, Materials, Accessibility, Designing for macOS and Charts in full, and Lists and Tables in part. I did **not** read every HIG page (Buttons, Sidebars, Toolbars, Motion, SF Symbols and others were not opened). Treat the Apple coverage as the pages that matter for this foundations screen, not the whole site.
- **HIG is for native Apple apps.** Ticketwale Super Admin is a web console. I translated the principles (hierarchy, semantic color, contrast numbers, materials, inclusive color) rather than copying native specifics. Apple's SF Pro tracking tables, Dynamic Type and Liquid Glass are not applied literally.
- **Screenshots only.** I did not see your code. Contrast figures below are computed from the hex values visible in the screenshots. Task T0 makes Antigravity confirm everything against the real source first.

## 3. Apple rules that apply here

| Apple guidance | What it means for Ticketwale |
| --- | --- |
| Use one color for one meaning; do not reuse a brand color for both interactive and non-interactive things | Lime is reserved for interactive emphasis. Charts and decoration get their own tokens. |
| Every custom color needs light, dark and increased-contrast variants, even if you ship one appearance | Add dark and high-contrast values for every token; fix the brand-800 bug. |
| Dark mode uses base and elevated backgrounds; elevated is brighter | Three luminance-stepped surfaces replace most borders. |
| Minimum 4.5:1 for text up to 17pt, 3:1 for larger or bold text; aim for 7:1 for small custom text | Verify every text token programmatically in both themes. |
| Do not rely on color alone for meaning, including in charts; use shape, pattern or labels | Add markers, dash styles and direct labels to chart series. Keep text in status pills. |
| Red-green and blue-orange are risky pairings | Revisit the blue (#2563EB) and amber (#D97706) series and the red/green statuses. |
| Group with whitespace, alignment and separators; use progressive disclosure | Fewer boxes, fewer borders, more spacing. |
| Apply color to the background of a primary action, sparingly, and not to many controls at once | One lime primary button per view; everything else neutral. |
| Liquid Glass belongs to the control and navigation layer, not the content layer; use sparingly | If used at all, only floating chrome and popovers, never cards. |
| Default Mac text is 13pt with a 10pt floor; avoid light weights; minimize typefaces | Body 13px is right; raise the \~10px hex captions; keep weights 400 to 600. |
| Default Mac control size 28pt (floor 20pt); touch 44pt; about 12pt padding around bezeled controls, about 24pt around bezel-less ones | Use these for hit targets and gaps. |
| Support text enlargement of at least 200% | Test browser zoom and text-only zoom at 200%. |
| Charts: data is the most prominent thing; light grid lines; every chart accessible; keep similar charts consistent | Mute axes and grids; add chart summaries and accessible labels. |

## 4. Findings

Contrast ratios are WCAG 2.x, computed from the hex values shown.

### P0: fix first

**F1. Dark-mode label unreadable.** "Required: tabular-nums (Aligned columns)" renders brand-800 on the dark card: 2.02:1 (2.18:1 on the canvas). Brand-800 is a light-theme text color (8.45:1 on white). *Rule:* custom colors need a dark variant. *Fix:* introduce `--accent-text` with a light value of #3F540F and a dark value of #B9DB6A (11.25:1 on the proposed dark surface).

**F2. Surfaces too close, borders everywhere.** Canvas to card is 1.07:1 (light) and 1.08:1 (dark). Light hairline #E4E7E9 is 1.16 to 1.24:1 against its neighbors, so it reads as a smudge rather than a deliberate edge. Cards sit inside bordered sections, which sit inside bordered swatches. *Rule:* Apple separates layers with background steps and grouping; separators go between rows. *Fix:* three stepped surfaces (section 5), no default card border, hairlines only between table rows and sections, and a real 3:1 border only on inputs and other controls whose edge must be visible.

**F3. Lime overloaded; two limes.** brand-500 #A5C94B and "brand-vivid" #A3D934 differ by almost nothing yet are listed as separate roles. Lime also appears as the chart series, the spacing bars, the dashed grid columns and the logo. *Rule:* one color, one meaning. *Fix:* delete brand-vivid as a UI color (keep it, if wanted, as a marketing highlight outside the product), and restrict lime fills to interactive emphasis. Lime must never be used as text on light backgrounds (1.90:1 on white).

**F4. Chart palette.** (a) #6B941B is not on the brand scale, so tokens have drifted. (b) The swatch labeled "Chart" is #7FA326, which is 2.93:1 on white and fails the 3:1 graphics threshold. (c) Collected Cash blue is 3.31:1 on the dark card, and Organizer Payable amber is 3.19:1 on white: barely passing. (d) Olive and blue as proposed below differ by only 1.31:1 in luminance, so some color-blind viewers will confuse them. *Rule:* never rely on color alone. *Fix:* new chart tokens plus marker shapes, dash styles and direct labels (section 5).

### P1: fix next

**F5. Helper text too small and faint.** Hex captions and mono labels look like about 10px in gray. That sits at Apple's macOS floor, and it is the first thing people copy. *Fix:* 12px minimum for any text people need to read, and secondary text at 4.5:1 or better on every surface it sits on.

**F6. Inconsistent swatch labels and stated ratios.** Swatches are labeled "AA", "Border", "Chart", "Text AA", or a bare ratio. The stated ratios also differ from computed ones: 9.2 stated vs 8.77 computed, 10.1 vs 9.94, 8.2 vs 8.45, 4.9 vs 5.13. *Fix:* every swatch shows role, hex and a ratio generated by code, never typed by hand.

**F7. Scale naming and radii.** The spacing tokens read xs, sm, **3**, md, lg, xl, 2xl, which breaks the pattern, and there is no 20px step although a 20px icon size exists. Radii are a fixed 4/8/12/16 without a nesting rule. *Fix:* rename to a numeric scale and add a concentric rule: an inner element's radius equals the parent radius minus the gap between them (minimum 4px).

**F8. Pills are triple-encoded.** Border, tinted fill and dot together is heavy. *Fix:* tinted fill plus dot plus text label (no border). Text colors were chosen to pass 4.5:1 on their tint (section 5).

**F9. Dead space and orphans.** The "Secondary" neutral swatch wraps alone; the semantic and radii cards have large empty bottoms; the 8-swatch brand row does not fill its container. *Fix:* CSS grid with `repeat(auto-fit, minmax(...))`, equal-height cards, and content that stretches or sits top-aligned on purpose.

### P2: polish

**F10. Dashed lime grid boxes** add noise and misuse the accent. Use a quiet solid tint with the column number in secondary text.

**F11. Typography.** Inter at 400 to 600, 13 to 14px body, mono for IDs and tabular numerals is good and matches Apple's "few typefaces, no light weights" guidance. Keep it. Do not copy Apple's SF tracking numbers onto Inter; keep Inter's own optical tracking. Add Apple-style text-style names (Large Title, Title, Headline, Body, Callout, Footnote, Caption) as aliases so designers and engineers share vocabulary.

**F12. Primary button decision.** Recommend **Option B (lime fill, dark text, 8.77:1)**, one per view, because Apple notes a brand accent works well when the surrounding UI is mostly monochrome. Option A (charcoal) becomes the standard neutral filled button.

**F13. Missing states.** No focus ring, hover, pressed, disabled, increased-contrast or reduced-motion tokens are shown. Apple treats these as part of the color system.

**F14. Icons.** Lucide at 1.5px stroke is fine. Add a rule that stroke weight matches adjacent text weight and that icon-only buttons always carry an accessible name and tooltip.

**F15. Glass (optional).** Do not apply it to cards. If you want the Apple feel later, limit it to the top bar, sidebar edge and popovers, with a solid fallback when transparency is reduced.

## 5. Proposed tokens

All text pairs below were computed to meet 4.5:1 or better unless marked.

### Surfaces and separators

| Token | Light | Dark | Note |
| --- | --- | --- | --- |
| bg-canvas | #F2F4F3 | #0B0E0C | page background |
| bg-surface | #FFFFFF | #151A16 | cards, tables (1.10:1 step both themes) |
| bg-raised | #FFFFFF + shadow | #1F2620 | popovers, drawers (dark steps 1.14:1) |
| separator | #D9DEDB | #2A332C | between rows and sections only |
| control-border | #8B968E (3.07:1) | #5E6A61 (3.11:1) | inputs and checkboxes; meets 3:1 |
| Increased contrast | add 1px border on cards using control-border | same | via `prefers-contrast: more` |

Raised shadow, light only: `0 1px 2px rgba(16,24,20,.06), 0 4px 12px rgba(16,24,20,.06)`. In dark, use the brighter raised surface plus a 1px inner highlight `rgba(255,255,255,.06)`.

### Text and accent

| Token | Light | Dark | Ratio on surface |
| --- | --- | --- | --- |
| text-primary | #18201A | #F1F4F1 | 16.7 / 15.9 |
| text-secondary | #4F5B52 | #A7B3A9 | 7.1 / 8.1 |
| text-tertiary | #66726A | #8A978D | 5.0 / 5.1 on raised |
| accent-fill | #A5C94B | #A5C94B | button background |
| accent-on-fill | #18201A | #18201A | 8.77 |
| accent-hover / pressed | #B6D86A / #94B83C | same | 10.3 / 7.3 with dark text |
| accent-text (links) | #3F540F | #B9DB6A | 8.45 / 11.25 |
| focus-ring | #1D4ED8 | #8DB4FF | 6.7 / 8.5; 2px with 2px offset |

Remove from UI use: brand-vivid (#A3D934). Restrict brand-600 (#7FA326, 2.93:1 on white) to decoration. Use brand-700 (#5B7718, 5.13:1) wherever olive is needed on light.

### Status pills (fill, dot and text; no border)

| Status | Light text on tint | Dark text on tint |
| --- | --- | --- |
| Verified Paid | #14703A on #E6F5EC (5.5) | #5BD28A on #14281D (8.2) |
| Upcoming / Info | #1D4ED8 on #E8EEFE (5.8) | #8DB4FF on #16213D (7.7) |
| Pending Verification | #8A4B08 on #FDF1DC (6.1) | #F5B74A on #2E2410 (8.5) |
| Failed / Critical | #B42318 on #FDE9E7 (5.6) | #FF8A80 on #331816 (7.2) |
| Draft / Cancelled | #4A554D on #EEF1EF (6.8) | #A7B3A9 on #1F2620 (7.1) |

Statuses already carry a text label, which satisfies the "not color alone" rule. Give Failed a distinct dot or icon shape, because red and green are the classic confusion pair.

### Chart series (separate from interactive accent)

| Series | Light | Dark | Marker and line |
| --- | --- | --- | --- |
| Platform Revenue | #5B7718 | dedicated olive, about #9CBF3F (confirm 3:1 or better in T4) | circle, solid |
| Collected Cash | #1D4ED8 | #6EA0FF | square, dashed |
| Organizer Payable | #B45309 | #F5A524 | diamond, dotted |
| Total GMV | #18201A | #F1F4F1 | no marker, thicker solid |

Also required: direct end-of-line labels, muted axis text and light grid lines so the data is the most prominent element, a one-line chart summary above each chart, and a data-table fallback for accessibility.

### Spacing, radii, type

- **Spacing:** space-1 4, space-2 8, space-3 12, space-4 16, space-5 20, space-6 24, space-8 32, space-12 48. Component rules: about 12px around bezeled controls, about 24px around bezel-less ones, 16 to 24px card padding.
- **Radii:** keep 4, 8, 12, 16 and add the concentric rule from F7.
- **Text styles (aliases):** Large Title 28 to 30/600, Title 18 to 20/600, Headline 14 to 16/600, Body 13 to 14/400, Footnote 12/400, Caption 12/500 minimum. Nothing visible under 12px.
- **Hit targets:** 28px minimum for pointer, 44px under `@media (pointer: coarse)`.

## 6. Antigravity task plan

### Master prompt (paste first)

> You are improving the visual foundation of the Ticketwale Super Admin web app. Follow the spec in this document. Rules: change tokens and styling only, never component behavior or data. Do not hard-code hex values in components; use semantic tokens. After each task, verify in light and dark and attach before and after screenshots. Compute contrast with a script rather than estimating. If a spec value conflicts with the code you find, stop and report instead of guessing.

Order: T0, then T1, then T2 to T6 (these can run in parallel after T1), then T7, T8, T9.

**T0. Recon and token inventory (read-only).** Locate where tokens, theme switching and global styles live. List every hard-coded hex and every border declaration. Output `token-inventory.md` mapping current values to the proposed tokens. *Done when:* the file exists and no source files changed.

**T1. Token architecture.** Create three layers: primitives, semantic (surface, text, accent, status, chart, border, focus) and component aliases. Implement the full light and dark tables above plus `prefers-contrast: more` overrides. Remove brand-vivid from UI. Fix F1 and F3. *Done when:* no component references a primitive directly, and a script confirms every text pair meets 4.5:1 and every graphic or control border meets 3:1 in both themes.

**T2. Surfaces, borders and elevation.** Apply the three stepped surfaces; remove default card borders; keep separators only between rows and sections; give inputs and controls the 3:1 border; apply the concentric radius rule; implement raised shadow (light) and raised surface (dark). Fixes F2 and F7 (radii). *Done when:* no bordered element is nested inside another bordered element on the foundations page, and cards remain visually distinct in both themes and under increased contrast.

**T3. Accent usage and buttons.** Implement Option B primary (one per view), neutral filled secondary (old Option A), outline tertiary, and a destructive style. Lime is never text on light. Links use accent-text. Include default, hover, pressed, focus and disabled states. Fixes F3 and F12. *Done when:* a repo-wide search finds no lime text on light backgrounds and each view has at most one primary button.

**T4. Status pills and chart palette.** Replace pills with fill, dot and text (no border) using the status table. Replace chart colors with the chart tokens, add markers and dash styles, direct labels, muted axes and grids, a chart summary line and a data-table toggle. Confirm each dark chart color is at least 3:1 against its surface. Fixes F4 and F8. *Done when:* every chart is distinguishable in a grayscale screenshot and a deuteranopia simulation.

**T5. Typography.** Add text-style aliases, enforce a 12px floor, set secondary and tertiary text colors per the table, keep tabular numerals for money and counts, and keep Inter plus the mono face for IDs. Fixes F5 and F11. *Done when:* no computed font size under 12px exists on the page, and the page is usable at 200% browser zoom and 200% text-only zoom with no clipping or overlap.

**T6. Spacing and layout.** Rename spacing tokens to the numeric scale and add space-5. Apply the 12px and 24px component rules. Rebuild the grids on the foundations page with auto-fit, equal-height cards and no orphans. Restyle the 12-column demo as a quiet solid tint. Fixes F7 (spacing), F9 and F10. *Done when:* no empty-bottom cards, no orphaned swatches, and the brand row fills its container at 1280, 1440 and 1480px.

**T7. States and accessibility.** Implement `:focus-visible` ring (2px, 2px offset, per token), hover, pressed and disabled for all controls, `prefers-reduced-motion` handling (fade instead of slide or scale), 28px pointer and 44px coarse hit targets, and accessible names for every icon-only button. Fixes F13 and F14. *Done when:* keyboard-only navigation reaches every control with a visible focus ring, and an automated accessibility scan reports no color-contrast or name violations.

**T8. Rebuild the foundations page from tokens.** Generate swatches from the token source with role, hex and a computed contrast ratio (never hand-typed). Standardize labels. Keep click-to-copy hex. Both themes. Fixes F6. *Done when:* changing a token value updates the page and its ratio with no manual edits.

**T9. Final QA and report.** Run the contrast script, an automated accessibility scan, increased-contrast and forced-colors emulation, and 200% zoom across both themes at three widths. Produce `design-qa-report.md` with before and after screenshots and any remaining exceptions. *Done when:* the report lists zero open P0 items.

**T10 (optional, only if you want the Apple glass feel).** Apply a translucent material to the top bar and popovers only, never cards, with a solid fallback when transparency is reduced. Skip it for now if you want the quickest, safest result.

## 7. Decisions for you

1. **Primary button:** I recommend Option B (lime). Say if you prefer Option A (charcoal) and I will flip T3.
2. **Font:** I recommend keeping Inter for consistency across Windows and Mac. A system-font stack would feel more native on Apple devices but varies elsewhere.
3. **Glass (T10):** include now or defer.

## 8. Sources (Apple Developer, Human Interface Guidelines)

- developer.apple.com/design/human-interface-guidelines/color
- developer.apple.com/design/human-interface-guidelines/dark-mode
- developer.apple.com/design/human-interface-guidelines/typography
- developer.apple.com/design/human-interface-guidelines/layout
- developer.apple.com/design/human-interface-guidelines/materials
- developer.apple.com/design/human-interface-guidelines/accessibility
- developer.apple.com/design/human-interface-guidelines/designing-for-macos
- developer.apple.com/design/human-interface-guidelines/charts
