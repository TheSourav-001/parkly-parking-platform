import { test, expect } from '@playwright/test'

for (const width of [320, 390, 820, 1024, 1440]) {
  test(`parking hero and navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const scene = page.locator('.parking-canvas-svg')
    await expect(scene).toBeVisible()
    if (width <= 1024) {
      const bounds = await scene.boundingBox()
      expect(bounds.width / bounds.height).toBeCloseTo(2.5, 1)
      const content = await page.locator('.hero-stats').boundingBox()
      expect(bounds.y).toBeGreaterThanOrEqual(content.y + content.height)
    }
    if (width <= 992) {
      await page.locator('.mobile-menu-btn').click()
      await expect(page.locator('.mobile-drawer-pill')).toBeVisible()
    } else {
      await expect(page.locator('.nav-links')).toBeVisible()
    }
  })
}
