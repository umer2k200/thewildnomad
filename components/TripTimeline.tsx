'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronUp, ChevronDown, X, List, Share2, Check, Images } from 'lucide-react'
import { type Chapter, dated, km, feet } from '@/lib/model'
import { sequence } from '@/lib/trip-timeline'
import { Prose, Clip } from './Media'
import TimelineGallery from './TimelineGallery'
import styles from './TripTimeline.module.css'

const number = (n: number) => String(n).padStart(2, '0')

function useTimeline() {
  const root = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  useEffect(() => {
    const scope = root.current
    if (!scope) return
    const rows = Array.from(scope.querySelectorAll<HTMLElement>('article'))
    const rail = scope.querySelector<HTMLElement>('[data-rail]')
    const ink = scope.querySelector<HTMLElement>('[data-ink]')
    const markers = Array.from(scope.querySelectorAll<HTMLElement>('[data-node]'))
    if (!rows.length || !rail || !ink) return
    let points: number[] = [],
      tops: number[] = [],
      raf = 0
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    // Measurements are relative to the story, so the fixed controls and the cover
    // can change size without altering the progress through an individual chapter.
    const read = (scrolled = false) => {
      const rect = scope.getBoundingClientRect()
      const pageY = -rect.top
      const cursor = pageY + innerHeight * 0.43
      const start = points[0],
        end = points[points.length - 1]
      const fill = Math.max(0, Math.min(1, (cursor - start) / Math.max(1, end - start)))
      ink.style.transform = 'scaleY(' + (motion.matches ? 1 : fill) + ')'
      // Keep the reading position inside even the shortest stops after a jump.
      const anchor = pageY + Math.min(innerHeight * 0.34, 156)
      let i = 0
      while (i + 1 < tops.length && tops[i + 1] <= anchor) i++
      setActive(i)
      // A layout or motion change can precede the browser's anchor scroll.
      // Only a real scroll should replace a chapter link in the address bar.
      if (!scrolled) return
      const hash = location.hash.slice(1)
      if (anchor >= tops[0] && anchor < rect.height && hash !== rows[i].id) {
        history.replaceState(history.state, '', '#' + rows[i].id)
      } else if (
        anchor < tops[0] &&
        rect.top > innerHeight * 0.45 &&
        rows.some((r) => r.id === hash)
      ) {
        history.replaceState(history.state, '', location.pathname + location.search)
      }
    }
    const measure = () => {
      const origin = scope.getBoundingClientRect().top
      tops = rows.map((r) => r.getBoundingClientRect().top - origin)
      points = markers.map((node) => {
        const rect = node.getBoundingClientRect()
        return rect.top + rect.height / 2 - origin
      })
      rail.style.top = points[0] + 'px'
      rail.style.height = points[points.length - 1] - points[0] + 'px'
      read()
    }
    const schedule = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0
          read(true)
        })
    }
    const restore = () => {
      const target = rows.find((r) => r.id === location.hash.slice(1))
      target?.scrollIntoView({ behavior: 'instant', block: 'start' })
    }
    restore()
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(scope)
    rows.forEach((row) => watch.observe(row))
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('hashchange', restore)
    window.addEventListener('resize', measure)
    motion.addEventListener('change', measure)
    let dispose = () => {},
      dead = false
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (dead) return
        gsap.registerPlugin(ScrollTrigger)
        const context = gsap.matchMedia()
        context.add(
          '(prefers-reduced-motion: no-preference)',
          () => {
            scope.querySelectorAll<HTMLElement>('[data-reveal]').forEach((part) => {
              if (part.getBoundingClientRect().top < innerHeight * 0.92) return
              gsap.from(part, {
                y: 30,
                opacity: 0.12,
                duration: 0.78,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
                scrollTrigger: { trigger: part, start: 'top 94%', once: true },
              })
            })
          },
          scope,
        )
        dispose = () => context.revert()
      },
    )
    return () => {
      dead = true
      dispose()
      watch.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('hashchange', restore)
      window.removeEventListener('resize', measure)
      motion.removeEventListener('change', measure)
      cancelAnimationFrame(raf)
    }
  }, [])
  return { root, active }
}

export default function TripTimeline({
  chapters,
  hasCosts,
}: {
  chapters: Chapter[]
  hasCosts: boolean
}) {
  const { root, active } = useTimeline()
  const index = useRef<HTMLDialogElement>(null)
  const [message, announce] = useState('')
  useEffect(() => {
    if (!message) return
    const timeout = window.setTimeout(() => announce(''), message === 'Link copied' ? 2400 : 12000)
    return () => window.clearTimeout(timeout)
  }, [message])
  const { film, list, introLength } = sequence(chapters)
  const grouped = film ? introLength : 0
  const current = list[active]
  if (!current) return null

  function go(c: Chapter) {
    index.current?.close()
    const node = document.getElementById(c.slug)
    if (!node) return
    if (location.hash !== '#' + c.slug) history.pushState(null, '', '#' + c.slug)
    const nearby = Math.abs(node.getBoundingClientRect().top) < 1.5 * innerHeight
    const animate = nearby && !matchMedia('(prefers-reduced-motion: reduce)').matches
    node.scrollIntoView({ behavior: animate ? 'smooth' : 'instant', block: 'start' })
    node.focus({ preventScroll: true })
    announce('')
  }
  async function share() {
    const href = location.origin + location.pathname + '#' + current.slug
    try {
      await navigator.clipboard.writeText(href)
      announce('Link copied')
    } catch {
      announce(href)
    }
  }
  const row = (c: Chapter, i: number) => {
    const frames = c.media.filter((m) => m.kind !== 'audio')
    const opening = i < grouped
    const flip = i % 2 === 1
    const compact = !frames.length && !opening
    const details = [
      c.day ? 'Day ' + c.day : '',
      dated(c.date),
      c.distance != null ? km(c.distance) : '',
      c.elevation != null ? feet(c.elevation) : '',
    ].filter(Boolean)
    const prose = (
      <div className={styles.notes}>
        {details.length > 0 && <p className="micro">{details.join(' · ')}</p>}
        <Prose text={c.body} />
        {c.note && <blockquote>{c.note}</blockquote>}
        {c.credit && <p className="small">{c.credit}</p>}
        {c.media
          .filter((m) => m.kind === 'audio')
          .map((m) => (
            <Clip m={m} key={m.id} />
          ))}
      </div>
    )
    return (
      <article
        key={c.id}
        id={c.slug}
        tabIndex={-1}
        aria-current={active === i ? 'step' : undefined}
        className={[
          styles.chapter,
          opening ? styles.opening : compact ? styles.compact : styles.illustrated,
          flip && !opening ? styles.flip : '',
          active >= i ? styles.passed : '',
        ].join(' ')}
      >
        <span className={styles.node} data-node="" aria-hidden="true" />
        {i === introLength && <span id="gallery" className={styles.anchor} />}
        <div className={styles.copy} data-reveal="">
          <p className={styles.number}>Chapter {number(i + 1)}</p>
          <h2>
            <a
              href={'#' + c.slug}
              onClick={(e) => {
                e.preventDefault()
                go(c)
              }}
            >
              {c.title}
            </a>
          </h2>
          {!compact && prose}
        </div>
        {compact && (
          <div className={styles.interlude} data-reveal="">
            {prose}
          </div>
        )}
        {frames.length > 0 && (
          <div className={styles.frames} data-reveal="">
            <TimelineGallery items={frames} title={c.title} live={active === i} />
          </div>
        )}
      </article>
    )
  }
  return (
    <section id="story" className={styles.story} aria-label="Expedition timeline">
      <nav className={styles.toolbar} aria-label="Chapter navigation">
        <div className="wrap">
          <button
            className={styles.indexButton}
            onClick={() => {
              const dialog = index.current
              if (!dialog) return
              dialog.showModal()
              const selected = dialog.querySelector<HTMLAnchorElement>('[aria-current]')
              selected?.focus({ preventScroll: true })
              selected?.scrollIntoView({ behavior: 'instant', block: 'center' })
            }}
            aria-haspopup="dialog"
            aria-label="Chapter index"
          >
            <List />
            <span>Chapters</span>
          </button>
          <div className={styles.now}>
            <span>
              {number(active + 1)} <b>/ {number(list.length)}</b>
            </span>
            <strong>{current.title}</strong>
          </div>
          <div className={styles.controls}>
            {hasCosts && <a href="#costs">Costs</a>}
            <button onClick={share} aria-label="Share this moment" title="Copy chapter link">
              {message === 'Link copied' ? <Check /> : <Share2 />}
            </button>
            <button
              disabled={!active}
              aria-label="Previous chapter"
              onClick={() => go(list[active - 1])}
            >
              <ChevronUp />
            </button>
            <button
              disabled={active === list.length - 1}
              aria-label="Next chapter"
              onClick={() => go(list[active + 1])}
            >
              <ChevronDown />
            </button>
            {message && (
              <span role="status" className={styles.copied}>
                {message}
              </span>
            )}
          </div>
        </div>
      </nav>
      <dialog
        ref={index}
        className={styles.index}
        aria-label="Chapters"
        onClick={(e) => {
          if (e.target === index.current) index.current.close()
        }}
      >
        <div>
          <header>
            <h2>Chapters</h2>
            <button
              className="round"
              aria-label="Close chapter index"
              onClick={() => index.current?.close()}
            >
              <X />
            </button>
          </header>
          <ol>
            {list.map((c, i) => (
              <li key={c.id}>
                <a
                  aria-current={active === i ? 'step' : undefined}
                  href={'#' + c.slug}
                  onClick={(e) => {
                    e.preventDefault()
                    go(c)
                  }}
                >
                  <span className="micro">{number(i + 1)}</span>
                  {c.title}
                  {!!c.media.length && (
                    <small>
                      <Images size={14} />
                      {c.media.length}
                    </small>
                  )}
                </a>
              </li>
            ))}
          </ol>
        </div>
      </dialog>
      <div ref={root} className={'wrap ' + styles.sequence}>
        <div className={styles.rail} data-rail="" aria-hidden="true">
          <span data-ink="" />
        </div>
        {film && (
          <div className={styles.prologue}>
            <div>{list.slice(0, grouped).map(row)}</div>
            <div className={styles.reel} data-reveal="">
              <TimelineGallery items={[film]} film title="Trip film" />
            </div>
          </div>
        )}
        {list.slice(grouped).map((chapter, i) => row(chapter, grouped + i))}
      </div>
    </section>
  )
}
