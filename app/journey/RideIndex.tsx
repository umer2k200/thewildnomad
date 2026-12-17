'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronDown, List, Search, X } from 'lucide-react'
import { Photo } from '@/components/Photo'
import { unique } from '@/lib/model'
import { indexRides, type Moment, type RideFilters } from '@/lib/journey'
import { jumpTo } from './motion'
import styles from './index.module.css'

function openIndex() {
  const url = new URL(location.href)
  url.searchParams.set('view', 'rides')
  history.pushState({ journeyIndex: true }, '', url)
}

export function BrowseRides({ total }: { total?: number }) {
  const compact = total == null
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-controls="ride-index"
      aria-label={compact ? 'Browse rides' : undefined}
      className={compact ? styles.compact : 'btn ' + styles.browse}
      onClick={openIndex}
    >
      {compact ? <span>Ride index</span> : 'Browse ' + total + (total === 1 ? ' ride' : ' rides')}{' '}
      <List size={18} />
    </button>
  )
}

export function JourneyActions({ total, start }: { total: number; start?: string }) {
  return (
    <div className={styles.paths}>
      {total > 0 && <BrowseRides total={total} />}
      {start && (
        <a href={'#y' + start} onClick={(e) => jumpTo(e, 'y' + start)}>
          Start in {start} <ArrowDown size={18} />
        </a>
      )}
    </div>
  )
}

function dismiss() {
  // A directly shared or redirected URL has no preceding timeline entry to go back to.
  if (history.state?.journeyIndex) {
    history.back()
    return
  }
  const url = new URL(location.href)
  for (const key of ['view', 'year', 'region', 'q', 'order']) url.searchParams.delete(key)
  history.replaceState(null, '', url)
}

type Props = { moments: Moment[]; span?: string }

export function RideIndex(props: Props) {
  const params = useSearchParams()
  if (params.get('view') !== 'rides') return null
  return (
    <Drawer
      {...props}
      initial={{
        q: params.get('q') || '',
        year: params.get('year') || '',
        region: params.get('region') || '',
        oldest: params.get('order') === 'oldest',
      }}
    />
  )
}

function Drawer({ moments, span, initial }: Props & { initial: RideFilters }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const [filters, setFilters] = useState(initial)
  const rides = moments.filter((m) => m.kind === 'ride')
  const years = unique(rides.map((m) => m.year)).reverse()
  const regions = unique(rides.map((m) => m.region)).sort()
  const list = indexRides(rides, filters)
  const filtered = !!(filters.q || filters.region || filters.year)

  useLayoutEffect(() => {
    const el = dialog.current
    if (!el) return
    const opener = document.activeElement
    const y = window.scrollY
    el.showModal()
    return () => {
      el.close()
      // Navigating back to a timeline hash can move focus to the article
      // after the dialog has closed. Keep the reader at the original control.
      if (!(opener instanceof HTMLButtonElement) || opener.getAttribute('aria-controls') !== el.id)
        return
      requestAnimationFrame(() => {
        if (
          location.pathname !== '/journey' ||
          !opener.isConnected ||
          document.querySelector('dialog[open]')
        )
          return
        window.scrollTo({ top: y, behavior: 'instant' })
        opener.focus({ preventScroll: true })
      })
    }
  }, [])

  function change(values: Partial<RideFilters>) {
    const next = { ...filters, ...values }
    setFilters(next)
    if (results.current) results.current.scrollTop = 0
    const url = new URL(location.href)
    for (const [key, value] of Object.entries({
      year: next.year,
      region: next.region,
      q: next.q,
      order: next.oldest ? 'oldest' : '',
    })) {
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    history.replaceState({ journeyIndex: history.state?.journeyIndex }, '', url)
  }
  return (
    <dialog
      id="ride-index"
      className={styles.drawer}
      ref={dialog}
      aria-labelledby="ride-index-title"
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === dialog.current) dismiss()
      }}
    >
      <div className={styles.sheet}>
        <header>
          <p className="eyebrow">
            My journey{' '}
            {span && (
              <>
                <span>/</span>
                {span}
              </>
            )}
          </p>
          <button aria-label="Close ride index" onClick={dismiss}>
            <X size={24} />
          </button>
        </header>
        <h2 id="ride-index-title">Ride index</h2>
        <label className={styles.search}>
          <Search size={19} />
          <input
            type="search"
            aria-label="Find a destination"
            placeholder="Find a destination"
            value={filters.q}
            onChange={(e) => change({ q: e.target.value })}
          />
        </label>
        <div className={styles.filters}>
          {(['year', 'region'] as const).map((key) => {
            const options = key === 'year' ? years : regions
            return (
              <label key={key}>
                <select
                  aria-label={key === 'year' ? 'Year' : 'Region'}
                  value={filters[key]}
                  onChange={(e) => change({ [key]: e.target.value })}
                >
                  <option value="">All {key}s</option>
                  {filters[key] && !options.includes(filters[key]) && (
                    <option>{filters[key]}</option>
                  )}
                  {options.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </label>
            )
          })}
        </div>
        <div className={styles.summary}>
          <span className="micro" role="status">
            {list.length} {list.length === 1 ? 'ride' : 'rides'}
          </span>
          {filtered && (
            <button
              onClick={() => change({ q: '', year: '', region: '' })}
              aria-label="Clear filters"
            >
              Clear
            </button>
          )}
          <button className="micro" onClick={() => change({ oldest: !filters.oldest })}>
            {filters.oldest ? (
              <>
                Oldest first <ArrowUp />
              </>
            ) : (
              <>
                Newest first <ArrowDown />
              </>
            )}
          </button>
        </div>
        <div ref={results} className={styles.results}>
          {!list.length && (
            <p>{rides.length ? 'No rides match these filters.' : 'No rides published yet.'}</p>
          )}
          {list.map((ride) => {
            const region = ride.title.startsWith(ride.place + ', ')
              ? ride.title.slice(ride.place.length + 2)
              : ''
            return (
              <Link key={ride.id} href={ride.href} prefetch={false}>
                <Photo item={ride.print} sizes="104px" />
                <span>
                  <strong>{ride.place}</strong>
                  <small>
                    {ride.when}
                    {region && ' · ' + region}
                  </small>
                </span>
                <ArrowUpRight size={18} />
              </Link>
            )
          })}
        </div>
      </div>
    </dialog>
  )
}
