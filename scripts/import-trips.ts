import { readFile, writeFile } from 'node:fs/promises'
import { siteSchema, type Site } from '../lib/model'

async function main() {
const root = '.local/inbox/trips-pack/Wild-Nomad'
const pack = JSON.parse(await readFile(root + '/trips.json', 'utf8'))
const geo = JSON.parse(await readFile(root + '/map/estimated-routes.geojson', 'utf8'))
type Trip = (typeof pack.trips)[number]
const trips = pack.trips as Trip[]
const featured = trips.find((t) => t.featured)
const ordered = featured ? [featured, ...trips.filter((t) => t !== featured)] : trips

const lines = new Map<string, [number, number, null][][]>()
for (const feature of geo.features) {
  const props = feature.properties || {}
  if (props.kind === 'location-link' || props.recorded) continue
  const slug = props.tripSlug as string
  const coords = feature.geometry?.coordinates as [number, number][] | undefined
  if (!slug || !coords || coords.length < 2) continue
  const list = lines.get(slug) || []
  list.push(coords.map(([lon, lat]) => [lon, lat, null]))
  lines.set(slug, list)
}

const rides = ordered.map((trip) => {
  const held = trip.route?.needsAreaReview === true
  const places = new Map(
    (trip.places as { id: string; label: string; longitude: number; latitude: number }[]).map((p) => [p.id, p]),
  )
  return {
    id: trip.slug,
    slug: trip.slug,
    title: trip.title,
    published: true,
    body: trip.description,
    region: trip.region,
    bikeId: 'gs150',
    days: trip.durationDays ?? undefined,
    creditBike: trip.motorcycle ? true : undefined,
    month: trip.month,
    dateLabel: trip.dateLabel,
    destination: trip.destination,
    timelineSummary: trip.timelineSummary,
    folderName: trip.folderName,
    related: trip.relatedTrips,
    closing: trip.closingNote,
    routeNote: held ? undefined : trip.route?.note,
    expenses: [],
    chapters: trip.chapters.map((chapter: { id: string; title: string; body: string; placeId: string | null }) => {
      const place = !held && chapter.placeId ? places.get(chapter.placeId) : undefined
      return {
        id: chapter.id,
        slug: chapter.id,
        title: chapter.title,
        body: chapter.body,
        media: [],
        stop: place
          ? {
              id: place.id,
              place: { id: place.id, name: place.label, lon: place.longitude, lat: place.latitude },
            }
          : undefined,
      }
    }),
    estimate:
      !held && lines.get(trip.slug)?.length
        ? { id: trip.slug + '-estimate', segments: lines.get(trip.slug) }
        : undefined,
  }
})

const site: Site = siteSchema.parse({
  bikes: [
    {
      id: 'gs150',
      name: '2015 Suzuki GS 150',
      cover: {
        id: 'garage',
        kind: 'image',
        src: '/demo/garage.webp',
        alt: 'Studio view of a black Suzuki GS 150',
      },
    },
  ],
  rides,
  stories: [],
  entries: [],
  plans: [],
})
await writeFile('.local/journal.json', JSON.stringify({ revision: 1, content: site }))
const chapters = site.rides.reduce((n, r) => n + r.chapters.length, 0)
const routed = site.rides.filter((r) => r.estimate).length
const held = site.rides.filter((r) => !r.estimate).map((r) => r.slug)
console.log(JSON.stringify({ rides: site.rides.length, chapters, routed, held, featured: site.rides[0].slug }))
}
main()
