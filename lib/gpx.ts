import { XMLParser, XMLValidator } from 'fast-xml-parser'
import type { Point } from './model'
import { metres } from './track'
import { z } from 'zod'
export const privacy = z.object({
  start: z.number().min(0).default(0),
  end: z.number().min(0).default(0),
  zones: z
    .array(
      z.object({
        lon: z.number().min(-180).max(180),
        lat: z.number().min(-90).max(90),
        radius: z.number().positive(),
      }),
    )
    .max(100)
    .default([]),
})
type Privacy = z.infer<typeof privacy>
function intersects(a: Point, b: Point, { lon, lat, radius }: Privacy['zones'][number]) {
  const x = 111320 * Math.cos((lat * Math.PI) / 180),
    y = 111320
  const ax = (a[0] - lon) * x,
    ay = (a[1] - lat) * y,
    dx = (b[0] - a[0]) * x,
    dy = (b[1] - a[1]) * y
  const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(ax + t * dx, ay + t * dy) <= radius * 1.02
}
export function gpx(xml: string, opts: Partial<Privacy> = {}) {
  const { start, end, zones } = privacy.parse(opts)
  if (
    xml.length > 8_000_000 ||
    /<!DOCTYPE|<!ENTITY/i.test(xml) ||
    XMLValidator.validate(xml) !== true
  )
    throw Error('Invalid GPX')
  const root = new XMLParser({
    ignoreAttributes: false,
    processEntities: false,
    removeNSPrefix: true,
    parseTagValue: false,
    isArray: (k) => ['trk', 'trkseg', 'trkpt'].includes(k),
  }).parse(xml)
  const source: Point[][] = []
  let count = 0,
    total = 0
  for (const track of root.gpx?.trk || [])
    for (const seg of track.trkseg || []) {
      const points: Point[] = []
      for (const pt of seg.trkpt || []) {
        if (++count > 100000) throw Error('Too many points')
        const x = Number(pt['@_lon']),
          y = Number(pt['@_lat'])
        if (
          !String(pt['@_lon'] ?? '').trim() ||
          !String(pt['@_lat'] ?? '').trim() ||
          !(Math.abs(x) <= 180 && Math.abs(y) <= 85)
        )
          throw Error('Invalid coordinates')
        const p: Point = [x, y, pt.ele && Number.isFinite(+pt.ele) ? +pt.ele : null]
        if (points.length) total += metres(points[points.length - 1], p)
        points.push(p)
      }
      source.push(points)
    }
  let d = 0
  const segments: Point[][] = []
  for (const points of source) {
    let part: Point[] = []
    function cut() {
      if (part.length >= 2) segments.push(part)
      part = []
    }
    points.forEach((p, i) => {
      const prev = points[i - 1]
      if (prev) d += metres(prev, p)
      if (d < start || d > total - end || zones.some((z) => intersects(p, p, z))) {
        cut()
        return
      }
      if (prev && zones.some((z) => intersects(prev, p, z))) cut()
      part.push(p)
    })
    cut()
  }
  if (!segments.length) throw Error('No visible segments')
  return segments
}
