'use client'

import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Crosshair, Minus, Plus, Mountain, RotateCw, Motorbike } from 'lucide-react'
import Link from 'next/link'
import { Photo } from '@/components/Photo'
import { drawn, frame, measure } from '@/lib/track'
import { project } from '@/lib/geo'
import { pinsFor, placeLabels, type Rect, type Pin } from '@/lib/atlas'
import type { Chapter, Ride, Plan, Point } from '@/lib/model'
import { useAtlasEngine, useCamera, useLayers } from './useAtlasEngine'

const empty: Point[][] = []
const initial: Rect = { left: 0, right: 0, top: 0, bottom: 0 }
const normal = { x: 0, y: 0, zoom: 1, focused: false }
type LocalView = typeof normal & { points: Point[]; stop?: Chapter }
type Props = {
  rides: Ride[]
  selected?: Ride
  stop?: Chapter
  highlight?: Ride
  plans: Plan[]
  replay?: Ride
  progress?: number
  follow: boolean
  manual: () => void
  choose: (r: Ride, c?: Chapter) => void
}

export default function AtlasMap({
  rides,
  selected,
  highlight,
  stop,
  plans,
  replay,
  progress,
  follow,
  manual,
  choose,
}: Props) {
  const canvas = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const [area, setArea] = useState(initial)
  const [flat, setFlat] = useState(false)
  const [mapStyle, setMapStyle] = useState<'satellite' | 'relief'>('satellite')
  const satellite = mapStyle === 'satellite'
  const [view, setLocal] = useState<LocalView>()
  const [reset, setReset] = useState(0)
  const [, update] = useState(0)
  const routes = useMemo(() => (selected ? [selected] : rides), [selected, rides])
  const engine = useAtlasEngine(canvas, routes, choose, manual)
  const pins = useMemo(
    () => pinsFor(rides, plans, selected, stop, highlight),
    [rides, plans, selected, stop, highlight],
  )
  const points = useMemo(() => {
    const route = routes.flatMap((r) => [
      ...drawn(r).flat(),
      ...(r.calls || []).map((p) => [p.lon, p.lat, null] as Point),
      ...r.chapters.flatMap((c) =>
        c.stop ? [[c.stop.place.lon, c.stop.place.lat, null] as Point] : [],
      ),
    ])
    return selected
      ? route
      : [...route, ...plans.map((p) => [p.place.lon, p.place.lat, null] as Point)]
  }, [selected, routes, plans])
  const local: LocalView =
    view?.points === points && view.stop === stop
      ? view
      : { ...normal, points, stop, focused: !!stop?.stop, zoom: stop?.stop ? 2 : 1 }
  const profile = useMemo(() => measure(replay?.track?.segments || empty), [replay])
  const scene = useMemo(
    () => (progress == null ? undefined : frame(profile, progress)),
    [profile, progress],
  )
  const active = selected || highlight
  useLayers(engine, routes, active, scene?.lines || empty, !!scene)
  useCamera(engine, area, points, stop, reset)

  useEffect(() => {
    const node = stage.current,
      inner = canvas.current
    if (!node || !inner) return
    const measure = () => {
      const a = node.getBoundingClientRect(),
        b = inner.getBoundingClientRect()
      setArea({
        left: a.left - b.left,
        top: a.top - b.top,
        right: a.right - b.left,
        bottom: a.bottom - b.top,
      })
    }
    const watch = new ResizeObserver(measure)
    watch.observe(node)
    watch.observe(inner)
    measure()
    return () => watch.disconnect()
  }, [])
  useEffect(() => {
    if (!engine) return
    let raf = 0
    function draw() {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0
          update((n) => n + 1)
        })
    }
    engine.on('move', draw)
    engine.on('idle', draw)
    // The initial camera fit can finish synchronously before these listeners attach.
    draw()
    return () => {
      engine.off('move', draw)
      engine.off('idle', draw)
      cancelAnimationFrame(raf)
    }
  }, [engine])
  useEffect(() => {
    if (!engine) return
    engine.setLayoutProperty('natural', 'visibility', satellite ? 'visible' : 'none')
    engine.setLayoutProperty('muted', 'visibility', satellite ? 'none' : 'visible')
    engine.setLayoutProperty('shade', 'visibility', satellite ? 'none' : 'visible')
  }, [engine, satellite])
  useEffect(() => {
    if (!engine || !follow || !scene?.p) return
    engine.jumpTo({
      center: [scene.p[0], scene.p[1]],
      zoom: Math.max(9, engine.getZoom()),
      padding: {
        left: area.left,
        right: engine.getContainer().clientWidth - area.right,
        top: area.top,
        bottom: engine.getContainer().clientHeight - area.bottom,
      },
    })
  }, [engine, follow, scene, area])

  const w = area.right - area.left,
    h = area.bottom - area.top
  const small = w < 520
  const xy = useMemo(() => project(points, w, h, Math.min(72, w * 0.19, h * 0.17)), [points, w, h])
  const localXY = (p: Point) => {
    const center =
      follow && scene?.p
        ? xy(scene.p)
        : local.focused && stop?.stop
          ? xy([stop.stop.place.lon, stop.stop.place.lat, null])
          : [w / 2, h / 2]
    const [x, y] = xy(p)
    return {
      x: area.left + w / 2 + local.x + (x - center[0]) * local.zoom,
      y: area.top + h / 2 + local.y + (y - center[1]) * local.zoom,
    }
  }
  function screen(p: Point) {
    return engine ? engine.project([p[0], p[1]]) : localXY(p)
  }
  const pinSizes = pins.map((p) => {
    const photo = !!p.image && !selected
    return {
      w: photo ? (small ? 79 : 115) : Math.min(170, p.name.length * 7 + 18),
      h: photo ? (small ? 55 : 81) : 24,
    }
  })
  const placements = placeLabels(
    pins.map((pin) => screen(pin.point)),
    pinSizes,
    area,
    small,
    !selected,
  )
  function zoom(by: number) {
    manual()
    if (engine)
      engine.zoomTo(engine.getZoom() + by, {
        around: engine.unproject([area.left + w / 2, area.top + h / 2]),
        duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280,
      })
    else
      setLocal({
        ...local,
        zoom: Math.min(10, Math.max(0.65, local.zoom * (by > 0 ? 1.45 : 1 / 1.45))),
      })
  }
  function resetView() {
    manual()
    setLocal({ ...normal, points, stop })
    setReset((n) => n + 1)
    if (engine) {
      engine.setTerrain({ source: 'terrain', exaggeration: 1.4 })
      engine.jumpTo({ pitch: 28, bearing: 0 })
      setFlat(false)
    }
  }
  function toggle() {
    manual()
    if (!engine) return
    engine.setTerrain(flat ? { source: 'terrain', exaggeration: 1.4 } : null)
    engine.setPitch(flat ? 35 : 0)
    setFlat(!flat)
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x,
      dy = e.clientY - drag.current.y
    drag.current = { x: e.clientX, y: e.clientY }
    setLocal({ ...local, x: local.x + dx, y: local.y + dy })
  }
  const line = (segment: Point[]) =>
    segment
      .map((p) => {
        const { x, y } = localXY(p)
        return x.toFixed(1) + ',' + y.toFixed(1)
      })
      .join(' ')
  const rider = scene?.p && screen(scene.p)
  const hasEstimates = routes.some((r) => !r.track?.segments.length && r.estimate?.segments.length)
  const hasTracks = routes.some((r) => r.track?.segments.length)
  function label(pin: Pin) {
    return (
      <>
        {pin.image && <Photo item={pin.image} sizes="120px" />}
        <span>{pin.name}</span>
      </>
    )
  }
  return (
    <>
      <div ref={canvas} className="terrain" style={{ visibility: engine ? 'visible' : 'hidden' }} />
      <div ref={stage} className="atlasBounds" aria-hidden="true" />
      {!engine && !!points.length && w > 0 && (
        <div
          className="atlasLocal contours"
          onPointerDown={(e) => {
            if (e.button !== 0) return
            manual()
            drag.current = { x: e.clientX, y: e.clientY }
            if (e.target === e.currentTarget) e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={move}
          onPointerCancel={() => (drag.current = null)}
          onPointerUp={() => (drag.current = null)}
          onPointerLeave={() => (drag.current = null)}
        >
          <svg role="img" aria-label="Route projection">
            {routes.map((r) => (
              <g key={r.id} onClick={() => choose(r)}>
                {drawn(r).map((l, i) => (
                  <polyline
                    key={i}
                    points={line(l)}
                    fill="none"
                    stroke={active === r ? '#ff762c' : '#efc29f'}
                    strokeWidth={active === r ? 3.5 : 2}
                    strokeDasharray={r.track?.segments.length ? undefined : '6 3'}
                  />
                ))}
              </g>
            ))}
            {scene?.lines.map((l, i) => (
              <polyline key={i} points={line(l)} fill="none" stroke="#ff762c" strokeWidth="4" />
            ))}
          </svg>
        </div>
      )}
      <div className="atlasShadow" aria-hidden="true" />
      {w > 0 && (
        <div className="mapPoints">
          <svg aria-hidden="true">
            {placements.map(
              (p, i) =>
                p?.label && (
                  <line key={pins[i].id} x1={p.x} y1={p.y} x2={p.label.x} y2={p.label.y} />
                ),
            )}
          </svg>
          {pins.map((p, i) => {
            const pos = placements[i]
            if (!pos) return null
            const text = pos.label
            const size = pinSizes[i]
            const props = {
              className:
                'atlasPin' +
                (text ? (p.image ? ' withImage' : ' withName') : ' justDot') +
                (p.active ? ' chosen' : '') +
                (p.plan ? ' future' : ''),
              style: {
                left: text?.left ?? pos.x - 10,
                top: text?.top ?? pos.y - 10,
                width: text ? size.w : 20,
                height: text ? size.h : 20,
              },
            }
            const body = (
              <>
                <i
                  style={{ left: text ? pos.x - text.left : 10, top: text ? pos.y - text.top : 10 }}
                />
                {text && label(p)}
              </>
            )
            if (p.plan)
              return (
                <Link
                  key={p.id}
                  {...props}
                  href={'/bucket-list#' + p.plan.slug}
                  aria-label={'Planned · ' + p.name}
                >
                  {body}
                </Link>
              )
            const ride = p.ride
            if (!ride)
              return (
                <span key={p.id} {...props}>
                  {body}
                </span>
              )
            return (
              <button
                key={p.id}
                {...props}
                aria-label={'Select ' + p.name}
                title={p.name}
                onClick={() => choose(ride, p.stop)}
              >
                {body}
              </button>
            )
          })}
          {rider && (
            <span
              className="rider"
              style={{
                position: 'absolute',
                left: rider.x,
                top: rider.y,
                transform:
                  'translate(-50%,-50%) rotate(' +
                  ((scene?.bearing || 0) - (engine?.getBearing() || 0)) +
                  'deg)',
              }}
            >
              <Motorbike size={21} />
            </span>
          )}
        </div>
      )}
      {!points.length && <p className="atlasEmpty">No public locations in this selection.</p>}
      {engine && (
        <div className="atlasStyle" role="group" aria-label="Map style">
          <button
            type="button"
            aria-label="Satellite imagery"
            aria-pressed={satellite}
            onClick={() => setMapStyle('satellite')}
          >
            Satellite
          </button>
          <button type="button" aria-pressed={!satellite} onClick={() => setMapStyle('relief')}>
            Relief
          </button>
        </div>
      )}
      <div className="atlasTools">
        {engine && (
          <button title="Switch dimensions" onClick={toggle}>
            {flat ? '3D' : '2D'}
          </button>
        )}
        <button aria-label="Zoom in" title="Zoom in" onClick={() => zoom(1)}>
          <Plus />
        </button>
        <button aria-label="Zoom out" title="Zoom out" onClick={() => zoom(-1)}>
          <Minus />
        </button>
        {engine && (
          <>
            <button
              aria-label="Rotate"
              title="Rotate"
              onClick={() => {
                manual()
                engine.setBearing(engine.getBearing() + 30)
              }}
            >
              <RotateCw />
            </button>
            <button
              aria-label="Tilt"
              title="Tilt"
              disabled={flat}
              onClick={() => {
                manual()
                engine.setPitch((engine.getPitch() + 15) % 70)
              }}
            >
              <Mountain />
            </button>
          </>
        )}
        <button aria-label="Reset view" title="Reset view" onClick={resetView}>
          <Crosshair />
        </button>
      </div>
      <div className="mapKey">
        {hasEstimates && (
          <span>
            <i />
            Estimated routes
          </span>
        )}
        {hasTracks && (
          <span>
            <i className="solid" />
            GPS tracks
          </span>
        )}
        {!selected && !!plans.length && (
          <span>
            <i className="plannedPlace" />
            Planned
          </span>
        )}
      </div>
      {engine ? (
        <a
          className="credit"
          href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md"
          target="_blank"
          rel="noreferrer"
        >
          Satellite © Esri · Terrain © Mapzen
        </a>
      ) : (
        <small className="credit">2D · Local projection</small>
      )}
    </>
  )
}
