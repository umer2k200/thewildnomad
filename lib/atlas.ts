import { dates, year, type Chapter, type Media, type Plan, type Point, type Ride } from './model'
import { drawn, geometry } from './track'

export function still(ride: Ride, stop?: Chapter): Media | undefined {
  const chapter = stop?.media.find((m) => m.kind === 'image' || m.poster)
  const first = chapter || ride.cover
  if (first?.kind === 'image') return first
  if (first?.poster) return { ...first, kind: 'image', src: first.poster }
  return ride.chapters.flatMap((c) => c.media).find((m) => m.kind === 'image')
}

export const placeName = (ride: Ride) => ride.destination || ride.title
export const rideDate = (ride: Ride) => dates(ride) || ride.month || year(ride)
export const latestFirst = (a: Ride, b: Ride) =>
  (b.start || b.month || '').localeCompare(a.start || a.month || '')

export function visits(rides: Ride[]) {
  const groups = new Map<string, Ride[]>()
  for (const r of [...rides].sort(latestFirst)) {
    const key = r.destination
      ? r.destination.trim().toLowerCase() + '|' + r.region.trim().toLowerCase()
      : r.id
    const group = groups.get(key)
    if (group) group.push(r)
    else groups.set(key, [r])
  }
  return Array.from(groups.values())
}

// Compare trips to the same stated destination, not incidental stops along the way.
export function returns(rides: Ride[]) {
  return visits(rides).flatMap((group) => {
    const dated = group.filter((r) => (r.start || r.month) && still(r))
    if (dated.length < 2) return []
    const first = dated[dated.length - 1],
      last = dated[0]
    if (still(first)?.src === still(last)?.src) return []
    return [{ first, last }]
  })
}

export type Pin = {
  id: string
  point: Point
  name: string
  ride?: Ride
  stop?: Chapter
  plan?: Plan
  image?: Media
  active?: boolean
}
const placePoint = (place: { lon: number; lat: number }): Point => [place.lon, place.lat, null]
export function pinsFor(
  rides: Ride[],
  plans: Plan[],
  selected?: Ride,
  stop?: Chapter,
  highlight?: Ride,
): Pin[] {
  const pins: Pin[] = []
  if (selected) {
    const seen = new Set<string>()
    const chapters = stop ? [stop, ...selected.chapters] : selected.chapters
    for (const c of chapters) {
      const place = c.stop?.place
      if (!place || seen.has(place.id)) continue
      seen.add(place.id)
      pins.push({
        id: c.id,
        point: placePoint(place),
        name: place.name,
        ride: selected,
        stop: c,
        active: c === stop,
      })
    }
    for (const place of selected.calls || []) {
      if (!seen.has(place.id))
        pins.push({ id: 'via-' + place.id, point: placePoint(place), name: place.name })
    }
    return pins
  }
  for (const group of visits(rides)) {
    const r = group[0]
    const places = r.chapters.flatMap((c) => (c.stop ? [c.stop.place] : []))
    const destination = places.find((p) => p.name === r.destination) || places.at(-1)
    const point = destination ? placePoint(destination) : drawn(r).at(-1)?.at(-1)
    if (!point) continue
    pins.push({
      id: r.id,
      point,
      name: placeName(r),
      ride: r,
      image: still(r),
      active: !!highlight && group.includes(highlight),
    })
  }
  for (const plan of plans)
    pins.push({ id: 'planned-' + plan.id, name: plan.title, point: placePoint(plan.place), plan })
  return pins.sort(
    (a, b) => Number(!!b.active) - Number(!!a.active) || (b.ride?.days || 0) - (a.ride?.days || 0),
  )
}

export function atlasLines(rides: Ride[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: rides.map((r) => ({
      type: 'Feature',
      properties: { slug: r.slug, estimated: !r.track?.segments.length },
      geometry: geometry(drawn(r)),
    })),
  }
}

export type ScreenPoint = { x: number; y: number }
export type Rect = { left: number; right: number; top: number; bottom: number }

const collides = (a: Rect, b: Rect, pad: number) =>
  a.left < b.right + pad &&
  a.right > b.left - pad &&
  a.top < b.bottom + pad &&
  a.bottom > b.top - pad

// Lay out the most important prints first. Never move the geographic anchor.
// Extra locations become dots until zooming in leaves room for their labels.
export function placeLabels(
  points: ScreenPoint[],
  sizes: { w: number; h: number }[],
  area: Rect,
  small: boolean,
  overview: boolean,
) {
  const labels: Rect[] = []
  const dots: Rect[] = []
  const anchors = points.map(({ x, y }) => ({
    left: x - 6,
    right: x + 6,
    top: y - 6,
    bottom: y + 6,
  }))
  const middle = (area.left + area.right) / 2
  const limit = overview ? (small ? 5 : 7) : 30
  return points.map(({ x, y }, i) => {
    const { w, h } = sizes[i]
    const dot = anchors[i]
    if (
      !Number.isFinite(x + y) ||
      x < area.left ||
      x > area.right ||
      y < area.top ||
      y > area.bottom ||
      dots.some((d) => collides(dot, d, small ? 5 : 2))
    )
      return null
    dots.push(dot)
    if (labels.length >= limit) return { x, y }
    const side = x < middle ? -1 : 1
    const reach = overview ? (small ? 18 : 48) : 13
    const offsets = overview ? [0, -1.25, 1.25, -2.1, 2.1] : [0, -1, 1, -1.8, 1.8]
    for (const offset of offsets) {
      for (const dir of [side, -side]) {
        const desired = x + (dir > 0 ? reach : -reach - w)
        const left = offset ? Math.max(area.left, Math.min(desired, area.right - w)) : desired
        const top = y - h / 2 + offset * h
        const candidate = { left, top, right: left + w, bottom: top + h }
        if (
          left < area.left ||
          top < area.top ||
          candidate.right > area.right ||
          candidate.bottom > area.bottom
        )
          continue
        if (
          labels.some((l) => collides(candidate, l, 10)) ||
          anchors.some((d) => collides(candidate, d, 3))
        )
          continue
        labels.push(candidate)
        return {
          x,
          y,
          label: {
            left,
            top,
            x: Math.max(left, Math.min(x, candidate.right)),
            y: Math.max(top, Math.min(y, candidate.bottom)),
          },
        }
      }
    }
    return { x, y }
  })
}
