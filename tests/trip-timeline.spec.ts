import { expect, test } from '@playwright/test'
import { timelineRide } from '../lib/trip-timeline'

const url = '/expeditions/' + timelineRide
const controls = 'nav[aria-label="Chapter navigation"]'
const thumbs = '#story article button[aria-label*=" of "]'

// The private September ride and its originals are not part of the sample journal.
test.beforeEach(async ({ page }) => {
  const response = await page.goto(url)
  test.skip(response?.status() === 404, 'Requires the local Hunza and Skardu journal')
  expect(response?.ok()).toBe(true)
  await expect(page.locator(controls)).toBeVisible()
  await expect(page.locator('[data-ink]')).toHaveAttribute('style', /scaleY/)
})

test('timeline replaces the route and all chapter links work in sequence', async ({ page }) => {
  await expect(page.locator('.readMap, .routeStrip, .jump, #story canvas')).toHaveCount(0)
  const chapters = page.locator('#story article')
  await expect(chapters).toHaveCount(18)
  await expect(page.locator(thumbs)).toHaveCount(35)
  await expect(page.locator('#story video')).toHaveCount(1)
  const nav = page.locator(controls)
  await expect(nav.getByLabel('Previous chapter')).toBeDisabled()
  for (const id of await chapters.evaluateAll((nodes) => nodes.map((n) => n.id))) {
    if (id !== 'naran') await nav.getByLabel('Next chapter').click()
    await expect(page.locator('#' + id)).toHaveAttribute('aria-current', 'step')
    if (id !== 'naran') await expect(page).toHaveURL(new RegExp('#' + id + '$'))
  }
  await expect(nav.getByLabel('Next chapter')).toBeDisabled()
  await nav.getByLabel('Previous chapter').click()
  await expect(page).toHaveURL(/#shigar$/)
  await nav.getByLabel('Chapter index').click()
  const index = page.getByRole('dialog', { name: 'Chapters', exact: true })
  await expect(index.getByRole('link')).toHaveCount(18)
  await index.locator('[href="#passu"]').click()
  await expect(index).toBeHidden()
  await expect(page).toHaveURL(/#passu$/)
  await page.reload()
  await expect(page.locator('#passu')).toHaveAttribute('aria-current', 'step')
  await expect(page.locator('#passu h2')).toBeInViewport()
  await page.goto('/expeditions/hunza-2025-09')
  await expect(page.locator('.readMap')).toHaveCount(1)
  await expect(page.locator(controls)).toHaveCount(0)
})

test('galleries fit from small phones to large screens and show all 35 previews', async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [768, 1024],
    [1024, 720],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(1)
    const bad = await page.locator(thumbs).evaluateAll((buttons) =>
      buttons
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return r.width < 44 || r.height < 44 || r.left < 0 || r.right > innerWidth
        })
        .map((b) => b.getAttribute('aria-label')),
    )
    expect(bad, String(width)).toEqual([])
    const [copy, photo] = await Promise.all([
      page.locator('#hunza h2').boundingBox(),
      page.locator('#hunza button').first().boundingBox(),
    ])
    if (width <= 760) expect(photo!.y).toBeGreaterThan(copy!.y + copy!.height)
    else expect(photo!.x + photo!.width).toBeLessThan(copy!.x)
  }
  const images = page.locator('#story article button img')
  await expect(images).toHaveCount(35)
  await images.evaluateAll(async (els) =>
    Promise.all(
      els.map(async (el) => {
        const img = el as HTMLImageElement
        img.loading = 'eager'
        await img.decode()
      }),
    ),
  )
  await expect(page.locator('#skardu')).toContainText('Chunda Valley')
})

test('mobile reader opens and closes photographs and plays only requested clips', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url + '#hunza')
  const viewer = page.locator('dialog[open]')
  const photos = page.locator('#hunza button[aria-label*=" of "]')
  const total = await photos.count()
  expect(total).toBeGreaterThan(1)
  await photos.first().click()
  await expect(viewer.locator('img')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(viewer.locator('header')).toContainText('2 / ' + total)
  await viewer.getByLabel('Previous frame').click()
  await expect(viewer.locator('header')).toContainText('1 / ' + total)
  await viewer.locator('img').evaluate((img) => {
    const point = (clientX: number) => new Touch({ identifier: 1, target: img, clientX })
    img.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [point(260)] }))
    img.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [point(70)] }))
  })
  await expect(viewer.locator('header')).toContainText('2 / ' + total)
  await page.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
  await page.locator('#skardu button').first().click()
  const movie = viewer.locator('video')
  await expect(movie).toBeVisible()
  await expect.poll(() => movie.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
  expect(await movie.evaluate((v: HTMLVideoElement) => v.videoWidth > v.videoHeight)).toBe(true)
  await viewer.getByLabel('Close viewer').click()
  await expect(page.locator('#story video')).toHaveCount(1)
  await expect(page.locator('#story video')).toHaveJSProperty('paused', true)
  await page.locator('#naran').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }))
  await page.getByLabel('Play trip film').click()
  await expect(page.locator('#story video')).toHaveJSProperty('paused', false)
  await page.getByLabel('Pause trip film').click()
  await expect(page.locator('#story video')).toHaveJSProperty('paused', true)
})

test('the progress line follows scrolling with motion enabled', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto(url + '#naran')
  const film = page.locator('#story video').first()
  await expect(film).toHaveJSProperty('paused', false)
  const progress = () =>
    page.locator('[data-ink]').evaluate((ink) => new DOMMatrix(getComputedStyle(ink).transform).m22)
  const start = await progress()
  await page.getByLabel('Next chapter').click()
  await expect(page).toHaveURL(/#babusar$/)
  await expect.poll(progress).toBeGreaterThan(start)
  await page.locator('#khunjerab').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }))
  await expect(page).toHaveURL(/#khunjerab$/)
  await expect(film).toHaveJSProperty('paused', true)
  await expect(page.locator('#khunjerab [data-reveal]').first()).toHaveCSS('opacity', '1')
  await expect.poll(progress).toBeGreaterThan(0.3)
})
