import test from 'node:test'
import assert from 'node:assert/strict'
import { demoSite, photo } from '../lib/demo'
import { garageDetails, garageRide } from '../lib/garage'

const bike = { ...demoSite.bikes[0], cover: photo('gs150-touring', 'GS 150') }
const north = demoSite.rides[0]

test('photo labels only apply to the original touring photograph', () => {
  const parts = garageDetails(bike, [], [])
  assert.equal(parts.length, 5)
  assert.equal(new Set(parts.map((e) => e.slug)).size, parts.length)
  assert.ok(parts.every((e) => e.odometer == null && e.cost == null && e.date == null))
  assert.deepEqual(garageDetails(demoSite.bikes[0], [], []), [])
  assert.deepEqual(garageDetails({ ...bike, cover: undefined }, [], []), [])
})

test('published records replace nearby labels and only link to public rides', () => {
  const record = { ...demoSite.entries[0], x: 20, y: 31, cost: 500, odometer: 90000 }
  const parts = garageDetails(
    bike,
    [record, { ...record, slug: 'draft', published: false }],
    [north],
  )
  assert.equal(parts.length, 5)
  assert.ok(!parts.some((p) => p.slug === 'top-box' || p.slug === 'draft'))
  assert.equal(parts[0].ride?.href, '/expeditions/' + north.slug)
  assert.equal(parts[0].odometer, 90000)
  assert.equal(parts[0].cost, 500)
  assert.equal(garageDetails(bike, [record], [{ ...north, published: false }])[0].ride, undefined)
})

test('the garage requires an actual bike credit or linked record and respects changed chapter slugs', () => {
  assert.equal(garageRide(bike.id, [], [north]), undefined)
  assert.equal(garageRide(bike.id, demoSite.entries, [north])?.title, north.title)
  const frame = { ...photo('north', 'Rider'), id: 'hunza-skardu-2026-09-m28' }
  const chapter = { ...north.chapters[0], slug: 'river-view', media: [frame] }
  const ride = { ...north, creditBike: true, chapters: [chapter] }
  assert.equal(
    garageRide(bike.id, [], [ride])?.frames[0].href,
    '/expeditions/' + north.slug + '#river-view',
  )
  assert.equal(garageRide(bike.id, [], [{ ...ride, published: false }]), undefined)
})
