import { test, expect } from '@playwright/test'
import sharp from 'sharp'

test('the atlas opens in full-colour satellite mode and keeps relief optional', async ({
  page,
}) => {
  const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  test.skip(!webgl, 'The satellite layer needs WebGL 2')

  // Known green imagery and a flat Terrarium tile let us check rendered colour offline.
  const tile = (background: string) =>
    sharp({ create: { width: 256, height: 256, channels: 3, background } })
      .png()
      .toBuffer()
  const imagery = await tile('#20d050')
  const elevation = await tile('#800000')
  await page.route('**/World_Imagery/MapServer/tile/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: imagery }),
  )
  await page.route('**/terrarium/**', (route) =>
    route.fulfill({ contentType: 'image/png', body: elevation }),
  )
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/map')
  const satellite = page.getByRole('button', { name: 'Satellite imagery' })
  const relief = page.getByRole('button', { name: 'Relief' })
  const greenPixels = async () => {
    const sample = await page.screenshot({ clip: { x: 760, y: 270, width: 400, height: 300 } })
    const rgb = await sharp(sample).removeAlpha().raw().toBuffer()
    let matches = 0
    for (let i = 0; i < rgb.length; i += 3) {
      if (
        Math.abs(rgb[i] - 32) < 6 &&
        Math.abs(rgb[i + 1] - 208) < 6 &&
        Math.abs(rgb[i + 2] - 80) < 6
      )
        matches++
    }
    return matches
  }
  await expect(satellite).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(greenPixels).toBeGreaterThan(20000)
  await page.getByLabel('Zoom in', { exact: true }).click()
  await expect.poll(greenPixels).toBeGreaterThan(20000)
  await relief.click()
  await expect(relief).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(greenPixels).toBeLessThan(100)
  await satellite.click()
  await expect.poll(greenPixels).toBeGreaterThan(20000)
  await relief.click()
  await page.reload()
  await expect(satellite).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(greenPixels).toBeGreaterThan(20000)
})

test('the atlas compares two visits, opens each ride and restores the comparison', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/map')
  const story = page.getByRole('region', { name: 'Return visits' })
  test.skip(!(await story.count()), 'No return visits in this journal')
  const slider = story.getByRole('slider')
  await expect(page.locator('.atlasPin.chosen')).toBeAttached()
  await expect(story.locator('.visitLinks')).toBeInViewport({ ratio: 0.99 })
  await slider.press('End')
  await expect(slider).toHaveValue('100')
  await slider.press('Home')
  await expect(slider).toHaveValue('0')
  const next = story.getByLabel('Next place')
  if (await next.count()) {
    const first = await story.locator('h2').textContent()
    await next.click()
    await expect(story.locator('h2')).not.toHaveText(first!)
    await expect(slider).toHaveValue('50')
    await expect(page).toHaveURL(/compare=/)
  }
  const visits = story.locator('.visitLinks button')
  const other = await visits.last().innerText()
  await visits.first().click()
  const link = page.locator('.atlasRead')
  await expect(link).toHaveAttribute('href', /^\/expeditions\//)
  const firstLink = await link.getAttribute('href')
  await page.goBack()
  await expect(visits.last()).toHaveText(other.trim())
  await visits.last().click()
  await expect(link).not.toHaveAttribute('href', firstLink!)
  await expect(page.locator('.alsoHere button').first()).toBeVisible()
})

test('the ride index preserves filters and direct chapter links', async ({ page }) => {
  await page.goto('/map?view=rides')
  const rides = page.locator('button.routeRow')
  await expect(rides.first()).toBeVisible()
  await expect(page.locator('.mapPoints')).toBeAttached()
  const year = page.getByLabel('year', { exact: true })
  const options = year.locator('option')
  await year.selectOption({ index: (await options.count()) - 1 })
  await expect(page).toHaveURL(/year=/)
  await expect(rides.first()).toBeVisible()
  await rides.first().click()
  await expect(page).toHaveURL(/ride=/)
  await expect(page.locator('.atlasRead')).toBeVisible()
  if (await page.locator('.stopIndex button').count()) {
    await page.getByLabel('Next stop').click()
    await expect(page).toHaveURL(/stop=/)
    const url = new URL(page.url())
    const href = '/expeditions/' + url.searchParams.get('ride') + '#' + url.searchParams.get('stop')
    await expect(page.getByRole('link', { name: 'Open chapter' })).toHaveAttribute('href', href)
    await page.reload()
    await expect(page.locator('.stopIndex button').first()).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.atlasRead')).toHaveAttribute('href', href)
  }
  await page.getByRole('button', { name: 'All rides' }).click()
  await expect(year).not.toHaveValue('')
  await page.getByLabel('Back to atlas').click()
  await expect(year).toHaveValue('')
})

test('the local projection works with WebGL unavailable, from wide screens down to 320px', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.goto('/map')
  const pin = page.locator('button.atlasPin').first()
  await expect(pin).toBeVisible()
  await expect(page.getByLabel('Route projection')).toBeVisible()
  await page.getByLabel('Zoom in', { exact: true }).click()
  await page.getByLabel('Reset view', { exact: true }).click()
  await page.getByLabel('Hide rides').click()
  await expect(page.locator('.atlasBody')).toBeHidden()
  await page.getByLabel('Show rides').click()
  for (const [width, height] of [
    [1920, 1080],
    [1280, 720],
    [768, 1024],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(pin).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1)
  }
  await pin.click()
  await expect(page.locator('.rideDetails')).toBeVisible()
  await expect(page.locator('.atlasRead')).toHaveAttribute('href', /^\/expeditions\//)
})
