import type { Point } from './model'
export function project(
  points: readonly (readonly [number, number, number | null])[],
  w: number,
  h: number,
  padding: number,
) {
  const merc = (y: number) =>
    (Math.log(Math.tan(Math.PI / 4 + (Math.max(-85, Math.min(85, y)) * Math.PI) / 360)) * 180) /
    Math.PI
  let l = Infinity,
    r = -Infinity,
    t = -Infinity,
    b = Infinity
  for (const [x, y] of points) {
    l = Math.min(l, x)
    r = Math.max(r, x)
    t = Math.max(t, merc(y))
    b = Math.min(b, merc(y))
  }
  const k = Math.min((w - padding * 2) / (r - l || 0.001), (h - padding * 2) / (t - b || 0.001))
  return ([x, y]: Point) =>
    [w / 2 + (x - (l + r) / 2) * k, h / 2 - (merc(y) - (t + b) / 2) * k].map((v) =>
      Number(v.toFixed(3)),
    )
}
