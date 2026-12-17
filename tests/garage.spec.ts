import { test, expect } from '@playwright/test'

test('a detail opens from the bike, survives reload and resets without leaving the garage', async ({
  page,
}) => {
  await page.goto('/garage')
  const pin = page.locator('.studio button[aria-pressed]').first()
  test.skip(
    !(await page.getByRole('group', { name: 'Bike details' }).count()),
    'No bike details in this journal',
  )
  await expect(pin).toBeVisible()
  const title = await pin.getAttribute('data-label')
  await expect(pin).toHaveAccessibleName('1 · ' + title)
  const camera = page.locator('.studio [data-zoomed]')
  const strip = page.getByRole('group', { name: 'Bike details' })
  await pin.press('Enter')
  await expect(camera).toHaveAttribute('data-zoomed', 'true')
  await expect(page).toHaveURL(/\/garage#[a-z0-9-]+$/)
  await expect(strip.locator('[aria-pressed=true]')).toHaveText(title!)
  await page.reload()
  await expect(page.getByRole('heading', { name: title!, exact: true })).toBeVisible()
  await page.getByLabel('Expand photograph').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(dialog.locator('[data-zoomed]')).toHaveAttribute('data-zoomed', 'false')
  await dialog.getByLabel('Zoom in').click()
  await expect(dialog.locator('[data-zoomed]')).toHaveAttribute('data-zoomed', 'true')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.getByLabel('Expand photograph')).toBeFocused()
  await page.getByRole('button', { name: 'Next view' }).click()
  await page.getByLabel('Reset view').click()
  await expect(camera).toHaveAttribute('data-zoomed', 'false')
  await expect(page).toHaveURL(/\/garage$/)
  await page.getByLabel('Zoom in').click()
  await expect(camera).toHaveAttribute('data-zoomed', 'true')
  await strip.getByRole('button', { name: 'Show full bike' }).click()
  await expect(camera).toHaveAttribute('data-zoomed', 'false')
})

test('a failed cover leaves the parts list usable without floating pins', async ({ page }) => {
  await page.route('**/*.webp', (route) => route.abort())
  await page.goto('/garage')
  const list = page.getByRole('group', { name: 'Bike details' })
  test.skip(!(await list.count()), 'No bike details in this journal')
  await expect(page.getByText('Photograph unavailable')).toBeVisible()
  await expect(page.locator('.studio button')).toHaveCount(0)
  const item = list.getByRole('button').last()
  await item.click()
  await expect(item).toHaveAttribute('aria-pressed', 'true')
})

test('the garage fits mobile, tablet and desktop and its photo viewer works without WebGL', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined }),
  )
  await page.goto('/garage')
  const cover = page.locator('.studio')
  for (const [width, height] of [
    [1920, 877],
    [1440, 900],
    [768, 1024],
    [390, 844],
    [360, 800],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(cover).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1)
  }
  const strip = page.getByRole('group', { name: 'Bike details' })
  if (await strip.count()) {
    const last = strip.getByRole('button').last()
    await last.click()
    await expect(last).toHaveAttribute('aria-pressed', 'true')
    await expect(last).toBeInViewport()
    await page.getByRole('button', { name: 'Full bike', exact: true }).click()
    await expect(strip.getByRole('button').first()).toHaveAttribute('aria-pressed', 'true')
  }
  const frame = page.locator('main a[href*="#"]').first()
  if (await frame.count()) {
    const href = await frame.getAttribute('href')
    await frame.click()
    await expect(page).toHaveURL(href!)
    await expect(page.locator('#' + href!.split('#')[1])).toBeAttached()
  }
})
