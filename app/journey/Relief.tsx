'use client'

import { useEffect, useRef } from 'react'
import styles from './journey.module.css'

// An illustrative height field behind the prints. Project back to front so
// each nearer ridge masks the lines behind it. This is not trip elevation data.
function draw(canvas: HTMLCanvasElement) {
  const width = canvas.clientWidth,
    height = canvas.clientHeight
  const ctx = canvas.getContext('2d')
  if (!width || !height || !ctx) return
  const scale = Math.min(window.devicePixelRatio, 1.6, 2560 / width)
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  ctx.scale(scale, scale)
  const cols = Math.ceil(Math.min(500, width / 3))
  const rows = Math.ceil(Math.min(105, height / 6))
  const peak = (x: number, z: number, cx: number, cz: number, spread: number) =>
    Math.exp(-((x - cx) ** 2 + (z - cz) ** 2 * 0.24) / spread)
  ctx.lineWidth = 0.8
  for (let j = 0; j <= rows; j++) {
    const depth = j / rows
    const perspective = 1 / (1.66 - depth * 0.66)
    const z = depth * 1.45
    ctx.beginPath()
    for (let i = 0; i <= cols; i++) {
      const u = i / cols
      const x = (u - 0.56) / perspective + 0.56
      const r = x + 0.043 * Math.sin(7 * z + 2 * x) + 0.016 * Math.sin(24 * x + 11 * z)
      const ridge =
        peak(r, z, 0.3, 0.48, 0.055) * 0.37 +
        peak(r, z, 0.79, 0.31, 0.039) * 0.64 +
        peak(r, z, 0.58, 0.76, 0.028) * 0.5 +
        peak(r, z, 1.02, 0.94, 0.019) * 0.71 +
        peak(r, z, -0.15, 1.02, 0.05) * 0.52
      const crags =
        Math.sin(48 * r + 5 * z) * 0.097 +
        Math.sin(110 * r - 7 * z) * 0.048 +
        Math.sin(185 * x + z * 17) * 0.025 +
        Math.cos(329 * x + z * 6) * 0.013
      const h = ridge * (1 + crags) + 0.038 * Math.sin(9 * x + 4 * z)
      const y = 0.62 + perspective * (depth * 0.59 - h * 1.19)
      ctx.lineTo(u * width, y * height)
    }
    ctx.lineTo(width, height + 2)
    ctx.lineTo(0, height + 2)
    ctx.fillStyle = '#121212'
    ctx.fill()
    ctx.strokeStyle = j % 7 === 0 ? '#73695c' : '#504a41'
    ctx.stroke()
  }
}

export default function Relief() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const watch = new ResizeObserver(() => draw(canvas))
    watch.observe(canvas)
    return () => watch.disconnect()
  }, [])
  return <canvas ref={ref} className={styles.relief} aria-hidden="true" />
}
