import { z } from 'zod'

const id = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(100)
const text = z.string().max(90000)
const amount = z.number().nonnegative().optional()
const date = z.iso.date().optional()
export const url = z.url({ protocol: /^https$/ })
const path = z.string().regex(/^\/(?:demo\/[a-z]+\.webp|media\/[a-f0-9-]{36}\.(?:webp|mp4|m4a))$/)
const focus = z.number().min(0).max(100)
export const mediaSchema = z
  .object({
    id,
    src: path,
    alt: text,
    caption: text.optional(),
    focus: focus.optional(),
    mobile: focus.optional(),
    vertical: focus.optional(),
    hero: focus.optional(),
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
    poster: z.string().regex(/^\/media\/[a-f0-9-]{36}\.webp$/).optional(),
    tripFilm: z.boolean().optional(),
    kind: z.enum(['image', 'video', 'audio']),
    transcript: text.optional(),
  })
  .refine(
    (m) => m.src.endsWith({ image: '.webp', video: '.mp4', audio: '.m4a' }[m.kind]),
    'Check media format',
  )
const cover = mediaSchema.refine((m) => m.kind === 'image' || m.kind === 'video').optional()
const point = z.tuple([
  z.number().min(-180).max(180),
  z.number().min(-90).max(90),
  z.number().nullable(),
])
export const trackSchema = z.object({ id, segments: z.array(z.array(point).min(2)).max(5000) })
export const placeSchema = z.object({
  id,
  name: text,
  lon: z.number().min(-180).max(180),
  lat: z.number().min(-85).max(85),
  pass: z.boolean().optional(),
})
const chapterSchema = z.object({
  id,
  slug: id,
  title: text.min(1),
  body: text,
  day: amount,
  date,
  media: z.array(mediaSchema),
  note: text.optional(),
  elevation: z.number().optional(),
  distance: amount,
  credit: text.optional(),
  stop: z.object({ id, place: placeSchema, at: amount }).optional(),
})
const base = { id, slug: id, title: text.min(1), published: z.boolean(), cover, body: text }
export const categories = ['Fuel', 'Stays', 'Food', 'Other'] as const
export const rideSchema = z.object({
  ...base,
  region: text,
  bikeId: id,
  start: date,
  end: date,
  verifiedMetres: amount,
  days: amount,
  roadMetres: amount,
  origin: text.optional(),
  plain: z.boolean().optional(),
  track: trackSchema.optional(),
  estimate: trackSchema.optional(),
  routeNote: text.optional(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
  dateLabel: text.optional(),
  destination: text.optional(),
  timelineSummary: text.optional(),
  creditBike: z.boolean().optional(),
  folderName: text.optional(),
  related: z.array(id).optional(),
  calls: z.array(placeSchema).optional(),
  chapters: z.array(chapterSchema),
  closing: text.optional(),
  expenses: z.array(z.object({ id, category: z.enum(categories), mine: amount, group: amount })),
  litres: amount,
  camping: amount,
  companions: z.array(text).optional(),
  party: text.optional(),
  tripUrl: url.optional(),
})
export const storySchema = z.object({
  ...base,
  category: z.enum(['Essay', 'Route guide', 'Travel costs', 'Motorcycle notes']),
  date,
  rideId: id.optional(),
  chapterId: id.optional(),
  media: z.array(mediaSchema),
  storyboard: z.boolean().optional(),
})
export const entrySchema = z.object({
  ...base,
  bikeId: id,
  date,
  rideId: id.optional(),
  kind: text,
  reason: text.optional(),
  x: focus,
  y: focus,
  xyz: z.tuple([z.number(), z.number(), z.number()]).optional(),
  odometer: amount,
  cost: amount,
})
export const planSchema = z.object({
  ...base,
  place: placeSchema,
  season: text.optional(),
  visitedId: id.optional(),
  privateDate: date,
  privateNotes: text.optional(),
})
export const siteSchema = z
  .object({
    rides: z.array(rideSchema),
    stories: z.array(storySchema),
    entries: z.array(entrySchema),
    plans: z.array(planSchema),
    bikes: z.array(z.object({ id, name: text, cover })).min(1),
  })
  .superRefine((data, ctx) => {
    for (const rows of [
      data.rides,
      data.stories,
      data.entries,
      data.plans,
      ...data.rides.map((r) => r.chapters),
    ]) {
      for (const key of ['id', 'slug'] as const)
        if (new Set(rows.map((r) => r[key])).size !== rows.length)
          ctx.addIssue({
            code: 'custom',
            message: 'Duplicate ' + key + ' in ' + rows.map((r) => r.title).join(', '),
          })
    }
    for (const ride of data.rides) {
      if (ride.start && ride.end && ride.end < ride.start)
        ctx.addIssue({ code: 'custom', message: 'Check ride dates' })
      if (ride.chapters.some((c) => ['story', 'route', 'gallery', 'costs'].includes(c.slug)))
        ctx.addIssue({ code: 'custom', message: 'Chapter slug conflicts with jump menu' })
    }
  })
export type Site = z.infer<typeof siteSchema>
export type Ride = Site['rides'][number]
export type Chapter = Ride['chapters'][number]
export type Media = z.infer<typeof mediaSchema>
export type Plan = Site['plans'][number]
export type Entry = Site['entries'][number]
export type Story = Site['stories'][number]
export type Place = z.infer<typeof placeSchema>
export type Point = z.infer<typeof point>
export type Track = z.infer<typeof trackSchema>
export type Collection = 'rides' | 'stories' | 'entries' | 'plans'
export const empty: Site = {
  rides: [],
  stories: [],
  plans: [],
  entries: [],
  bikes: [{ id: 'gs150', name: '2015 Suzuki GS 150' }],
}

export function publicSite(s: Site): Site {
  const rides = s.rides.filter((r) => r.published)
  const visible = (id?: string) => rides.some((r) => r.id === id)
  return {
    bikes: s.bikes,
    rides: rides.map((ride) => {
      const published = { ...ride }
      delete published.folderName
      return published
    }),
    stories: s.stories
      .filter((r) => r.published)
      .map((r) => (visible(r.rideId) ? r : { ...r, rideId: undefined, chapterId: undefined })),
    entries: s.entries
      .filter((r) => r.published)
      .map((r) => (visible(r.rideId) ? r : { ...r, rideId: undefined })),
    plans: s.plans
      .filter((r) => r.published)
      .map(({ id, slug, title, cover, body, place, visitedId, season, published }) => ({
        id,
        slug,
        title,
        cover,
        body,
        place,
        season,
        published,
        visitedId: visible(visitedId) ? visitedId : undefined,
      })),
  }
}
export const year = (r: Ride) => r.start?.slice(0, 4) || r.month?.slice(0, 4) || 'Undated'
export const unique = (v: string[]) => Array.from(new Set(v.filter(Boolean)))
export const fmt = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(n)
export const km = (n: number) => fmt(n / 1000) + ' km'
export const feet = (metres: number) => fmt(Math.round(metres * 3.280839895)) + ' ft'
export const tripMetres = (r: Ride) => r.verifiedMetres ?? r.roadMetres
export function partyLabel(party?: string) {
  if (!party || party === 'solo') return party ? 'Solo' : ''
  if (party === '20+') return '20+ people'
  const n = Number(party)
  return Number.isFinite(n) ? n + (n === 1 ? ' person' : ' people') : party
}
export function dated(d?: string) {
  return d
    ? new Date(d + 'T12:00:00+05:00').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Karachi',
      })
    : ''
}
export const dates = (r: Ride) => {
  const span = [dated(r.start), r.end && r.end !== r.start ? dated(r.end) : ''].filter(Boolean).join(' – ')
  return span || r.dateLabel || ''
}
export const rideLink = (r: Ride, c?: Chapter) => '/expeditions/' + r.slug + (c ? '#' + c.slug : '')
export const mapLink = (r: Ride, c?: Chapter) =>
  '/map?ride=' + r.slug + (c ? '&stop=' + c.slug : '')
export function appLink(r: Ride, fallback?: string) {
  if (r.tripUrl) return { href: r.tripUrl, label: 'Plan this trip in Wild Nomad' }
  return fallback && url.safeParse(fallback).success
    ? { href: fallback, label: 'Explore Wild Nomad' }
    : null
}
