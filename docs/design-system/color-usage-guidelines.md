# Color Usage Guidelines (`color-usage-guidelines.md`)

**Authority:** Design Audit Findings F1–F4, F8, F12  
**Contrast Verification:** `47/47` token pairs programmatically verified (`>= 4.5:1` text, `>= 3.0:1` controls/charts).

---

## 1. Core Rules ("One Color, One Meaning")
1. **Neutral-First Surfaces:** Never tint app backgrounds or cards green. Use neutral stepped layers (`--bg-canvas` → `--bg-surface` → `--bg-raised`) so luminance contrast (`1.10:1` base, `1.14:1` dark raised) separates surfaces without stacked borders.
2. **Interactive Olive-Lime Discipline (`#A5C94B`):**
   - Reserved for **one Primary CTA button per view (Option B)** paired strictly with dark `#18201A` ink (`8.77:1` contrast) and focused active navigation/selection states.
   - **Never** use lime as text on light backgrounds (`1.90:1` failure). Interactive links and positive accent text MUST use `--accent-text` (`#3F540F` light = `8.45:1` / `#B9DB6A` dark = `11.25:1`).
   - Charcoal `--neutral-fill` (`#28332B` light / `#E5EAE6` dark) handles secondary filled buttons.
   - Official brand yellow accent (if distinct from semantic amber) remains unverified until `Ticket.pdf` / logo files are supplied.
3. **Borderless Status Pills (No Triple Encoding):**
   - Use tinted background + non-color shape marker + `>= 5.4:1` text (**zero borders**).
   - `Verified Paid`: `#14703A` on `#E6F5EC` (Light) / `#5BD28A` on `#14281D` (Dark) · filled circle
   - `Upcoming / Info`: `#1D4ED8` on `#E8EEFE` / `#8DB4FF` on `#16213D` · filled circle
   - `Pending Verification`: `#8A4B08` on `#FDF1DC` / `#F5B74A` on `#2E2410` · hollow ring
   - `Failed / Critical`: `#B42318` on `#FDE9E7` / `#FF8A80` on `#331816` · **rotated diamond marker** (distinguishes red from green for color-blind users)
   - `Draft / Cancelled`: `#4A554D` on `#EEF1EF` / `#A7B3A9` on `#1F2620` (`#2A332C` inside `.surface-raised`) · horizontal bar
4. **Decoupled Chart Series Palette:**
   - `Total GMV`: `#18201A` / `#F1F4F1` — thicker solid (`2.6px`), no marker
   - `Platform Revenue`: `#5B7718` / `#9CBF3F` — solid (`2px`), circle marker
   - `Collected Cash`: `#1D4ED8` / `#6EA0FF` — dashed (`6 4`), square marker
   - `Organizer Payable`: `#B45309` / `#F5A524` — dotted (`2 3`), diamond marker
   - Note: Never use `--brand-600` (`#7FA326`, `2.93:1` on white) in charts or UI text.
