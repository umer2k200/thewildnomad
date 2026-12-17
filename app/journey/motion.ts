import { useRef, type MouseEvent, type TouchEvent } from 'react'

export const count = (value: number) => String(value).padStart(2, '0')

export function jumpTo(e: MouseEvent, id: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
  const target = document.getElementById(id)
  if (!target) return
  e.preventDefault()
  const hash = '#' + id
  if (location.hash !== hash) history.pushState(null, '', hash)
  const close = Math.abs(target.getBoundingClientRect().top) < innerHeight * 1.5
  const animate = close && !matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: animate ? 'smooth' : 'instant', block: 'start' })
  target.focus({ preventScroll: true })
}

export function useSwipe(turn: (by: number) => void) {
  const start = useRef<{ x: number; y: number } | null>(null)
  return {
    onTouchStart(e: TouchEvent) {
      const finger = e.touches[0]
      start.current = e.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null
    },
    onTouchCancel() {
      start.current = null
    },
    onTouchEnd(e: TouchEvent) {
      const origin = start.current
      start.current = null
      if (!origin || e.touches.length) return
      const dx = e.changedTouches[0].clientX - origin.x
      const dy = e.changedTouches[0].clientY - origin.y
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1)
    },
  }
}
