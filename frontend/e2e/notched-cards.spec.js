import { test, expect } from '@playwright/test'

test.describe('Notched Policy Cards (#privacy)', () => {
  test('renders 4 notched cards with no overflow and navigates on click', async ({ page }) => {
    const errors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('401 (Unauthorized)')) {
        errors.push(msg.text())
      }
    })
    page.on('pageerror', (err) => errors.push(err.message))

    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/')
    await page.waitForLoadState('domcontentloaded')

    const section = page.locator('#privacy')
    await section.scrollIntoViewIfNeeded()

    const cards = section.locator('.notched-card')
    await expect(cards).toHaveCount(4)

    // Verify no horizontal overflow
    const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(hasOverflow).toBe(false)

    // Click first card -> navigates to /location-and-data-use
    await cards.first().click()
    await expect(page).toHaveURL(/\/location-and-data-use/)

    expect(errors).toEqual([])
  })
})
