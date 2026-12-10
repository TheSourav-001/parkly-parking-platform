# Parkly Frontend AI-Slop & Design System Audit

**Scope:** `frontend/src/` (excluding locked structures: `ParkingDetailsView` layout, `Navbar.vue`, `Footer.vue`, and `NotchedPolicyCard`).

## Findings

| File : Line | Severity | Issue | Fix |
| :--- | :--- | :--- | :--- |
| `frontend/src/components/home/FeaturesSection.vue:49` | Medium | Empty marketing copy (`SEAMLESS PASS`) | Replace with concrete capability label (`QR GATE PASS`). |
| `frontend/src/components/home/HowItWorksSection.vue:41` | Medium | Empty marketing copy (`park seamlessly`) | Replace with concrete action (`scan at the gate and park`). |
| `frontend/src/components/home/FeaturesSection.vue:593` | Medium | Heavy `backdrop-filter: blur(12px)` glassmorphism | Replace with solid `var(--color-surface)` + `1px solid var(--color-border)`. |
| `frontend/src/components/home/HeroSection.vue:1192` | Low | `backdrop-filter: blur(8px)` on map switcher | Replace with solid surface token for crisp legibility. |
| `frontend/src/components/home/VehicleDeck.vue:409` | Low | `backdrop-filter: blur(8px)` glassmorphism | Replace with solid surface token. |
| `frontend/src/components/home/JourneyStory.vue:564` | Low | `backdrop-filter: blur(8px)` glassmorphism | Replace with solid surface token. |
| `frontend/src/components/home/FeaturedFacilitiesSection.vue:403,419` | Low | `backdrop-filter: blur(4px)` on image badges | Use high-contrast solid pill `rgba(6, 59, 51, 0.92)` for WCAG AA legibility. |
| Multiple views (`frontend/src/views/*.vue`) | High | Hardcoded hex colors (`#0d9488`, `#0e7a66`, `#dc2626`) and mixed radii/shadows | Centralize all colors, radii (`<=3` values), and shadows (`<=3` values) in `src/styles/tokens.css` + `tailwind.config`. |

