'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Map as GL, GeoJSONSource, Marker } from 'maplibre-gl'
import { Crosshair, RotateCw, Mountain, Motorbike, Plus, Minus } from 'lucide-react'
import type { Chapter, Ride, Plan, Point } from '@/lib/model'
import { project } from '@/lib/geo'
import { geometry, frame, measure, drawn } from '@/lib/track'
import 'maplibre-gl/dist/maplibre-gl.css'
import { createPortal } from 'react-dom'
import Link from 'next/link'

type Props = {
  rides: Ride[]
  selected?: Ride
  stop?: Chapter
  plans?: Plan[]
  progress?: number
  follow?: boolean
  embedded?: boolean
  overview?: boolean
  choose?: (r: Ride, c?: Chapter) => void
  manual?: () => void
}
const nothing: Plan[] = []
const blank: Point[][] = []
const dem = {
  type: 'raster-dem' as const,
  tiles: [
    process.env.NEXT_PUBLIC_DEM ||
      'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  ],
  tileSize: 256,
  maxzoom: 14,
  encoding: 'terrarium' as const,
}
const source = (segments: Point[][]) => ({ type: 'geojson' as const, data: geometry(segments) })
function smooth(lines: Point[][]) {
  return lines.map((line) => {
    const out: Point[] = []
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      for (let s = 0; s < 28; s++) {
        const t = s / 28
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, null])
      }
    }
    if (line.length) out.push(line[line.length - 1])
    return out
  })
}
function originName(p: Point) {
  const near = (lon: number, lat: number) => Math.hypot(p[0] - lon, p[1] - lat) < 0.45
  if (near(74.34, 31.55)) return 'Lahore'
  if (near(73.03, 33.6)) return 'Rawalpindi'
  return ''
}
type Pin = { key: string; x: number; y: number; content: React.ReactNode }
type Backend = { map: GL; marker: typeof Marker; reset: () => void }

// MapLibre resolves collisions for symbol layers, but not HTML controls.
// Measure all labels together before writing any visibility changes. Preserve
// their dimensions so a zoom, rotation or resize can bring them back.
function placePins(root: HTMLElement) {
  const bounds = root.getBoundingClientRect()
  const labels = Array.from(root.querySelectorAll<HTMLElement>('.pin')).map((el) => ({
    el,
    rect: el.getBoundingClientRect(),
    priority: el.matches(':focus, .active') ? 3 : el.matches('button') ? 2 : 1,
  }))
  const occupied = Array.from(root.querySelectorAll('.tools, .credit'), (el) =>
    el.getBoundingClientRect(),
  )
  for (const { el, rect } of labels.sort((a, b) => b.priority - a.priority)) {
    const outside =
      rect.left < bounds.left ||
      rect.right > bounds.right ||
      rect.top < bounds.top ||
      rect.bottom > bounds.bottom
    const overlaps = occupied.some(
      (r) =>
        rect.left < r.right + 5 &&
        rect.right > r.left - 5 &&
        rect.top < r.bottom + 5 &&
        rect.bottom > r.top - 5,
    )
    const hidden = (outside || overlaps) && !el.matches(':focus')
    if (!hidden) occupied.push(rect)
    el.style.visibility = hidden ? 'hidden' : ''
  }
}

function GeoPin({ engine, pin, bearing }: { engine: Backend; pin: Pin; bearing?: number }) {
  const [el] = useState(() => document.createElement('div'))
  const directional = bearing != null
  const marker = useRef<Marker | null>(null)
  useEffect(() => {
    const m = new engine.marker({
      element: el,
      rotationAlignment: directional ? 'map' : 'viewport',
    })
    marker.current = m
    return () => {
      m.remove()
    }
  }, [engine, el, directional])
  useEffect(() => {
    const m = marker.current!
    m.setLngLat([pin.x, pin.y]).setRotation(bearing || 0)
    if (!el.parentElement) m.addTo(engine.map)
    el.removeAttribute('role')
    el.removeAttribute('aria-label')
    el.removeAttribute('tabindex')
  }, [pin.x, pin.y, bearing, engine, el])
  return createPortal(pin.content, el)
}

export default function RouteMap({
  rides,
  selected,
  plans = nothing,
  stop,
  progress,
  follow = false,
  embedded = false,
  overview = false,
  choose,
  manual,
}: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [engine, setEngine] = useState<Backend>()
  const [near, setNear] = useState(false)
  const [flat, setFlat] = useState(false)
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(1)
  const routes = selected?.track?.segments || blank
  const profile = useMemo(() => measure(routes), [routes])
  const scene = useMemo(() => frame(profile, progress ?? profile.total), [profile, progress])
  const points = useMemo(() => {
    const data = (!selected || overview ? rides : [selected]).flatMap((r) => [
      ...drawn(r).flat(),
      ...r.chapters.flatMap((c) =>
        c.stop ? [[c.stop.place.lon, c.stop.place.lat, null] as Point] : [],
      ),
    ])
    if (!selected || overview || !data.length)
      plans.forEach((b) => data.push([b.place.lon, b.place.lat, null]))
    return data
  }, [selected, overview, rides, plans])
  const handlers = useRef({ manual, choose })
  const currentMap = useRef<GL | undefined>(undefined)
  const hasPoints = points.length > 0
  useEffect(() => {
    handlers.current = { manual, choose }
  }, [manual, choose])
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '60px' })
    io.observe(box.current!)
    return () => io.disconnect()
  }, [hasPoints])
  useEffect(() => {
    if (!near || failed || !points.length) return
    let dead = false,
      map: GL | undefined
    const fail = () => {
      if (!dead) setFailed(true)
    }
    const timer = setTimeout(fail, 14000)
    import('maplibre-gl')
      .then((lib) => {
        if (dead) return
        if (!window.WebGL2RenderingContext) {
          fail()
          return
        }
        const bounds = new lib.LngLatBounds()
        points.forEach(([x, y]) => bounds.extend([x, y]))
        const pad = Math.min(85, box.current!.clientWidth * 0.2, box.current!.clientHeight * 0.22)
        const params = {
          padding: {
            top: pad,
            left: pad,
            right: pad,
            bottom:
              embedded || !routes.length ? pad : Math.min(box.current!.clientHeight * 0.39, 205),
          },
          maxZoom: 10,
          duration: 0,
        }
        const mapInstance = new lib.Map({
          container: box.current!,
          bounds,
          fitBoundsOptions: params,
          attributionControl: false,
          cooperativeGestures: embedded,
          scrollZoom: !embedded,
          maxPitch: 72,
          pixelRatio: Math.min(window.devicePixelRatio, 1.6),
          style: {
            version: 8,
            sources: {
              terrain: dem,
              relief: dem,
              satellite: {
                type: 'raster',
                tiles: [
                  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
                ],
                tileSize: 256,
                maxzoom: 18,
              },
              routes: {
                type: 'geojson',
                data: {
                  type: 'FeatureCollection',
                  features: rides.map((r) => ({
                    type: 'Feature',
                    properties: { slug: r.slug, estimated: r.track ? 0 : 1 },
                    geometry: geometry(
                      r.track?.segments || (embedded ? smooth(r.estimate?.segments || []) : []),
                    ),
                  })),
                },
              },
              visited: source(routes),
            },
            layers: [
              { id: 'night', type: 'background', paint: { 'background-color': '#1c2420' } },
              { id: 'satellite', type: 'raster', source: 'satellite' },
              {
                id: 'routes',
                type: 'line',
                source: 'routes',
                filter: ['==', ['get', 'estimated'], 0],
                paint: { 'line-width': 4, 'line-color': '#cec6af', 'line-opacity': 0.66 },
              },
              {
                id: 'estimates',
                type: 'line',
                source: 'routes',
                filter: ['==', ['get', 'estimated'], 1],
                paint: embedded
                  ? { 'line-color': '#1a120c', 'line-width': 8, 'line-opacity': 0.9 }
                  : {
                      'line-color': '#ff762c',
                      'line-width': 2,
                      'line-dasharray': [1.4, 1.8],
                      'line-opacity': ['interpolate', ['linear'], ['zoom'], 8, 0.95, 10.5, 0],
                    },
                layout: { 'line-cap': 'round', 'line-join': 'round' },
              },
              {
                id: 'ride',
                type: 'line',
                source: 'visited',
                paint: { 'line-color': '#ff762c', 'line-width': embedded ? 4 : 5 },
                layout: { 'line-cap': 'round', 'line-join': 'round' },
              },
              {
                id: 'hit',
                type: 'line',
                source: 'routes',
                paint: { 'line-width': 22, 'line-opacity': 0 },
              },
            ],
          },
        })
        map = mapInstance
        currentMap.current = map
        const reset = () => {
          mapInstance.fitBounds(bounds, params)
          mapInstance.setPitch(40)
        }
        map.on('error', fail)
        const resize = new ResizeObserver(() => mapInstance.resize())
        resize.observe(box.current!)
        map.once('remove', () => resize.disconnect())
        map.on('webglcontextlost', fail)
        map.on('load', () => {
          if (dead) return
          clearTimeout(timer)
          mapInstance.setTerrain({ source: 'terrain', exaggeration: 1.45 })
          reset()
          setEngine({ map: mapInstance, marker: lib.Marker, reset })
          setFlat(false)
        })
        map.on('click', 'hit', (e) => {
          const r = rides.find((r) => r.slug === e.features?.[0].properties?.slug)
          if (r) handlers.current.choose?.(r)
        })
        map.on('movestart', (e) => {
          if (e.originalEvent) handlers.current.manual?.()
        })
        map.on('dragstart', () => handlers.current.manual?.())
        map.on('mouseenter', 'hit', () => {
          mapInstance.getCanvas().style.cursor = 'pointer'
        })
        map.on('mouseleave', 'hit', () => {
          mapInstance.getCanvas().style.cursor = ''
        })
      })
      .catch(fail)
    return () => {
      dead = true
      clearTimeout(timer)
      currentMap.current = undefined
      setEngine(undefined)
      map?.remove()
    }
  }, [near, points, routes, rides, failed, embedded])
  useEffect(() => {
    const journey = embedded && selected?.estimate && !selected.track
    if (!engine || !stop?.stop || journey || engine.map !== currentMap.current) return
    engine.map.easeTo({
      center: [stop.stop.place.lon, stop.stop.place.lat],
      zoom: Math.min(8.2, Math.max(engine.map.getZoom(), 6)),
      duration: 500,
    })
  }, [engine, stop, embedded, selected])
  useEffect(() => {
    const lines = selected?.track ? undefined : selected?.estimate?.segments
    if (!engine || !embedded || !lines?.length || engine.map !== currentMap.current) return
    const profile = measure(smooth(lines))
    const visited = engine.map.getSource('visited') as GeoJSONSource | undefined
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      visited?.setData(geometry(profile.parts.map((part) => part.map((n) => n.p))))
      return
    }
    let raf = 0
    const started = performance.now()
    const draw = (now: number) => {
      const t = Math.min(1, (now - started) / 3200)
      const eased = 1 - (1 - t) ** 3
      visited?.setData(geometry(frame(profile, profile.total * eased).lines))
      if (t < 1) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [engine, embedded, selected])
  useEffect(() => {
    if (!engine || failed || engine.map !== currentMap.current) return
    if (embedded && selected?.estimate && !selected.track) return
    const data = engine.map.getSource('visited') as GeoJSONSource | undefined
    data?.setData(geometry(scene.lines))
    if (follow && scene.p)
      engine.map.jumpTo({
        center: [scene.p[0], scene.p[1]],
        zoom: Math.max(10, engine.map.getZoom()),
      })
  }, [engine, scene, follow, failed, embedded, selected])
  useEffect(() => {
    const root = box.current?.parentElement
    if (!root || !hasPoints) return
    let raf = 0
    const queue = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0
          placePins(root)
        })
    }
    const map = near && !failed ? engine?.map : undefined
    const observer = new ResizeObserver(queue)
    observer.observe(root)
    map?.on('move', queue)
    map?.on('idle', queue)
    document.fonts.addEventListener('loadingdone', queue)
    queue()
    return () => {
      document.fonts.removeEventListener('loadingdone', queue)
      observer.disconnect()
      map?.off('move', queue)
      map?.off('idle', queue)
      cancelAnimationFrame(raf)
    }
  }, [engine, failed, near, hasPoints, rides, stop, zoom, plans, selected])
  const action = useCallback(
    (fn: (m: GL) => void) => {
      if (engine) {
        manual?.()
        fn(engine.map)
      }
    },
    [engine, manual],
  )
  if (!points.length)
    return (
      <div className="routeMap contours" ref={box}>
        <p className="emptyRoute">No public locations in this selection.</p>
      </div>
    )
  const depart =
    embedded && selected?.estimate && !selected.track
      ? selected.estimate.segments[0]?.[0]
      : undefined
  const departLabel = selected?.origin || (depart ? originName(depart) : '')
  const pins: Pin[] = rides.flatMap((r) => {
    const seen = new Set<string>()
    return r.chapters
      .flatMap((c) => {
        if (!c.stop || seen.has(c.stop.place.id)) return []
        seen.add(c.stop.place.id)
        const active = stop?.stop?.place.id === c.stop.place.id && selected === r
        return [
          {
            key: r.id + c.stop.place.id,
            x: c.stop.place.lon,
            y: c.stop.place.lat,
            content: (
              <button
                className={
                  'pin ' + (active ? 'active' : '') + (selected && r !== selected ? ' dim' : '')
                }
                onClick={() => {
                  if (choose) choose(r, c)
                  else location.hash = c.slug
                }}
                aria-label={'Select ' + c.stop!.place.name}
              >
                <span />
                {c.stop!.place.name}
              </button>
            ),
          },
        ]
      })
      .concat(
        (r.calls || []).flatMap((place) => {
          if (seen.has(place.id)) return []
          seen.add(place.id)
          return [
            {
              key: r.id + place.id,
              x: place.lon,
              y: place.lat,
              content: (
                <span className={'pin ' + (selected && r !== selected ? ' dim' : '')}>
                  <span />
                  {place.name}
                </span>
              ),
            },
          ]
        }),
      )
  })
  for (const b of plans)
    pins.push({
      key: b.id,
      x: b.place.lon,
      y: b.place.lat,
      content: (
        <Link href={'/bucket-list#' + b.slug} className="pin planned">
          <span />
          {b.place.name}
        </Link>
      ),
    })
  if (depart && departLabel)
    pins.unshift({
      key: 'origin',
      x: depart[0],
      y: depart[1],
      content: (
        <span className="pin">
          <span />
          {departLabel}
        </span>
      ),
    })
  if (scene.p && progress != null)
    pins.push({
      key: 'rider',
      x: scene.p[0],
      y: scene.p[1],
      content: (
        <div className="rider">
          <Motorbike size={21} />
        </div>
      ),
    })
  const xy = project(points, 640, 440, 90)
  const line = (p: Point[]) => p.map((v) => xy(v).join(',')).join(' ')
  const ready = engine && near && !failed
  return (
    <div className={'routeMap contours ' + (!embedded && profile.total ? 'hasReplay' : '')}>
      <div className="gl" ref={box} style={{ visibility: ready ? 'visible' : 'hidden' }} />
      {ready ? (
        pins.map((pin) => (
          <GeoPin
            key={pin.key}
            pin={pin}
            bearing={pin.key === 'rider' ? scene.bearing : undefined}
            engine={engine}
          />
        ))
      ) : (
        <>
          <div className="vector" style={{ transform: 'scale(' + zoom + ')' }}>
            <svg
              viewBox="0 0 640 440"
              preserveAspectRatio="none"
              role="img"
              aria-label="Route projection"
            >
              {rides.map((r) => (
                <g key={r.id} onClick={() => choose?.(r)}>
                  {drawn(r).map((p, i) => (
                    <polyline
                      key={i}
                      points={line(p)}
                      fill="none"
                      stroke={r.track ? '#bbb7aa' : '#ff762c'}
                      strokeWidth={r.track ? 4 : 2}
                      strokeDasharray={r.track ? undefined : '7 7'}
                    />
                  ))}
                </g>
              ))}
              {scene.lines.map((p, i) => (
                <polyline key={i} points={line(p)} fill="none" stroke="#ff762c" strokeWidth="5" />
              ))}
            </svg>
            {points.length > 0 &&
              pins.map((pin) => {
                const [x, y] = xy([pin.x, pin.y, null])
                return (
                  <div
                    key={pin.key}
                    style={{
                      position: 'absolute',
                      left: x / 6.4 + '%',
                      top: y / 4.4 + '%',
                      transform:
                        'translate(-50%,-50%) rotate(' +
                        (pin.key === 'rider' ? scene.bearing : 0) +
                        'deg)',
                    }}
                  >
                    {pin.content}
                  </div>
                )
              })}
          </div>
          <small className="credit">2D · Local projection</small>
        </>
      )}
      {ready && (
        <a
          className="credit"
          href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md"
          target="_blank"
          rel="noreferrer"
        >
          Satellite © Esri · Terrain © Mapzen
        </a>
      )}
      <div className="tools">
        {ready && (
          <button
            onClick={() =>
              action((m) => {
                m.setTerrain(flat ? { source: 'terrain', exaggeration: 1.45 } : null)
                m.setPitch(flat ? 48 : 0)
                setFlat(!flat)
              })
            }
          >
            {flat ? '3D' : '2D'}
          </button>
        )}
        {[1, -1].map((n) => (
          <button
            key={n}
            aria-label={n === 1 ? 'Zoom in' : 'Zoom out'}
            onClick={() =>
              ready
                ? action((m) => m.setZoom(m.getZoom() + n))
                : setZoom((z) => Math.min(4, Math.max(1, z + 0.4 * n)))
            }
          >
            {n === 1 ? <Plus /> : <Minus />}
          </button>
        ))}
        {ready && (
          <>
            <button
              aria-label="Rotate"
              onClick={() => action((m) => m.setBearing(m.getBearing() + 30))}
            >
              <RotateCw />
            </button>
            <button
              aria-label="Tilt"
              onClick={() =>
                action((m) => {
                  m.setPitch((m.getPitch() + 15) % 75)
                })
              }
            >
              <Mountain />
            </button>
          </>
        )}
        <button
          aria-label="Reset view"
          onClick={() => {
            setZoom(1)
            action(() => {
              engine!.reset()
              setFlat(false)
              engine!.map.setTerrain({ source: 'terrain', exaggeration: 1.45 })
            })
          }}
        >
          <Crosshair />
        </button>
      </div>
    </div>
  )
}
