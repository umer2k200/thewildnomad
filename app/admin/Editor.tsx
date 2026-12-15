'use client'
import { useState, useSyncExternalStore } from 'react'
import type { Snapshot } from '@/lib/store'
import { type Collection, type Site, type Story } from '@/lib/model'
import {
  Blocks,
  CoverField,
  Field,
  Location,
  Num,
  Order,
  Pick,
  RideFields,
  move,
  place,
  uid,
} from './Fields'
import { Gallery, Prose } from '@/components/Media'
import { Photo } from '@/components/Photo'
import Places from '@/components/Places'

type Item = Site[Collection][number]
const labels = { rides: 'Expeditions', stories: 'Stories', entries: 'Garage', plans: 'Bucket list' }
function fresh(k: Collection): Item {
  const id = uid(),
    base = { id, slug: 'new-' + id.slice(0, 8), title: 'Untitled', body: '', published: false }
  switch (k) {
    case 'rides':
      return { ...base, bikeId: 'gs150', region: '', expenses: [], chapters: [] }
    case 'stories':
      return { ...base, category: 'Essay', media: [] }
    case 'entries':
      return { ...base, bikeId: 'gs150', x: 50, y: 50, kind: 'Gear' }
    case 'plans':
      return { ...base, place: place() }
  }
}
export function Login({ preview }: { preview: boolean }) {
  const [error, set] = useState('')
  return (
    <form
      className="ownerForm"
      onSubmit={async (e) => {
        e.preventDefault()
        const r = await fetch('/api/session', {
          method: 'POST',
          body: new FormData(e.currentTarget),
        })
        if (r.ok) location.reload()
        else set('Access denied. Check your owner account and site URL.')
      }}
    >
      {!preview && (
        <>
          <label>
            Email
            <input required type="email" autoComplete="username" name="email" />
          </label>
          <label>
            Password
            <input required type="password" name="password" autoComplete="current-password" />
          </label>
        </>
      )}
      <button className="btn">{preview ? 'Open local preview' : 'Sign in'}</button>
      <p role="alert">{error}</p>
    </form>
  )
}
function Preview({ item }: { item: Item }) {
  return (
    <section className="editPreview">
      <p className="eyebrow">Content preview</p>
      {item.cover && <Photo item={item.cover} />}
      <h2>{item.title}</h2>
      <Prose text={item.body} />
      {'chapters' in item && (
        <>
          {(item.track || item.chapters.some((c) => c.stop)) && <Places rides={[item]} />}
          {item.chapters.map((c) => (
            <div key={c.id}>
              <h3>{c.title}</h3>
              <Prose text={c.body} />
              <Gallery items={c.media} />
              {c.note && <blockquote>{c.note}</blockquote>}
            </div>
          ))}
          {item.expenses.map((e) => (
            <p key={e.id}>
              {e.category} · My share {e.mine ?? '—'} · Group {e.group ?? '—'}
            </p>
          ))}
          <Prose text={item.closing || ''} />
        </>
      )}
      {'media' in item && <Gallery items={item.media} />}
      {'reason' in item && item.reason && <blockquote>{item.reason}</blockquote>}
      {'place' in item && <Places plans={[item]} />}
    </section>
  )
}
export function Editor({ data, demo }: { data: Snapshot; demo: boolean }) {
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  const [base, saved] = useState(data)
  const [site, setSite] = useState(data.content)
  const [tab, switchTo] = useState<Collection>('rides')
  const [index, select] = useState(0),
    [preview, toggle] = useState(false),
    [busy, wait] = useState(false),
    [msg, status] = useState('')
  const list: Item[] = site[tab],
    item = list[index]
  const dirty = site !== base.content
  function update(values: Item[]) {
    setSite({ ...site, [tab]: values })
    status('Unsaved changes')
  }
  function patch(fields: Partial<Item>) {
    update(list.map((r, i) => (i === index ? ({ ...r, ...fields } as Item) : r)))
  }
  function switchItem(k: Collection, i: number) {
    if (dirty && !confirm('Discard unsaved changes?')) return
    setSite(base.content)
    switchTo(k)
    select(i)
    toggle(false)
    status('')
  }
  async function save(published: boolean) {
    const content = { ...site, [tab]: list.map((r, i) => (i === index ? { ...r, published } : r)) }
    wait(true)
    status('Saving…')
    try {
      if (!published) content.bikes = base.content.bikes
      const res = await fetch('/api/journal', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision: base.revision, content }),
      })
      const result = await res.json()
      if (!res.ok) throw Error(result.error)
      saved({ content, revision: result.revision })
      setSite(content)
      status(published ? 'Published' : 'Draft saved')
    } catch (e) {
      status(e instanceof Error ? e.message : 'Save failed')
    } finally {
      wait(false)
    }
  }
  const options: [string, string][] = [
    ['', 'No linked ride'],
    ...site.rides.map((r) => [r.id, r.title] as [string, string]),
  ]
  const ride = item && 'rideId' in item ? site.rides.find((r) => r.id === item.rideId) : undefined
  const live = base.content[tab].find((r) => r.id === item?.id)?.published
  if (!hydrated) return <p className="wrap head">Opening private journal…</p>
  return (
    <div className="editor wrap">
      <div className="flex items-center justify-between mb-6">
        <p className="eyebrow">{demo ? 'Local demo' : 'Private journal'}</p>
        <button
          onClick={async () => {
            const f = new FormData()
            f.set('exit', '1')
            await fetch('/api/session', { method: 'POST', body: f })
            location.reload()
          }}
        >
          Sign out
        </button>
      </div>
      <div className="actions">
        {(Object.keys(labels) as Collection[]).map((k) => (
          <button key={k} aria-pressed={k === tab} onClick={() => switchItem(k, 0)}>
            {labels[k]}
          </button>
        ))}
      </div>
      <div className="row my-5">
        <Pick
          name={labels[tab]}
          items={list.map((r, i) => [
            String(i),
            r.title + (r.published ? ' · Public' : ' · Draft'),
          ])}
          v={String(index)}
          on={(i) => switchItem(tab, +i)}
        />
        <button
          disabled={dirty}
          onClick={() => {
            update([...list, fresh(tab)])
            select(list.length)
            toggle(false)
          }}
        >
          Create new
        </button>
      </div>
      {item && (
        <>
          <div className="editBar">
            <div className="actions">
              <button onClick={() => toggle(!preview)}>{preview ? 'Edit' : 'Preview'}</button>
              <button disabled={busy} onClick={() => save(false)}>
                {live ? 'Unpublish' : 'Save draft'}
              </button>
              <button className="btn" disabled={busy} onClick={() => save(true)}>
                {live ? 'Publish changes' : 'Publish'}
              </button>
              <span role="status" className="small">
                {msg}
              </span>
            </div>
          </div>
          {preview ? (
            <Preview item={item} />
          ) : (
            <fieldset disabled={busy} key={item.id}>
              <div className="actions">
                Position{' '}
                <Order
                  n={list.length}
                  i={index}
                  remove={false}
                  on={(d) => {
                    update(move(list, index, d))
                    select(index + d)
                  }}
                />
              </div>
              <div className="row">
                <Field name="Title" v={item.title} on={(title) => patch({ title })} />
                <Field name="Public slug" v={item.slug} on={(slug) => patch({ slug })} />
              </div>
              <CoverField v={item.cover} on={(cover) => patch({ cover })} />
              <Field name="Markdown" kind="area" v={item.body} on={(body) => patch({ body })} />
              {'chapters' in item && <RideFields r={item} on={patch} />}
              {('category' in item || 'kind' in item) && (
                <div className="row">
                  <Field
                    name="Date"
                    kind="date"
                    v={item.date}
                    on={(date) => patch({ date: date || undefined })}
                  />
                  <Pick
                    name="Related expedition"
                    items={options}
                    v={item.rideId}
                    on={(v) => patch({ rideId: v || undefined, chapterId: undefined })}
                  />
                </div>
              )}
              {'category' in item && (
                <>
                  <Pick
                    name="Category"
                    items={['Essay', 'Route guide', 'Travel costs', 'Motorcycle notes']}
                    v={item.category}
                    on={(v) => patch({ category: v as Story['category'] })}
                  />
                  {ride && (
                    <Pick
                      name="Chapter"
                      items={[
                        ['', 'Entire ride'],
                        ...ride.chapters.map((c) => [c.id, c.title] as [string, string]),
                      ]}
                      v={item.chapterId}
                      on={(v) => patch({ chapterId: v || undefined })}
                    />
                  )}
                  <Blocks items={item.media} on={(media) => patch({ media })} />
                  <label>
                    <input
                      type="checkbox"
                      checked={!!item.storyboard}
                      onChange={(e) => patch({ storyboard: e.target.checked })}
                    />
                    Bridge storyboard · three frames
                  </label>
                </>
              )}
              {'kind' in item && (
                <>
                  <CoverField
                    name="Shared motorcycle photograph · public on publish"
                    v={site.bikes[0].cover}
                    on={(cover) =>
                      setSite({
                        ...site,
                        bikes: site.bikes.map((b, i) => (i ? b : { ...b, cover })),
                      })
                    }
                  />
                  <Field
                    name="Entry type"
                    hint="Tyres, maintenance, breakdown…"
                    v={item.kind}
                    on={(kind) => patch({ kind })}
                  />
                  <Field
                    name="Reason"
                    kind="area"
                    v={item.reason}
                    on={(reason) => patch({ reason })}
                  />
                  <div className="row">
                    <Num name="Photo X %" v={item.x} on={(x) => patch({ x: x ?? 0 })} />
                    <Num name="Photo Y %" v={item.y} on={(y) => patch({ y: y ?? 0 })} />
                    <Num
                      name="Odometer (m)"
                      v={item.odometer}
                      on={(odometer) => patch({ odometer })}
                    />
                    <Num name="Cost (PKR)" v={item.cost} on={(cost) => patch({ cost })} />
                  </div>
                  <div className="row">
                    {['X', 'Y', 'Z'].map((axis, i) => (
                      <Num
                        key={i}
                        name={'Model ' + axis}
                        v={item.xyz?.[i]}
                        on={(v) => {
                          const xyz: [number, number, number] = [...(item.xyz || [0, 0, 0])]
                          xyz[i] = v ?? 0
                          patch({ xyz })
                        }}
                      />
                    ))}
                  </div>
                </>
              )}
              {'place' in item && (
                <>
                  <Location p={item.place} on={(place) => patch({ place })} />
                  <Field name="Target season" v={item.season} on={(season) => patch({ season })} />
                  <Pick
                    name="Visited on"
                    v={item.visitedId}
                    items={options}
                    on={(v) => patch({ visitedId: v || undefined })}
                  />
                  <Field
                    name="Private target date"
                    kind="date"
                    v={item.privateDate}
                    on={(v) => patch({ privateDate: v || undefined })}
                  />
                  <Field
                    name="Private planning notes"
                    kind="area"
                    v={item.privateNotes}
                    on={(privateNotes) => patch({ privateNotes })}
                  />
                </>
              )}
            </fieldset>
          )}
        </>
      )}
    </div>
  )
}
