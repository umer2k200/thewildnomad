'use client'
import { useState, type CSSProperties } from 'react'
import type { Media } from '@/lib/model'

export function Photo({
  item,
  priority = false,
  className = '',
  sizes = '100vw',
  natural = false,
  onMeasure,
}: {
  item?: Media
  priority?: boolean
  className?: string
  sizes?: string
  natural?: boolean
  onMeasure?: (width: number, height: number) => void
}) {
  const [failed, setFailed] = useState('')
  const src = item?.kind === 'video' ? item.poster : item?.src
  if (!item || !src || failed === src)
    return (
      <div
        className={'contours ' + className}
        role="img"
        aria-label={item?.alt || 'Topographic study'}
      />
    )
  const { alt, focus = 50, mobile = focus } = item
  return (
    <img
      ref={(node) => {
        if (node?.complete && node.naturalWidth) onMeasure?.(node.naturalWidth, node.naturalHeight)
        else if (node?.complete) setFailed(src)
      }}
      onLoad={(e) => {
        const img = e.currentTarget
        if (img.naturalWidth) onMeasure?.(img.naturalWidth, img.naturalHeight)
      }}
      className={'photo ' + (natural ? 'natural ' : '') + className}
      width={natural ? undefined : 1672}
      height={natural ? undefined : 941}
      style={
        {
          '--focus': focus + '%',
          '--mobile': mobile + '%',
          '--anchor': (item.vertical ?? 50) + '%',
          '--hero': (item.hero ?? item.vertical ?? 50) + '%',
        } as CSSProperties
      }
      alt={alt}
      src={src}
      srcSet={
        src.startsWith('/demo/')
          ? src.replace('.webp', 'small.webp') + ' 800w, ' + src + ' 1672w'
          : undefined
      }
      sizes={sizes}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      onError={() => setFailed(src)}
    />
  )
}
