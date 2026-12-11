import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const NOW = new Date('2027-05-12T11:00:00Z')
const PAGES = ['/', '/rooms', '/rooms?dog=1', '/rooms/oyster-shed', '/rooms/saltpan', '/tides', '/tides?day=2027-05-18', '/book', '/book?room=brent', '/nowhere']

for (const scheme of ['light', 'dark']) {
  test(`every page passes axe and never scrolls sideways (${scheme})`, async ({ page }) => {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    await page.clock.setFixedTime(NOW)
    for (const path of PAGES) {
      await page.goto(path)
      await expect(page.locator('h1')).toBeVisible()
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(wide, path).toBeLessThanOrEqual(0)
      const axe = await new AxeBuilder({ page }).analyze()
      expect(axe.violations.map((v) => `${path} ${v.id}: ${v.nodes[0].html}`)).toEqual([])
    }
    expect(errors).toEqual([])
  })
}

test('a booking can be made with the keyboard alone', async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  await page.goto('/book?room=mudlark')
  const grid = page.getByRole('grid')
  await grid.locator('button[tabindex="0"]').focus()
  // walk forward to the first day that can be an arrival, choose it, then two nights later
  for (let i = 0; i < 40; i++) {
    if ((await page.evaluate(() => document.activeElement.getAttribute('aria-disabled'))) === 'false') break
    await page.keyboard.press('ArrowRight')
  }
  await page.keyboard.press('Enter')
  let picked = false
  for (let i = 0; i < 6 && !picked; i++) {
    await page.keyboard.press('ArrowRight')
    if ((await page.evaluate(() => document.activeElement.getAttribute('aria-disabled'))) === 'false') {
      await page.keyboard.press('Enter')
      picked = true
    }
  }
  expect(picked).toBe(true)
  const go = page.getByRole('button', { name: 'Choose your crossing' })
  await go.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 2, name: /How you will cross/ })).toBeFocused()
  await page.getByLabel(/Come by boat/).focus()
  await page.keyboard.press('Space')
  await page.getByRole('button', { name: 'Your details' }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Your details' })).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.type('Ada Moss')
  await page.keyboard.press('Tab')
  await page.keyboard.type('ada@example.com')
  await page.getByRole('button', { name: 'Confirm booking' }).press('Enter')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Booked: WR-/)
})

test('the planner answers for the slider and marks the chart', async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  await page.goto('/tides?day=2027-05-14')
  const slider = page.getByRole('slider', { name: 'Time you reach the causeway' })
  await expect(slider).toHaveAttribute('aria-valuetext', '09:00')
  await expect(page.getByText('At 09:00 the road is clear.')).toBeVisible()
  await slider.focus()
  await page.keyboard.press('PageUp')
  await page.keyboard.press('PageUp')
  await expect(slider).toHaveAttribute('aria-valuetext', '10:40')
  await expect(page.getByText(/At 10:40 the road is under water/)).toBeVisible()
  await expect(page.locator('.tide-curve__mark')).toHaveCount(1)
})

test('deep links work after a reload, and the filters stay in the address', async ({ page }) => {
  await page.goto('/rooms')
  // the box follows the address, which React Router updates in a transition, so wait for it
  await page.getByLabel('Dogs welcome').click()
  await expect(page.getByLabel('Dogs welcome')).toBeChecked()
  await expect(page).toHaveURL(/dog=1/)
  await page.getByRole('link', { name: 'The Oyster Shed' }).click()
  await expect(page.locator('h1')).toHaveText('The Oyster Shed')
  await page.reload()
  await expect(page.locator('h1')).toHaveText('The Oyster Shed')
  await page.goBack()
  await expect(page.getByLabel('Dogs welcome')).toBeChecked()
})

test('the hero water is drawn on a canvas', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.hero canvas')).toHaveCount(1)
  const size = await page.locator('.hero canvas').evaluate((c) => c.width * c.height)
  expect(size).toBeGreaterThan(0)
})
