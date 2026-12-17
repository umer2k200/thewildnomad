'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState, useCallback, useRef, type KeyboardEvent } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  RotateCcw,
  RotateCw,
  Minus,
  Plus,
  Box,
  Camera,
  X,
} from 'lucide-react'
import { Photo } from './Photo'
import GaragePhoto, { detailThumbnail, type PhotoSelection } from './GaragePhoto'
import { Prose } from './Media'
import { type Site, fmt, dated } from '@/lib/model'
import { touringModel, type GarageDetail } from '@/lib/garage'
import type { ModelControls } from './BikeModel'
import styles from './Garage.module.css'

const BikeModel = dynamic(() => import('./BikeModel'), { ssr: false })
const number = (n: number) => String(n).padStart(2, '0')

export default function Garage({
  bike,
  entries,
  summary,
  url,
  demo,
}: {
  bike: Site['bikes'][number]
  entries: GarageDetail[]
  summary?: string
  url?: string
  demo: boolean
}) {
  const [selection, select] = useState<PhotoSelection>({})
  const [expanded, expand] = useState(false)
  const [showModel, model] = useState(false)
  const [fallback, setFallback] = useState(false)
  const orbit = useRef<ModelControls>(null)
  const [loaded, ready] = useState(false)
  const [reset, change] = useState(0)
  const [near, view] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const entry = selection.part
  const index = entries.findIndex((e) => e.id === entry?.id) + 1
  const year = bike.name.match(/^\d{4}(?= )/)?.[0]
  const name = year ? bike.name.slice(5) : bike.name
  const profile = bike.cover?.id === 'gs150-touring'
  const illustration = demo && bike.cover?.src.startsWith('/demo/')
  const fail = useCallback(() => {
    model(false)
    setFallback(true)
    ready(false)
  }, [])
  const loadedModel = useCallback(() => ready(true), [])

  useEffect(() => {
    const read = () => select({ part: entries.find((e) => e.slug === location.hash.slice(1)) })
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [entries])
  useEffect(() => {
    if (!url || !box.current) return
    const io = new IntersectionObserver(([e]) => view(e.isIntersecting))
    io.observe(box.current)
    return () => io.disconnect()
  }, [url])
  useEffect(() => {
    if (near && showModel && !loaded) {
      const id = setTimeout(fail, 13000)
      return () => clearTimeout(id)
    }
  }, [near, showModel, loaded, fail])
  useEffect(() => {
    const row = strip.current
    const current = row?.querySelector<HTMLElement>('[aria-pressed=true]')
    if (row?.contains(document.activeElement)) current?.focus({ preventScroll: true })
    if (row && current && row.scrollWidth > row.clientWidth)
      row.scrollTo({
        left: current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
  }, [index])

  function choose(part?: GarageDetail) {
    const next = part?.slug ?? ''
    select({ part })
    const path = location.pathname + location.search + (next ? '#' + next : '')
    history.replaceState(history.state, '', path)
  }
  function step(by: number) {
    const count = entries.length + 1
    choose(entries[((index + by + count) % count) - 1])
  }
  function keys(e: KeyboardEvent) {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'Escape' && !expanded) choose()
    if (entries.length && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault()
      step(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  const controls = (
    <div className={styles.paging}>
      <button onClick={() => step(-1)} aria-label="Previous view">
        <ArrowLeft />
      </button>
      <span>
        {entry ? (
          <>
            {number(index)} <i>/</i> {number(entries.length)}
          </>
        ) : (
          'Overview'
        )}
      </span>
      <button onClick={() => step(1)} aria-label="Next view">
        <ArrowRight />
      </button>
    </div>
  )
  const in3D = showModel && near && loaded
  return (
    <section className={styles.garage} aria-label="The garage" onKeyDown={keys}>
      <div className={styles.hero} data-profile={profile}>
        <div className={styles.title} aria-live="polite">
          <p className={'eyebrow ' + styles.eyebrow}>
            The garage{' '}
            {year && (
              <>
                <i>/</i>
                <span>{year}</span>
              </>
            )}
          </p>
          <h1 className={entry ? 'sr-only' : styles.name} aria-label={bike.name}>
            {name === 'Suzuki GS 150' ? (
              <>
                Suzuki <span>GS 150</span>
              </>
            ) : (
              name
            )}
          </h1>
          {entry && (
            <div key={entry.id} className={styles.detailTitle}>
              <p className="micro">
                {number(index)} {entry.kind && ' / ' + entry.kind}
              </p>
              <h2>{entry.title}</h2>
            </div>
          )}
        </div>
        <div ref={box} className={'studio ' + styles.studio} data-model={in3D}>
          {url && showModel && near && (
            <div className={styles.model}>
              <BikeModel
                controls={orbit}
                entries={entries}
                selected={entry}
                url={url}
                reset={reset}
                choose={choose}
                ready={loadedModel}
                fail={fail}
              />
            </div>
          )}
          {!in3D &&
            (bike.cover ? (
              <GaragePhoto
                priority
                cover={bike.cover}
                entries={entries}
                selection={selection}
                choose={(part) => {
                  choose(part)
                  if (part)
                    requestAnimationFrame(() => back.current?.focus({ preventScroll: true }))
                }}
                expand={() => {
                  expand(true)
                  dialog.current?.showModal()
                }}
              />
            ) : (
              <div className={'contours ' + styles.missing} />
            ))}
          {in3D && (
            <div className={styles.tools} role="group" aria-label="3D controls">
              <button aria-label="Zoom in" onClick={() => orbit.current?.zoom(0.82)}>
                <Plus />
              </button>
              <button aria-label="Zoom out" onClick={() => orbit.current?.zoom(1.22)}>
                <Minus />
              </button>
              <button aria-label="Rotate bike" onClick={() => orbit.current?.rotate()}>
                <RotateCw />
              </button>
              <button
                aria-label="Reset view"
                title="Reset view"
                onClick={() => {
                  choose()
                  change((n) => n + 1)
                }}
              >
                <RotateCcw />
              </button>
            </div>
          )}
        </div>
        <div className={styles.copy}>
          <div key={entry?.id ?? 'overview'}>
            {entry ? (
              <>
                {entry.date && <p className={styles.date}>{dated(entry.date)}</p>}
                {entry.body && <Prose text={entry.body} />}
                {entry.reason && <blockquote>{entry.reason}</blockquote>}
                {entry.odometer != null && <p>Odometer · {fmt(entry.odometer / 1000)} km</p>}
                {entry.cost != null && <p>Ownership cost · PKR {fmt(entry.cost)}</p>}
                {entry.ride && (
                  <Link className={styles.ride} href={entry.ride.href}>
                    {entry.ride.title} <ArrowUpRight size={16} />
                  </Link>
                )}
              </>
            ) : (
              summary && <p>{summary}</p>
            )}
          </div>
          {illustration && <small>Demo illustration</small>}
          {in3D && (
            <small>
              {url === touringModel && 'Photo-based reconstruction · '}Drag to rotate · Pinch or
              scroll to zoom
            </small>
          )}
          {fallback && <small role="status">3D unavailable. Showing the photograph.</small>}
          <div className={styles.actions}>
            {!!entries.length && (
              <button
                ref={back}
                className={styles.action}
                onClick={() => choose(entry ? undefined : entries[0])}
              >
                {entry ? (
                  <>
                    <ArrowLeft /> Full bike
                  </>
                ) : (
                  <>
                    Explore the setup <ArrowRight />
                  </>
                )}
              </button>
            )}
            {url && (
              <button
                className={styles.toggle}
                onClick={() => {
                  if (!showModel && typeof WebGL2RenderingContext === 'undefined') return fail()
                  setFallback(false)
                  ready(false)
                  model(!showModel)
                }}
              >
                {showModel ? <Camera size={18} /> : <Box size={19} />}
                {in3D ? 'View photo' : showModel ? 'Loading 3D…' : 'View in 3D'}
              </button>
            )}
          </div>
        </div>
      </div>
      {!!entries.length && (
        <div className={styles.shelf}>
          {controls}
          <div className={styles.strip} ref={strip} role="group" aria-label="Bike details">
            {[undefined, ...entries].map((item, i) => {
              const preview = item?.cover ?? bike.cover
              const closeup = item && preview && preview.src === bike.cover?.src
              return (
                <button
                  key={item?.id ?? 'overview'}
                  onClick={() => choose(item)}
                  aria-pressed={i === index}
                  aria-label={item ? 'Inspect ' + item.title : 'Show full bike'}
                >
                  {preview?.kind === 'image' && (
                    <div className={styles.thumb} aria-hidden="true">
                      <div style={closeup ? { transform: detailThumbnail(item) } : undefined}>
                        <Photo item={preview} sizes="180px" />
                      </div>
                    </div>
                  )}
                  <span>{item?.title ?? 'Full bike'}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
      {entry?.cover && entry.cover.src !== bike.cover?.src && (
        <figure className={styles.record}>
          <Photo item={entry.cover} natural />
          <figcaption>{entry.cover.caption || entry.title}</figcaption>
        </figure>
      )}
      <dialog
        className={styles.lightbox}
        ref={dialog}
        aria-label={bike.name}
        onClose={() => expand(false)}
      >
        <div className={styles.bar}>
          <span aria-live="polite">{entry?.title ?? bike.name}</span>
          <button aria-label="Close photograph" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {expanded && bike.cover && (
          <div className={styles.large}>
            <GaragePhoto
              cover={bike.cover}
              entries={entries}
              selection={selection}
              choose={choose}
            />
          </div>
        )}
        {!!entries.length && controls}
      </dialog>
    </section>
  )
}
