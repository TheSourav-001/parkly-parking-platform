import { test, expect } from '@playwright/test'

for (const width of [320, 390, 820, 1024, 1440, 1918]) {
  test(`parking hero and navigation at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const scene = page.locator('.parking-canvas-svg')
    await expect(scene).toBeVisible({ timeout: 15000 })
    const surfaces = page.locator('.parkly-homepage, .parkly-homepage > section')
    expect(await surfaces.count()).toBeGreaterThan(10)
    for (const surface of await surfaces.all()) {
      await expect(surface).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    }
    const asphalt = await page.locator('.journey-asphalt').boundingBox()
    const stage = await page.locator('.scene-canvas-wrapper').boundingBox()
    expect(Math.abs(asphalt.x - stage.x)).toBeLessThan(1)
    expect(Math.abs(asphalt.width - stage.width)).toBeLessThan(1)
    if (width <= 1024) {
      const bounds = await scene.boundingBox()
      expect(bounds.width / bounds.height).toBeCloseTo(2.5, 1)
      const content = await page.locator('.hero-stats').boundingBox()
      expect(bounds.y).toBeLessThan(content.y + content.height)
      expect(bounds.y + bounds.height).toBeGreaterThan(content.y + content.height)
      const road = await page.locator('.scene-canvas-wrapper').boundingBox()
      const panel = await page.locator('.sky-docked-panel').boundingBox()
      expect(road.y + 1).toBeGreaterThanOrEqual(panel.y + panel.height)
      await page.locator('.rail-dot-btn').last().click()
      await expect(page.locator('.step-chip')).toContainText('06 of 06')
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    }
    if (width === 1918) {
      await page.locator('.rail-dot-btn').nth(3).click()
      await expect(page.locator('.step-chip')).toContainText('04 of 06')
      await page.locator('.sticky-stage').screenshot({ path: test.info().outputPath('how-it-works.png') })
    }
    if (width <= 992) {
      await page.locator('.mobile-menu-btn').click()
      await expect(page.locator('.mobile-drawer-pill')).toBeVisible()
    } else {
      await expect(page.locator('.nav-links')).toBeVisible()
    }
  })
}

for (const width of [320, 390]) {
  test(`home sections remain legible on a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.locator('.coverage-table-card')).toBeVisible()
    await expect(page.locator('.stepper-explainer')).toBeVisible()
    await expect(page.locator('.stepper-node.is-active')).toHaveAttribute('aria-current', 'step')

    const layout = await page.evaluate(() => {
      const bounds = (selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect()
        return { left: rect.left, right: rect.right }
      }
      return {
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        coverage: bounds('.coverage-table-card'),
        action: bounds('.table-view-btn'),
        operatorCard: bounds('.dashboard-mock-card'),
        footer: bounds('.ground-inner'),
      }
    })

    expect(layout.document).toBeLessThanOrEqual(layout.viewport)
    expect(layout.action.left).toBeGreaterThanOrEqual(layout.coverage.left)
    expect(layout.action.right).toBeLessThanOrEqual(layout.coverage.right)
    expect(layout.operatorCard.left).toBeGreaterThanOrEqual(0)
    expect(layout.operatorCard.right).toBeLessThanOrEqual(layout.viewport)
    expect(layout.footer.right).toBeLessThanOrEqual(layout.viewport)
  })

  test(`operator console fits a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/operator?preview=1')
    await expect(page.locator('.operator-page-content')).toBeVisible()
    await expect(page.locator('.operator-bottom-nav')).toBeVisible()

    const layout = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      content: document.querySelector('.operator-page-content').getBoundingClientRect(),
    }))

    expect(layout.document).toBeLessThanOrEqual(layout.viewport)
    expect(layout.content.left).toBeGreaterThanOrEqual(0)
    expect(layout.content.right).toBeLessThanOrEqual(layout.viewport)
  })
}
