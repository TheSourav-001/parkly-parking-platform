# Parkly Design System — Crisp Civic Utility (Locked)

## 1. Principles
- **Clarity over decoration:** Every surface, border, and label serves driver or operator comprehension.
- **Honest data only:** No fabricated counts, ratings, or "live/sensor" claims; show explicit empty states.
- **Single source of truth:** All colors, radii, and shadows come from `src/styles/tokens.css` (`:root` and `[data-theme="dark"]`).
- **Light/Dark parity:** Every component maintains WCAG AA contrast in both themes.
- **Accessible by default:** 44px minimum touch targets, visible focus rings, keyboard navigation, and `prefers-reduced-motion`.

## 2. Color Roles (Light & Dark)
- **Brand Teal (Locked):** `#063B33` (`--g900`), `#0A4D42` (`--g800`), `#0E7A66` (`--g600`), `#11A583` (`--g500`), `#2CC79F` (`--g400`), `#DDF5EC` (`--g100`), `#F0FAF6` (`--g50`).
- **Light Canvas / Surface / Ink / Border:** `#F5F8F7` / `#FFFFFF` / `#0F1F1B` / `#E3EBE8`.
- **Dark Canvas / Surface / Ink / Border:** `#0B1311` / `#111D1A` / `#ECFDF5` / `#1F352E`.

## 3. Typography
- **Font Families (max 2):** `Inter, "Noto Sans Bengali", "Segoe UI", system-ui, -apple-system, sans-serif` (body/UI) and `tabular-nums` for all rates, counts, and timestamps.
- **Scale:** Body `14px/1.45`, Section `17px` (700), H1 `clamp(30px, 4vw, 40px)` (700, `-0.02em`), Eyebrow `10px` uppercase (`0.14em`).

## 4. Spacing, Radii, Shadows & Icons
- **Spacing:** 4px base (`4, 8, 12, 16, 20, 24, 32, 48px`).
- **Radii (3 values):** `10px` (`--r-sm`), `14px` (`--r-md`), `18px` (`--r-lg`).
- **Shadows (3 values):** `--sh-sm`, `--sh-md`, `--sh-lg`.
- **Icons:** Single 1.8px stroke line-icon set (`SpriteIcons.vue`).
- **Motion:** 150–300ms ease transitions for state feedback only; disabled under `prefers-reduced-motion: reduce`.

## 5. Do Not List
- No heavy `backdrop-filter` glassmorphism over text/cards.
- No empty marketing copy ("seamless", "powerful", "next-gen", "revolutionary").
- No emojis in UI, no fake ratings/testimonials, no unrequested decorative animations.

