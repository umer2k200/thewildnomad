import { test, expect } from '@playwright/test'
import sharp from 'sharp'
test('owner-only GPX and photo upload', async ({ request, baseURL, browser }) => {
  const headers = { origin: baseURL! }
  const r = await request.post('/api/session', { headers, form: {} })
  expect(r.ok()).toBeTruthy()
  const xml =
    '<gpx><trk><trkseg>' +
    [70, 70.01, 70.02, 70.03, 70.04].map((x) => '<trkpt lat="34" lon="' + x + '"/>').join('') +
    '</trkseg></trk></gpx>'
  const track = await request.post('/api/upload', {
    headers,
    multipart: {
      privacy: JSON.stringify({ start: 100, end: 100 }),
      file: { name: 'demo.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(xml) },
    },
  })
  const data = await track.json()
  expect(data.segments).toEqual([
    [
      [70.01, 34, null],
      [70.02, 34, null],
      [70.03, 34, null],
    ],
  ])
  const buffer = await sharp({ create: { width: 30, height: 20, channels: 3, background: '#aaa' } })
    .withMetadata()
    .jpeg()
    .toBuffer()
  const image = await request.post('/api/upload', {
    headers,
    multipart: { file: { name: 'demo.jpg', mimeType: 'image/jpeg', buffer } },
  })
  const { src } = await image.json()
  expect(src).toMatch(/^\/media\/.+.webp$/)
  const result = await request.get(src)
  expect(result.status()).toBe(200)
  const meta = await sharp(await result.body()).metadata()
  expect(meta.exif).toBeUndefined()
  const other = await browser.newContext({ baseURL })
  expect((await other.request.get(src)).status()).toBe(404)
  expect((await other.request.get('/media/' + data.id + '.gpx')).status()).toBe(404)
  await other.close()
})
