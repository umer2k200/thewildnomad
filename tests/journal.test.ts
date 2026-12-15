import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { gpx } from '../lib/gpx'
import { frame, measure, distance } from '../lib/track'
import { appLink, publicSite, siteSchema } from '../lib/model'
import { demoSite } from '../lib/demo'
import { expenses } from '../lib/costs'
import { statistics } from '../lib/stats'
import { allowedOwner, canPreview, validOrigin } from '../lib/auth-policy'
import { imageDerivative, referenced } from '../lib/assets'
const points = (xs: number[]) =>
  '<trkseg>' +
  xs.map((x) => '<trkpt lon="' + x + '" lat="35"><ele>123</ele></trkpt>').join('') +
  '</trkseg>'
const xml =
  '<gpx><trk>' +
  points([70, 70.01, 70.02, 70.03, 70.04]) +
  points([74, 74.01, 74.02]) +
  '</trk></gpx>'
test('segments preserve gaps and replay jumps instead of measuring the break', () => {
  const segments = gpx(xml)
  const p = measure(segments)
  assert.equal(segments.length, 2)
  assert.ok(p.total > 5000 && p.total < 6000)
  const t = p.parts[1][0].d
  assert.ok(frame(p, t - 0.01).p![0] < 71)
  assert.ok(frame(p, t + 0.01).p![0] >= 74)
  assert.equal(frame(p, t + 1).lines.length, 2)
})
test('cuts both ends and removes sensitive stops and crossing edges', () => {
  const segs = gpx(xml, { start: 100, end: 100 })
  assert.equal(segs[0][0][0], 70.01)
  assert.equal(segs[1].at(-1)![0], 74.01)
  const clean = gpx(xml, { zones: [{ lon: 70.02, lat: 35, radius: 120 }] })
  assert.equal(clean.length, 3)
  assert.equal(clean.flat().length, 7)
  assert.equal(gpx(xml, { zones: [{ lon: 70.015, lat: 35, radius: 90 }] }).length, 3)
  assert.throws(() => gpx('<!DOCTYPE gpx>' + xml))
  assert.throws(() => gpx(xml, { start: 9999999 }))
})
const r = demoSite.rides[0]
test('partial expenses, zero values, verified distance and missing links', () => {
  assert.equal(expenses(r, 'mine'), 19800)
  assert.equal(expenses({ ...r, expenses: r.expenses.slice(1) }, 'mine'), undefined)
  assert.equal(
    expenses({ ...r, expenses: [{ category: 'Fuel', mine: 0, id: 'a' }] }, 'mine', 'Fuel'),
    0,
  )
  assert.equal(distance({ ...r, verifiedMetres: 0 }), 0)
  assert.equal(appLink(r), null)
  assert.equal(appLink(r, 'javascript:void(0)'), null)
  assert.equal(appLink(r, 'https://example.org')?.label, 'Explore Wild Nomad')
  assert.equal(
    appLink({ ...r, tripUrl: 'https://example.org' })?.label,
    'Plan this trip in Wild Nomad',
  )
})
test('days and places deduplicate, drafts disappear, unknown stays unknown', () => {
  const s = statistics([r, { ...r, id: 'another' }, { ...demoSite.rides[1], published: false }])
  assert.equal(s.metrics[1].text, '15')
  assert.equal(s.metrics[3].text, '3')
  assert.equal(s.metrics[5].text, '—')
  assert.equal(s.chart.length, 2)
  assert.equal(statistics(demoSite.rides).metrics[6].coverage, '1 of 2 rides recorded')
})
test('public data excludes drafts and private plans and reverses completed links', () => {
  const clone = structuredClone(demoSite)
  clone.plans[0].privateNotes = 'secret'
  clone.plans[0].privateDate = '2030-01-01'
  clone.plans[0].visitedId = 'north'
  assert.equal(publicSite(clone).plans[0].visitedId, 'north')
  clone.rides[0].published = false
  const s = publicSite(clone),
    str = JSON.stringify(s)
  assert.ok(
    !str.includes('secret') && !str.includes('2030-01-01') && !str.includes('cost-to-ride-north'),
  )
  assert.equal(s.plans[0].visitedId, undefined)
  assert.equal(s.stories[1].rideId, undefined)
  assert.ok(!referenced(s, '/demo/pass.webp'))
  assert.ok(!siteSchema.safeParse({ ...clone, rides: [r, r] }).success)
})
test('local owner gate and cross-origin checks fail closed', () => {
  assert.ok(!canPreview(true, 'production', 'localhost'))
  assert.ok(!canPreview(true, 'development', 'localhost.fake'))
  assert.ok(!allowedOwner())
  assert.ok(!allowedOwner('other', 'owner'))
  assert.ok(
    !validOrigin(
      new Request('http://localhost', {
        headers: { host: 'localhost', origin: 'https://foreign.example' },
      }),
      true,
    ),
  )
})
test('public photo derivatives drop EXIF and reject pasted markup', async () => {
  const original = await sharp({
    create: { width: 40, height: 28, channels: 3, background: 'red' },
  })
    .withMetadata()
    .jpeg()
    .toBuffer()
  assert.ok((await sharp(original).metadata()).exif)
  const derived = await imageDerivative(original)
  assert.equal((await sharp(derived).metadata()).exif, undefined)
  await assert.rejects(imageDerivative(Buffer.from('<svg width="5" height="5"></svg>')))
})
