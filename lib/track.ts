import { km, type Ride, type Point, type Chapter } from './model'

export function rideDistance(ride: Ride) {
  const recorded = distance(ride)
  const metres = recorded ?? ride.roadMetres
  const estimated = recorded == null && metres != null
  return { metres, estimated, label: metres == null ? '' : km(metres) + (estimated ? ' est.' : '') }
}
export function metres(a: Point, b: Point) {
  const rad = Math.PI / 180
  const h =
    Math.sin(((b[1] - a[1]) * rad) / 2) ** 2 +
    Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(((b[0] - a[0]) * rad) / 2) ** 2
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)))
}
export function measure(lines: Point[][]) {
  let total = 0
  const parts = lines.map((line) =>
    line.map((p, i) => {
      if (i) total += metres(line[i - 1], p)
      return { p, d: total }
    }),
  )
  return { parts, total }
}
export type Profile = ReturnType<typeof measure>
export function locate({ parts, total }: Profile, c: Chapter) {
  if (!c.stop) return 0
  if (c.stop.at != null) return Math.min(total, c.stop.at)
  const { lon, lat } = c.stop.place
  let best = Infinity,
    at = 0
  for (const part of parts)
    for (const { p, d } of part) {
      const delta = metres(p, [lon, lat, null])
      if (delta < best) {
        best = delta
        at = d
      }
    }
  return at
}
export function frame({ parts, total }: Profile, distance: number) {
  const d = Math.max(0, Math.min(total, distance))
  const lines: Point[][] = []
  for (const part of parts) {
    if (part.length < 2) continue
    if (d > part[part.length - 1].d) {
      lines.push(part.map((n) => n.p))
      continue
    }
    let l = 1,
      h = part.length - 1
    while (l < h) {
      const m = (h + l) >> 1
      if (part[m].d < d) l = m + 1
      else h = m
    }
    const a = part[l - 1],
      b = part[l],
      t = (d - a.d) / (b.d - a.d || 1)
    const mix = (x: number, y: number) => x + (y - x) * t
    const p: Point = [
      mix(a.p[0], b.p[0]),
      mix(a.p[1], b.p[1]),
      a.p[2] != null && b.p[2] != null ? mix(a.p[2], b.p[2]) : null,
    ]
    lines.push([...part.slice(0, l).map((n) => n.p), p])
    return {
      lines,
      p,
      bearing:
        (Math.atan2((b.p[0] - a.p[0]) * Math.cos((p[1] * Math.PI) / 180), b.p[1] - a.p[1]) * 180) /
        Math.PI,
    }
  }
  return { lines, p: undefined, bearing: 0 }
}
export function drawn(r: Ride) {
  return r.track?.segments.length ? r.track.segments : r.estimate?.segments || []
}
export function distance(r: Ride) {
  return (
    r.verifiedMetres ?? (r.track?.segments.length ? measure(r.track.segments).total : undefined)
  )
}
export function geometry(lines: Point[][]): GeoJSON.MultiLineString {
  return { type: 'MultiLineString', coordinates: lines.map((l) => l.map(([x, y]) => [x, y])) }
}
