import test from 'node:test'
import assert from 'node:assert/strict'
import { empty, type Media, type Site } from '../lib/model'
import { publication, publishedMode } from '../lib/publication'
import { demoSite } from '../lib/demo'

test('use the read-only release in unconfigured production and leave live data authoritative', () => {
  assert.equal(publishedMode(undefined, 'production'), true)
  assert.equal(publishedMode('published', 'development'), true)
  assert.equal(publishedMode(undefined, 'development'), false)
  assert.equal(publishedMode('demo', 'production'), false)
  assert.equal(publishedMode('live', 'production'), false)
  assert.equal(publishedMode(undefined, 'production', 'https://db.example'), false)
})

test('only public media, posters and links survive the release projection', () => {
  const poster = '/media/' + 'b'.repeat(36) + '.webp'
  const video: Media = {
    id: 'film',
    kind: 'video',
    alt: 'On the road',
    src: '/media/' + 'a'.repeat(36) + '.mp4',
    poster,
  }
  const ride = {
    id: 'ride',
    slug: 'ride',
    title: 'Ride',
    body: '',
    region: 'North',
    published: true,
    bikeId: 'gs150',
    folderName: 'private',
    companions: ['private'],
    related: ['private'],
    expenses: [],
    chapters: [{ id: 'stop', slug: 'stop', title: 'Stop', body: '', media: [video] }],
  }
  const input: Site = {
    ...empty,
    rides: [
      ride,
      {
        ...ride,
        published: false,
        id: 'private',
        slug: 'private',
        cover: { ...video, src: '/media/' + 'c'.repeat(36) + '.mp4' },
      },
    ],
    plans: [
      {
        id: 'plan',
        slug: 'plan',
        title: 'Plan',
        body: '',
        published: true,
        privateNotes: 'private',
        privateDate: '2029-09-01',
        visitedId: 'private',
        place: { id: 'peak', lat: 30, lon: 70, name: 'Peak' },
      },
    ],
  }
  const { site, files } = publication(input, true)
  assert.deepEqual(files, new Set([video.src.slice(7), poster.slice(7)]))
  assert.doesNotMatch(JSON.stringify(site), /private|2029-09-01/i)
  const film = site.rides[0].chapters[0].media[0]
  assert.equal(film.src, video.src.replace('/media/', '/journal-media/'))
  assert.equal(film.poster, poster.replace('/media/', '/journal-media/'))
  assert.equal(publication(input).site.rides[0].chapters[0].media[0].src, video.src)
  assert.throws(() => publication(demoSite), /Demo assets/)
  assert.throws(() =>
    publication({
      ...input,
      bikes: [{ ...empty.bikes[0], cover: { ...video, src: '/media/../private.mp4' } }],
    }),
  )
})
