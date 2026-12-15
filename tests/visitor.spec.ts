import { test, expect } from '@playwright/test'
test('replay, deep link, clipboard, history, gallery', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/map?year=2025&ride=northern-expedition')
  await page.getByRole('button', { name: 'Play route' }).click()
  await page.waitForTimeout(700)
  await page.getByRole('button', { name: 'Pause replay' }).click()
  const seek = page.getByRole('slider')
  expect(+(await seek.inputValue())).toBeGreaterThan(0)
  await seek.press('End')
  await expect(page.locator('.replay')).toContainText('km')
  await page.getByRole('button', { name: 'Khunjerab', exact: true }).click()
  await expect(page).toHaveURL(/stop=khunjerab/)
  await page.getByRole('link', { name: 'Open chapter' }).click()
  await expect(page).toHaveURL(/#khunjerab$/)
  await expect(page.locator('#khunjerab')).toBeInViewport()
  await page.locator('#khunjerab .share').click()
  await expect(page.getByText('Link copied')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('#khunjerab')
  await page.locator('#khunjerab .lightButton').click()
  await expect(page.locator('dialog[open]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.goBack()
  await expect(page).toHaveURL(/year=2025.*stop=khunjerab/)
  await expect(page.getByRole('button', { name: 'Khunjerab', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
test('phone map and keyboard, WebGL fallback', async ({ browser, baseURL }) => {
  const p = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  await p.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (t: string, ...args: unknown[]) {
        return t.includes('webgl') ? null : Reflect.apply(orig, this, [t, ...args])
      },
    })
  })
  await p.goto('/expeditions/northern-expedition#skardu')
  await p.locator('.routeStrip').tap()
  await expect(p.locator('dialog[open] .credit')).toContainText('Local projection')
  await p.locator('dialog[open] .stops').getByText('Hunza').tap()
  await expect(p).toHaveURL(/#hunza$/)
  await expect(p.locator('#hunza')).toBeInViewport()
  await p.goto('/map')
  await p.getByLabel('Hide rides').tap()
  await p.getByLabel('Play route').tap()
  await p.getByLabel('Distance along route').press('End')
  await p.goto('/')
  await p.keyboard.press('Tab')
  await expect(p.locator('.skip')).toBeFocused()
  await p.getByLabel('Open menu').tap()
  await p.getByRole('dialog').getByText('Garage').tap()
  await p.getByRole('button', { name: 'Front wheel', exact: true }).tap()
  await expect(p.locator('.studio [aria-pressed=true]')).toHaveText('3')
  await p.close()
})
test('owner login, create, preview, save draft, publish, unpublish', async ({
  page,
  request,
  baseURL,
}) => {
  const headers = { origin: baseURL! }
  expect((await request.put('/api/journal', { headers, data: {} })).status()).toBe(403)
  expect((await request.post('/api/upload', { headers })).status()).toBe(403)
  await page.goto('/admin')
  await page.getByText('Open local preview').click()
  await expect(page.getByText('Create new')).toBeVisible()
  const slug = 'test-ride-' + Date.now(),
    title = 'Test ride ' + slug
  await page.getByText('Create new').click()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Untitled')
  await page.getByLabel('Title', { exact: true }).fill(title)
  await page.getByLabel('Public slug').fill(slug)
  await page.getByLabel('Verified distance (m)').fill('45000')
  await page.getByRole('button', { name: 'Preview' }).click()
  await expect(page.locator('.editPreview')).toContainText(title)
  await page.getByText('Save draft').click()
  await expect(page.getByRole('status')).toHaveText('Draft saved')
  const read = async (path: string) => (await request.get(path)).text()
  expect(await read('/expeditions')).not.toContain(slug)
  await page.getByRole('button', { name: 'Publish', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Published')
  const paths = ['/expeditions', '/map', '/stats', '/journey', '/expeditions/' + slug]
  for (const path of paths) expect(await read(path), path).toContain(title)
  await page.getByText('Unpublish').click()
  await expect(page.getByRole('status')).toHaveText('Draft saved')
  for (const path of paths) expect(await read(path), path).not.toContain(title)
})
