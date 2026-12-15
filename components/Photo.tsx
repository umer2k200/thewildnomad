'use client'
import { useState, type CSSProperties } from 'react'
import type { Media } from '@/lib/model'

export function Photo({
  item,
  priority = false,
  className = '',
  sizes = '100vw',
}: {
  item?: Media
  priority?: boolean
  className?: string
  sizes?: string
}) {
  const [failed, setFailed] = useState('')
  if (!item || failed === item.src)
    return (
      <div
        className={'contours ' + className}
        role="img"
        aria-label={item?.alt || 'Topographic study'}
      />
    )
  const { src, alt, focus = 50, mobile = focus } = item
  return (
    <img
      ref={(node) => {
        if (node?.complete && !node.naturalWidth) setFailed(src)
      }}
      className={'photo ' + className}
      width={1672}
      height={941}
      style={{ '--focus': focus + '%', '--mobile': mobile + '%' } as CSSProperties}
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
