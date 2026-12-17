// Build the touring GS 150 study from the owner's side and three-quarter photos.
// Metre-like proportions by eye. Axle line X, vertical Y, exhaust side +Z.
// This is a visual reconstruction, not measured CAD.
import * as T from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { mkdir, writeFile, readFile } from 'node:fs/promises'

const pi = Math.PI,
  tau = pi * 2,
  sides = [-1, 1]
const vec = (a) => new T.Vector3(...a)
const layers = new Map()
function finish(name, color, metalness = 0, roughness = 0.5, options = {}) {
  const material = new T.MeshStandardMaterial({ name, color, metalness, roughness, ...options })
  layers.set(material, [])
  return material
}
const paint = finish('Midnight blue lacquer', 0x151f2e, 0.68, 0.19)
const black = finish('Black powdercoat', 0x171a20, 0.48, 0.36)
const tyre = finish('Rubber', 0x16181a, 0.01, 0.86)
const tread = finish('Tread', 0x232527, 0.02, 0.77)
const leather = finish('Saddle', 0x222631, 0.04, 0.55)
const fabric = finish('Touring canvas', 0x202630, 0.02, 0.81)
const plastic = finish('Satin ABS', 0x23272d, 0.18, 0.45)
const dark = finish('Inset', 0x07090c, 0.14, 0.54)
const steel = finish('Cast alloy', 0x6a7077, 0.73, 0.47)
const chrome = finish('Chromium', 0xc9d0d5, 0.91, 0.19)
const silver = finish('Satin silver', 0x979fa6, 0.75, 0.37)
const stripe = finish('Pinstripe', 0x657993, 0.58, 0.27)
const red = finish('Reflector', 0x991c13, 0.35, 0.23, { emissive: 0x300303 })
const amber = finish('Indicator', 0xf88518, 0.26, 0.18, { emissive: 0x602404 })
const lens = finish('Prismatic lens', 0xc4d4d9, 0.45, 0.13, { emissive: 0x333224 })
const screen = finish('Smoked touring screen', 0x748ca1, 0.35, 0.13, {
  transparent: true,
  opacity: 0.34,
  side: T.DoubleSide,
})
const glass = finish('Mirror glass', 0x93abba, 0.98, 0.09)
const gauge = finish('Dials', 0x111216, 0.07, 0.2)
function put(mat, geometry, p = [0, 0, 0], angle = [0, 0, 0]) {
  geometry.deleteAttribute('uv')
  if (!geometry.index) geometry = mergeVertices(geometry, 1e-6)
  if (angle.isQuaternion) geometry.applyQuaternion(angle)
  else geometry.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...angle)))
  geometry.translate(...p)
  layers.get(mat).push(geometry)
}
function box(mat, p, size, r = 0, angle) {
  put(mat, r ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size), p, angle)
}
function oval(mat, p, size, angle) {
  put(mat, new T.SphereGeometry(1, 24, 14).scale(...size), p, angle)
}
function rod(mat, a, b, r, n = 12, r2 = r) {
  const axis = vec(b).sub(vec(a))
  put(
    mat,
    new T.CylinderGeometry(r2, r, axis.length(), n),
    vec(a).lerp(vec(b), 0.5).toArray(),
    new T.Quaternion().setFromUnitVectors(vec([0, 1, 0]), axis.normalize()),
  )
}
function pipe(mat, points, r, n = 8, steps = points.length * 3) {
  put(mat, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(vec)), steps, r, n))
}
function ring(mat, p, r, gauge, angle, n = 48) {
  put(mat, new T.TorusGeometry(r, gauge, 8, n), p, angle)
}
function disk(mat, x, y, z, r, w, n = 32) {
  rod(mat, [x, y, z - w / 2], [x, y, z + w / 2], r, n)
}
function face(mat, p, r, w) {
  rod(mat, [p[0] - w / 2, p[1], p[2]], [p[0] + w / 2, p[1], p[2]], r, 36)
}
function bolts(x, y, z, count, r, thickness = 0.007) {
  for (let i = 0; i < count; i++)
    disk(
      chrome,
      x + r * Math.sin((i * tau) / count),
      y + r * Math.cos((i * tau) / count),
      z,
      thickness,
      0.009,
      6,
    )
}
function surface(mat, rows, cols, point, reverse = false) {
  const v = [],
    indices = []
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      v.push(...point(i / rows, j / cols))
      if (i && j) {
        const d = i * (cols + 1) + j,
          a = d - cols - 2,
          b = a + cols + 1,
          c = a + 1
        if (reverse) indices.push(a, c, b, c, d, b)
        else indices.push(a, b, c, c, b, d)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  put(mat, g)
}
// Transverse superellipse sections [position, lower edge, upper edge, half-width].
function loft(mat, ribs, exponent = 0.72) {
  const xy = new T.CatmullRomCurve3(
    ribs.map(([x, y, h]) => vec([x, y, h])),
    false,
    'catmullrom',
  )
  const width = new T.CatmullRomCurve3(
    ribs.map(([x, , , w]) => vec([x, w, 0])),
    false,
    'catmullrom',
  )
  const shape = (v) => Math.sign(v) * Math.pow(Math.abs(v), exponent)
  surface(
    mat,
    (ribs.length - 1) * 4,
    32,
    (u, v) => {
      const { x, y, z } = xy.getPoint(u)
      return [
        x,
        (y + z) / 2 + ((z - y) / 2) * shape(Math.cos(v * tau)),
        width.getPoint(u).y * shape(Math.sin(v * tau)),
      ]
    },
    true,
  )
}

const font = new FontLoader().parse(
  JSON.parse(
    await readFile(
      new URL(
        '../node_modules/three/examples/fonts/helvetiker_bold.typeface.json',
        import.meta.url,
      ),
      'utf8',
    ),
  ),
)
function lettering(mat, string, p, size, side, angle = 0) {
  const g = new TextGeometry(string, {
    font,
    size,
    depth: 0.0015,
    curveSegments: 3,
    bevelEnabled: false,
  })
  g.center()
  put(mat, g, p, [0, side === 1 ? 0 : pi, angle * side])
}

const axle = 0.335,
  rear = -0.665,
  front = 0.665
for (const x of [rear, front]) {
  const f = x === front
  const w = f ? 0.047 : 0.058
  // A continuous tyre carcass, shoulder ribs and staggered chevron tread.
  const tire = new T.TorusGeometry(0.285, 0.048, 18, 72).scale(1, 1, w / 0.048)
  put(tyre, tire, [x, axle, 0])
  for (let i = 0; i < 48; i++)
    for (const lane of [-1, 0, 1]) {
      const a = ((i + lane * 0.22) * tau) / 48,
        radius = lane ? 0.318 : 0.329
      const q = new T.Quaternion().setFromAxisAngle(vec([0, 0, 1]), a)
      q.multiply(new T.Quaternion().setFromAxisAngle(vec([1, 0, 0]), lane * 0.54))
      q.multiply(new T.Quaternion().setFromAxisAngle(vec([0, 1, 0]), lane * 0.29))
      box(
        tread,
        [x - Math.sin(a) * radius, axle + Math.cos(a) * radius, lane * w * 0.566],
        [0.034, 0.013, w * 0.57],
        0,
        q,
      )
    }
  disk(steel, x, axle, 0, 0.079, 0.145)
  disk(black, x, axle, 0, 0.055, 0.164)
  for (const s of sides) {
    for (const r of [0.257, 0.262, 0.302])
      ring(tread, [x, axle, s * (r === 0.302 ? w * 0.93 : w * 0.865)], r, 0.002)
    ring(chrome, [x, axle, s * 0.022], 0.239, 0.008)
    ring(steel, [x, axle, s * 0.011], 0.244, 0.011)
    disk(silver, x, axle, s * 0.069, 0.075, 0.015)
    ring(steel, [x, axle, s * 0.076], 0.062, 0.003)
    disk(chrome, x, axle, s * 0.087, 0.025, 0.05)
    disk(steel, x, axle, s * 0.115, 0.014, 0.014, 6)
    bolts(x, axle, s * 0.079, 6, 0.048, 0.004)
    for (let i = 0; i < 18; i++) {
      const angle = ((i * 2 + (s === 1 ? 1 : 0)) * tau) / 36,
        inner = angle + (i % 2 === 0 ? 1 : -1) * 0.58
      const a = [x + 0.076 * Math.cos(inner), axle + 0.076 * Math.sin(inner), s * 0.052]
      const b = [x + 0.236 * Math.cos(angle), axle + 0.236 * Math.sin(angle), s * 0.012]
      rod(chrome, a, b, 0.00165, 6)
      rod(steel, vec(a).lerp(vec(b), 0.91).toArray(), b, 0.0034, 6)
    }
  }
  // Rolled curved mudguards.
  const start = f ? 0.52 : 0.17,
    end = f ? 2.61 : 3.19
  function edge(u, v) {
    const a = start + (end - start) * u,
      t = (v - 0.5) * 2
    const r = (f ? 0.385 : 0.38) - 0.035 * t * t
    return [x + Math.cos(a) * r, axle + Math.sin(a) * r, t * (f ? 0.072 : 0.082)]
  }
  surface(f ? paint : black, 40, 14, edge)
  for (const side of [0, 1])
    pipe(
      black,
      Array.from({ length: 16 }, (_, i) => edge(i / 15, side)),
      0.005,
    )
}

// Double cradle, swinging arm, oil dampers and twin rear springs.
for (const s of sides) {
  const d = s * 0.088
  rod(black, [rear, axle, d], [-0.19, 0.355, d], 0.023)
  rod(steel, [-0.19, 0.35, d], [-0.55, 0.307, d], 0.008)
  pipe(
    black,
    [
      [0.385, 0.826, d * 0.42],
      [0.311, 0.62, d],
      [0.213, 0.272, d],
      [0.15, 0.22, d],
      [-0.163, 0.224, d],
      [-0.26, 0.45, d],
      [-0.46, 0.745, d],
    ],
    0.022,
  )
  pipe(
    black,
    [
      [0.37, 0.831, 0],
      [0.031, 0.723, d],
      [-0.347, 0.694, d],
      [-0.78, 0.78, d],
      [-0.92, 0.786, d],
    ],
    0.022,
  )
  rod(black, [-0.23, 0.38, d], [-0.035, 0.701, d], 0.017)
  rod(black, [-0.23, 0.38, d], [-0.72, 0.724, d], 0.014)
  disk(steel, -0.205, 0.35, s * 0.108, 0.024, 0.034, 6)
  const start = vec([-0.612, 0.36, s * 0.12]),
    end = vec([-0.448, 0.719, s * 0.121])
  rod(black, start.toArray(), end.toArray(), 0.025)
  rod(chrome, start.toArray(), start.clone().lerp(end, 0.87).toArray(), 0.014)
  rod(steel, start.clone().lerp(end, 0.82).toArray(), end.toArray(), 0.038)
  const turn = Array.from({ length: 112 }, (_, i) => {
    const a = i / 111,
      q = start.clone().lerp(end, 0.12 + a * 0.7)
    return [
      q.x + Math.cos(a * tau * 12) * 0.032,
      q.y - Math.cos(a * tau * 12) * 0.014,
      q.z + Math.sin(a * tau * 12) * 0.035,
    ]
  })
  pipe(black, turn, 0.0068, 6, 150)
  for (const p of [start, end]) disk(chrome, p.x, p.y, p.z, 0.018, 0.058, 6)
  // Crash bars and foot rests.
  pipe(
    black,
    [
      [0.29, 0.562, d],
      [0.263, 0.555, s * 0.195],
      [0.163, 0.32, s * 0.218],
      [0.119, 0.256, s * 0.196],
      [0.09, 0.25, d],
    ],
    0.013,
  )
  rod(black, [-0.15, 0.26, d], [-0.15, 0.26, s * 0.274], 0.01)
  rod(tyre, [-0.15, 0.26, s * 0.169], [-0.15, 0.26, s * 0.275], 0.018)
  rod(black, [-0.29, 0.34, d], [-0.395, 0.41, s * 0.17], 0.016)
  rod(tyre, [-0.395, 0.41, s * 0.16], [-0.395, 0.41, s * 0.249], 0.014)
  for (let i = 0; i < 10; i++) disk(tread, -0.15, 0.26, s * (0.172 + i * 0.01), 0.019, 0.005, 12)
}
// Drive chain and sprockets on chain side.
disk(black, rear, axle, -0.104, 0.111, 0.009)
disk(steel, rear, axle, -0.114, 0.087, 0.009)
bolts(rear, axle, -0.121, 6, 0.073, 0.008)
for (const s of sides)
  rod(black, [rear, axle + s * 0.109, -0.116], [-0.153, 0.384 + s * 0.054, -0.116], 0.009)
ring(steel, [rear, axle, -0.121], 0.105, 0.008)
box(black, [-0.471, 0.473, -0.111], [0.54, 0.04, 0.059], 0.01, [0, 0, 0.04])

// Crankcases, inspection covers, single cylinder head and cooling fins.
box(steel, [-0.049, 0.387, 0], [0.332, 0.235, 0.231], 0.078)
for (const s of sides) {
  for (const [x, y, r] of [
    [-0.078, 0.39, 0.12],
    [0.056, 0.39, 0.075],
  ]) {
    disk(steel, x, y, s * 0.12, r, 0.045)
    disk(silver, x, y, s * 0.149, r * 0.83, 0.024)
    ring(chrome, [x, y, s * 0.161], r * 0.72, 0.003)
    bolts(x, y, s * 0.145, 9, r * 0.934, 0.005)
  }
  lettering(steel, 'SUZUKI', [-0.078, 0.392, s * 0.162], 0.021, s)
  disk(steel, 0.023, 0.33, s * 0.162, 0.02, 0.02, 6)
  pipe(
    chrome,
    [
      [0.045, 0.442, s * 0.126],
      [0.078, 0.491, s * 0.106],
      [0.138, 0.553, s * 0.084],
      [0.142, 0.666, s * 0.072],
    ],
    0.005,
  )
  rod(steel, [0.023, 0.313, s * 0.18], [-0.124, 0.311, s * 0.19], 0.008)
  rod(black, [0.023, 0.313, s * 0.18], [0.023, 0.313, s * 0.228], 0.011)
}
const tilt = -0.255
box(black, [0.095, 0.585, 0], [0.154, 0.248, 0.146], 0.014, [0, 0, tilt])
for (let i = 0; i < 12; i++) {
  const x = 0.069 + i * 0.00495,
    y = 0.48 + i * 0.0187,
    w = i > 6 ? 0.21 : 0.191
  box(i === 7 ? black : steel, [x, y, 0], [w, 0.011, w], 0.005, [0, 0, tilt])
  if (i < 11)
    for (const s of sides)
      rod(
        silver,
        [x - 0.076, y + 0.022, s * (w / 2 - 0.001)],
        [x + 0.076, y - 0.018, s * (w / 2 - 0.001)],
        0.0022,
        6,
      )
}
box(steel, [0.13, 0.711, 0], [0.214, 0.066, 0.181], 0.029, [0, 0, tilt])
for (const s of sides) {
  disk(silver, 0.124, 0.71, s * 0.089, 0.039, 0.016)
  disk(steel, 0.124, 0.71, s * 0.099, 0.028, 0.005)
  bolts(0.124, 0.71, s * 0.1, 4, 0.033, 0.003)
  rod(chrome, [0.017, 0.463, s * 0.078], [0.077, 0.708, s * 0.078], 0.005)
  pipe(
    black,
    [
      [0.163, 0.682, s * 0.088],
      [0.194, 0.701, s * 0.108],
      [0.096, 0.737, s * 0.105],
      [-0.048, 0.639, s * 0.078],
    ],
    0.009,
  )
}
rod(black, [0.01, 0.629, 0], [-0.191, 0.576, 0], 0.048)
rod(steel, [-0.059, 0.547, 0], [-0.081, 0.657, 0], 0.043)
box(black, [-0.216, 0.578, 0], [0.19, 0.173, 0.189], 0.023)
// Swept header and heat shield.
pipe(
  black,
  [
    [0.192, 0.6, 0.036],
    [0.272, 0.558, 0.063],
    [0.257, 0.413, 0.087],
    [0.196, 0.291, 0.093],
    [0.122, 0.245, 0.113],
    [-0.181, 0.236, 0.145],
    [-0.449, 0.269, 0.16],
  ],
  0.025,
  12,
  46,
)
rod(black, [-0.172, 0.238, 0.14], [-0.519, 0.28, 0.169], 0.031, 20, 0.057)
rod(black, [-0.52, 0.28, 0.17], [-0.953, 0.331, 0.18], 0.057, 32, 0.065)
rod(chrome, [-0.52, 0.279, 0.183], [-0.902, 0.325, 0.192], 0.058, 28, 0.063)
rod(steel, [-0.91, 0.326, 0.183], [-0.966, 0.333, 0.183], 0.064, 28, 0.052)
face(dark, [-0.966, 0.333, 0.183], 0.036, 0.009)
for (const x of [-0.565, -0.855])
  disk(black, x, 0.291 - (x + 0.565) * 0.112, 0.248, 0.007, 0.006, 6)

// Lacquered fuel tank, side covers and stepped, piped saddle.
loft(
  paint,
  [
    [-0.161, 0.728, 0.732, 0],
    [-0.133, 0.7, 0.78, 0.063],
    [-0.077, 0.687, 0.824, 0.108],
    [0.045, 0.691, 0.899, 0.153],
    [0.19, 0.7, 0.939, 0.17],
    [0.302, 0.727, 0.918, 0.158],
    [0.364, 0.765, 0.869, 0.12],
    [0.389, 0.803, 0.821, 0.078],
    [0.391, 0.81, 0.812, 0],
  ],
  0.8,
)
rod(chrome, [0.186, 0.925, 0], [0.186, 0.949, 0], 0.048, 32)
rod(black, [0.186, 0.948, 0], [0.186, 0.951, 0], 0.036, 32)
loft(
  leather,
  [
    [-0.838, 0.794, 0.795, 0],
    [-0.81, 0.747, 0.834, 0.086],
    [-0.746, 0.726, 0.858, 0.135],
    [-0.564, 0.715, 0.853, 0.156],
    [-0.43, 0.7, 0.837, 0.159],
    [-0.28, 0.693, 0.8, 0.142],
    [-0.181, 0.695, 0.796, 0.114],
    [-0.12, 0.703, 0.807, 0.083],
    [-0.078, 0.756, 0.762, 0],
  ],
  0.55,
)
for (const s of sides) {
  const path = (mat, p, r) =>
    pipe(
      mat,
      p.map(([x, y, z]) => [x, y, z * s]),
      r,
    )
  path(
    black,
    [
      [-0.803, 0.793, 0.106],
      [-0.661, 0.815, 0.153],
      [-0.471, 0.79, 0.158],
      [-0.295, 0.752, 0.146],
      [-0.159, 0.754, 0.111],
    ],
    0.004,
  )
  path(
    silver,
    [
      [-0.092, 0.718, 0.104],
      [0.027, 0.735, 0.148],
      [0.15, 0.734, 0.156],
      [0.263, 0.759, 0.159],
      [0.33, 0.807, 0.155],
    ],
    0.003,
  )
  path(
    stripe,
    [
      [-0.061, 0.752, 0.121],
      [0.015, 0.782, 0.152],
      [0.128, 0.792, 0.17],
      [0.271, 0.773, 0.164],
    ],
    0.007,
  )
  path(
    silver,
    [
      [-0.045, 0.744, 0.13],
      [0.06, 0.771, 0.16],
      [0.148, 0.781, 0.175],
    ],
    0.0027,
  )
  lettering(silver, 'SUZUKI', [0.207, 0.849, 0.174 * s], 0.036, s, -0.094)
  loftPanel(s)
}
function loftPanel(s) {
  const shape = new T.Shape()
  shape.moveTo(-0.405, 0.695)
  shape.lineTo(-0.07, 0.691)
  shape.lineTo(-0.18, 0.494)
  shape.quadraticCurveTo(-0.217, 0.471, -0.306, 0.503)
  shape.closePath()
  put(
    paint,
    new T.ExtrudeGeometry(shape, {
      depth: 0.023,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 3,
    }),
    [0, 0, s === 1 ? 0.101 : -0.124],
  )
  pipe(
    stripe,
    [
      [-0.389, 0.665, s * 0.135],
      [-0.274, 0.646, s * 0.135],
      [-0.119, 0.658, s * 0.135],
    ],
    0.005,
  )
  lettering(silver, 'GS 150', [-0.237, 0.59, s * 0.135], 0.024, s, 0.066)
}

// Raked front fork, gaiters, cable runs, gauges, hand guards and mirrors.
const fork = (y, s) => [front - (y - axle) * 0.395, y, 0.093 * s]
for (const s of sides) {
  rod(silver, fork(0.292, s), fork(0.585, s), 0.029, 18, 0.024)
  rod(chrome, fork(0.574, s), fork(0.966, s), 0.019, 16)
  rod(black, fork(0.579, s), fork(0.785, s), 0.025)
  for (let j = 0; j < 14; j++) {
    const y = 0.582 + j * 0.014
    rod(tyre, fork(y, s), fork(y + 0.008, s), 0.031, 16)
  }
  for (const y of [0.538, 0.567, 0.781, 0.915, 0.945])
    rod(black, fork(y, s), fork(y + 0.012, s), 0.032)
  for (const x of [0.428, 0.796]) rod(steel, [x, 0.605, s * 0.055], fork(0.483, s), 0.005)
  pipe(
    black,
    [
      [0.669, 0.343, 0.081 * s],
      [0.569, 0.514, 0.139 * s],
      [0.495, 0.738, 0.143 * s],
      [0.388, 0.943, 0.116 * s],
      [0.338, 1.009, 0.283 * s],
    ],
    0.005,
  )
  pipe(
    chrome,
    [
      [0.363, 0.975, 0],
      [0.365, 0.978, 0.095 * s],
      [0.349, 1.045, 0.168 * s],
      [0.303, 1.053, 0.369 * s],
    ],
    0.012,
  )
  rod(tyre, [0.326, 1.052, 0.245 * s], [0.3, 1.053, 0.386 * s], 0.018)
  box(black, [0.338, 1.054, s * 0.235], [0.058, 0.056, 0.056], 0.009)
  pipe(
    black,
    [
      [0.32, 1.043, 0.196 * s],
      [0.399, 1.041, 0.24 * s],
      [0.39, 1.031, 0.376 * s],
      [0.315, 1.044, 0.401 * s],
    ],
    0.011,
  )
  box(black, [0.389, 1.045, 0.305 * s], [0.063, 0.076, 0.196], 0.029, [0.08, s * 0.116, 0])
  rod(steel, [0.35, 1.054, 0.24 * s], [0.351, 1.075, 0.348 * s], 0.006)
  pipe(
    black,
    [
      [0.335, 1.067, 0.226 * s],
      [0.34, 1.138, 0.248 * s],
      [0.314, 1.21, 0.377 * s],
      [0.311, 1.242, 0.42 * s],
    ],
    0.0075,
  )
  box(black, [0.311, 1.246, 0.424 * s], [0.062, 0.09, 0.14], 0.03, [s * 0.22, s * 0.09, 0.13])
  box(glass, [0.281, 1.243, 0.427 * s], [0.013, 0.074, 0.113], 0.006, [s * 0.22, s * 0.09, 0.13])
  const base = [0.42, 0.965, s * 0.055],
    top = [0.382, 1.046, s * 0.055]
  rod(black, base, top, 0.053, 24)
  rod(chrome, top, [0.38, 1.05, s * 0.055], 0.051, 24)
  rod(gauge, [0.38, 1.05, s * 0.055], [0.378, 1.053, s * 0.055], 0.046, 24)
  rod(silver, [0.378, 1.054, s * 0.055], [0.378, 1.054, s * 0.024], 0.002)
  for (const [x, y] of [
    [0.491, 0.874],
    [-0.93, 0.747],
  ]) {
    rod(black, [x, y, 0], [x, y, s * 0.17], 0.012)
    oval(black, [x, y, s * 0.184], [0.033, 0.026, 0.042])
    oval(amber, [x + Math.sign(x) * 0.017, y, s * 0.184], [0.024, 0.021, 0.04])
  }
}
for (const y of [0.784, 0.928]) box(black, [fork(y, 0)[0], y, 0], [0.078, 0.039, 0.24], 0.01)
rod(black, [0.398, 0.77, 0], [0.337, 0.94, 0], 0.049)
oval(black, [0.508, 0.908, 0], [0.111, 0.103, 0.104])
face(black, [0.566, 0.906, 0], 0.105, 0.059)
face(chrome, [0.597, 0.906, 0], 0.094, 0.018)
face(lens, [0.61, 0.906, 0], 0.084, 0.012)
for (const r of [0.087, 0.079, 0.058, 0.021])
  ring(r === 0.021 ? chrome : silver, [0.618, 0.906, 0], r, 0.0027, [0, pi / 2, 0])
for (let i = -7; i <= 7; i++) {
  const z = i * 0.01,
    dy = Math.sqrt(0.078 ** 2 - z * z)
  rod(silver, [0.617, 0.906 - dy, z], [0.617, 0.906 + dy, z], 0.0009, 5)
}
const visor = (u, v) => {
  const w = 2 * v - 1
  return [
    0.594 - u * 0.115 - 0.054 * w * w,
    0.948 + u * 0.29 - 0.038 * u ** 6 * w ** 6 - 0.047 * w * w,
    (0.156 - u * 0.047) * w,
  ]
}
surface(screen, 18, 24, visor)
pipe(
  silver,
  Array.from({ length: 21 }, (_, i) => visor(1, i / 20)),
  0.0025,
)
for (const j of [0, 1]) {
  pipe(black, [visor(0, j), visor(0.36, j), visor(0.62, j)], 0.004)
  pipe(silver, [visor(0.62, j), visor(0.85, j), visor(1, j)], 0.002)
}
box(black, [0.562, 1.022, 0], [0.012, 0.06, 0.184], 0.005, [0, 0, 0.36])

// Rear rack and hard case with wraparound lid seam.
for (const s of sides) {
  pipe(
    black,
    [
      [-0.541, 0.675, 0.122 * s],
      [-0.698, 0.818, 0.156 * s],
      [-0.956, 0.828, 0.166 * s],
      [-1, 0.833, 0],
    ],
    0.013,
  )
  rod(black, [-0.644, 0.61, 0.109 * s], [-0.959, 0.824, 0.123 * s], 0.012)
}
box(black, [-0.89, 0.837, 0], [0.353, 0.027, 0.404], 0.012)
const chest = [
  [-1.116, 1.03, 1.031, 0],
  [-1.105, 0.961, 1.108, 0.142],
  [-1.061, 0.887, 1.159, 0.215],
  [-0.975, 0.855, 1.185, 0.24],
  [-0.799, 0.855, 1.18, 0.242],
  [-0.71, 0.88, 1.153, 0.214],
  [-0.664, 0.943, 1.1, 0.167],
  [-0.65, 1.019, 1.022, 0],
]
loft(plastic, chest, 0.49)
box(black, [-0.883, 1.02, 0], [0.478, 0.058, 0.502], 0.027)
box(dark, [-0.883, 1.002, 0], [0.477, 0.012, 0.503], 0.005)
for (const s of sides) {
  pipe(
    red,
    [
      [-0.897, 0.864, s * 0.192],
      [-0.897, 0.912, s * 0.236],
      [-0.897, 1.022, s * 0.253],
      [-0.897, 1.125, s * 0.24],
      [-0.897, 1.171, s * 0.197],
      [-0.897, 1.185, 0],
    ],
    0.0034,
  )
  box(black, [-0.752, 1.006, s * 0.239], [0.061, 0.076, 0.025], 0.008)
  box(steel, [-0.752, 1.02, s * 0.254], [0.035, 0.014, 0.01], 0.004)
  // Canvas soft bags with contrasting piping, roll tops, cinches and buckles.
  const angle = [0, 0, -0.169]
  const bag = [-0.684, 0.643, s * 0.25]
  box(fabric, bag, [0.396, 0.431, 0.212], 0.089, angle)
  box(leather, [-0.667, 0.633, s * 0.325], [0.315, 0.339, 0.077], 0.036, angle)
  box(fabric, [-0.69, 0.837, s * 0.258], [0.399, 0.128, 0.196], 0.062, angle)
  pipe(
    black,
    [
      [-0.857, 0.775, s * 0.35],
      [-0.822, 0.848, s * 0.337],
      [-0.58, 0.79, s * 0.341],
      [-0.493, 0.777, s * 0.338],
      [-0.51, 0.6, s * 0.361],
      [-0.576, 0.467, s * 0.353],
      [-0.825, 0.502, s * 0.351],
      [-0.857, 0.775, s * 0.35],
    ],
    0.006,
  )
  for (const dx of [-0.117, 0.117]) {
    box(dark, [-0.673 + dx, 0.659 - dx * 0.15, s * 0.364], [0.024, 0.371, 0.013], 0.005, angle)
    box(black, [-0.661 + dx, 0.739 - dx * 0.15, s * 0.376], [0.044, 0.06, 0.018], 0.006, angle)
    box(steel, [-0.655 + dx, 0.737 - dx * 0.15, s * 0.382], [0.027, 0.022, 0.009], 0.003, angle)
    pipe(
      dark,
      [
        [-0.649 + dx, 0.799 - dx * 0.15, s * 0.372],
        [-0.664 + dx, 0.885 - dx * 0.15, s * 0.274],
        [-0.676 + dx, 0.902 - dx * 0.15, s * 0.149],
      ],
      0.012,
    )
  }
  lettering(silver, 'TOUR', [-0.672, 0.627, s * 0.367], 0.032, s, pi / 2 - 0.17)
}
box(fabric, [-0.555, 0.915, 0], [0.252, 0.178, 0.487], 0.081, [0, 0, -0.165])
for (const s of sides) {
  ring(black, [-0.557, 0.913, s * 0.14], 0.105, 0.012)
  pipe(
    black,
    [
      [-0.705, 0.841, s * 0.174],
      [-0.605, 1.015, s * 0.148],
      [-0.467, 0.982, s * 0.149],
      [-0.432, 0.808, s * 0.141],
    ],
    0.009,
  )
}
box(black, [-0.955, 0.762, 0], [0.126, 0.103, 0.168], 0.02)
box(red, [-1.02, 0.77, 0], [0.048, 0.078, 0.162], 0.015)
box(black, [-1.004, 0.582, 0], [0.028, 0.219, 0.174], 0.012, [0, 0, -0.39])
box(steel, [-1.022, 0.607, 0], [0.009, 0.083, 0.158], 0.004, [0, 0, -0.39])
rod(black, [-0.205, 0.291, -0.103], [-0.297, 0.012, -0.268], 0.011)
box(black, [-0.302, 0.012, -0.264], [0.072, 0.013, 0.046], 0.005)

// Merge by finish, retaining indexed normals for the small mechanical parts.
const model = new T.Group()
model.name = 'Suzuki GS 150 touring · photographic reconstruction'
let triangles = 0
for (const [material, parts] of layers) {
  if (!parts.length) continue
  const geometry = mergeGeometries(parts)
  const normals = geometry.getAttribute('normal')
  for (let i = 0; i < normals.count; i++) {
    const normal = new T.Vector3().fromBufferAttribute(normals, i)
    if (!normal.lengthSq()) normals.setXYZ(i, 0, 1, 0)
  }
  triangles += geometry.index.count / 3
  const mesh = new T.Mesh(geometry, material)
  mesh.name = material.name
  model.add(mesh)
}
// GLTFExporter only needs this browser API to turn the binary blob into bytes.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend()
    })
  }
}
const bytes = await new GLTFExporter().parseAsync(model, { binary: true })
const directory = new URL('../public/models/', import.meta.url)
await mkdir(directory, { recursive: true })
await writeFile(new URL('gs150-touring.glb', directory), new Uint8Array(bytes))
console.log({ triangles, bytes: bytes.byteLength, bounds: new T.Box3().setFromObject(model) })
