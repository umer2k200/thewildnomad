'use client'
import { useEffect, useRef } from 'react'
import type { Ride } from '@/lib/model'
import { dated } from '@/lib/model'
import { Gallery, Prose } from './Media'

export default function Timeline({ ride }: { ride: Ride }) {
  const list = ride.chapters
  const root = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)

  useEffect(() => {
    const box = root.current
    const stroke = path.current
    if (!box || !stroke) return
    let dispose = () => {}
    let dead = false
    const draw = () => {
      const host = box.getBoundingClientRect()
      const points = Array.from(box.querySelectorAll<HTMLElement>('.timelineNode')).map((node) => {
        const spot = node.getBoundingClientRect()
        return [spot.left + spot.width / 2 - host.left, spot.top + spot.height / 2 - host.top]
      })
      if (points.length < 2) return
      stroke.setAttribute(
        'd',
        points.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' '),
      )
    }
    draw()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const watch = new ResizeObserver(draw)
    watch.observe(box)
    window.addEventListener('resize', draw)
    if (!reduced)
      Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
        if (dead) return
        gsap.registerPlugin(ScrollTrigger)
        draw()
        const ctx = gsap.context(() => {
          const length = stroke.getTotalLength()
          gsap.set(stroke, { strokeDasharray: length, strokeDashoffset: length })
          gsap.to(stroke, {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: { trigger: box, start: 'top 75%', end: 'bottom 70%', scrub: 0.6 },
          })
          box.querySelectorAll('article').forEach((article, i) => {
            gsap.from(article.querySelector('.timelineBody'), {
              x: i % 2 ? 48 : -48,
              opacity: 0.2,
              scrollTrigger: { trigger: article, start: 'top 88%', end: 'top 55%', scrub: true },
            })
          })
        }, box)
        dispose = () => ctx.revert()
        ScrollTrigger.refresh()
      })
    return () => {
      dead = true
      dispose()
      watch.disconnect()
      window.removeEventListener('resize', draw)
    }
  }, [list])

  return (
    <div id="story" className="timeline wrap" ref={root}>
      <svg className="timelinePath" aria-hidden="true">
        <path ref={path} d="" />
      </svg>
      {list.map((c, i) => (
        <article
          key={c.id}
          id={c.slug}
          tabIndex={-1}
          className={'timelineStop ' + (i % 2 ? 'right' : 'left')}
        >
          <div className="timelineBody">
            <div className="timelineCopy">
              <p className="eyebrow">
                {[c.day ? 'Day ' + c.day : 'Chapter ' + String(i + 1).padStart(2, '0'), dated(c.date)]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <h2>{c.title}</h2>
              <Prose text={c.body} />
            </div>
            {!!c.media.length && (
              <div className="timelineMedia">
                <Gallery items={c.media.filter((m) => m.kind !== 'audio')} grid />
              </div>
            )}
          </div>
          <span className="timelineNode" />
        </article>
      ))}
    </div>
  )
}
