# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: responsive.spec.js >> parking hero and navigation at 320px
- Location: e2e\responsive.spec.js:4:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('.parking-canvas-svg')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('.parking-canvas-svg') with timeout 5000ms
  - waiting for locator('.parking-canvas-svg')

```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test'
  2  | 
  3  | for (const width of [320, 390, 820, 1024, 1440, 1918]) {
  4  |   test(`parking hero and navigation at ${width}px`, async ({ page }) => {
  5  |     await page.emulateMedia({ colorScheme: 'light' })
  6  |     await page.setViewportSize({ width, height: 800 })
  7  |     await page.goto('/', { waitUntil: 'domcontentloaded' })
  8  |     const scene = page.locator('.parking-canvas-svg')
> 9  |     await expect(scene).toBeVisible()
     |                         ^ Error: expect(locator).toBeVisible() failed
  10 |     const surfaces = page.locator('.parkly-homepage, .parkly-homepage > section')
  11 |     expect(await surfaces.count()).toBeGreaterThan(10)
  12 |     for (const surface of await surfaces.all()) {
  13 |       await expect(surface).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  14 |     }
  15 |     const asphalt = await page.locator('.journey-asphalt').boundingBox()
  16 |     const stage = await page.locator('.scene-canvas-wrapper').boundingBox()
  17 |     expect(Math.abs(asphalt.x - stage.x)).toBeLessThan(1)
  18 |     expect(Math.abs(asphalt.width - stage.width)).toBeLessThan(1)
  19 |     if (width <= 1024) {
  20 |       const bounds = await scene.boundingBox()
  21 |       expect(bounds.width / bounds.height).toBeCloseTo(2.5, 1)
  22 |       const content = await page.locator('.hero-stats').boundingBox()
  23 |       expect(bounds.y).toBeLessThan(content.y + content.height)
  24 |       expect(bounds.y + bounds.height).toBeGreaterThan(content.y + content.height)
  25 |       const road = await page.locator('.scene-canvas-wrapper').boundingBox()
  26 |       const panel = await page.locator('.sky-docked-panel').boundingBox()
  27 |       expect(road.y + 1).toBeGreaterThanOrEqual(panel.y + panel.height)
  28 |       await page.locator('.rail-dot-btn').last().click()
  29 |       await expect(page.locator('.step-chip')).toContainText('06 of 06')
  30 |       await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  31 |     }
  32 |     if (width <= 992) {
  33 |       await page.locator('.mobile-menu-btn').click()
  34 |       await expect(page.locator('.mobile-drawer-pill')).toBeVisible()
  35 |     } else {
  36 |       await expect(page.locator('.nav-links')).toBeVisible()
  37 |     }
  38 |   })
  39 | }
  40 | 
```