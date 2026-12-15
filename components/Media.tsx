'use client'
import { useRef, useState } from 'react'
import { Expand, X, ArrowRight, ArrowLeft } from 'lucide-react'
import Markdown from 'react-markdown'
import { Photo } from './Photo'
import type { Media } from '@/lib/model'
export function Prose({ text }: { text: string }) {
  return (
    <div className="prose">
      <Markdown skipHtml disallowedElements={['img']} components={{ h1: 'h3', h2: 'h3' }}>
        {text}
      </Markdown>
    </div>
  )
}
export function Clip({ m }: { m: Media }) {
  const [broken, fail] = useState(false)
  return (
    <figure>
      {broken ? (
        <div className="contours p-6">Recording unavailable · {m.alt}</div>
      ) : m.kind === 'video' ? (
        <video
          controls
          playsInline
          preload="none"
          aria-label={m.alt}
          src={m.src}
          onError={() => fail(true)}
        />
      ) : m.kind === 'audio' ? (
        <audio controls preload="none" aria-label={m.alt} src={m.src} onError={() => fail(true)} />
      ) : (
        <Photo item={m} />
      )}
      {m.caption && <figcaption>{m.caption}</figcaption>}
      {m.transcript && (
        <details>
          <summary>Transcript</summary>
          <Prose text={m.transcript} />
        </details>
      )}
    </figure>
  )
}
export function Gallery({ items, grid = false }: { items: Media[]; grid?: boolean }) {
  const box = useRef<HTMLDialogElement>(null)
  const [index, set] = useState<number | null>(null)
  const step = (n: number) => set((i) => ((i ?? 0) + items.length + n) % items.length)
  return (
    <div className={grid ? 'gallery' : 'mediaBlocks'}>
      {items.map((m, i) => (
        <div key={i}>
          {m.kind === 'image' || grid ? (
            <button
              className="lightButton"
              onClick={() => {
                set(i)
                box.current?.showModal()
              }}
              aria-label={'View ' + m.alt}
            >
              {m.kind === 'image' ? (
                <Photo item={m} sizes={grid ? '45vw' : '100vw'} />
              ) : (
                <span>{m.alt}</span>
              )}
              <Expand size={20} />
            </button>
          ) : (
            <Clip m={m} />
          )}
          {m.kind === 'image' && m.caption && !grid && <p className="small">{m.caption}</p>}
        </div>
      ))}
      <dialog
        className="lightbox"
        aria-label="Media viewer"
        ref={box}
        onClose={() => set(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1)
          if (e.key === 'ArrowLeft') step(-1)
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <span className="micro">
            {(index ?? 0) + 1} / {items.length}
          </span>
          <div className="flex gap-2">
            {items.length > 1 && (
              <>
                <button aria-label="Previous frame" className="round" onClick={() => step(-1)}>
                  <ArrowLeft />
                </button>
                <button aria-label="Next frame" className="round" onClick={() => step(1)}>
                  <ArrowRight />
                </button>
              </>
            )}
            <button
              className="round"
              aria-label="Close viewer"
              onClick={() => box.current?.close()}
            >
              <X />
            </button>
          </div>
        </div>
        {index !== null && <Clip key={index} m={items[index]} />}
      </dialog>
    </div>
  )
}
