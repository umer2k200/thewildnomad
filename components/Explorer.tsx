'use client'
import { useSearchParams } from 'next/navigation'
import { useMemo, useState, useRef } from 'react'
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { year, unique, dates, rideLink, km, type Ride, type Plan, type Chapter } from '@/lib/model'
import { measure, distance, locate } from '@/lib/track'
import RouteMap from './RouteMap'
import Replay from './Replay'
import { Photo } from './Photo'

export function Filters({
  rides,
  update,
}: {
  rides: Ride[]
  update: (key: string, value: string) => void
}) {
  const params = useSearchParams()
  return (
    <div className="filters">
      {['year', 'region'].map((key) => (
        <select
          key={key}
          aria-label={key}
          value={params.get(key) || ''}
          onChange={(e) => update(key, e.target.value)}
        >
          <option value="">All {key}s</option>
          {unique(rides.map((r) => (key === 'year' ? year(r) : r.region))).map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      ))}
    </div>
  )
}
export default function Explorer({
  rides,
  plans,
  demo,
}: {
  rides: Ride[]
  plans: Plan[]
  demo: boolean
}) {
  const params = useSearchParams(),
    y = params.get('year'),
    region = params.get('region')
  const filtered = useMemo(
    () => rides.filter((r) => (!y || year(r) === y) && (!region || r.region === region)),
    [rides, y, region],
  )
  const ride = filtered.find((r) => r.slug === params.get('ride')) || filtered[0]
  const stop = ride?.chapters.find((c) => c.slug === params.get('stop'))
  const [closed, collapse] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const [follow, setFollow] = useState(false)
  const [progress, set] = useState<number>()
  const marker = useMemo(
    () => (stop && ride?.track ? locate(measure(ride.track.segments), stop) : undefined),
    [stop, ride],
  )
  function select(r?: Ride, c?: Chapter, key?: string, value?: string) {
    const q = new URLSearchParams(params.toString())
    for (const [k, v] of [
      ['ride', r?.slug],
      ['stop', c?.slug],
      [key, value],
    ])
      if (k) {
        if (v) q.set(k, v)
        else q.delete(k)
      }
    window.history.replaceState(null, '', '/map?' + q)
    set(undefined)
    collapse(false)
    setFollow(false)
    requestAnimationFrame(() => {
      if (panel.current)
        panel.current.scrollTop = r
          ? Math.max(0, (panel.current.querySelector<HTMLElement>('.preview')?.offsetTop ?? 0) - 14)
          : 0
    })
  }
  const metres = ride && distance(ride)
  return (
    <section className={'explorer ' + (closed ? 'collapsed' : '')}>
      <aside className="panel">
        <button
          onClick={() => collapse(!closed)}
          className="panelToggle"
          aria-expanded={!closed}
          aria-label={closed ? 'Show rides' : 'Hide rides'}
        >
          {closed ? <ChevronRight /> : <ChevronLeft />}
          <span className="micro">{closed ? 'Show rides' : 'Hide rides'}</span>
        </button>
        <div className="panelBody" ref={panel}>
          <p className="eyebrow">Route index {demo ? '· Demo' : ''}</p>
          <Filters rides={rides} update={(k, v) => select(undefined, undefined, k, v)} />
          {filtered.map((r) => (
            <button
              key={r.id}
              className="routeRow"
              aria-pressed={r === ride}
              onClick={() => select(r)}
            >
              {r.title} <span className="micro">{year(r)}</span>
            </button>
          ))}
          {!ride && <p className="excerpt">No rides here yet.</p>}
          {ride && (
            <>
              <div className="preview">
                <Photo
                  item={stop?.media.find((m) => m.kind === 'image') || ride.cover}
                  sizes="400px"
                />
                <h3>{stop?.title || ride.title}</h3>
              </div>
              <p className="small">
                {[dates(ride), metres != null ? km(metres) : ''].filter(Boolean).join(' · ')}
              </p>
              {demo && (
                <p className="small">Illustrative segments and dates · No verified itinerary</p>
              )}
              <div className="stops">
                {ride.chapters.map((c) => (
                  <button key={c.id} aria-pressed={c === stop} onClick={() => select(ride, c)}>
                    {c.stop?.place.name || c.title}
                  </button>
                ))}
              </div>
              <Link href={rideLink(ride, stop)} className="btn w-full">
                {stop ? 'Open chapter' : 'Open expedition'}
                <ArrowUpRight size={18} />
              </Link>
            </>
          )}
          {plans.map((b) => (
            <Link className="routeRow" key={b.id} href={'/bucket-list#' + b.slug}>
              {b.title} <span className="micro">Planned</span>
            </Link>
          ))}
        </div>
      </aside>
      <div className="field">
        <RouteMap
          key={[y, region, params.get('ride')].join('/')}
          rides={filtered}
          selected={ride}
          overview={!params.get('ride')}
          plans={plans}
          stop={stop}
          progress={progress ?? marker}
          choose={select}
          follow={follow}
          manual={() => setFollow(false)}
        />
        <div className="legend micro">
          <i />
          Selected <i />
          Other <i />
          Planned
        </div>
        {ride && (
          <Replay
            key={ride.id + stop?.id}
            ride={ride}
            progress={progress ?? marker}
            set={set}
            follow={follow}
            onFollow={() => setFollow((v) => !v)}
            choose={(c) => select(ride, c)}
          />
        )}
      </div>
    </section>
  )
}
