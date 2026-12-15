'use client'
import { useEffect, useMemo, useState } from 'react'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { km, type Ride, type Chapter } from '@/lib/model'
import { frame, locate, measure } from '@/lib/track'

export default function Replay({
  ride,
  progress,
  set,
  follow,
  onFollow,
  choose,
}: {
  ride: Ride
  progress?: number
  set: (n: number) => void
  follow: boolean
  onFollow: () => void
  choose: (c: Chapter) => void
}) {
  const [running, play] = useState(false),
    [speed, rate] = useState(1)
  const profile = useMemo(() => measure(ride.track?.segments || []), [ride])
  const { total, parts } = profile
  const distance = progress ?? 0
  const elevation = frame(profile, distance).p?.[2]
  const paths = useMemo(() => {
    let min = Infinity,
      max = -Infinity
    parts.forEach((part) =>
      part.forEach(({ p }) => {
        if (p[2] != null) {
          min = Math.min(min, p[2])
          max = Math.max(max, p[2])
        }
      }),
    )
    return parts.map((part) =>
      part
        .map(({ p, d }, i) =>
          p[2] == null
            ? ''
            : (part[i - 1]?.p[2] == null ? 'M' : 'L') +
              ((d / total) * 500).toFixed(2) +
              ' ' +
              (54 - ((p[2] - min) / (max - min || 1)) * 48).toFixed(1),
        )
        .join(' '),
    )
  }, [parts, total])
  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => {
      if (document.hidden) {
        play(false)
        return
      }
      const next = Math.min(total, distance + (total / 600) * speed)
      set(next)
      if (next >= total) play(false)
    }, 40)
    return () => clearTimeout(timer)
  }, [running, total, distance, set, speed])
  if (!total) return null
  return (
    <div className="replay">
      <div className="flex items-center justify-between">
        <span className="micro">Route replay</span>
        <span className="micro">
          {elevation != null && Math.round(elevation) + ' m · '}
          {km(distance)} / {km(total)}
        </span>
      </div>
      <div className="profile">
        <svg viewBox="0 0 500 60" preserveAspectRatio="none" aria-label="Elevation by distance">
          {paths.map((d, i) => (
            <path d={d} stroke="#b1a594" fill="none" strokeWidth="1.5" key={i} />
          ))}
        </svg>
        {ride.chapters
          .filter((c) => c.stop)
          .map((c) => (
            <button
              key={c.id}
              title={c.title}
              style={{ left: (locate(profile, c) / total) * 100 + '%' }}
              aria-label={'Seek to ' + c.title}
              onClick={() => {
                play(false)
                choose(c)
              }}
            />
          ))}
        <input
          type="range"
          aria-label="Distance along route"
          min={0}
          max={total}
          step="any"
          value={distance}
          onChange={(e) => {
            play(false)
            set(+e.target.value)
          }}
        />
      </div>
      <div className="playbar">
        <button
          aria-label={running ? 'Pause replay' : 'Play route'}
          onClick={() => {
            if (distance >= total) set(0)
            play(!running)
          }}
        >
          {running ? <Pause /> : <Play />}
        </button>
        <button
          aria-label="Restart"
          onClick={() => {
            play(false)
            set(0)
          }}
        >
          <RotateCcw />
        </button>
        <select aria-label="Speed" value={speed} onChange={(e) => rate(+e.target.value)}>
          {[0.5, 1, 2, 4].map((n) => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={follow} onChange={onFollow} /> Follow
        </label>
      </div>
    </div>
  )
}
