# Component Adoption Plan & Compatible Foundation

- **Single Behavioral Primitive Layer:** `@base-ui/react` (`^1.9.0`) installed as the sole headless primitive library for overlays (`Dialog`, `AlertDialog`, `Tooltip`), inputs (`Checkbox`, `RadioGroup`, `Switch`), and navigation (`Tabs`, `Accordion`). Zero duplicate Radix/Base UI overlay systems.
- **Chart Layer:** `recharts` (`^3.11.3`) integrated via `src/components/ui/chart.tsx` using shadcn's composable `ChartContainer`, `ChartTooltip`, `ChartTooltipContent`, `ChartLegend`, and `ChartLegendContent`.
- **Styling Layer:** Bound directly to `design-system/tokens.css` and `src/styles/app.css` (`Google Sans Flex Variable`, `JetBrains Mono`, Light theme only, slim scrollbars) so every adopted primitive renders natively in Ticketwale's visual language.
