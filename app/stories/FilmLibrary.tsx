'use client'

import { useState, useRef } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Play, X } from 'lucide-react'
import Link from 'next/link'
import { Photo } from '@/components/Photo'
import { Clip } from '@/components/Media'
import type { films } from '@/lib/films'
import s from './films.module.css'

const number = (n: number) => String(n).padStart(2, '0')

export default function FilmLibrary({ clips }: { clips: ReturnType<typeof films> }) {
  const [index, set] = useState(0)
  const [playing, play] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const current = clips[index]
  const title = current.media.tripFilm
    ? current.media.alt.replace(', ' + current.when, '') || current.place
    : current.chapter || current.place
  function select(i: number) {
    const next = (i + clips.length) % clips.length
    set(next)
    const row = track.current
    const button = row?.children[next] as HTMLButtonElement | undefined
    if (row && button)
      row.scrollTo({
        left: button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
  }
  const controls = (
    <div className={s.controls}>
      <button aria-label="Previous film" className="round" onClick={() => select(index - 1)}>
        <ArrowLeft />
      </button>
      <span className="micro">
        {number(index + 1)} / {number(clips.length)}
      </span>
      <button aria-label="Next film" className="round" onClick={() => select(index + 1)}>
        <ArrowRight />
      </button>
    </div>
  )
  return (
    <section className={s.library} aria-label="Ride films">
      <div className={s.stage}>
        <div key={current.media.src} className={s.poster}>
          <Photo priority item={current.poster} />
        </div>
        <div className={s.info} aria-live="polite">
          <p className="eyebrow">Stories on film</p>
          <h1>{title}</h1>
          <p className="micro">{[current.place, current.when].filter(Boolean).join(' · ')}</p>
          <div className="actions">
            <button
              className="btn"
              aria-haspopup="dialog"
              onClick={() => {
                play(true)
                dialog.current?.showModal()
              }}
            >
              <Play size={17} fill="currentColor" />
              Play film
            </button>
            <Link href={current.href} className="textlink">
              {current.chapter ? 'Read chapter' : 'Read ride'} <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </div>
      <div className={s.desk}>
        {controls}
        <div ref={track} className={s.strip} role="group" aria-label="Choose a film">
          {clips.map((clip, i) => (
            <button key={clip.media.src} onClick={() => select(i)} aria-pressed={i === index}>
              <span>
                <Photo item={clip.poster} sizes="180px" />
                <Play size={14} fill="currentColor" />
              </span>
              <b>{number(i + 1)}</b>{' '}
              {clip.media.tripFilm ? 'Trip film' : clip.chapter || clip.place}
            </button>
          ))}
        </div>
      </div>
      <dialog
        ref={dialog}
        className="lightbox"
        aria-label={title}
        onClose={() => play(false)}
        onKeyDown={(e) => {
          if (e.target instanceof HTMLVideoElement) return
          if (e.key === 'ArrowRight') select(index + 1)
          if (e.key === 'ArrowLeft') select(index - 1)
        }}
      >
        <div className={s.bar}>
          {playing && controls}
          <button aria-label="Close film" className="round" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {playing && <Clip m={current.media} key={current.media.src} />}
      </dialog>
    </section>
  )
}
