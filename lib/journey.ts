import { dated, dates, km, partyLabel, rideLink, year, type Media, type Site } from './model'
import { rideDistance } from './track'
import { hasTimeline } from './trip-timeline'

export type Moment = {
  id: string
  year: string
  date?: string
  when: string
  title: string
  place: string
  details: string[]
  summary: string
  href: string
  notes: string[]
  frames: Media[]
  print?: Media
} & (
  | { kind: 'garage' }
  | {
      kind: 'ride'
      region: string
      destination?: string
      search: string
      metres?: number
      estimated: boolean
      featured: boolean
      days?: number
      chapters: number
    }
)

// Use published, display-sized assets only. One cover can also occur in the gallery.
function photos(cover: Media | undefined, pictures: Media[]) {
  const bySource = new Map<string, Media>()
  for (const m of [cover, ...pictures]) {
    if (m && m.kind !== 'audio' && !bySource.has(m.src)) bySource.set(m.src, m)
  }
  const frames = Array.from(bySource.values())
  const first = frames[0]
  const print =
    first?.kind === 'image'
      ? first
      : first?.poster
        ? { ...first, kind: 'image' as const, src: first.poster }
        : frames.find((m) => m.kind === 'image')
  return { frames, print }
}

function short(text: string) {
  if (text.length <= 230) return text
  return (
    text
      .slice(0, 230)
      .replace(/\s+\S*$/, '')
      .trimEnd() + '…'
  )
}

export function journeyMoments({ rides, entries, plans }: Site): Moment[] {
  const trips = rides.map((r): Moment => {
    const { metres, estimated, label } = rideDistance(r)
    return {
      id: 'ride-' + r.slug,
      kind: 'ride',
      region: r.region,
      destination: r.destination,
      metres,
      estimated,
      chapters: r.chapters.length,
      days: r.days,
      featured: hasTimeline(r) || r.chapters.some((c) => c.media.some((m) => m.tripFilm)),
      search: normalize(
        [
          r.title,
          r.destination,
          r.region,
          r.origin,
          r.slug,
          ...r.chapters.flatMap((c) => [c.title, c.stop?.place.name]),
        ].join(' '),
      ),
      year: year(r),
      date: r.start || r.month,
      when: dates(r) || r.month || 'Undated',
      title: r.title,
      place: r.destination || r.title,
      details: [
        r.origin ? 'From ' + r.origin : '',
        r.days ? r.days + (r.days === 1 ? ' day' : ' days') : '',
        label,
        partyLabel(r.party),
      ].filter(Boolean),
      summary: short(r.timelineSummary || r.body),
      href: rideLink(r),
      notes: plans.filter((p) => p.visitedId === r.id).map((p) => p.body),
      ...photos(
        r.cover,
        r.chapters.flatMap((c) => c.media),
      ),
    }
  })
  const garage = entries.map((e): Moment => ({
    id: 'garage-' + e.slug,
    kind: 'garage',
    year: e.date?.slice(0, 4) || 'Undated',
    date: e.date,
    when: dated(e.date) || 'Undated',
    title: e.title,
    place: e.title,
    details: [e.kind, e.odometer != null ? km(e.odometer) + ' on the odometer' : ''].filter(
      Boolean,
    ),
    summary: short(e.body || e.reason || ''),
    href: '/garage#' + e.slug,
    notes: [],
    ...photos(e.cover, []),
  }))
  return [...trips, ...garage].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
}

export type RideMoment = Extract<Moment, { kind: 'ride' }>

// Only mark dated rides in the published archive. A first in this journal
// doesn't necessarily indicate a rider's first visit or first overnight trip.
export function milestones(moments: Moment[]) {
  const rides = moments.filter((m): m is RideMoment => m.kind === 'ride' && !!m.date)
  const overnight = rides.find((m) => (m.days || 0) > 1)
  const week = rides.find((m) => (m.days || 0) >= 7)
  const longest = rides.reduce((a, b) => ((b.days || 0) > (a.days || 0) ? b : a), rides[0])
  const marks = new Map<string, string>()
  if (
    longest &&
    (longest.days || 0) > 1 &&
    rides.filter((m) => m.days === longest.days).length === 1
  )
    marks.set(longest.id, 'Longest ride by days')
  if (week && !marks.has(week.id)) marks.set(week.id, 'First full week on the road')
  if (overnight) marks.set(overnight.id, 'First overnight ride in the journal')
  if (rides.length) marks.set(rides[0].id, 'First ride in the journal')
  return marks
}

const normalize = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

export type RideFilters = { q: string; year: string; region: string; oldest: boolean }

export function indexRides(moments: Moment[], filters: RideFilters) {
  const words = normalize(filters.q).split(' ')
  return moments
    .filter((m): m is RideMoment => m.kind === 'ride')
    .filter(
      (m) =>
        (!filters.year || m.year === filters.year) &&
        (!filters.region || m.region === filters.region) &&
        words.every((word) => m.search.includes(word)),
    )
    .sort((a, b) => {
      if (!a.date || !b.date) return Number(!a.date) - Number(!b.date)
      return filters.oldest ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)
    })
}

// Count only published journeys in the timeline. A garage entry may have an
// odometer reading, which is independent of the distances in this journal.
export function journeyProgress(moments: Moment[]) {
  let rides = 0,
    metres = 0,
    known = 0,
    estimated = false
  const visits = new Map<string, RideMoment>()
  return moments.map((m) => {
    let previous: RideMoment | undefined
    if (m.kind === 'ride') {
      rides++
      if (m.metres != null) {
        metres += m.metres
        known++
        estimated ||= m.estimated
      }
      if (m.date && m.destination) {
        const key = normalize(m.destination) + '|' + normalize(m.region)
        previous = visits.get(key)
        visits.set(key, m)
      }
    }
    return { rides, metres, known, estimated, previous }
  })
}
