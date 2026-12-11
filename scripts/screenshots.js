// Usage: npm run build && npx vite preview --port 4173, then: node scripts/screenshots.js docs
// A fixed clock, so the tide in every picture is the same each time they are made.
import process from 'node:process'
import { chromium } from '@playwright/test'

const out = process.argv[2] ?? 'docs'
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL })
const NOW = new Date('2027-05-14T07:40:00Z')
async function shot(name, path, { width = 1280, height = 820, full = false, scheme = 'light', scroll = 0 } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, deviceScaleFactor: 2 })
  const page = await context.newPage()
  await page.clock.setFixedTime(NOW)
  await page.goto(`http://localhost:4173${path}`)
  await page.waitForTimeout(2600) // let the waves finish rolling in
  if (scroll) await page.evaluate((y) => window.scrollTo(0, y), scroll)
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: full })
  await context.close()
}
await shot('home', '/')
await shot('tides', '/tides?day=2027-05-14', { scroll: 330 })
await shot('rooms', '/rooms', { scheme: 'dark' })
await shot('phone', '/', { width: 390, height: 844, full: true, scheme: 'dark' })
await browser.close()
