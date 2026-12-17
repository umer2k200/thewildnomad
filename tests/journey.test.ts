import test from 'node:test'
import assert from 'node:assert/strict'
import { demoSite } from '../lib/demo'
import { publicSite, type Media } from '../lib/model'
import { indexRides, journeyMoments, journeyProgress } from '../lib/journey'

test('journey combines published dates with garage work and keeps undated records last', () => {
  const first = {
    ...demoSite.rides[0],
    id: 'first',
    slug: 'first',
    start: undefined,
    month: '2022-06',
    published: true,
  }
  const later = { ...first, id: 'later', slug: 'later', month: '2024-11' }
  const undated = {
    ...first,
    id: 'unknown',
    slug: 'unknown',
    month: undefined,
    dateLabel: undefined,
  }
  const service = { ...demoSite.entries[0], published: true, slug: 'service', date: '2023-07-07' }
  const site = publicSite({
    ...demoSite,
    rides: [later, { ...first, published: false, id: 'secret', slug: 'secret' }, undated, first],
    entries: [service],
    plans: [
      {
        ...demoSite.plans[0],
        published: true,
        visitedId: first.id,
        body: 'My first wish',
        privateNotes: 'Private information',
      },
    ],
  })
  const moments = journeyMoments(site)
  assert.deepEqual(
    moments.map((m) => m.year),
    ['2022', '2023', '2024', 'Undated'],
  )
  assert.deepEqual(
    moments.map((m) => m.href),
    ['/expeditions/first', '/garage#service', '/expeditions/later', '/expeditions/unknown'],
  )
  assert.deepEqual(moments[0].notes, ['My first wish'])
  assert.ok(!JSON.stringify(moments).includes('Private information'))
})

test('journey gallery keeps a cover once and chooses a still preview for video', () => {
  const picture = demoSite.rides[0].cover!
  const movie: Media = { id: 'trip-film', kind: 'video', src: '/media/example.mp4', alt: 'Film' }
  const audio: Media = {
    id: 'field-audio',
    kind: 'audio',
    src: '/media/audio.m4a',
    alt: 'Field audio',
  }
  const ride = {
    ...demoSite.rides[0],
    cover: movie,
    chapters: [{ ...demoSite.rides[0].chapters[0], media: [movie, picture, picture, audio] }],
  }
  const [moment] = journeyMoments({ ...demoSite, rides: [ride], entries: [] })
  assert.deepEqual(
    moment.frames.map((m) => m.src),
    [movie.src, picture.src],
  )
  assert.equal(moment.print?.src, picture.src)
  assert.equal(moment.print?.kind, 'image')
})

test('ride index finds chapters, honors archive filters and keeps undated trips last', () => {
  const first = {
    ...demoSite.rides[0],
    start: '2022-02-12',
    slug: 'first-trip',
    region: 'Northern Range',
  }
  const later = {
    ...first,
    start: '2024-03-13',
    slug: 'later-trip',
    region: 'Coast',
    chapters: [],
    title: 'Beach',
  }
  const unknown = { ...later, start: undefined, month: undefined, slug: 'undated' }
  const moments = journeyMoments({ ...demoSite, rides: [later, unknown, first] })
  const base = { q: '', region: '', year: '', oldest: false }
  const titles = (updates: Partial<typeof base>) =>
    indexRides(moments, { ...base, ...updates }).map((m) => m.id)
  assert.deepEqual(titles({}), ['ride-later-trip', 'ride-first-trip', 'ride-undated'])
  assert.deepEqual(titles({ oldest: true }), ['ride-first-trip', 'ride-later-trip', 'ride-undated'])
  assert.deepEqual(titles({ q: '  skÁrdu  ', region: 'Northern Range', year: '2022' }), [
    'ride-first-trip',
  ])
  assert.deepEqual(titles({ q: 'skardu', year: '2024' }), [])
  assert.deepEqual(titles({ region: 'Coast', year: 'Undated' }), ['ride-undated'])
})

test('journey totals count a return once and keep garage readings and missing distances out', () => {
  const early = {
    ...demoSite.rides[0],
    destination: 'Valley',
    slug: 'early',
    start: '2021-10-10',
    verifiedMetres: 8100,
  }
  const later = {
    ...early,
    slug: 'later',
    start: '2023-01-01',
    verifiedMetres: undefined,
    track: undefined,
    roadMetres: 500,
  }
  const missing = {
    ...later,
    region: 'Other region',
    start: undefined,
    month: undefined,
    roadMetres: undefined,
  }
  const service = { ...demoSite.entries[0], date: '2022-03-04', odometer: 20000 }
  const moments = journeyMoments({
    ...demoSite,
    rides: [missing, later, early],
    entries: [service],
  })
  const progress = journeyProgress(moments)
  assert.deepEqual(
    progress.map((p) => [p.rides, p.known, p.metres, p.estimated]),
    [
      [1, 1, 8100, false],
      [1, 1, 8100, false],
      [2, 2, 8600, true],
      [3, 2, 8600, true],
    ],
  )
  assert.equal(progress[2].previous?.id, 'ride-early')
  assert.equal(progress[3].previous, undefined)
})
