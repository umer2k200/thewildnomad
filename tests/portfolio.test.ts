import test from 'node:test'
import assert from 'node:assert/strict'
import { demoSite } from '../lib/demo'
import { films, hasStories } from '../lib/films'
import { rideDistance } from '../lib/track'
import { journeyMoments, milestones } from '../lib/journey'
import { publicSite, type Media } from '../lib/model'

const base = demoSite.rides[0]
const image: Media = { id: 'image', src: '/media/frame.webp', kind: 'image', alt: 'Landscape' }
const clip: Media = { id: 'clip', src: '/media/clip.mp4', kind: 'video', alt: 'Mountain road' }

test('a video used as a cover and chapter appears once and links to the chapter', () => {
  const chapter = { ...base.chapters[0], media: [clip, image] }
  const ride = { ...base, cover: clip, chapters: [chapter], published: true }
  const site = publicSite({ ...demoSite, stories: [], rides: [ride] })
  const library = films(site)
  assert.equal(library.length, 1)
  assert.equal(library[0].href, '/expeditions/' + ride.slug + '#' + chapter.slug)
  assert.equal(library[0].poster?.src, image.src)
  assert.ok(hasStories(site))
  assert.equal(hasStories(publicSite({ ...site, rides: [{ ...ride, published: false }] })), false)
})

test('distance prefers verified metres and GPX over an estimate, preserving zero', () => {
  const ride = { ...base, track: undefined, verifiedMetres: undefined, roadMetres: 5400 }
  assert.equal(rideDistance(ride).label, '5.4 km est.')
  assert.equal(rideDistance({ ...ride, verifiedMetres: 0 }).label, '0 km')
  assert.equal(rideDistance({ ...ride, roadMetres: undefined }).label, '')
  assert.equal(
    rideDistance({
      ...ride,
      track: {
        id: 'recording',
        segments: [
          [
            [73, 33, null],
            [73.01, 33, null],
          ],
        ],
      },
    }).estimated,
    false,
  )
})

test('milestones use dated rides and garage odometers stay independent of them', () => {
  const rides = [1, 2, 8].map((days, i) => ({
    ...base,
    id: 'test' + i,
    slug: 'test' + i,
    days,
    start: undefined,
    month: '202' + i + '-07',
    published: true,
  }))
  const entries = [{ ...demoSite.entries[0], odometer: 1050000, published: true }]
  const moments = journeyMoments(publicSite({ ...demoSite, rides, entries }))
  assert.ok(moments.find((m) => m.kind === 'garage')?.details.includes('1,050 km on the odometer'))
  const marks = milestones(moments)
  assert.match(marks.get('ride-test0')!, /First ride/)
  assert.match(marks.get('ride-test1')!, /overnight/)
  assert.match(marks.get('ride-test2')!, /Longest/)
})
