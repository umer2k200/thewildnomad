import { expect, test } from '@playwright/test'

test('the mobile cover follows its photograph and the map leaves room between labels', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const link = page.locator('.frameLabel')
  const next = page.getByLabel('Next photograph')
  if (await next.count()) {
    const first = await link.getAttribute('href')
    await next.click()
    await expect(page.locator('.frames [aria-live=polite]').last()).toHaveText('02')
    await page.getByLabel('Previous photograph').click()
    await expect(link).toHaveAttribute('href', first!)
  }
  const map = page.locator('#atlas .routeMap')
  if (!(await map.count())) return
  await map.scrollIntoViewIfNeeded()
  await expect(map.locator('.pin').first()).toBeAttached()
  await expect
    .poll(() =>
      map.evaluate((el) => {
        const labels = Array.from(el.querySelectorAll('.pin'))
          .filter((pin) => getComputedStyle(pin).visibility === 'visible')
          .map((pin) => pin.getBoundingClientRect())
        return (
          labels.length > 0 &&
          labels.every((r, i) =>
            labels
              .slice(i + 1)
              .every(
                (t) =>
                  r.right <= t.left || t.right <= r.left || r.bottom <= t.top || t.bottom <= r.top,
              ),
          )
        )
      }),
    )
    .toBe(true)
})

test('the map opens the second chapter of a day ride', async ({ page }) => {
  const day = 'ayubia-2023-10',
    stop = 'the-smaller-view'
  test.skip(
    (await page.request.get('/expeditions/' + day)).status() === 404,
    'Requires the local Ayubia ride',
  )
  await page.goto('/map?ride=' + day + '&stop=' + stop)
  await page.locator('.atlasRead').first().click()
  await expect(page).toHaveURL(new RegExp('/expeditions/' + day + '#' + stop + '$'))
  await expect(page.locator('#' + stop + ' h2')).toBeInViewport()
})

test('the Kalam cover and share card use a still until someone watches', async ({ page }) => {
  const videos: string[] = []
  page.on('request', (r) => {
    if (r.url().endsWith('.mp4')) videos.push(r.url())
  })
  const r = await page.goto('/expeditions/kalam-2026-06')
  test.skip(r?.status() === 404, 'Requires the local Kalam film')
  await expect(page.locator('.heroScene > img')).toBeVisible()
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\.webp$/)
  expect(videos).toEqual([])
  await page.getByRole('button', { name: 'Watch film' }).click()
  const video = page.locator('dialog[open] video')
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('video')).toHaveCount(0)
})

test('film selection, playback and closing preserve the reading position', async ({ page }) => {
  await page.goto('/stories')
  const filmstrip = page.getByRole('group', { name: 'Choose a film' })
  test.skip(!(await filmstrip.count()), 'No published clips')
  await expect(page.locator('video')).toHaveCount(0)
  const buttons = filmstrip.locator('button')
  if ((await buttons.count()) > 1) {
    await page.getByRole('button', { name: 'Next film' }).click()
    await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Previous film' }).click()
  }
  const open = page.getByRole('button', { name: 'Play film' })
  await open.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('video')).toBeVisible()
  await dialog.getByLabel('Close film').click()
  await expect(page.locator('video')).toHaveCount(0)
  await expect(open).toBeFocused()
})

test('3D loads on demand, can be rotated, inspected, reset and closed', async ({ page }) => {
  let requested = false
  page.on('request', (r) => {
    if (r.url().endsWith('.glb')) requested = true
  })
  await page.goto('/garage')
  const open = page.getByRole('button', { name: 'View in 3D' })
  test.skip(!(await open.count()), 'No 3D model configured')
  expect(requested).toBe(false)
  await open.click()
  const tools = page.getByLabel('3D controls')
  await expect(tools).toBeVisible()
  expect(requested).toBe(true)
  const canvas = page.locator('.studio canvas')
  const before = await canvas.screenshot()
  await tools.getByLabel('Rotate bike').click()
  await expect.poll(async () => !(await canvas.screenshot()).equals(before)).toBe(true)
  const area = (await canvas.boundingBox())!
  await page.mouse.move(area.x + 80, area.y + 120)
  await page.mouse.down()
  await page.mouse.move(area.x + 260, area.y + 150, { steps: 10 })
  await page.mouse.up()
  await tools.getByLabel('Zoom in').click()
  const part = page.getByRole('button', { name: 'Inspect Engine', exact: true })
  if (await part.count()) {
    await part.click()
    await expect(page).toHaveURL(/#engine$/)
  }
  await tools.getByLabel('Reset view').click()
  await expect(page).toHaveURL(/\/garage$/)
  await page.getByRole('button', { name: 'View photo' }).click()
  await expect(canvas).toHaveCount(0)
  await expect(page.getByLabel('Expand photograph')).toBeVisible()
})

test('the original Garage photo stays usable if 3D is unavailable', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.goto('/garage')
  const open = page.getByRole('button', { name: 'View in 3D' })
  test.skip(!(await open.count()), 'No 3D model configured')
  await open.click()
  await expect(page.getByText(/3D unavailable/)).toBeVisible()
  await expect(page.getByLabel('Expand photograph')).toBeVisible()
  await expect(page.locator('.studio canvas')).toHaveCount(0)
})
