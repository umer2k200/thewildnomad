import { useEffect, useRef, useState } from 'react'

// Layout is read only on a resize. During scrolling the path and the visible
// photographs move together using a single measurement of the timeline.
export function useTrail() {
  const root = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(-1)
  useEffect(() => {
    const host = root.current
    if (!host) return
    const svg = host.querySelector('svg[data-road]')
    const paths = svg?.querySelectorAll('path')
    const rows = Array.from(host.querySelectorAll<HTMLElement>('article'))
    const markers = Array.from(host.querySelectorAll<HTMLElement>('[data-waypoint]'))
    const prints = rows.map((row) => row.querySelector<HTMLElement>('[data-print]'))
    const anchors = new Set([...rows, ...host.querySelectorAll('h2')].map((el) => el.id))
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (!svg || !paths || !rows.length || !markers.length) return
    let start = 0,
      length = 0,
      raf = 0,
      current = -1
    let boxes: { top: number; mid: number; bottom: number; first: boolean }[] = []
    const read = (scrolled = false) => {
      const top = -host.getBoundingClientRect().top
      const center = top + innerHeight * 0.48
      const amount = Math.min(1, Math.max(0, (center - start) / length))
      paths[1].style.strokeDashoffset = String(motion.matches ? 0 : 1 - amount)
      const focus = top + Math.min(260, Math.max(110, innerHeight * 0.33))
      const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 1
      let next = 0
      boxes.forEach((box, i) => {
        if (atEnd || box.top <= focus) next = i
        const print = prints[i]
        if (!print || motion.matches || box.bottom < top - 100 || box.top > top + innerHeight + 100)
          return
        const t = Math.min(1, Math.max(-1, (box.mid - center) / (innerHeight * 0.62)))
        print.style.setProperty('--tilt', t.toFixed(3))
      })
      const position = focus >= 0 ? next : -1
      const changed = position !== current
      if (changed) {
        current = position
        setActive(position)
      }
      if (!scrolled) return
      const row = rows[next]
      const hash = location.hash.slice(1)
      if (top < -innerHeight * 0.4) {
        if (anchors.has(hash))
          history.replaceState(history.state, '', location.pathname + location.search)
      } else if (
        changed &&
        focus > 0 &&
        focus < host.offsetHeight &&
        hash !== row.id &&
        !(boxes[next].first && hash === 'y' + row.dataset.year)
      ) {
        history.replaceState(history.state, '', '#' + row.id)
      }
    }
    const measure = () => {
      const rect = svg.getBoundingClientRect()
      const offset = host.getBoundingClientRect().top
      boxes = rows.map((row) => {
        const r = row.getBoundingClientRect()
        const heading = row.previousElementSibling
        const first = heading?.tagName === 'H2'
        return {
          first,
          top: (first ? heading.getBoundingClientRect().top : r.top) - offset,
          mid: r.top - offset + r.height / 2,
          bottom: r.bottom - offset,
        }
      })
      const points = markers.map((m) => {
        const b = m.getBoundingClientRect()
        return {
          x: rect.width < 30 ? rect.width / 2 : b.left + b.width / 2 - rect.left,
          y: b.top + b.height / 2 - rect.top,
        }
      })
      start = points[0].y
      length = Math.max(1, points[points.length - 1].y - start)
      let d = 'M ' + points[0].x + ' ' + start
      for (let i = 1; i < points.length; i++) {
        const prev = points[i - 1],
          point = points[i]
        const bend = (point.y - prev.y) * 0.42
        d += ` C ${prev.x} ${prev.y + bend} ${point.x} ${point.y - bend} ${point.x} ${point.y}`
      }
      paths.forEach((path) => path.setAttribute('d', d))
      host.dataset.measured = 'true'
      read()
    }
    const restore = () => {
      const target = document.getElementById(location.hash.slice(1))
      if (target && anchors.has(target.id))
        target.scrollIntoView({ behavior: 'instant', block: 'start' })
    }
    const schedule = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0
          read(true)
        })
    }
    const watch = new ResizeObserver(measure)
    watch.observe(host)
    rows.forEach((row) => watch.observe(row))
    restore()
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', measure)
    window.addEventListener('hashchange', restore)
    motion.addEventListener('change', measure)
    return () => {
      watch.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', measure)
      window.removeEventListener('hashchange', restore)
      motion.removeEventListener('change', measure)
      cancelAnimationFrame(raf)
    }
  }, [])
  return { root, active: Math.max(0, active), started: active >= 0 }
}
