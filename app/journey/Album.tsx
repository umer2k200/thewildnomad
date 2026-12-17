'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowRight, MapPin } from 'lucide-react'
import type { Moment } from '@/lib/journey'
import { Photo } from '@/components/Photo'
import { count, jumpTo, useSwipe } from './motion'
import Relief from './Relief'
import styles from './journey.module.css'

type Print = Pick<Moment, 'id' | 'place' | 'when' | 'print'>

export default function Album({ prints, children }: { prints: Print[]; children: ReactNode }) {
  const [index, setIndex] = useState(0)
  const scene = useRef<HTMLElement>(null)
  const current = prints[index]
  const n = prints.length
  function step(by: number) {
    if (n > 1) setIndex((i) => (i + by + n) % n)
  }
  const swipe = useSwipe(step)
  useEffect(() => {
    const el = scene.current
    if (!el) return
    const media = matchMedia('(prefers-reduced-motion: no-preference)')
    let raf = 0
    function update() {
      raf = 0
      if (!el || !media.matches) return
      const rect = el.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > innerHeight) return
      el.style.setProperty('--rise', String(Math.max(0, -rect.top / rect.height)))
    }
    function move(e: PointerEvent) {
      if (!el || e.pointerType === 'touch' || !media.matches) return
      const rect = el.getBoundingClientRect()
      el.style.setProperty('--mx', String((e.clientX - rect.left) / rect.width - 0.5))
      el.style.setProperty('--my', String((e.clientY - rect.top) / rect.height - 0.5))
    }
    function rest() {
      el?.style.removeProperty('--mx')
      el?.style.removeProperty('--my')
    }
    function schedule() {
      if (!raf && media.matches) raf = requestAnimationFrame(update)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', rest)
    window.addEventListener('scroll', schedule, { passive: true })
    media.addEventListener('change', schedule)
    update()
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', rest)
      window.removeEventListener('scroll', schedule)
      media.removeEventListener('change', schedule)
      cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <section ref={scene} className={styles.hero} id="intro">
      <Relief />
      <div className={'wrap ' + styles.inside}>
        <div className={styles.bio}>{children}</div>
        {current && (
          <div
            className={styles.album}
            role="group"
            aria-label="Journey photographs"
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') step(-1)
              if (e.key === 'ArrowRight') step(1)
            }}
          >
            <a
              className={styles.deck}
              {...swipe}
              href={'#' + current.id}
              onClick={(e) => jumpTo(e, current.id)}
              aria-label={current.place + ' ' + current.when + ' · Jump to this moment'}
            >
              <span className={styles.fan} aria-hidden="true">
                {prints.map((p, i) => {
                  const layer = (i - index + n) % n
                  if (layer > 2 && layer !== n - 1) return null
                  return (
                    <span
                      key={p.id}
                      className={styles.print}
                      data-layer={layer < 3 ? layer : 'out'}
                    >
                      <span className={styles.image}>
                        <Photo
                          item={p.print}
                          priority={layer === 0}
                          sizes="(max-width: 760px) 76vw, 40vw"
                        />
                      </span>
                      {layer === 0 && (
                        <span className={styles.imprint}>
                          <MapPin />
                          <strong>{p.place}</strong> <i />
                          {p.when}
                          <ArrowDownRight />
                        </span>
                      )}
                    </span>
                  )
                })}
              </span>
            </a>
            {n > 1 && (
              <div className={styles.turn}>
                <button aria-label="Previous photograph" onClick={() => step(-1)}>
                  <ArrowLeft />
                </button>
                <span className="micro" aria-live="polite" aria-atomic="true">
                  <span className="sr-only">
                    {current.place}, {current.when},{' '}
                  </span>
                  {count(index + 1)}
                  <i /> <span>{count(n)}</span>
                </span>
                <button aria-label="Next photograph" onClick={() => step(1)}>
                  <ArrowRight />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
