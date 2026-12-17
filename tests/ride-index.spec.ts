import { test, expect } from '@playwright/test'

test('primary and mobile navigation keep a single journey entry and the cover leads there', async ({
  page,
}) => {
  await page.goto('/')
  const links = page.getByRole('navigation', { name: 'Primary' }).locator('a')
  await expect(links).toHaveText(['My Journey', 'Map', 'Garage', 'Stories'])
  await page.locator('.coverText a[href="/journey"]').click()
  await expect(page).toHaveURL(/\/journey$/)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByLabel('Open menu').click()
  const menu = page.getByRole('dialog', { name: 'Explore the journal' })
  await expect(menu.locator('nav a')).toHaveText(['My Journey', 'Map', 'Garage', 'Stories'])
  await page.keyboard.press('Escape')
  const start = page.getByRole('link', { name: /Start in/ })
  await start.click()
  await expect(page.locator('article[data-year]').first()).toHaveAttribute('aria-current', 'step')
  await expect(page.locator('nav[aria-label="Journey navigation"] a').first()).toHaveAttribute(
    'aria-current',
    'location',
  )
})

test('a bookmarked archive filter opens the matching ride index and keeps the detail URL', async ({
  page,
  request,
}) => {
  const legacy = '/expeditions?year=2025&region=Kashmir'
  const res = await request.get(legacy, { maxRedirects: 0 })
  expect(res.status()).toBe(308)
  const dest = new URL(res.headers().location, res.url())
  expect(dest.pathname).toBe('/journey')
  expect(dest.searchParams.get('view')).toBe('rides')
  expect(dest.searchParams.get('year')).toBe('2025')
  expect(dest.searchParams.get('region')).toBe('Kashmir')
  await page.goto(legacy)
  const index = page.getByRole('dialog', { name: 'Ride index' })
  await expect(index.getByLabel('Year', { exact: true })).toHaveValue('2025')
  await expect(index.getByLabel('Region', { exact: true })).toHaveValue('Kashmir')
  await index.getByLabel('Clear filters').click()
  const links = index.getByRole('link')
  const count = await page.locator('article[id^="ride-"]').count()
  await expect(links).toHaveCount(count)
  const href = await links.first().getAttribute('href')
  await links.first().click()
  await expect.poll(() => new URL(page.url()).pathname).toBe(href)
  const current = page.getByRole('link', { name: 'Back to my journey' })
  await expect(current).toHaveAttribute('href', '/journey#ride-' + href!.split('/').pop())
  await current.click()
  await expect(page.locator('article[aria-current] h3 a')).toHaveAttribute('href', href!)
  await expect(page.locator('article[aria-current] h3')).toBeInViewport()
})

test('the drawer filters in place, restores a shared search and returns focus to the opener', async ({
  page,
}) => {
  await page.goto('/journey')
  await expect(page.locator('[data-measured=true]')).toBeAttached()
  const open = page.locator('#intro button[aria-controls="ride-index"]')
  await open.click()
  const drawer = page.getByRole('dialog', { name: 'Ride index' })
  const rows = drawer.getByRole('link')
  const first = await rows.first().getAttribute('href')
  await drawer.getByRole('button', { name: 'Newest first' }).click()
  await expect(rows.first()).not.toHaveAttribute('href', first!)
  const search = drawer.getByRole('searchbox')
  await search.fill('no-such-ride-at-all')
  await expect(drawer.getByText('No rides match these filters.')).toBeVisible()
  await drawer.getByRole('button', { name: 'Clear filters' }).click()
  await expect(search).toHaveValue('')
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await expect(open).toBeFocused()
  await open.click()
  await search.fill('Skardu')
  await expect(rows.first()).toBeVisible()
  const filtered = await rows.evaluateAll((els) => els.map((a) => a.getAttribute('href')))
  const url = page.url()
  await page.goBack()
  await expect(drawer).toBeHidden()
  await page.goto(url)
  await expect(search).toHaveValue('Skardu')
  expect(await rows.evaluateAll((els) => els.map((a) => a.getAttribute('href')))).toEqual(filtered)
  await drawer.getByLabel('Close ride index').click()
  await expect(drawer).toBeHidden()
  await expect(page).toHaveURL(/\/journey$/)
})

test('the sticky ride index preserves reading position and running totals on phones', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/journey')
  await expect(page.locator('[data-measured=true]')).toBeAttached()
  const rows = page.locator('article[id^="ride-"]')
  const last = rows.last()
  const totals = page.getByRole('group', { name: 'Journey so far' })
  const start = await totals.textContent()
  await last.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }))
  await expect(last).toHaveAttribute('aria-current', 'step')
  await expect(totals).not.toHaveText(start!)
  await expect(totals).toContainText((await rows.count()) + ' rides')
  const before = await page.evaluate(() => scrollY)
  const trigger = page.getByRole('button', { name: 'Browse rides', exact: true })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Ride index' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('link').first()).toBeInViewport()
  await dialog.getByLabel('Close ride index').click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await expect(last).toHaveAttribute('aria-current', 'step')
  expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(3)
  const back = page.getByRole('link', { name: /Previous visit/ }).last()
  if (await back.count()) {
    const target = await back.getAttribute('href')
    await back.click()
    await expect(page.locator(target!)).toHaveAttribute('aria-current', 'step')
  }
})
