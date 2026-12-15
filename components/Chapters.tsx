'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Map, Share2, X } from 'lucide-react'
import type { Chapter, Ride } from '@/lib/model'
import { mapLink, km, dated } from '@/lib/model'
import { locate, measure } from '@/lib/track'
import { Prose, Gallery } from './Media'
import RouteMap from './RouteMap'
function Share({ slug }: { slug: string }) {
  const [message, set] = useState('')
  async function copy() {
    const url = location.origin + location.pathname + '#' + slug
    try {
      await navigator.clipboard.writeText(url)
      set('Link copied')
    } catch {
      set(url)
    }
  }
  return (
    <>
      <button className="share" onClick={copy}>
        <Share2 size={15} /> Share this moment
      </button>
      <span className="small break-all" role="status">
        {message}
      </span>
    </>
  )
}
export default function Chapters({ ride }: { ride: Ride }) {
  const list = ride.chapters
  const [current, select] = useState(0)
  const [expanded, expand] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const ref = useRef<HTMLDivElement>(null)
  const rides = useMemo(() => [ride], [ride])
  const profile = useMemo(() => measure(ride.track?.segments || []), [ride])
  const active = list[current]
  const target = useMemo(
    () => (active?.stop ? locate(profile, active) : undefined),
    [profile, active],
  )
  const [covered, draw] = useState(target)
  const position = useRef({ distance: target ?? 0 })
  useEffect(() => {
    if (target == null) return
    let clean = () => {},
      dead = false
    const instant = matchMedia('(prefers-reduced-motion: reduce)').matches
    import('gsap').then(({ gsap }) => {
      if (dead) return
      const cursor = position.current
      const tween = gsap.to(cursor, {
        distance: target,
        duration: instant ? 0 : 0.62,
        ease: 'power2.inOut',
        onUpdate: () => draw(cursor.distance),
      })
      clean = () => {
        tween.kill()
      }
    })
    return () => {
      dead = true
      clean()
    }
  }, [target])
  const hasMap = !!ride.track || list.some((c) => c.stop)
  useEffect(() => {
    const nodes = Array.from(ref.current!.querySelectorAll<HTMLElement>('article'))
    const restore = () => {
      const i = list.findIndex((c) => c.slug === location.hash.slice(1))
      if (i >= 0) {
        select(i)
        nodes[i].scrollIntoView({ behavior: 'instant' })
      }
    }
    const reading = () => {
      const line = innerHeight * 0.4
      const i = nodes.findIndex((n) => {
        const b = n.getBoundingClientRect()
        return b.top <= line && b.bottom >= line
      })
      if (i >= 0) {
        select(i)
        if (location.hash !== '#' + list[i].slug)
          history.replaceState(history.state, '', '#' + list[i].slug)
      }
    }
    const raf = requestAnimationFrame(restore)
    window.addEventListener('scroll', reading, { passive: true })
    window.addEventListener('hashchange', restore)
    let dispose = () => {},
      dead = false
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
        ([{ gsap }, { ScrollTrigger }]) => {
          if (dead) return
          gsap.registerPlugin(ScrollTrigger)
          const ctx = gsap.context(
            () =>
              nodes.forEach((node) =>
                gsap.from(node.querySelector('h2'), {
                  y: 24,
                  opacity: 0.35,
                  scrollTrigger: { trigger: node, start: 'top 98%', end: 'top 63%', scrub: true },
                }),
              ),
            ref,
          )
          dispose = () => ctx.revert()
        },
      )
    return () => {
      dead = true
      dispose()
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', reading)
      window.removeEventListener('hashchange', restore)
    }
  }, [list])
  function go(_: Ride, c?: Chapter) {
    if (!c) return
    dialog.current?.close()
    history.pushState(null, '', '#' + c.slug)
    select(list.indexOf(c))
    const el = document.getElementById(c.slug)
    el?.scrollIntoView({ behavior: 'instant' })
    el?.focus({ preventScroll: true })
  }
  const map = hasMap && (
    <>
      <RouteMap
        rides={rides}
        selected={ride}
        stop={active}
        embedded
        progress={target == null ? undefined : covered}
        choose={go}
      />
      <nav className="stops">
        {list.map((c) => (
          <button key={c.id} onClick={() => go(ride, c)} aria-pressed={c === active}>
            {c.stop?.place.name || c.title}
          </button>
        ))}
      </nav>
      <Link className="textlink" href={mapLink(ride, active)}>
        Replay on map ↗
      </Link>
    </>
  )
  return (
    <div id="story" ref={ref} className={'reading wrap ' + (hasMap ? '' : 'noMap')}>
      {hasMap && (
        <>
          <button
            className="routeStrip"
            onClick={() => {
              expand(true)
              dialog.current?.showModal()
            }}
          >
            <Map size={17} /> {active?.title || 'Route'} <span>Expand map</span>
          </button>
          <dialog
            className="readMap"
            ref={dialog}
            aria-label="Chapter map"
            onClose={() => expand(false)}
          >
            <button
              className="round mb-3"
              aria-label="Close map"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
            {expanded && map}
          </dialog>
        </>
      )}
      <div>
        {list.map((c, i) => (
          <article tabIndex={-1} key={c.id} id={c.slug} className={current === i ? 'now' : ''}>
            <p className="eyebrow">
              {[
                c.day ? 'Day ' + c.day : 'Chapter ' + String(i + 1).padStart(2, '0'),
                dated(c.date),
                c.distance != null ? km(c.distance) : '',
                c.elevation != null ? c.elevation + ' m' : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <h2>{c.title}</h2>
            <Prose text={c.body} />
            <Gallery items={c.media} />
            {c.note && <blockquote>{c.note}</blockquote>}
            {c.credit && <p className="small">{c.credit}</p>}
            <div className="chapterNav">
              {i > 0 && <button onClick={() => go(ride, list[i - 1])}>← Previous</button>}
              <Share slug={c.slug} />
              {i < list.length - 1 && <button onClick={() => go(ride, list[i + 1])}>Next →</button>}
            </div>
          </article>
        ))}
      </div>
      {hasMap && <aside>{map}</aside>}
    </div>
  )
}
