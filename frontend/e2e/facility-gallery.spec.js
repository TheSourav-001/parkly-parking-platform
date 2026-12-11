import { test, expect } from '@playwright/test'

for (const width of [360, 1280]) {
  test(`facility photo card at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.route('**/api/v1/facilities/27', route => route.fulfill({
      json: { id: 27, name: 'Test facility', images: [
        { src: '/images/parking/parking-main.jpg', label: 'Main floor' },
        { src: '/images/parking/parking-entrance.jpg', label: 'Entrance' },
      ] },
    }))
    await page.goto('/parking/27', { waitUntil: 'domcontentloaded' })
    const card = page.locator('.morph-card')
    await card.getByRole('button', { name: 'Next photo' }).click()
    await expect(card.getByRole('button', { name: 'Entrance' })).toBeVisible()
    await card.getByRole('button', { name: 'Expand photo' }).click()
    await expect(page.locator('.lightbox-img')).toHaveAttribute('src', /parking-entrance/)
  })
}
