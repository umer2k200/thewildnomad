'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, Map as MapIcon, MoveUpRight } from 'lucide-react'
import { Photo } from './Photo'
import { mapLink, type Media, type Ride } from '@/lib/model'
import { measure } from '@/lib/track'
import RouteMap from './RouteMap'
export function Cover({ images, demo }: { images: Media[]; demo: boolean }) {
  const [index, set] = useState(0)
  function change(d: number) {
    set((i) => (i + d + images.length) % images.length)
  }
  return (
    <section className="cover">
      <div className="coverPhoto" key={index}>
        <Photo item={images[index]} priority sizes="(max-width: 600px) 800px, 100vw" />
      </div>
      <div className="coverText">
        <p className="eyebrow">A motorcycle journal</p>
        <h1>
          In search of roads
          <br />
          <span>
            worth remembering<span className="period">.</span>
            <svg viewBox="0 0 410 18" preserveAspectRatio="none" aria-hidden>
              <path fill="currentColor" d="M0 12Q125 -1 403 4L368 6l42 1Q171 6 3 16z" />
            </svg>
          </span>
        </h1>
        <p className="byline">
          Motorcycle journeys through Pakistan by <strong>Muhammad Umer Zeeshan.</strong>
        </p>
        <div className="actions">
          <Link className="btn" href="/map">
            <MapIcon size={19} />
            Explore the map
          </Link>
          <Link href="/expeditions" className="btn secondary">
            View expeditions <ArrowRight size={19} />
          </Link>
        </div>
      </div>
      <div className="coverFoot">
        <a href="#atlas" className="scrollCue micro">
          <ArrowDown size={20} />
          Scroll to explore
        </a>
        {images.length > 1 && (
          <div className="frames micro">
            <span className="frameLabel">{demo ? 'Demo frames' : 'Photographs'}</span>
            <span aria-live="polite">0{index + 1}</span>
            <div className="frameLine">
              {images.map((m, i) => (
                <i className={i === index ? 'selected' : ''} key={m.id} />
              ))}
            </div>
            <span>0{images.length}</span>
            <button className="round" aria-label="Previous photograph" onClick={() => change(-1)}>
              <ArrowLeft />
            </button>
            <button aria-label="Next photograph" className="round" onClick={() => change(1)}>
              <ArrowRight />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

export function Atlas({ ride }: { ride: Ride }) {
  const ref = useRef<HTMLElement>(null)
  const rides = useMemo(() => [ride], [ride])
  const total = useMemo(() => measure(ride.track?.segments || []).total, [ride])
  const [amount, set] = useState<number>()
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cleanup = () => {},
      dead = false
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (dead) return
        gsap.registerPlugin(ScrollTrigger)
        const ctx = gsap.context(() => {
          ScrollTrigger.create({
            trigger: ref.current,
            start: 'top 95%',
            end: 'center 60%',
            onUpdate: (self) => set(Math.round(self.progress * 100) / 100),
          })
          gsap.from('.atlasTitle', {
            y: 24,
            opacity: 0,
            scrollTrigger: {
              trigger: ref.current,
              start: 'top 85%',
              end: 'center 66%',
              scrub: true,
            },
          })
        }, ref)
        cleanup = () => ctx.revert()
      },
    )
    return () => {
      dead = true
      cleanup()
    }
  }, [])
  return (
    <section className="atlas contours" ref={ref} id="atlas">
      <div className="atlasTitle">
        <p className="eyebrow">From the route map</p>
        <h2>{ride.title}</h2>
        <Link className="textlink" href={mapLink(ride)}>
          Trace the ride <MoveUpRight size={17} />
        </Link>
      </div>
      <div className="atlasPlot">
        <RouteMap
          rides={rides}
          selected={ride}
          embedded
          progress={amount != null && amount < 1 ? total * amount : undefined}
          choose={(r, c) => location.assign(mapLink(r, c))}
        />
      </div>
    </section>
  )
}
