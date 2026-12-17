'use client'

import { useSearchParams } from 'next/navigation'
import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeftRight,
  List,
  Share2,
  X,
} from 'lucide-react'
import { unique, year, rideLink, type Chapter, type Plan, type Ride } from '@/lib/model'
import { rideDistance, locate, measure } from '@/lib/track'
import { latestFirst, placeName, returns, rideDate, still, visits } from '@/lib/atlas'
import AtlasMap from '@/app/map/AtlasMap'
import { Photo } from './Photo'
import Replay from './Replay'

type Select = (r: Ride, c?: Chapter) => void
const fmt = (value: number) => String(value).padStart(2, '0')
function Compare({
  pairs,
  index,
  turn,
  choose,
}: {
  pairs: ReturnType<typeof returns>
  index: number
  turn: (by: number) => void
  choose: Select
}) {
  const [split, setSplit] = useState(50)
  const { first, last } = pairs[index]
  const step = (by: number) => {
    setSplit(50)
    turn(by)
  }
  return (
    <section className="returnStory" aria-label="Return visits">
      <div className="atlasFlex">
        <div>
          <p className="micro">Return visits</p>
          <h2 aria-live="polite">{placeName(last)}</h2>
        </div>
        {pairs.length > 1 && (
          <div className="pairNav">
            <span className="micro">
              {fmt(index + 1)} / {fmt(pairs.length)}
            </span>
            <button aria-label="Previous place" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <button aria-label="Next place" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <div className="comparison" key={last.slug}>
        <Photo item={still(last)} sizes="410px" priority />
        <div style={{ clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' }}>
          <Photo item={still(first)} sizes="410px" priority />
        </div>
        <span className="divider" style={{ left: split + '%' }}>
          <ChevronsLeftRight />
        </span>
        <input
          type="range"
          aria-label={'Compare photographs of ' + placeName(last)}
          aria-valuetext={
            rideDate(first) + ' ' + split + '%, ' + rideDate(last) + ' ' + (100 - split) + '%'
          }
          min="0"
          max="100"
          value={split}
          onChange={(e) => setSplit(e.currentTarget.valueAsNumber)}
        />
      </div>
      <div className="visitLinks">
        {[first, last].map((r) => (
          <button key={r.id} onClick={() => choose(r)}>
            {rideDate(r)} <ArrowUpRight />
          </button>
        ))}
      </div>
    </section>
  )
}

function RideList({
  list,
  plans,
  choose,
  clear,
}: {
  list: Ride[]
  plans: Plan[]
  choose: Select
  clear: () => void
}) {
  return (
    <div className="atlasList">
      {!list.length && (
        <div className="noRides">
          <p>No rides here yet.</p>
          <button className="textlink" onClick={clear}>
            Clear filters
          </button>
        </div>
      )}
      {list.map((r) => (
        <button key={r.id} className="routeRow" onClick={() => choose(r)}>
          <Photo item={still(r)} sizes="100px" />
          <span>
            <strong>{placeName(r)}</strong>
            <span className="small">{rideDate(r)}</span>
          </span>
          <ArrowRight />
        </button>
      ))}
      {plans.map((b) => (
        <Link key={b.id} href={'/bucket-list#' + b.slug} className="routeRow">
          <Photo item={b.cover?.kind === 'image' ? b.cover : undefined} sizes="100px" />
          <span>
            <strong>{b.title}</strong>
            <span className="small">Planned</span>
          </span>
          <ArrowUpRight />
        </Link>
      ))}
    </div>
  )
}

function Details({
  ride,
  stop,
  alternatives,
  choose,
  back,
}: {
  ride: Ride
  stop?: Chapter
  alternatives: Ride[]
  choose: Select
  back: () => void
}) {
  const [share, setShare] = useState('')
  const active = stop || ride
  const chapterIndex = stop ? ride.chapters.indexOf(stop) : -1
  const step = (by: number) => {
    const i = chapterIndex + by
    choose(ride, i < 0 ? undefined : ride.chapters[i])
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href)
      setShare('Link copied')
    } catch {
      setShare(location.href)
    }
  }
  return (
    <div className="rideDetails">
      <div className="atlasFlex">
        <button className="atlasBack" onClick={back}>
          <ArrowLeft /> All rides
        </button>
        <button
          className="atlasShare"
          aria-label="Copy map link"
          title="Copy map link"
          onClick={copy}
        >
          {share ? <Check /> : <Share2 />}
        </button>
      </div>
      {share && (
        <p className="atlasCopied" role="status">
          {share}
        </p>
      )}
      <div className="atlasScene" key={active.id}>
        <div className="preview">
          <Photo item={still(ride, stop)} sizes="450px" priority />
        </div>
        <p className="micro">
          {stop ? placeName(ride) + ' · ' : ''}
          {rideDate(ride)}
        </p>
        <h2>{stop?.title || placeName(ride)}</h2>
        <p className="small">
          {[
            ride.origin ? 'From ' + ride.origin : '',
            ride.days ? ride.days + (ride.days === 1 ? ' day' : ' days') : '',
            rideDistance(ride).label,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <p className="atlasSummary">{stop?.body || ride.timelineSummary || ride.body}</p>
      </div>
      <Link href={rideLink(ride, stop)} className="btn atlasRead">
        {stop ? 'Open chapter' : 'Open expedition'}
        <ArrowUpRight size={18} />
      </Link>
      {!!ride.chapters.length && (
        <div className="atlasStops">
          <div className="atlasFlex">
            <button className="micro" onClick={() => choose(ride)}>
              {stop ? 'Full route' : 'Chapters'} · {stop ? fmt(chapterIndex + 1) + ' / ' : ''}
              {fmt(ride.chapters.length)}
            </button>
            <div className="pairNav">
              <button aria-label="Previous stop" disabled={!stop} onClick={() => step(-1)}>
                <ChevronLeft />
              </button>
              <button
                aria-label="Next stop"
                disabled={chapterIndex === ride.chapters.length - 1}
                onClick={() => step(1)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="stopIndex">
            {ride.chapters.map((c, i) => (
              <button
                key={c.id}
                aria-label={c.title}
                aria-pressed={c === stop}
                onClick={() => choose(ride, c)}
              >
                <span className="micro">{fmt(i + 1)}</span> {c.title}
              </button>
            ))}
          </div>
        </div>
      )}
      {!!alternatives.length && (
        <div className="alsoHere">
          <p className="micro">Other visits</p>
          {alternatives.map((r) => (
            <button className="textlink" key={r.id} onClick={() => choose(r)}>
              {rideDate(r)} <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
      )}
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
  const params = useSearchParams()
  const y = params.get('year'),
    region = params.get('region')
  const years = unique(rides.map(year)).sort()
  const regions = unique(rides.map((r) => r.region)).sort()
  const filtered = useMemo(
    () =>
      rides
        .filter((r) => (!y || year(r) === y) && (!region || r.region === region))
        .sort(latestFirst),
    [rides, y, region],
  )
  const selected = filtered.find((r) => r.slug === params.get('ride'))
  const stop = selected?.chapters.find((c) => c.slug === params.get('stop'))
  const pairs = useMemo(() => returns(filtered), [filtered])
  const pairIndex = Math.max(
    0,
    pairs.findIndex((p) => p.last.slug === params.get('compare')),
  )
  const pair = pairs[pairIndex]
  const browse = params.get('view') === 'rides' || !pair
  const [closed, collapse] = useState(false)
  const [follow, setFollow] = useState(false)
  const [replay, setReplay] = useState<{ id: string; at: number }>()
  const panel = useRef<HTMLDivElement>(null)
  const track = selected || (demo ? filtered.find((r) => r.track) : undefined)
  const marker = useMemo(
    () => (stop && track?.track ? locate(measure(track.track.segments), stop) : undefined),
    [stop, track],
  )
  const key = track?.id + '/' + (stop?.id || '')
  const progress = replay?.id === key ? replay.at : marker
  function change(values: Record<string, string | undefined>, replace = false) {
    const q = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(values)) {
      if (v) q.set(k, v)
      else q.delete(k)
    }
    const url = '/map' + (q.size ? '?' + q.toString() : '')
    if (replace) history.replaceState(null, '', url)
    else if (url !== location.pathname + location.search) history.pushState(null, '', url)
    collapse(false)
    setFollow(false)
    setReplay(undefined)
    if (panel.current) panel.current.scrollTop = 0
  }
  function select(r: Ride, c?: Chapter) {
    change({ ride: r.slug, stop: c?.slug }, selected === r)
  }
  function showList() {
    change({ ride: undefined, stop: undefined, view: 'rides' })
  }
  function home() {
    change({
      ride: undefined,
      stop: undefined,
      view: undefined,
      year: undefined,
      region: undefined,
      compare: undefined,
    })
  }
  const dated = years.filter((v) => v !== 'Undated')
  const range = dated.length > 1 ? dated[0] + ' — ' + dated.at(-1) : dated[0]
  return (
    <section
      className={'roadAtlas' + (closed ? ' wideMap' : '') + (track?.track ? ' replaying' : '')}
      data-mode={selected ? 'ride' : browse ? 'list' : 'atlas'}
    >
      <div className="atlasField">
        <AtlasMap
          rides={filtered}
          selected={selected}
          plans={plans}
          stop={stop}
          highlight={!selected && !browse ? pair?.last : undefined}
          choose={select}
          replay={track}
          progress={progress}
          follow={follow}
          manual={() => setFollow(false)}
        />
        {track?.track && (
          <Replay
            key={key}
            ride={track}
            progress={progress}
            set={(at) => setReplay({ id: key, at })}
            follow={follow}
            onFollow={() => setFollow((f) => !f)}
            choose={(c) => select(track, c)}
          />
        )}
      </div>
      <aside aria-label="Ride atlas" className="atlasPanel">
        <button
          className="panelToggle"
          aria-expanded={!closed}
          aria-label={closed ? 'Show rides' : 'Hide rides'}
          title={closed ? 'Show rides' : 'Hide rides'}
          onClick={() => collapse(!closed)}
        >
          {closed ? <ChevronRight /> : <ChevronLeft />}
        </button>
        <div ref={panel} className="atlasBody">
          <h1 className={selected ? 'sr-only' : 'atlasHeading'}>
            <span className="eyebrow">Ride atlas {range && <span>{range}</span>}</span>
            Pakistan
          </h1>
          {demo && <p className="small">Demo · Illustrative routes and dates</p>}
          {selected ? (
            <Details
              key={selected.id + '/' + stop?.id}
              ride={selected}
              stop={stop}
              choose={select}
              back={showList}
              alternatives={
                visits(filtered)
                  .find((group) => group.includes(selected))
                  ?.filter((r) => r !== selected) || []
              }
            />
          ) : (
            <>
              <div className="atlasFilters">
                {['year', 'region'].map((k) => (
                  <label key={k}>
                    <select
                      aria-label={k}
                      value={params.get(k) || ''}
                      onChange={(e) =>
                        change({
                          [k]: e.target.value,
                          view: 'rides',
                          ride: undefined,
                          stop: undefined,
                          compare: undefined,
                        })
                      }
                    >
                      <option value="">All {k}s</option>
                      {(k === 'year' ? years : regions).map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                    <ChevronDown />
                  </label>
                ))}
              </div>
              {browse ? (
                <>
                  <div className="atlasFlex indexTitle">
                    <h2>
                      {filtered.length} {filtered.length === 1 ? 'ride' : 'rides'}
                    </h2>
                    {(y || region || pairs.length > 0) && (
                      <button onClick={home} aria-label="Back to atlas">
                        <X size={18} />
                        {y || region ? 'Clear' : 'Overview'}
                      </button>
                    )}
                  </div>
                  <RideList list={filtered} plans={plans} choose={select} clear={home} />
                </>
              ) : (
                <>
                  <button className="allRides" onClick={showList}>
                    <List /> Browse {filtered.length} rides <ArrowRight />
                  </button>
                  <Compare
                    pairs={pairs}
                    index={pairIndex}
                    choose={select}
                    turn={(by) =>
                      change(
                        {
                          compare: pairs[(pairIndex + by + pairs.length) % pairs.length].last.slug,
                        },
                        true,
                      )
                    }
                  />
                </>
              )}
            </>
          )}
        </div>
      </aside>
    </section>
  )
}
