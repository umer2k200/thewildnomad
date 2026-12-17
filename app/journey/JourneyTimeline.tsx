'use client'

import { memo, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import Link from 'next/link'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  Expand,
  History,
  Wrench,
  Play,
  X,
} from 'lucide-react'
import { Clip } from '@/components/Media'
import { Photo } from '@/components/Photo'
import { km, unique } from '@/lib/model'
import { journeyProgress, milestones, type Moment } from '@/lib/journey'
import { BrowseRides } from './RideIndex'
import { count, jumpTo, useSwipe } from './motion'
import { useTrail } from './useTrail'
import styles from './journey.module.css'

function tilt(e: PointerEvent<HTMLButtonElement>) {
  if (e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const b = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--x', String((e.clientX - b.left) / b.width - 0.5))
  e.currentTarget.style.setProperty('--y', String((e.clientY - b.top) / b.height - 0.5))
}

function Photographs({ moment }: { moment: Moment }) {
  const { title, print, frames } = moment
  const box = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState<number | null>(null)
  const n = frames.length
  const frame = index === null ? null : frames[index]
  const step = (delta: number) => setIndex((i) => ((i ?? 0) + n + delta) % n)
  const swipe = useSwipe(step)
  const other = frames.filter((m) => m.kind === 'image' && m.src !== print?.src).slice(0, 2)
  const video = frames[0]?.kind === 'video'
  const featured = moment.kind === 'ride' && moment.featured
  return (
    <>
      <button
        type="button"
        className={styles.exhibit}
        aria-label={'Open gallery for ' + title + ' · ' + (featured ? 'Gallery · ' : '') + count(n)}
        aria-haspopup="dialog"
        onClick={() => {
          setIndex(0)
          box.current?.showModal()
        }}
        onPointerMove={tilt}
        onPointerLeave={(e) => {
          e.currentTarget.style.removeProperty('--x')
          e.currentTarget.style.removeProperty('--y')
        }}
      >
        <span data-print="" className={styles.bundle}>
          {!featured &&
            other.map((item, i) => (
              <span className={styles.back} data-card={i} key={item.src} aria-hidden="true">
                <Photo item={item} sizes="(max-width:760px) 78vw, 32vw" />
              </span>
            ))}
          <span className={styles.face}>
            <Photo item={print} sizes={featured ? '100vw' : '(max-width:760px) 78vw, 40vw'} />
            {video && (
              <span className={styles.play}>
                <Play size={16} fill="currentColor" />
              </span>
            )}
            <span className={styles.zoom}>
              <Expand size={15} />
              {featured && 'Gallery · '}
              {count(n)}
            </span>
          </span>
        </span>
      </button>
      <dialog
        ref={box}
        aria-label={title + ' gallery'}
        className={styles.viewer}
        onClose={() => setIndex(null)}
        onClick={(e) => {
          if (e.target === box.current) box.current.close()
        }}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLVideoElement || n < 2) return
          if (e.key === 'ArrowRight') step(1)
          if (e.key === 'ArrowLeft') step(-1)
        }}
      >
        <header>
          <div>
            <strong>{title}</strong>
            <span className="micro" aria-live="polite">
              {count((index ?? 0) + 1)} / {count(n)}
            </span>
          </div>
          {n > 1 && (
            <>
              <button aria-label="Previous frame" onClick={() => step(-1)}>
                <ArrowLeft />
              </button>
              <button aria-label="Next frame" onClick={() => step(1)}>
                <ArrowRight />
              </button>
            </>
          )}
          <button aria-label="Close gallery" onClick={() => box.current?.close()}>
            <X />
          </button>
        </header>
        {frame && (
          <div className={styles.full} {...swipe}>
            <Clip m={frame} key={frame.src} />
          </div>
        )}
      </dialog>
    </>
  )
}

type Progress = ReturnType<typeof journeyProgress>[number]

function Totals({ step }: { step?: Progress }) {
  return (
    <div className={'micro ' + styles.key} role="group" aria-label="Journey so far">
      <i aria-hidden="true" />
      <span>{step ? step.rides + (step.rides === 1 ? ' ride' : ' rides') : 'Timeline'}</span>
      {step && step.known > 0 && (
        <span key={step.metres}>
          {km(step.metres)}
          {step.estimated ? ' est.' : ''}
          {step.known < step.rides && ' (' + step.known + '/' + step.rides + ')'}
        </span>
      )}
    </div>
  )
}

const Story = memo(function Story({
  moment,
  step,
  milestone,
}: {
  moment: Moment
  step: Progress
  milestone?: string
}) {
  const { kind, title, place, when, href, summary, notes, details, frames } = moment
  const previous = step.previous
  const region = title.startsWith(place + ', ') ? title.slice(place.length + 2) : ''
  return (
    <>
      {!!frames.length && (
        <div className={styles.art}>
          <Photographs moment={moment} />
        </div>
      )}
      <div className={styles.copy}>
        {moment.kind === 'ride' && moment.featured && moment.chapters > 0 ? (
          <p className={'eyebrow ' + styles.chapterCount}>
            {milestone && milestone + ' · '}
            {moment.chapters} {moment.chapters === 1 ? 'chapter' : 'chapters'}
          </p>
        ) : kind === 'garage' ? (
          <p className={'micro ' + styles.milestone}>
            <Wrench size={15} /> In the garage
          </p>
        ) : milestone ? (
          <p className={'eyebrow ' + styles.milestone}>{milestone}</p>
        ) : null}
        <p className={'micro ' + styles.date}>
          {when}
          {region && ' · ' + region}
        </p>
        <h3>
          <Link prefetch={false} href={href} aria-label={title}>
            {region ? place : title}
          </Link>
        </h3>
        {summary && <p className={styles.reflection}>{summary}</p>}
        {notes.map((note, i) => (
          <blockquote key={i}>From my bucket list · {note}</blockquote>
        ))}
        {!!details.length && <p className={'micro ' + styles.facts}>{details.join(' · ')}</p>}
        {previous && (
          <div className={styles.returnVisit}>
            <a href={'#' + previous.id} onClick={(e) => jumpTo(e, previous.id)}>
              <History size={16} /> Previous visit · {previous.when}
            </a>
          </div>
        )}
        <Link className={styles.open} prefetch={false} href={href}>
          {kind === 'ride' ? 'View expedition' : 'View in garage'} <ArrowUpRight />
        </Link>
      </div>
    </>
  )
})

export default function JourneyTimeline({ moments }: { moments: Moment[] }) {
  const { root, active, started } = useTrail()
  const progress = useMemo(() => journeyProgress(moments), [moments])
  const marks = useMemo(() => milestones(moments), [moments])
  const total = progress[progress.length - 1].rides
  const years = unique(moments.map((m) => m.year))
  const current = moments[active] || moments[0]
  const menu = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const bar = menu.current
    const link = bar?.querySelector<HTMLAnchorElement>('[aria-current]')
    if (!bar || !link || bar.scrollWidth <= bar.clientWidth) return
    const outer = bar.getBoundingClientRect()
    const active = link.getBoundingClientRect()
    bar.scrollLeft += active.left + active.width / 2 - outer.left - outer.width / 2
  }, [current.year])
  return (
    <section className={styles.log} aria-label="Journey timeline">
      <nav className={styles.bar} aria-label="Journey navigation">
        <div className="wrap">
          <Totals step={started ? progress[active] : undefined} />
          <div className={styles.years} ref={menu}>
            {years.map((y) => (
              <a
                key={y}
                aria-current={current.year === y ? 'location' : undefined}
                onClick={(e) => jumpTo(e, 'y' + y)}
                href={'#y' + y}
              >
                {y}
              </a>
            ))}
          </div>
          <div className={styles.tools}>
            {total > 0 && <BrowseRides />}
            <span className="micro">
              {count(active + 1)} <b>/ {count(moments.length)}</b>
            </span>
            <button
              aria-label="Previous moment"
              disabled={active === 0}
              onClick={(e) => jumpTo(e, moments[active - 1].id)}
            >
              <ArrowUp />
            </button>
            <button
              aria-label="Next moment"
              disabled={active === moments.length - 1}
              onClick={(e) => jumpTo(e, moments[active + 1].id)}
            >
              <ArrowDown />
            </button>
          </div>
        </div>
      </nav>
      <div ref={root} className={'wrap ' + styles.road}>
        <svg data-road="" aria-hidden="true" className={styles.trace}>
          <path />
          <path pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" />
        </svg>
        {years.map((y) => (
          <section key={y} aria-labelledby={'y' + y} className={styles.year}>
            <h2 id={'y' + y} tabIndex={-1}>
              <span data-waypoint="">{y === 'Undated' ? 'Undated memories' : y}</span>
            </h2>
            {moments
              .filter((m) => m.year === y)
              .map((m) => {
                const i = moments.indexOf(m)
                const featured = m.kind === 'ride' && m.featured && m.frames.length > 0
                return (
                  <article
                    id={m.id}
                    key={m.id}
                    data-year={y}
                    tabIndex={-1}
                    aria-current={i === active ? 'step' : undefined}
                    className={[
                      styles.row,
                      featured ? styles.featured : i % 2 ? styles.reverse : '',
                      m.kind === 'garage' ? styles.service : '',
                      i < active ? styles.passed : '',
                      m.frames.length ? '' : styles.plain,
                    ].join(' ')}
                  >
                    <span className={styles.dot} data-waypoint="" aria-hidden="true" />
                    <Story moment={m} step={progress[i]} milestone={marks.get(m.id)} />
                  </article>
                )
              })}
          </section>
        ))}
      </div>
      {marks.size >= 2 && (
        <section aria-label="Ride milestones" className={'wrap ' + styles.marks}>
          <p className="eyebrow">Journal milestones</p>
          <div>
            {moments
              .filter((m) => marks.has(m.id))
              .map((m) => (
                <a key={m.id} href={'#' + m.id} onClick={(e) => jumpTo(e, m.id)}>
                  <span className="micro">{m.when}</span>
                  <strong>
                    {m.place} <ArrowUpRight size={17} />
                  </strong>
                  <span>{marks.get(m.id)?.replace(' in the journal', '')}</span>
                </a>
              ))}
          </div>
        </section>
      )}
      <div className={'wrap ' + styles.finish}>
        {total > 0 && <BrowseRides total={total} />}
        <a href="#intro">
          Back to top <ArrowUp />
        </a>
      </div>
    </section>
  )
}
