import { type Ride, unique, fmt } from './model'
import { distance } from './track'
import { expenses } from './costs'
export function days(r: Ride) {
  const set = new Set<string>()
  if (r.start && r.end) {
    const from = new Date(r.start + 'T00:00:00Z')
    while (from.toISOString().slice(0, 10) <= r.end && set.size < 36525) {
      set.add(from.toISOString().slice(0, 10))
      from.setUTCDate(from.getUTCDate() + 1)
    }
  }
  r.chapters.forEach((c) => {
    if (c.date) set.add(c.date)
  })
  if (!r.end && r.start) set.add(r.start)
  return Array.from(set)
}
export function statistics(input: Ride[]) {
  const rides = input
    .filter((r) => r.published)
    .sort((a, b) => (a.start || a.month || '9999').localeCompare(b.start || b.month || '9999'))
  let running = 0
  const chart = rides.flatMap((r) => {
    const d = distance(r)
    if (d == null) return []
    running += d
    return [{ ride: r, metres: running }]
  })
  const places = rides.flatMap((r) => r.chapters.flatMap((c) => (c.stop ? [c.stop.place] : [])))
  const dates = unique(rides.flatMap(days))
  const alt = rides.flatMap((r) => {
    let h = -Infinity
    for (const seg of r.track?.segments || [])
      for (const p of seg) if (p[2] != null) h = Math.max(h, p[2])
    for (const c of r.chapters) if (c.elevation != null) h = Math.max(h, c.elevation)
    return h > -Infinity ? [h] : []
  })
  const n = rides.length
  const metric = (label: string, count: number, value: number, unit = '') => ({
    label,
    text: count ? fmt(value) + unit : '—',
    coverage: count < n ? count + ' of ' + n + ' rides recorded' : '',
  })
  const sum = (label: string, get: (r: Ride) => number | undefined, unit = '') => {
    const v = rides.map(get).filter((x): x is number => x != null)
    return metric(
      label,
      v.length,
      v.reduce((a, b) => a + b, 0),
      unit,
    )
  }
  const metrics = [
    metric('Recorded distance', chart.length, running / 1000, ' km'),
    metric('Days on the road', rides.filter((r) => days(r).length).length, dates.length),
    metric('Highest elevation', alt.length, Math.max(...alt), ' m'),
    metric(
      'Places',
      rides.filter((r) => r.chapters.some((c) => c.stop)).length,
      unique(places.map((p) => p.id)).length,
    ),
    metric(
      'Passes',
      rides.filter((r) => r.chapters.some((c) => c.stop?.place.pass != null)).length,
      unique(places.filter((p) => p.pass).map((p) => p.id)).length,
    ),
    sum('Camping nights', (r) => r.camping),
    sum('Fuel', (r) => r.litres, ' L'),
    sum('My expenses', (r) => expenses(r, 'mine'), ' PKR'),
    metric(
      'Companions',
      rides.filter((r) => r.companions).length,
      unique(rides.flatMap((r) => r.companions || [])).length,
    ),
  ]
  return { metrics, chart }
}
