'use client'

import { useRef, useState, type PointerEvent } from 'react'
import { Expand, Minus, Plus, RotateCcw } from 'lucide-react'
import type { GarageDetail } from '@/lib/garage'
import type { Media } from '@/lib/model'
import { Photo } from './Photo'
import styles from './Garage.module.css'

type View = { zoom: number; x: number; y: number }
export type PhotoSelection = { part?: GarageDetail }
const full = { zoom: 1, x: 0.5, y: 0.5 }
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))

function crop({ zoom, x, y }: View) {
  const edge = 0.5 / zoom
  return { zoom, x: clamp(x, edge, 1 - edge), y: clamp(y, edge, 1 - edge) }
}

function transform({ zoom, x, y }: View) {
  return `translate3d(${50 - x * zoom * 100}%, ${50 - y * zoom * 100}%, 0) scale(${zoom})`
}

export function detailThumbnail({ x, y }: GarageDetail) {
  return transform(crop({ x: x / 100, y: y / 100, zoom: 3.35 }))
}

export default function GaragePhoto({
  cover,
  entries,
  selection,
  choose,
  expand,
  priority,
}: {
  cover: Media
  entries: GarageDetail[]
  selection: PhotoSelection
  choose: (e?: GarageDetail) => void
  expand?: () => void
  priority?: boolean
}) {
  const [manual, move] = useState<{ selection: PhotoSelection; view: View }>()
  const [source, setSource] = useState('')
  const ready = source === cover.src
  const drag = useRef<{ id: number; x: number; y: number; view: View } | null>(null)
  const selected = selection.part
  // A fresh selection recentres the lens even when the same thumbnail is tapped.
  const focus = selected ? crop({ x: selected.x / 100, y: selected.y / 100, zoom: 2.25 }) : full
  const view = manual?.selection === selection ? manual.view : focus
  const { zoom } = view

  function setView(next: View) {
    move({ selection, view: crop(next) })
  }
  function scale(by: number) {
    const next = clamp(zoom + by, 1, 3)
    setView({ ...(zoom === 1 && selected ? focus : view), zoom: next })
  }
  function pan(e: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (start?.id !== e.pointerId) return
    setView({
      zoom,
      x: start.view.x - (e.clientX - start.x) / e.currentTarget.clientWidth / zoom,
      y: start.view.y - (e.clientY - start.y) / e.currentTarget.clientHeight / zoom,
    })
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === e.pointerId) {
      drag.current = null
      delete e.currentTarget.dataset.dragging
    }
  }
  return (
    <>
      <div
        className={styles.plane}
        data-zoomed={ready && zoom > 1}
        onErrorCapture={() => setSource('')}
        onPointerDown={(e) => {
          if (!ready || zoom <= 1 || e.button !== 0 || !e.isPrimary) return
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, view }
          e.currentTarget.dataset.dragging = 'true'
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={pan}
        onLostPointerCapture={end}
      >
        <div className={styles.lens} style={{ transform: transform(view) }}>
          <Photo item={cover} priority={priority} onMeasure={() => setSource(cover.src)} />
        </div>
        {!ready && <p className={styles.unavailable}>Photograph unavailable</p>}
        {ready &&
          entries.map((part, i) => (
            <button
              key={part.id}
              className={styles.pin}
              data-label={part.title}
              style={{ left: part.x + '%', top: part.y + '%' }}
              aria-label={i + 1 + ' · ' + part.title}
              aria-pressed={selected?.id === part.id}
              onClick={() => {
                move(undefined)
                choose(part)
              }}
            >
              {i + 1}
            </button>
          ))}
      </div>
      {ready && (
        <div className={styles.tools} role="group" aria-label="Photo controls">
          {expand && (
            <button aria-label="Expand photograph" title="Expand photograph" onClick={expand}>
              <Expand />
            </button>
          )}
          <button
            aria-label="Zoom in"
            title="Zoom in"
            disabled={zoom >= 3}
            onClick={() => scale(0.5)}
          >
            <Plus />
          </button>
          <button
            aria-label="Zoom out"
            title="Zoom out"
            disabled={zoom <= 1}
            onClick={() => scale(-0.5)}
          >
            <Minus />
          </button>
          <button
            aria-label="Reset view"
            title="Reset view"
            disabled={zoom === 1 && !selected}
            onClick={() => {
              move(undefined)
              choose()
            }}
          >
            <RotateCcw />
          </button>
        </div>
      )}
    </>
  )
}
