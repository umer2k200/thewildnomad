'use client'
import { useRef, useState } from 'react'
import { Expand, X, ArrowRight, ArrowLeft, Play } from 'lucide-react'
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
export function WatchFilm({ item }: { item: Media }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [watching, setWatching] = useState(false)
  return (
    <>
      <button
        className="btn mt-6"
        aria-haspopup="dialog"
        onClick={() => {
          setWatching(true)
          dialog.current?.showModal()
        }}
      >
        <Play size={16} fill="currentColor" />
        Watch film
      </button>
      <dialog
        ref={dialog}
        className="lightbox"
        aria-label={item.alt}
        onClose={() => setWatching(false)}
      >
        <button
          className="round ml-auto mb-4"
          aria-label="Close film"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        {watching && <Clip m={item} />}
      </dialog>
    </>
  )
}
export function Clip({ m, autoplay = true }: { m: Media; autoplay?: boolean }) {
  const [broken, fail] = useState(false)
  return (
    <figure>
      {broken ? (
        <div className="contours p-6">Recording unavailable · {m.alt}</div>
      ) : m.kind === 'video' ? (
        <video
          ref={(node) => {
            if (node) node.muted = true
          }}
          controls
          muted
          playsInline
          autoPlay={autoplay}
          poster={m.poster}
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
function pack(items: Media[], shape: Record<number, string>) {
  const rows: number[][] = []
  let i = 0
  while (i < items.length) {
    if (
      i === 0 &&
      items.length >= 3 &&
      shape[0] === 'portrait' &&
      shape[1] === 'wide' &&
      shape[2] === 'wide'
    ) {
      rows.push([0, 1, 2])
      i = 3
      continue
    }
    const portrait = shape[i] === 'portrait'
    const size = portrait ? 3 : 2
    const row: number[] = []
    while (row.length < size && i < items.length && (shape[i] === 'portrait') === portrait) {
      row.push(i)
      i++
    }
    rows.push(row)
  }
  return rows
}
export function Gallery({ items, grid = false }: { items: Media[]; grid?: boolean }) {
  const box = useRef<HTMLDialogElement>(null)
  const [index, set] = useState<number | null>(null)
  const [shape, setShape] = useState<Record<number, string>>({})
  const step = (n: number) => set((i) => ((i ?? 0) + items.length + n) % items.length)
  const rows = grid ? pack(items, shape) : [items.map((_, i) => i)]
  return (
    <div className={grid ? 'gallery' : 'mediaBlocks'}>
      {rows.map((row, rowIndex) => (
        <div
          key={rowIndex}
          className={
            grid
              ? 'galleryRow ' +
                (row.length === 3 &&
                shape[row[0]] === 'portrait' &&
                shape[row[1]] === 'wide' &&
                shape[row[2]] === 'wide'
                  ? 'beside'
                  : (shape[row[0]] === 'portrait' ? 'portrait' : 'wide') + ' count-' + row.length)
              : undefined
          }
        >
          {(row.length === 3 &&
          shape[row[0]] === 'portrait' &&
          shape[row[1]] === 'wide' &&
          shape[row[2]] === 'wide'
            ? [row[0]]
            : row
          ).map((i) => {
            const m = items[i]
            return (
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
                    <Photo
                      item={m}
                      natural
                      sizes={grid ? '(max-width: 800px) 50vw, 33vw' : '100vw'}
                      onMeasure={
                        grid
                          ? (width, height) =>
                              setShape((current) =>
                                current[i]
                                  ? current
                                  : {
                                      ...current,
                                      [i]: height / width > 1.15 ? 'portrait' : 'wide',
                                    },
                              )
                          : undefined
                      }
                    />
                    {m.kind === 'video' ? <Play size={20} /> : <Expand size={20} />}
                  </button>
                ) : (
                  <Clip m={m} autoplay={false} />
                )}
                {m.kind === 'image' && m.caption && !grid && <p className="small">{m.caption}</p>}
              </div>
            )
          })}
          {row.length === 3 &&
            shape[row[0]] === 'portrait' &&
            shape[row[1]] === 'wide' &&
            shape[row[2]] === 'wide' && (
              <div className="besideVideos">
                {row.slice(1).map((i) => {
                  const m = items[i]
                  return (
                    <div key={i}>
                      <button
                        className="lightButton"
                        onClick={() => {
                          set(i)
                          box.current?.showModal()
                        }}
                        aria-label={'View ' + m.alt}
                      >
                        <Photo item={m} natural sizes="40vw" />
                        {m.kind === 'video' ? <Play size={20} /> : <Expand size={20} />}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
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
