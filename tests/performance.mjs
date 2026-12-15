import { chromium } from '@playwright/test'
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500 })
    await page.addInitScript(() => {
      window.metrics = { lcp: 0, cls: 0, maxInteraction: 0 }
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) window.metrics.lcp = Math.round(entry.startTime)
      }).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (!entry.hadRecentInput) window.metrics.cls += entry.value
      }).observe({ type: 'layout-shift', buffered: true })
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (entry.interactionId)
            window.metrics.maxInteraction = Math.max(window.metrics.maxInteraction, entry.duration)
      }).observe({ type: 'event', buffered: true, durationThreshold: 16 })
    })
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:3220/')
    await page.waitForTimeout(1700)
    await page.getByLabel('Next photograph').click()
    await page.waitForTimeout(600)
    await page.getByLabel('Open menu').click()
    await page.waitForTimeout(600)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(600)
    console.log(width, await page.evaluate(() => window.metrics))
    await page.close()
  }
} finally {
  await browser.close()
}
