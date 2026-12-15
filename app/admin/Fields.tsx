'use client'
import { useState } from 'react'
import { Photo } from '@/components/Photo'
import { Clip } from '@/components/Media'
import {
  km,
  type Media,
  type Place,
  type Ride,
  type Track,
  type Chapter,
  categories,
} from '@/lib/model'
import { measure } from '@/lib/track'

export const uid = () => crypto.randomUUID()
export function Field({
  name,
  v,
  on,
  kind = 'text',
  hint,
}: {
  name: string
  v?: string
  on: (s: string) => void
  kind?: string
  hint?: string
}) {
  return (
    <label>
      {name}
      {kind === 'area' ? (
        <textarea placeholder={hint} value={v ?? ''} onChange={(e) => on(e.target.value)} />
      ) : (
        <input
          placeholder={hint}
          type={kind}
          value={v ?? ''}
          onChange={(e) => on(e.target.value)}
        />
      )}
    </label>
  )
}
export function Num({ name, v, on }: { name: string; v?: number; on: (n?: number) => void }) {
  return (
    <Field
      name={name}
      kind="number"
      v={v?.toString()}
      on={(s) => on(s === '' ? undefined : Number(s))}
    />
  )
}
export function Pick({
  name,
  v,
  on,
  items,
}: {
  name: string
  v?: string
  on: (s: string) => void
  items: readonly (string | [string, string])[]
}) {
  return (
    <label>
      {name}
      <select value={v || ''} onChange={(e) => on(e.target.value)}>
        {items.map((a) =>
          typeof a === 'string' ? (
            <option key={a}>{a}</option>
          ) : (
            <option key={a[0]} value={a[0]}>
              {a[1]}
            </option>
          ),
        )}
      </select>
    </label>
  )
}
export function move<T>(arr: T[], i: number, step: number) {
  const next = arr.slice(),
    [item] = next.splice(i, 1)
  if (step !== 0) next.splice(i + step, 0, item)
  return next
}
export function Order({
  i,
  n,
  on,
  remove = true,
}: {
  i: number
  n: number
  on: (step: number) => void
  remove?: boolean
}) {
  return (
    <span className="actions my-3">
      <button aria-label="Move up" disabled={i <= 0} onClick={() => on(-1)}>
        ↑
      </button>
      <button aria-label="Move down" disabled={i >= n - 1} onClick={() => on(1)}>
        ↓
      </button>
      {remove && <button onClick={() => on(0)}>Remove</button>}
    </span>
  )
}
export const place = (): Place => ({ id: uid(), name: '', lon: 0, lat: 0 })
export function Location({ p, on }: { p: Place; on: (p: Place) => void }) {
  return (
    <div className="row">
      <Field name="Public place" v={p.name} on={(name) => on({ ...p, name })} />
      <Field name="Shared place ID" v={p.id} on={(id) => on({ ...p, id })} />
      <Num name="Longitude" v={p.lon} on={(lon) => on({ ...p, lon: lon ?? 0 })} />
      <Num name="Latitude" v={p.lat} on={(lat) => on({ ...p, lat: lat ?? 0 })} />
      <label>
        Mountain pass
        <input
          type="checkbox"
          checked={!!p.pass}
          onChange={(e) => on({ ...p, pass: e.target.checked })}
        />
      </label>
    </div>
  )
}
function Upload({
  accept,
  on,
  cuts,
}: {
  accept: string
  on: (item: Media & Track) => void
  cuts?: object
}) {
  const [msg, set] = useState('')
  return (
    <label>
      {msg || 'Upload ' + accept}
      <input
        type="file"
        accept={accept}
        disabled={msg === 'Processing…'}
        onChange={async (e) => {
          const input = e.currentTarget,
            file = input.files?.[0]
          if (!file) return
          const form = new FormData()
          form.set('file', file)
          if (cuts) form.set('privacy', JSON.stringify(cuts))
          set('Processing…')
          try {
            const r = await fetch('/api/upload', { method: 'POST', body: form })
            const data = await r.json()
            if (!r.ok) throw Error(data.error)
            on(data)
            set('Uploaded · Save to keep')
          } catch (e) {
            set(e instanceof Error ? e.message : 'Upload failed')
          } finally {
            input.value = ''
          }
        }}
      />
    </label>
  )
}
function Asset({ m, on }: { m: Media; on: (m: Media) => void }) {
  return (
    <>
      <div className="row">
        <Field name="Alternative text" v={m.alt} on={(alt) => on({ ...m, alt })} />
        <Field name="Caption" v={m.caption} on={(caption) => on({ ...m, caption })} />
      </div>
      {m.kind === 'image' ? (
        <>
          <div className="row">
            <Num name="Desktop focus X %" v={m.focus ?? 50} on={(focus) => on({ ...m, focus })} />
            <Num
              name="Portrait focus X %"
              v={m.mobile ?? 50}
              on={(mobile) => on({ ...m, mobile })}
            />
          </div>
          <div className="flex gap-2">
            <div className="w-2/3 h-48">
              <Photo item={m} />
            </div>
            <div className="w-28 h-48">
              <Photo item={{ ...m, focus: m.mobile }} />
            </div>
          </div>
        </>
      ) : (
        <>
          <Clip m={m} />
          <Field
            name="Transcript"
            kind="area"
            v={m.transcript}
            on={(transcript) => on({ ...m, transcript })}
          />
        </>
      )}
    </>
  )
}
export function CoverField({
  v,
  on,
  name = 'Cover photograph',
}: {
  v?: Media
  on: (m?: Media) => void
  name?: string
}) {
  return (
    <details>
      <summary>{name}</summary>
      <Upload accept=".jpg,.jpeg,.png,.webp" on={on} />
      {v && (
        <>
          <Asset m={v} on={on} />
          <button onClick={() => on()}>Clear photo</button>
        </>
      )}
    </details>
  )
}
export function Blocks({ items, on }: { items: Media[]; on: (v: Media[]) => void }) {
  return (
    <details>
      <summary>Photographs, clips & narration ({items.length})</summary>
      {items.map((m, i) => (
        <div key={m.id + i}>
          <Asset m={m} on={(item) => on(items.map((b, j) => (j === i ? item : b)))} />
          <Order i={i} n={items.length} on={(d) => on(move(items, i, d))} />
        </div>
      ))}
      <Upload accept=".jpg,.jpeg,.png,.webp,.mp4,.m4a" on={(m) => on([...items, m])} />
    </details>
  )
}
function Import({ track, on }: { track?: Track; on: (t?: Track) => void }) {
  const [start, a] = useState<number | undefined>(500),
    [end, b] = useState<number | undefined>(500)
  const [zones, set] = useState<{ lon: number; lat: number; radius: number }[]>([])
  return (
    <details>
      <summary>Import GPX & protect locations</summary>
      <p className="small">
        Set cuts before selecting the file. Import again to apply changes. Hiding a chapter location
        requires removing its stop separately. Check the public preview before publishing.
      </p>
      <div className="row">
        <Num name="Trim start (m)" v={start} on={a} />
        <Num name="Trim end (m)" v={end} on={b} />
      </div>
      {zones.map((z, i) => (
        <div key={i} className="row">
          {(['lon', 'lat', 'radius'] as const).map((k) => (
            <Num
              key={k}
              name={k === 'radius' ? 'Hide radius (m)' : k}
              v={z[k]}
              on={(v) => set(zones.map((f, j) => (i === j ? { ...z, [k]: v ?? 0 } : f)))}
            />
          ))}
          <button onClick={() => set(zones.filter((_, j) => j !== i))}>Remove zone</button>
        </div>
      ))}
      <button onClick={() => set([...zones, { lon: 0, lat: 0, radius: 500 }])}>
        Add privacy zone
      </button>
      <Upload accept=".gpx" cuts={{ start, end, zones }} on={on} />
      {track && (
        <>
          <p>
            {track.segments.length} segments · {km(measure(track.segments).total)} visible
          </p>
          <button onClick={() => on()}>Hide entire track</button>
        </>
      )}
    </details>
  )
}
function ChapterFields({ c, on }: { c: Chapter; on: (patch: Partial<Chapter>) => void }) {
  const stop = c.stop
  return (
    <>
      <div className="row">
        <Field name="Chapter title" v={c.title} on={(title) => on({ title })} />
        <Field name="Anchor slug" v={c.slug} on={(slug) => on({ slug })} />
      </div>
      <div className="row">
        <Num name="Day" v={c.day} on={(day) => on({ day })} />
        <Field
          name="Local date"
          kind="date"
          v={c.date}
          on={(date) => on({ date: date || undefined })}
        />
        <Num name="Elevation (m)" v={c.elevation} on={(elevation) => on({ elevation })} />
        <Num name="Distance (m)" v={c.distance} on={(distance) => on({ distance })} />
      </div>
      <Field name="Chapter Markdown" kind="area" v={c.body} on={(body) => on({ body })} />
      <Field name="Personal note (public)" v={c.note} on={(note) => on({ note })} />
      <Field name="Companion credit with permission" v={c.credit} on={(credit) => on({ credit })} />
      <Blocks items={c.media} on={(media) => on({ media })} />
      {stop ? (
        <>
          <Location p={stop.place} on={(place) => on({ stop: { ...stop, place } })} />
          <Num
            name="Anchor on public track (m) · blank uses nearest point"
            v={stop.at}
            on={(at) => on({ stop: { ...stop, at } })}
          />
          <button onClick={() => on({ stop: undefined })}>Hide stop</button>
        </>
      ) : (
        <button onClick={() => on({ stop: { id: uid(), place: place() } })}>
          Assign public stop
        </button>
      )}
    </>
  )
}
export function RideFields({ r, on }: { r: Ride; on: (patch: Partial<Ride>) => void }) {
  return (
    <>
      <div className="row">
        <Field name="Region" v={r.region} on={(region) => on({ region })} />
        {(['start', 'end'] as const).map((k) => (
          <Field
            key={k}
            name={k + ' · Karachi'}
            kind="date"
            v={r[k]}
            on={(s) => on({ [k]: s || undefined })}
          />
        ))}
      </div>
      <div className="row">
        {(
          [
            ['verifiedMetres', 'Verified distance (m)'],
            ['days', 'Days'],
            ['litres', 'Fuel (L)'],
            ['camping', 'Camping nights'],
          ] as const
        ).map(([k, name]) => (
          <Num key={k} name={name} v={r[k]} on={(v) => on({ [k]: v })} />
        ))}
      </div>
      <Field
        name="Consenting companions · comma separated"
        v={r.companions?.join(',')}
        on={(v) => on({ companions: v ? v.split(',') : undefined })}
      />
      <Field
        name="Verified trip web link (HTTPS)"
        v={r.tripUrl}
        on={(v) => on({ tripUrl: v || undefined })}
      />
      <Import track={r.track} on={(track) => on({ track })} />
      <section>
        <h4>Chapters</h4>
        {r.chapters.map((c, i) => (
          <details key={c.id}>
            <summary>
              {i + 1} · {c.title}
            </summary>
            <Order
              n={r.chapters.length}
              i={i}
              on={(d) => on({ chapters: move(r.chapters, i, d) })}
            />
            <ChapterFields
              c={c}
              on={(patch) =>
                on({ chapters: r.chapters.map((b) => (b.id === c.id ? { ...b, ...patch } : b)) })
              }
            />
          </details>
        ))}
        <button
          onClick={() =>
            on({
              chapters: [
                ...r.chapters,
                {
                  id: uid(),
                  title: 'New chapter',
                  body: '',
                  slug: 'chapter-' + (r.chapters.length + 1),
                  media: [],
                },
              ],
            })
          }
        >
          Add chapter
        </button>
      </section>
      <details>
        <summary>Expenses in PKR</summary>
        {r.expenses.map((e, i) => {
          const change = (patch: Partial<typeof e>) =>
            on({ expenses: r.expenses.map((a, j) => (j === i ? { ...a, ...patch } : a)) })
          return (
            <div className="row" key={e.id}>
              <Pick
                name="Category"
                items={categories}
                v={e.category}
                on={(v) => change({ category: v as typeof e.category })}
              />
              <Num name="My share" v={e.mine} on={(mine) => change({ mine })} />
              <Num name="Group" v={e.group} on={(group) => change({ group })} />
              <button onClick={() => on({ expenses: move(r.expenses, i, 0) })}>Remove</button>
            </div>
          )
        })}
        <button onClick={() => on({ expenses: [...r.expenses, { id: uid(), category: 'Fuel' }] })}>
          Add expense
        </button>
      </details>
      <Field name="Closing note" kind="area" v={r.closing} on={(closing) => on({ closing })} />
    </>
  )
}
