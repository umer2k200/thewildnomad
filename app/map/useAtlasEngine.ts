import { useEffect, useRef, useState, type RefObject } from 'react'
import type {
  GeoJSONSource,
  Map as GL,
  StyleSpecification,
  RasterDEMSourceSpecification,
} from 'maplibre-gl'
import { type Chapter, type Point, type Ride } from '@/lib/model'
import { atlasLines, type Rect } from '@/lib/atlas'
import { geometry } from '@/lib/track'
import 'maplibre-gl/dist/maplibre-gl.css'

const dem: RasterDEMSourceSpecification = {
  type: 'raster-dem',
  tiles: [
    process.env.NEXT_PUBLIC_DEM ||
      'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  ],
  tileSize: 256,
  maxzoom: 14,
  encoding: 'terrarium',
}
const empty = { type: 'FeatureCollection' as const, features: [] }
const style: StyleSpecification = {
  version: 8,
  sources: {
    relief: dem,
    terrain: dem,
    satellite: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18,
    },
    network: { type: 'geojson', data: empty },
    active: { type: 'geojson', data: empty },
    progress: { type: 'geojson', data: empty },
  },
  layers: [
    { id: 'ground', type: 'background', paint: { 'background-color': '#242824' } },
    // Switch visibility instead of animating paint on a cached 3D terrain texture.
    { id: 'natural', type: 'raster', source: 'satellite' },
    {
      id: 'muted',
      type: 'raster',
      source: 'satellite',
      layout: { visibility: 'none' },
      paint: { 'raster-saturation': -0.72, 'raster-brightness-max': 0.45, 'raster-contrast': 0.05 },
    },
    {
      id: 'shade',
      type: 'hillshade',
      source: 'relief',
      layout: { visibility: 'none' },
      paint: {
        'hillshade-exaggeration': 0.58,
        'hillshade-shadow-color': '#060b0d',
        'hillshade-highlight-color': '#bbb29b',
        'hillshade-accent-color': '#22221f',
      },
    },
    {
      id: 'ink',
      type: 'line',
      source: 'network',
      paint: { 'line-color': '#0c0d0d', 'line-width': 5, 'line-opacity': 0.67 },
    },
    {
      id: 'recorded',
      type: 'line',
      source: 'network',
      filter: ['==', ['get', 'estimated'], false],
      paint: { 'line-color': '#e3daca', 'line-width': 2.5 },
    },
    {
      id: 'estimates',
      type: 'line',
      source: 'network',
      filter: ['==', ['get', 'estimated'], true],
      paint: { 'line-color': '#ffba85', 'line-width': 2.2, 'line-dasharray': [2.5, 1.4] },
    },
    {
      id: 'selection',
      type: 'line',
      source: 'active',
      filter: ['==', ['get', 'estimated'], false],
      paint: { 'line-color': '#ff752d', 'line-width': 4 },
    },
    {
      id: 'approximation',
      type: 'line',
      source: 'active',
      filter: ['==', ['get', 'estimated'], true],
      paint: { 'line-color': '#ff762c', 'line-width': 3.5, 'line-dasharray': [3, 1] },
    },
    {
      id: 'travelled',
      type: 'line',
      source: 'progress',
      paint: { 'line-color': '#ff762c', 'line-width': 4.5 },
    },
    { id: 'hit', type: 'line', source: 'network', paint: { 'line-width': 18, 'line-opacity': 0 } },
  ],
}
const duration = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 750)

export function useAtlasEngine(
  container: RefObject<HTMLDivElement | null>,
  rides: Ride[],
  choose: (r: Ride) => void,
  manual: () => void,
) {
  const [map, connect] = useState<GL>()
  const callbacks = useRef({ rides, choose, manual })
  useEffect(() => {
    callbacks.current = { rides, choose, manual }
  }, [rides, choose, manual])
  useEffect(() => {
    const target = container.current
    if (!target || !window.WebGL2RenderingContext) return
    let dead = false,
      instance: GL | undefined
    const unavailable = () => {
      if (!dead) connect(undefined)
    }
    import('maplibre-gl')
      .then(({ Map: MapGL }) => {
        if (dead) return
        const gl = new MapGL({
          container: target,
          style,
          center: [74, 34.2],
          zoom: 5.75,
          pitch: 28,
          maxPitch: 65,
          minZoom: 3,
          maxZoom: 17,
          attributionControl: false,
          renderWorldCopies: false,
          pixelRatio: Math.min(devicePixelRatio, 1.6),
        })
        instance = gl
        gl.on('webglcontextlost', unavailable)
        gl.on('error', (event) => {
          // A missing tile should not disable the other sources or the itinerary.
          if (!('sourceId' in event) && !('tile' in event)) unavailable()
        })
        gl.on('load', () => {
          if (dead) return
          gl.setTerrain({ source: 'terrain', exaggeration: 1.4 })
          connect(gl)
        })
        gl.on('webglcontextrestored', () => {
          if (!dead) connect(gl)
        })
        gl.on('click', 'hit', (event) => {
          const match = callbacks.current.rides.find(
            (r) => r.slug === event.features?.[0].properties?.slug,
          )
          if (match) callbacks.current.choose(match)
        })
        gl.on('mouseenter', 'hit', () => {
          gl.getCanvas().style.cursor = 'pointer'
        })
        gl.on('mouseleave', 'hit', () => {
          gl.getCanvas().style.cursor = ''
        })
        gl.on('movestart', (e) => {
          if (e.originalEvent) callbacks.current.manual()
        })
        gl.on('dragstart', () => callbacks.current.manual())
      })
      .catch(unavailable)
    return () => {
      dead = true
      instance?.remove()
    }
  }, [container])
  return map
}

export function useLayers(
  map: GL | undefined,
  rides: Ride[],
  active: Ride | undefined,
  lines: Point[][],
  playing: boolean,
) {
  useEffect(() => {
    if (!map) return
    const data = map.getSource<GeoJSONSource>('network')
    data?.setData(atlasLines(rides))
  }, [map, rides])
  useEffect(() => {
    if (!map) return
    map.getSource<GeoJSONSource>('active')?.setData(atlasLines(active && !playing ? [active] : []))
  }, [map, active, playing])
  useEffect(() => {
    if (!map) return
    map.getSource<GeoJSONSource>('progress')?.setData(geometry(lines))
  }, [map, lines])
}

export function useCamera(
  map: GL | undefined,
  area: Rect,
  points: Point[],
  stop: Chapter | undefined,
  reset: number,
) {
  const previous = useRef<{ map: GL; reset: number } | undefined>(undefined)
  useEffect(() => {
    if (!map || !points.length || !area.right) return
    map.resize()
    const bounds = map.getContainer()
    const w = area.right - area.left,
      h = area.bottom - area.top
    const x = Math.min(76, w * 0.17),
      y = Math.min(78, h * 0.16)
    const padding = {
      left: area.left + x,
      right: bounds.clientWidth - area.right + x,
      top: area.top + y,
      bottom: bounds.clientHeight - area.bottom + y,
    }
    const last = previous.current
    const ms = last?.map === map ? duration() : 0
    previous.current = { map, reset }
    if (stop?.stop && (!last || last.reset === reset)) {
      map.easeTo({
        center: [stop.stop.place.lon, stop.stop.place.lat],
        zoom: Math.max(9, map.getZoom()),
        duration: ms,
        padding,
      })
      return
    }
    let west = 180,
      east = -180,
      north = -90,
      south = 90
    for (const [lon, lat] of points) {
      west = Math.min(west, lon)
      east = Math.max(east, lon)
      north = Math.max(north, lat)
      south = Math.min(south, lat)
    }
    map.setPadding({ top: 0, left: 0, right: 0, bottom: 0 })
    map.fitBounds(
      [
        [west, south],
        [east, north],
      ],
      { padding, maxZoom: 10.5, duration: ms, bearing: 0, linear: true },
    )
  }, [map, area, points, stop, reset])
}
