'use client'
import dynamic from 'next/dynamic'
import { useEffect, useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import { Plus, Minus, RotateCcw } from 'lucide-react'
import { Photo } from './Photo'
import { Prose } from './Media'
import { type Entry, type Site, fmt, dated, rideLink } from '@/lib/model'
const BikeModel = dynamic(() => import('./BikeModel'), { ssr: false })

export default function Garage({
  bike,
  entries,
  rides,
  url,
  demo,
}: {
  bike: Site['bikes'][number]
  entries: Entry[]
  rides: Site['rides']
  url?: string
  demo: boolean
}) {
  const [entry, set] = useState(entries[0]),
    [zoom, scale] = useState(1),
    [show, model] = useState(!!url),
    [loaded, ready] = useState(false),
    [reset, change] = useState(0),
    [near, view] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const fail = useCallback(() => {
    model(false)
    ready(false)
  }, [])
  const loadedModel = useCallback(() => ready(true), [])
  useEffect(() => {
    const read = () => {
      const e = entries.find((x) => '#' + x.slug === location.hash)
      if (e) set(e)
    }
    read()
    window.addEventListener('hashchange', read)
    const io = new IntersectionObserver(([e]) => view(e.isIntersecting))
    io.observe(box.current!)
    return () => {
      window.removeEventListener('hashchange', read)
      io.disconnect()
    }
  }, [entries])
  useEffect(() => {
    if (near && show && !loaded) {
      const id = setTimeout(fail, 13000)
      return () => clearTimeout(id)
    }
  }, [near, show, loaded, fail])
  function choose(e: Entry) {
    set(e)
    history.replaceState(history.state, '', '#' + e.slug)
  }
  const ride = rides.find((r) => r.id === entry?.rideId)
  return (
    <>
      <div className="studio" ref={box}>
        {url && show && near && (
          <BikeModel
            entries={entries}
            selected={entry}
            url={url}
            reset={reset}
            choose={choose}
            ready={loadedModel}
            fail={fail}
          />
        )}
        {(!near || !loaded || !show) && (
          <div
            className="bikePhoto"
            style={{
              transform: 'scale(' + zoom + ')',
              transformOrigin:
                zoom === 1 ? 'center' : (entry?.x ?? 50) + '% ' + (entry?.y ?? 50) + '%',
            }}
          >
            <Photo item={bike.cover} priority />
            {bike.cover &&
              entries.map((e, i) => (
                <button
                  key={e.id}
                  aria-label={e.title}
                  aria-pressed={e === entry}
                  className="hotspot"
                  style={{ left: e.x + '%', top: e.y + '%' }}
                  onClick={() => choose(e)}
                >
                  {i + 1}
                </button>
              ))}
          </div>
        )}
        <div className="tools">
          {!loaded && (
            <>
              <button aria-label="Zoom in" onClick={() => scale(Math.min(zoom + 0.25, 2))}>
                <Plus />
              </button>
              <button aria-label="Zoom out" onClick={() => scale(Math.max(zoom - 0.25, 1))}>
                <Minus />
              </button>
            </>
          )}
          <button
            aria-label="Reset view"
            onClick={() => {
              scale(1)
              change((n) => n + 1)
            }}
          >
            <RotateCcw />
          </button>
        </div>
      </div>
      <div className="flex justify-between mt-3 gap-4">
        <p className="small">
          {demo
            ? 'Studio illustration · The owner’s photographs and model are pending.'
            : loaded
              ? 'Drag to orbit · Pinch or scroll to zoom'
              : 'Photographic view'}
        </p>
        {url && (
          <button
            className="textlink"
            onClick={() => {
              ready(false)
              model(!show)
            }}
          >
            {show ? 'Photo' : '3D'}
          </button>
        )}
      </div>
      {entry && (
        <section className="split">
          <div>
            <p className="eyebrow">Parts and records</p>
            {entries.map((e, i) => (
              <button
                key={e.id}
                className="part"
                aria-pressed={e === entry}
                onClick={() => choose(e)}
              >
                <span className="micro">
                  {String(i + 1).padStart(2, '0')} / {e.kind}
                </span>{' '}
                {e.title}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <Photo item={entry.cover} sizes="45vw" />
            <p className="micro mt-6">{dated(entry.date)}</p>
            <h3>{entry.title}</h3>
            <Prose text={entry.body} />
            {entry.reason && <blockquote>{entry.reason}</blockquote>}
            {entry.odometer != null && <p>Odometer · {fmt(entry.odometer / 1000)} km</p>}
            {entry.cost != null && <p>Ownership cost · PKR {fmt(entry.cost)}</p>}
            {ride && (
              <Link className="textlink" href={rideLink(ride)}>
                {ride.title} ↗
              </Link>
            )}
          </div>
        </section>
      )}
    </>
  )
}
