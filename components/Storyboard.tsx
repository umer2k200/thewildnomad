'use client'
import { useEffect, useState } from 'react'
import { Clip } from './Media'
import type { Media } from '@/lib/model'
export default function Storyboard({ media }: { media: Media[] }) {
  const [step, set] = useState(0),
    [playing, play] = useState(false)
  useEffect(() => {
    if (!playing) return
    const id = setTimeout(
      () => {
        if (step === 2) {
          play(false)
        } else set(step + 1)
      },
      step === 1 ? 4500 : 3200,
    )
    return () => clearTimeout(id)
  }, [step, playing])
  return (
    <section className="board wrap">
      <div className="actions mb-5">
        <span className="eyebrow mr-auto">Bridge storyboard</span>
        <button
          className="btn"
          onClick={() => {
            if (!playing && step === 2) set(0)
            play(!playing)
          }}
        >
          {playing ? 'Pause' : step === 2 ? 'Replay' : 'Play sequence'}
        </button>
        <a href="#after" onClick={() => play(false)}>
          Skip ↓
        </a>
      </div>
      <div className={'shot frame' + step + (playing ? ' rolling' : '')} key={step}>
        <Clip m={media[step]} />
        <div className="trace" />
      </div>
      <nav className="jump">
        {['Approach', 'Park & look down', 'Cross'].map((s, i) => (
          <button
            key={s}
            className={step === i ? 'accent' : ''}
            onClick={() => {
              set(i)
              play(false)
            }}
          >
            {s}
          </button>
        ))}
      </nav>
      <div id="after" />
    </section>
  )
}
