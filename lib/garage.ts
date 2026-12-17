import { dates, rideLink, type Entry, type Site } from './model'

export const touringModel = '/models/gs150-touring.glb'
// Coordinates in the normalized 2.5-unit scene, specific to the bundled mesh.
export const touringPoints: Record<string, [number, number, number]> = {
  'photo-top-box': [-0.99, 1.22, 0.315],
  'photo-saddlebag': [-0.72, 0.754, 0.46],
  'photo-engine': [0.12, 0.57, 0.19],
  'photo-screen': [0.715, 1.32, 0.07],
  'photo-wheel': [0.856, 0.396, 0.17],
  rack: [-0.7, 1.1, 0.32],
  motor: [0.12, 0.57, 0.19],
  tyres: [0.856, 0.396, 0.17],
}

export type GarageDetail = Omit<Entry, 'published' | 'bikeId' | 'rideId'> & {
  ride?: { title: string; href: string }
}

// These labels describe visible details of this particular photograph. They are
// never journal entries, maintenance events or evidence of a purchase.
const touringPhoto: GarageDetail[] = [
  {
    id: 'photo-top-box',
    slug: 'top-box',
    title: 'Top box',
    kind: 'Luggage',
    x: 20,
    y: 30,
    body: 'The hard case sits behind the seat. A thin red stripe runs down the lid, just above the soft bags.',
  },
  {
    id: 'photo-saddlebag',
    slug: 'saddlebag',
    title: 'Saddlebag',
    kind: 'Luggage',
    x: 24,
    y: 54,
    body: 'The soft bag hangs below the top box, beside the rear wheel and just above the silver exhaust.',
  },
  {
    id: 'photo-engine',
    slug: 'engine',
    title: 'Engine',
    kind: 'Motorcycle',
    x: 49,
    y: 63,
    body: 'Under the black tank, the cooling fins catch the light. The exhaust curves down from the front of the cylinder.',
  },
  {
    id: 'photo-screen',
    slug: 'windscreen',
    title: 'Windscreen',
    kind: 'Cockpit',
    x: 59,
    y: 28,
    body: 'A short screen rises above the round headlight. On either side, the hand guards sit just below the mirrors.',
  },
  {
    id: 'photo-wheel',
    slug: 'front-wheel',
    title: 'Front wheel',
    kind: 'Wheels',
    x: 68,
    y: 73,
    body: 'Look along the edge of the front tyre. The blocks of tread wrap around the shoulder, above a narrow spoked rim.',
  },
]

export function garageDetails(bike: Site['bikes'][number], entries: Entry[], rides: Site['rides']) {
  const records: GarageDetail[] = entries
    .filter((e) => e.published && e.bikeId === bike.id)
    .map((entry) => {
      const ride = rides.find((r) => r.published && r.id === entry.rideId)
      return { ...entry, ride: ride && { title: ride.title, href: rideLink(ride) } }
    })
  if (bike.id !== 'gs150' || bike.cover?.id !== 'gs150-touring') return records
  // A published note takes precedence over a label at the same spot.
  const labels = touringPhoto.filter(
    (p) => !records.some((e) => e.slug === p.slug || Math.hypot(e.x - p.x, e.y - p.y) < 7),
  )
  return [...records, ...labels]
}

// The importer sets a default bike ID on uncredited rides. Only feature an
// explicit credit or a ride the owner linked to a garage record.
export function garageRide(bikeId: string, entries: Entry[], rides: Site['rides']) {
  const linked = entries.filter((e) => e.published && e.bikeId === bikeId).map((e) => e.rideId)
  const ride =
    rides.find((r) => r.published && r.bikeId === bikeId && r.creditBike) ??
    rides.find((r) => r.published && linked.includes(r.id))
  if (!ride) return
  // The three published frames show the bike in Shigar, Passu and Sarfranga.
  // Resolve by media ID so edits to captions, chapter order and slugs are safe.
  const frames = [
    'hunza-skardu-2026-09-m28',
    'hunza-skardu-2026-09-m19',
    'hunza-skardu-2026-09-m23',
  ].flatMap((id) =>
    ride.chapters.flatMap((chapter) => {
      const photo = chapter.media.find((m) => m.id === id && m.kind === 'image')
      return photo ? [{ photo, name: chapter.title, href: rideLink(ride, chapter) }] : []
    }),
  )
  const href = rideLink(ride)
  if (!frames.length && ride.cover?.kind === 'image')
    frames.push({ photo: ride.cover, name: ride.title, href })
  return {
    title: ride.title,
    summary: ride.creditBike ? ride.timelineSummary : undefined,
    date: dates(ride),
    region: ride.region,
    href,
    frames,
  }
}
