import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const pages = [
  '/',
  '/map',
  '/expeditions',
  '/expeditions/northern-expedition#khunjerab',
  '/journey',
  '/garage',
  '/stories',
  '/stories/the-bridge',
  '/stories/finding-the-bike',
  '/stats',
  '/bucket-list',
]
test('public routes fit viewports', async ({ page }) => {
  test.setTimeout(420000)
  await mkdir('docs/screenshots', { recursive: true })
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('hydr')) problems.push(m.text().slice(0, 150))
  })
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [360, 800],
    [768, 1024],
    [1920, 1080],
    [320, 600],
  ]) {
    await page.setViewportSize({ width, height })
    for (const path of pages) {
      const res = await page.goto(path, { waitUntil: 'domcontentloaded' })
      if (res?.status() !== 200) problems.push(path + ' ' + res?.status())
      await page.evaluate(() => document.fonts.ready)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      if (overflow > 1) problems.push(path + ' at ' + width + ' overflows by ' + overflow)
      if (
        [1440, 390].includes(width) &&
        ['/', '/map', '/expeditions/northern-expedition#khunjerab', '/garage', '/stats'].includes(
          path,
        )
      ) {
        if (path.includes('khunjerab')) await expect(page.locator('#khunjerab.now')).toBeVisible()
        if (path === '/map' || path.includes('khunjerab')) await page.waitForTimeout(6500)
        if (path === '/stats') await page.mouse.wheel(0, 330)
        await page.waitForTimeout(300)
        await page.screenshot({
          path: 'docs/screenshots/' + (path.split('/')[1] || 'cover') + '-' + width + '.jpg',
          quality: 89,
        })
      }
    }
  }
  expect(problems).toEqual([])
})
test('slow connection and missing photos keep navigation usable', async ({ page, context }) => {
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 200,
    downloadThroughput: 350000,
    uploadThroughput: 200000,
  })
  await page.route('**/demo/*.webp', (r) => r.abort())
  await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 90000 })
  await expect(page.getByRole('link', { name: 'Explore the map' })).toBeVisible()
  await expect(page.locator('.cover .contours')).toBeVisible({ timeout: 90000 })
})
