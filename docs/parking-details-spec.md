# Parkly Parking Details — Exact Design Specification

Extracted from `parking-details-design.html` (authoritative visual reference).

## 1. Design Tokens (`:root`)
- `--g900`: `#063B33`
- `--g800`: `#0A4D42`
- `--g700`: `#0B5E50`
- `--g600`: `#0E7A66`
- `--g500`: `#11A583`
- `--g400`: `#2CC79F`
- `--g100`: `#DDF5EC`
- `--g50`: `#F0FAF6`
- `--bg`: `#F5F8F7`
- `--card`: `#ffffff`
- `--ink`: `#0F1F1B`
- `--mut`: `#5B6B66`
- `--line`: `#E3EBE8`
- `--amber`: `#F59E0B`
- `--r`: `18px`
- `--sh`: `0 1px 2px rgba(10,40,34,.04), 0 8px 24px rgba(10,40,34,.05)`

## 2. Page Container & Typography
- Container `.wrap`: `max-width: 1120px; margin: 0 auto; padding: 24px 20px 48px; display: grid; gap: 18px;` (mobile `<=560px`: `padding: 16px 14px 36px;`)
- Body font: `Inter, "Segoe UI", system-ui, -apple-system, sans-serif`, `14px / 1.45`
- `h1`: `clamp(30px, 4vw, 40px)`, weight `700`, `letter-spacing: -0.02em`, `line-height: 1.1`
- `h2`: `17px`, weight `700`, `letter-spacing: -0.01em`
- `.hint`: `12px`, `--mut`
- `.eyebrow`: `10px`, `letter-spacing: 0.16em`, weight `700`, uppercase, `--g700`

## 3. Section Measurements & Grid Rules
1. **Heading (`.top`)**: Back button (`border-radius: 10px; padding: 8px 14px; font-size: 12px; font-weight: 600;`), eyebrow + h1 + sub on left, `.pill` (`border-radius: 999px; padding: 7px 14px; font-size: 12px;`) on right.
2. **Hero (`.hero`)**: `background: linear-gradient(135deg, var(--g800), var(--g900)); border-radius: 22px; padding: 24px; display: grid; grid-template-columns: 1.35fr 1fr; gap: 24px;`
   - Logo tile `.logo`: `64px × 64px; border-radius: 16px; border: 2px solid rgba(255,255,255,.55); font-size: 36px; font-weight: 800;`
   - Meta icons `.mi .ic`: `38px × 38px; border-radius: 50%; border: 1px solid rgba(255,255,255,.3);`
   - Conic ring `.ring`: `96px × 96px; border-radius: 50%;`
3. **Gallery (`.gal`)**: `display: grid; grid-template-columns: 2fr 1fr; gap: 12px; height: clamp(240px, 38vw, 420px);`
   - Right column `.col`: `display: grid; grid-template-rows: repeat(3, 1fr); gap: 10px;`
   - Photo tiles `.ph`: `border-radius: 14px;`
4. **About Strip (`.about`)**: `display: grid; grid-template-columns: 1.4fr 1fr 1fr; padding: 16px 8px;` with `1px solid var(--line)` vertical dividers.
5. **Paired Rows (`.grid2`)**: `display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: stretch;` (cards `height: 100%`).
   - **Map (`.map`)**: `height: 150px; border-radius: 12px; border: 1px solid var(--line);` + `.acts` (`1.1fr 1fr; gap: 10px;`).
   - **Rates (`.rates`)**: `display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px;`, `.price`: `30px`, weight `800`.
   - **Availability (`.ar`)**: `grid-template-columns: 130px 1fr auto; gap: 14px;`, `.bar`: `height: 6px;`.
   - **Amenities (`.am`)**: `grid-template-columns: repeat(5, 1fr); gap: 10px;` (`3` cols on mobile `<=560px`).
6. **Entry & Access (`.entry`)**: `grid-template-columns: 220px 1fr; gap: 20px;`, `.eg`: `grid-template-columns: repeat(4, 1fr);` with `1px solid var(--line)` dividers.
7. **Reviews & FAQ (`.grid2`)**: `.score`: `34px`, weight `800`; `details`: `border-radius: 12px; padding: 12px 14px;`.
8. **CTA Band (`.cta`)**: `background: linear-gradient(110deg, var(--g800), var(--g600)); border-radius: 20px; padding: 22px 28px;`.

