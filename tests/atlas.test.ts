import test from 'node:test'
import assert from 'node:assert/strict'
import { demoSite, photo } from '../lib/demo'
import { atlasLines, pinsFor, placeLabels, returns, still } from '../lib/atlas'

const base = demoSite.rides[0]

test('return visits use the earliest and latest photographs for the same place and region', () => {
  const early = {
    ...base,
    id: 'a',
    start: undefined,
    month: '2022-08',
    destination: 'Hunza',
    cover: photo('north', 'Hunza'),
  }
  const late = {
    ...early,
    id: 'c',
    month: '2026-09',
    destination: ' Hunza ',
    cover: photo('hero', 'Hunza again'),
  }
  const other = { ...late, id: 'd', region: 'Elsewhere', month: '2027-01' }
  const middle = { ...late, id: 'b', month: '2024-04' }
  const rides = [middle, other, early, late]
  assert.deepEqual(returns(rides), [{ first: early, last: late }])
  assert.deepEqual(returns([early, other]), [])
  assert.deepEqual(returns([early, { ...late, cover: early.cover }]), [])
  assert.deepEqual(returns([early, { ...late, month: undefined }]), [])
  const pins = pinsFor(rides, [], undefined, undefined, late)
  assert.equal(pins.length, 2)
  assert.equal(pins[0].ride, late)
  assert.ok(pins[0].active)
})

test('markers keep the selected chapter when a place appears twice, and never autoplay film covers', () => {
  const chapter = base.chapters[0]
  const later = { ...chapter, id: 'again', slug: 'again' }
  const ride = {
    ...base,
    chapters: [chapter, later],
    cover: { ...photo('hero', 'Film'), kind: 'video' as const, src: 'film.mp4' },
  }
  const pins = pinsFor([ride], [], ride, later)
  assert.equal(pins.length, 1)
  assert.equal(pins[0].stop, later)
  assert.equal(still(ride)?.src, chapter.media[0].src)
  assert.equal(still({ ...ride, chapters: [] }), undefined)
})

test('the network keeps GPX breaks and distinguishes estimates from recorded journeys', () => {
  const estimate = { ...base, slug: 'estimated', track: undefined, estimate: base.track }
  const [gps, road] = atlasLines([base, estimate]).features
  assert.equal(gps.properties?.estimated, false)
  assert.equal(road.properties?.estimated, true)
  assert.deepEqual(gps.geometry, road.geometry)
  assert.ok(gps.geometry.type === 'MultiLineString')
  assert.equal(gps.geometry.coordinates.length, base.track?.segments.length)
  assert.ok(gps.geometry.coordinates.length > 1)
})

test('photo labels stay within the map and leave room for other markers in crowded areas', () => {
  const points = [
    { x: 380, y: 210 },
    { x: 450, y: 215 },
    { x: 530, y: 200 },
    { x: 380, y: 210 },
    { x: -10, y: 25 },
  ]
  const w = 115,
    h = 81
  const placements = placeLabels(
    points,
    points.map(() => ({ w, h })),
    { left: 100, top: 10, right: 760, bottom: 430 },
    false,
    true,
  )
  assert.ok(placements[0]?.label)
  assert.ok(placements[1]?.label)
  assert.ok(placements[2])
  assert.equal(placements[3], null)
  assert.equal(placements[4], null)
  const placed = placements.flatMap((p) => (p?.label ? [p.label] : []))
  for (const [i, { left, top }] of placed.entries()) {
    assert.ok(left >= 100 && top >= 10 && left + w <= 760 && top + h <= 430)
    for (const { x, y } of points) assert.ok(x < left || x > left + w || y < top || y > top + h)
    for (const other of placed.slice(i + 1))
      assert.ok(Math.abs(other.left - left) >= w || Math.abs(other.top - top) >= h)
  }
})
