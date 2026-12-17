import { test, expect } from '@playwright/test'

const journey = '/journey'
const nav = 'nav[aria-label="Journey navigation"]'
const events = 'article[data-year]'
const album = '#intro [aria-label="Journey photographs"]'

test.beforeEach(async ({ page }) => {
  const response = await page.goto(journey)
  expect(response?.ok()).toBeTruthy()
  await expect(page.locator('[data-measured=true]')).toBeAttached()
})

test('the opening prints can be turned, followed to a moment and reopened', async ({ page }) => {
  const stage = page.locator(album)
  const cover = stage.locator('a')
  const to = await cover.getAttribute('href')
  const next = stage.getByLabel('Next photograph')
  if (await next.count()) {
    await next.click()
    await expect(cover).not.toHaveAttribute('href', to!)
    await next.press('ArrowLeft')
    await expect(cover).toHaveAttribute('href', to!)
  }
  await cover.click()
  const entry = page.locator(to!)
  await expect(entry).toHaveAttribute('aria-current', 'step')
  await expect(entry.locator('h3')).toBeInViewport()
  await page.reload()
  await expect(entry).toHaveAttribute('aria-current', 'step')
  await expect(entry.locator('h3')).toBeInViewport()
  const href = await entry.locator('h3 a').getAttribute('href')
  await entry.locator('h3 a').click()
  await expect.poll(() => new URL(page.url()).pathname).toBe(href!.split('#')[0])
})

test('all year shortcuts and previous and next controls follow the chronological entries', async ({
  page,
}) => {
  const bar = page.locator(nav)
  const yearLinks = bar.locator('a')
  const entries = page.locator(events)
  const years = await yearLinks.allTextContents()
  expect(years).toEqual([...years].sort())
  for (const year of [...years].reverse()) {
    await bar.locator('[href="#y' + year + '"]').click()
    await expect(bar.locator('a[aria-current]')).toHaveText(year)
    await expect(page.locator('#y' + year)).toBeInViewport()
    await expect(page).toHaveURL(new RegExp('#y' + year + '$'))
  }
  const next = bar.getByLabel('Next moment')
  const prev = bar.getByLabel('Previous moment')
  await expect(prev).toBeDisabled()
  for (let i = 1; i < (await entries.count()); i++) {
    await next.click()
    await expect(entries.nth(i)).toHaveAttribute('aria-current', 'step')
    await expect(entries.nth(i).locator('h3')).toBeInViewport()
  }
  await expect(next).toBeDisabled()
  if ((await entries.count()) > 1) {
    await prev.click()
    await expect(entries.nth(-2)).toHaveAttribute('aria-current', 'step')
  }
})

test('phone gallery supports keyboard, swipes, escape and on-demand video', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('main video')).toHaveCount(0)
  const north = page.locator('#ride-hunza-skardu-2026-09')
  const row = (await north.count())
    ? north
    : page
        .locator(events)
        .filter({ has: page.locator('button[aria-haspopup="dialog"]') })
        .first()
  const trigger = row.getByRole('button', { name: /Open gallery/ })
  await trigger.click()
  const modal = page.locator('dialog[open]')
  await expect(modal).toBeVisible()
  await expect(modal.locator('img, video')).toBeVisible()
  if (await modal.getByLabel('Next frame').count()) {
    await modal.locator('img, video').evaluate((el) => {
      const at = (clientX: number) =>
        new Touch({ identifier: 1, target: el, clientX, clientY: 220 })
      el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [at(260)] }))
      el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [at(72)] }))
    })
    await expect(modal.locator('header')).toContainText('02 /')
    if (await north.count()) await expect(modal.locator('video')).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    await expect(modal.locator('header')).toContainText('01 /')
  }
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await expect(page.locator('main video')).toHaveCount(0)
  await expect(trigger).toBeFocused()
})

test('the timeline fits small phones through desktop with reduced motion', async ({ page }) => {
  for (const [width, height] of [
    [320, 640],
    [360, 800],
    [390, 844],
    [768, 1024],
    [1024, 630],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const result = await page.evaluate(() => {
      const years = document.querySelector('nav[aria-label="Journey navigation"] a')!.parentElement!
      return {
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        menu: years.scrollHeight - years.clientHeight,
        clipping: Array.from(document.querySelectorAll('article[data-year] h3, #intro h1'))
          .filter((el) => el.scrollWidth > el.clientWidth + 2)
          .map((e) => e.textContent),
      }
    })
    expect(result, String(width)).toEqual({ page: 0, menu: 0, clipping: [] })
    await page
      .locator(nav + ' a')
      .last()
      .click()
    await expect(page.locator(nav + ' a').last()).toHaveAttribute('aria-current', 'location')
    await page
      .locator(events)
      .last()
      .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }))
    await expect(page.locator(events).last()).toHaveAttribute('aria-current', 'step')
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  }
  await expect(page.locator('svg[data-road] path').last()).toHaveCSS('stroke-dashoffset', '0px')
})

test('scroll advances the line and pointer movement changes depth', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const print = page.locator(album + ' a>span')
  const transform = () => print.evaluate((el) => getComputedStyle(el).transform)
  const before = await transform()
  await print.hover({ position: { x: 18, y: 25 } })
  await expect.poll(transform).not.toBe(before)
  const dash = () =>
    page
      .locator('svg[data-road] path')
      .last()
      .evaluate((p) => parseFloat(getComputedStyle(p).strokeDashoffset))
  const start = await dash()
  await page
    .locator(events)
    .last()
    .evaluate((row) => row.scrollIntoView({ behavior: 'instant' }))
  await expect.poll(dash).toBeLessThan(start)
  await expect(page.locator(events).last()).toHaveAttribute('aria-current', 'step')
})
