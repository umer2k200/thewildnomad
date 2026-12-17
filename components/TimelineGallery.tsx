'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowLeft, Play, Expand, Pause, X } from 'lucide-react'
import type { Media } from '@/lib/model'
import { Photo } from './Photo'
import { Clip } from './Media'
import styles from './TripTimeline.module.css'

const portrait = (item: Media) => (item.height ?? 0) > (item.width ?? 0)

// Match the keyboard and viewer sequence to the arrangement on the page.
function mosaic(items: Media[]) {
  const tall = items.filter(portrait)
  const wide = items.filter((m) => !portrait(m))
  if (items.length === 2 && tall.length === 1) return { layout: styles.pair, items }
  if (items.length === 3 && tall.length === 1)
    return { layout: styles.trio, items: [...wide, ...tall] }
  if (items.length === 4 && tall.length === 2)
    return { layout: styles.quartet, items: [wide[0], ...tall, wide[1]] }
  if (items.length === 5 && tall.length === 2)
    return { layout: styles.twoTall, items: [wide[0], tall[0], wide[1], tall[1], wide[2]] }
  if (items.length === 5 && tall.length === 3)
    return { layout: styles.mixed, items: [...tall, ...wide] }
  if (items.length === 5 && tall.length === 4)
    return { layout: styles.fourTall, items: [...wide, ...tall] }
  return { layout: '', items }
}

export default function TimelineGallery({
  items: source,
  title,
  film = false,
  live = false,
}: {
  items: Media[]
  title: string
  film?: boolean
  live?: boolean
}) {
  const { layout, items } = mosaic(source)
  const box = useRef<HTMLDialogElement>(null)
  const tiles = useRef<HTMLDivElement>(null)
  const reel = useRef<HTMLVideoElement>(null)
  const swipe = useRef<number | null>(null)
  const [index, pick] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [preview, setPreview] = useState(false)
  const hasClips = !film && source.some((item) => item.kind === 'video')
  const [playback, setPlayback] = useState<'auto' | 'play' | 'pause'>('auto')
  const [failed, fail] = useState(false)
  const step = (delta: number) =>
    pick((previous) => ((previous ?? 0) + delta + items.length) % items.length)
  const current = index === null ? null : items[index]
  const selected = items[0]
  useEffect(() => {
    const video = reel.current
    if (!video) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const sync = () => {
      const paused = playback === 'pause' || (playback === 'auto' && reduced.matches)
      if (!visible || document.hidden || paused || index !== null) video.pause()
      else void video.play().catch(() => {})
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        sync()
      },
      { threshold: 0.28 },
    )
    observer.observe(video)
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      video.pause()
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
    }
  }, [playback, index, failed])
  useEffect(() => {
    const root = tiles.current
    if (!root || !hasClips) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    const sync = () => {
      setPreview(visible && !document.hidden && !reduced.matches)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        sync()
      },
      { threshold: 0.35 },
    )
    observer.observe(root)
    document.addEventListener('visibilitychange', sync)
    reduced.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
    }
  }, [hasClips])
  if (!items.length) return null
  const open = (i: number) => {
    pick(i)
    box.current?.showModal()
  }
  return (
    <div className={styles.gallery}>
      {film ? (
        <figure className={styles.film}>
          <div className={styles.screen}>
            {!failed ? (
              <video
                ref={reel}
                muted
                playsInline
                loop
                preload="none"
                poster={selected.poster}
                src={selected.src}
                aria-label={title}
                onError={() => fail(true)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
              />
            ) : (
              <div className="contours p-6">Film unavailable</div>
            )}
            {!failed && (
              <div className={styles.transport}>
                <button
                  onClick={() => {
                    const video = reel.current
                    if (!video) return
                    if (video.paused) {
                      setPlayback('play')
                      void video.play().catch(() => {})
                    } else {
                      setPlayback('pause')
                      video.pause()
                    }
                  }}
                  aria-label={playing ? 'Pause trip film' : 'Play trip film'}
                >
                  {playing ? <Pause /> : <Play />}
                </button>
                <button aria-label="Expand trip film" onClick={() => open(0)}>
                  <Expand />
                </button>
              </div>
            )}
          </div>
          <figcaption className="micro">
            Trip film <span /> {selected.alt}
          </figcaption>
        </figure>
      ) : (
        <div
          ref={tiles}
          className={[styles.tiles, styles['count' + items.length], layout].join(' ')}
        >
          {items.map((m, i) => {
            const video = m.kind === 'video'
            const play = video && preview && index === null
            const poster = video && m.poster && !play ? m.poster : undefined
            return (
              <button
                className={portrait(m) ? styles.portrait : styles.landscape}
                type="button"
                key={m.id}
                onClick={() => open(i)}
                aria-label={
                  (video ? 'Play ' : 'View ') + m.alt + ' · ' + (i + 1) + ' of ' + items.length
                }
              >
                {video && !poster ? (
                  <video
                    key={play ? 'preview' : 'still'}
                    src={m.src}
                    poster={m.poster}
                    autoPlay={play}
                    playsInline
                    muted
                    loop
                    preload={live && !m.poster ? 'metadata' : 'none'}
                    aria-label={m.alt}
                  />
                ) : (
                  <Photo
                    item={poster ? { ...m, kind: 'image', src: poster } : m}
                    sizes="(max-width: 760px) 85vw, 32vw"
                  />
                )}
                {!play && <span className={styles.expand}>{video ? <Play /> : <Expand />}</span>}
              </button>
            )
          })}
        </div>
      )}
      {!film && items.length === 1 && selected.caption && selected.caption !== title && (
        <p className={styles.frameCaption}>{selected.caption}</p>
      )}
      <dialog
        ref={box}
        className={styles.viewer}
        aria-label={title + ' gallery'}
        onClose={() => pick(null)}
        onClick={(e) => {
          if (e.target === box.current) box.current.close()
        }}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLVideoElement || items.length === 1) return
          if (e.key === 'ArrowLeft') step(-1)
          if (e.key === 'ArrowRight') step(1)
        }}
      >
        <header>
          <strong>{title}</strong>
          <span className="micro">
            {(index ?? 0) + 1} / {items.length}
          </span>
          <div>
            {items.length > 1 && (
              <>
                <button aria-label="Previous frame" onClick={() => step(-1)}>
                  <ArrowLeft />
                </button>
                <button aria-label="Next frame" onClick={() => step(1)}>
                  <ArrowRight />
                </button>
              </>
            )}
            <button aria-label="Close viewer" onClick={() => box.current?.close()}>
              <X />
            </button>
          </div>
        </header>
        {current && (
          <div
            className={styles.full}
            onTouchStart={(e) => {
              swipe.current = e.touches.length === 1 ? e.touches[0].clientX : null
            }}
            onTouchEnd={(e) => {
              if (swipe.current === null || items.length < 2) return
              const dx = e.changedTouches[0].clientX - swipe.current
              if (Math.abs(dx) > 60) step(dx > 0 ? -1 : 1)
              swipe.current = null
            }}
          >
            <Clip key={current.id} m={current} />
          </div>
        )}
      </dialog>
    </div>
  )
}
